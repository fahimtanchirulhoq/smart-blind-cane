/**
 * Profile Module
 * Handles User Identity, Safe Zones, and Stats.
 */

import GPS from './gps.js';
import TTS from './tts.js';
import { SPEECH } from './constants.js';

const Profile = {
    data: {
        startTime: Date.now(),
        hazardsAvoided: 0,
        homeLat: null,
        homeLng: null,
        safeRadius: 1000, // meters
        sosContact: '',
        medicalNotes: ''
    },

    init() {
        this.loadData();
        this.updateStatsUI();
        this.startSafeZoneMonitor();

        // Export bridge for HTML inline handlers
        window.ProfileBridge = {
            saveRadius: (val) => this.saveRadius(val),
            setHome: () => this.setHomeLocation(),
            saveContact: (val) => this.saveContact(val),
            saveMedical: (val) => this.saveMedical(val)
        };
    },

    loadData() {
        const stored = localStorage.getItem('cane_profile');
        if (stored) {
            this.data = { ...this.data, ...JSON.parse(stored) };
        }

        // Populate Inputs if on profile page
        if (document.getElementById('radius-slider')) {
            document.getElementById('radius-slider').value = this.data.safeRadius;
            document.getElementById('lbl-radius').innerText = `Safety Radius: ${(this.data.safeRadius / 1000).toFixed(1)} km`;
            document.getElementById('sos-phone').value = this.data.sosContact || '';
            document.getElementById('medical-notes').value = this.data.medicalNotes || '';
            document.getElementById('stat-hazards').innerText = this.data.hazardsAvoided;
        }
    },

    saveData() {
        localStorage.setItem('cane_profile', JSON.stringify(this.data));
    },

    updateStatsUI() {
        // Continuous timer update
        setInterval(() => {
            const el = document.getElementById('stat-time');
            if (el) {
                const diff = Date.now() - this.data.startTime;
                const hours = Math.floor(diff / 3600000);
                const mins = Math.floor((diff % 3600000) / 60000);
                el.innerText = `${hours}h ${mins}m`;
            }
        }, 60000); // Every minute
    },

    incrementHazards() {
        this.data.hazardsAvoided++;
        this.saveData();
        const el = document.getElementById('stat-hazards');
        if (el) el.innerText = this.data.hazardsAvoided;
    },

    // --- Safety Logic ---

    saveRadius(val) {
        this.data.safeRadius = parseInt(val);
        this.saveData();
        TTS.speak(`Safety radius set to ${(val / 1000).toFixed(1)} kilometers`);
    },

    async setHomeLocation() {
        TTS.speak("Acquiring current location as Home...");
        try {
            const pos = await GPS.getCurrentLocation();
            this.data.homeLat = pos.coords.latitude;
            this.data.homeLng = pos.coords.longitude;
            this.saveData();
            TTS.speak("Home location saved.");
        } catch (e) {
            TTS.speak("Failed to get location.");
        }
    },

    saveContact(val) {
        this.data.sosContact = val;
        this.saveData();
        TTS.speak("Emergency contact saved.");
    },

    saveMedical(val) {
        this.data.medicalNotes = val;
        this.saveData();
    },

    startSafeZoneMonitor() {
        // Check every 2 minutes
        if (this.monitorInterval) clearInterval(this.monitorInterval);

        this.monitorInterval = setInterval(async () => {
            if (!this.data.homeLat || !this.data.homeLng) return;

            try {
                const pos = await GPS.getCurrentLocation();
                const distKm = GPS.getDistanceFromLatLonInKm(
                    this.data.homeLat, this.data.homeLng,
                    pos.coords.latitude, pos.coords.longitude
                );
                const distM = distKm * 1000;

                if (distM > this.data.safeRadius) {
                    TTS.speak("Warning. You are leaving the safe zone.", true);
                    // Optional: Auto-notify contact?
                }
            } catch (e) {
                console.warn("SafeZone check failed");
            }
        }, 120000);
    }
};

// Auto-init
Profile.init();

export default Profile;
export const ProfileBridge = window.ProfileBridge;
