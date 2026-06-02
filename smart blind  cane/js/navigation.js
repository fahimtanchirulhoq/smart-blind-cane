/**
 * Navigation Engine
 * Handles routing, bearing calculations, and BLE guidance.
 */

import GPS from './gps.js';
import BLE from './ble.js';
import TTS from './tts.js';

const Navigation = {
    map: null,
    marker: null,
    currentRoute: null,
    targetLocation: null,
    isNavigating: false,
    updateInterval: null,
    navigationSteps: [],
    currentStepIndex: -1,
    currentInstruction: "Calculating...",
    currentDistance: "Fetching route",

    init(mapContainerId) {
        if (!window.maplibregl) {
            console.error("MapLibre GL JS not loaded");
            return;
        }

        this.map = new maplibregl.Map({
            container: mapContainerId,
            style: 'https://demotiles.maplibre.org/style.json', // Basic demo style
            center: [90.4125, 23.8103], // Default: Dhaka
            zoom: 15,
            interactive: false // Observer centric
        });

        this.map.on('load', () => {
            console.log("Map initialized");
        });
    },

    async startNavigation(lat, lon) {
        this.targetLocation = { lat, lon };
        this.isNavigating = true;
        TTS.speak("Starting navigation mode.");

        await this.recalculateRoute();

        // Guidance Loop
        this.updateInterval = setInterval(() => this.tick(), 2000);
    },

    stopNavigation() {
        this.isNavigating = false;
        clearInterval(this.updateInterval);
        BLE.sendGuidance({ cmd: "STOP" });
        TTS.speak("Navigation stopped.");
    },

    async recalculateRoute() {
        const pos = await GPS.getCurrentLocation();
        const start = [pos.coords.longitude, pos.coords.latitude];
        const end = [this.targetLocation.lon, this.targetLocation.lat];

        try {
            // Include steps=true to get maneuver instructions
            const url = `https://router.project-osrm.org/route/v1/walking/${start[0]},${start[1]};${end[0]},${end[1]}?overview=full&geometries=geojson&steps=true`;
            const response = await fetch(url);
            const data = await response.json();

            if (data.routes && data.routes.length > 0) {
                this.currentRoute = data.routes[0];
                this.navigationSteps = this.currentRoute.legs[0].steps;
                this.currentStepIndex = 0;
                this.drawRoute(this.currentRoute.geometry);

                // Announce first instruction
                if (this.navigationSteps.length > 0) {
                    TTS.speak(this.navigationSteps[0].maneuver.instruction);
                }
            }
        } catch (e) {
            console.error("OSRM Routing failed", e);
        }
    },

    drawRoute(geojson) {
        if (!this.map) return;
        if (this.map.getSource('route')) {
            this.map.getSource('route').setData(geojson);
        } else {
            this.map.addSource('route', {
                'type': 'geojson',
                'data': geojson
            });
            this.map.addLayer({
                'id': 'route',
                'type': 'line',
                'source': 'route',
                'layout': {
                    'line-join': 'round',
                    'line-cap': 'round'
                },
                'paint': {
                    'line-color': '#007cbf',
                    'line-width': 8
                }
            });
        }

        // Fit bounds
        const coordinates = geojson.coordinates;
        const bounds = coordinates.reduce((acc, coord) => acc.extend(coord), new maplibregl.LngLatBounds(coordinates[0], coordinates[0]));
        this.map.fitBounds(bounds, { padding: 50 });
    },

    async tick() {
        if (!this.isNavigating) return;

        const pos = await GPS.getCurrentLocation();
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;

        // Update Position Marker
        if (this.map) {
            if (!this.marker) {
                this.marker = new maplibregl.Marker({ color: "#FFD700" }).setLngLat([lon, lat]).addTo(this.map);
            } else {
                this.marker.setLngLat([lon, lat]);
            }
        }

        // 1. Manuever Voice Guidance (check proximity to the next step)
        if (this.navigationSteps.length > 0 && this.currentStepIndex < this.navigationSteps.length) {
            const nextStep = this.navigationSteps[this.currentStepIndex];
            const nextStepCoord = nextStep.maneuver.location; // [lon, lat]
            const distToStep = GPS.getDistanceFromLatLonInKm(lat, lon, nextStepCoord[1], nextStepCoord[0]);

            this.currentInstruction = this.getInstructionText(nextStep);
            this.currentDistance = `${(distToStep * 1000).toFixed(0)} meters`;

            // If we are within 10 meters of the maneuver point, move to next
            if (distToStep < 0.012) { // 12m buffer
                this.currentStepIndex++;
                if (this.currentStepIndex < this.navigationSteps.length) {
                    const nextText = this.getInstructionText(this.navigationSteps[this.currentStepIndex]);
                    TTS.speak(nextText);
                    this.currentInstruction = nextText;
                }
            } else if (distToStep < 0.04 && !nextStep.preAnnounced) {
                // Pre-announce at ~40m
                TTS.speak(`In 40 meters, ${this.getInstructionText(nextStep)}`);
                nextStep.preAnnounced = true;
            }
        } else {
            this.currentInstruction = "Follow the path";
            const distToFinal = GPS.getDistanceFromLatLonInKm(lat, lon, this.targetLocation.lat, this.targetLocation.lon);
            this.currentDistance = `${(distToFinal * 1000).toFixed(0)} meters`;
        }

        // 2. Get Target Bearing for immediate direction
        const target = (this.currentStepIndex < this.navigationSteps.length)
            ? { lat: this.navigationSteps[this.currentStepIndex].maneuver.location[1], lon: this.navigationSteps[this.currentStepIndex].maneuver.location[0] }
            : this.targetLocation;

        const targetBearing = this.calculateBearing(lat, lon, target.lat, target.lon);

        // 3. Get Current Heading (Cane primary, Phone fallback)
        let currentHeading = BLE.isConnected ? BLE.currentHeading : await GPS.getPhoneHeading();

        if (currentHeading === null) {
            console.warn("Heading unavailable");
            this.currentInstruction = "Waiting for heading...";
            return;
        }

        // 4. Compare & Guide
        let diff = (targetBearing - currentHeading + 360) % 360;
        if (diff > 180) diff -= 360;

        if (Math.abs(diff) < 20) {
            BLE.sendGuidance({ cmd: "GO", strength: 120 });
        } else if (diff > 0) {
            BLE.sendGuidance({ cmd: "TURN", dir: "RIGHT", strength: 160 });
        } else {
            BLE.sendGuidance({ cmd: "TURN", dir: "LEFT", strength: 160 });
        }

        // 5. Arrival check (within 10m of final destination)
        const distToFinal = GPS.getDistanceFromLatLonInKm(lat, lon, this.targetLocation.lat, this.targetLocation.lon);
        if (distToFinal < 0.01) {
            this.stopNavigation();
            TTS.speak("You have reached your destination.");
            this.currentInstruction = "Arrived";
        }
    },

    getInstructionText(step) {
        if (!step || !step.maneuver) return "Continue straight";
        if (step.maneuver.instruction) return step.maneuver.instruction;

        // Fallback: construct from type and modifier
        const type = step.maneuver.type || "Proceed";
        const modifier = step.maneuver.modifier ? ` ${step.maneuver.modifier}` : "";
        return `${type}${modifier}`.charAt(0).toUpperCase() + `${type}${modifier}`.slice(1);
    },

    calculateBearing(lat1, lon1, lat2, lon2) {
        const φ1 = lat1 * Math.PI / 180;
        const φ2 = lat2 * Math.PI / 180;
        const Δλ = (lon2 - lon1) * Math.PI / 180;

        const y = Math.sin(Δλ) * Math.cos(φ2);
        const x = Math.cos(φ1) * Math.sin(φ2) -
            Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
        const θ = Math.atan2(y, x);
        return (θ * 180 / Math.PI + 360) % 360;
    }
};

export default Navigation;
