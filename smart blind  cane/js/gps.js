/**
 * GPS Module
 * Handles Geolocation and bearing calculations.
 */

const GPS = {
    /**
     * Get current position.
     * @returns {Promise<GeolocationPosition>}
     */
    getCurrentLocation() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error("Geolocation not supported"));
                return;
            }
            navigator.geolocation.getCurrentPosition(resolve, reject, {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            });
        });
    },

    /**
     * Reverse Geocode using Nominatim
     * @param {number} lat 
     * @param {number} lon 
     * @returns {Promise<string>}
     */
    async reverseGeocode(lat, lon) {
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&addressdetails=1`, {
                headers: { 'Accept-Language': 'en' }
            });
            const data = await response.json();
            if (data && data.address) {
                // Return a simplified address
                const addr = data.address;
                return addr.road || addr.suburb || addr.city || addr.neighbourhood || "unknown location";
            }
            return "unknown location";
        } catch (e) {
            console.error("Geocoding failed", e);
            throw e;
        }
    },

    /**
     * Get Phone Heading (Fallback ONLY)
     * Primary heading should come from Cane BLE.
     */
    getPhoneHeading() {
        return new Promise((resolve) => {
            const handler = (event) => {
                let heading = null;
                if (event.webkitCompassHeading) {
                    heading = event.webkitCompassHeading;
                } else if (event.absolute && event.alpha !== null) {
                    heading = 360 - event.alpha;
                }

                if (heading !== null) {
                    window.removeEventListener('deviceorientationabsolute', handler);
                    window.removeEventListener('deviceorientation', handler);
                    resolve(heading);
                }
            };

            window.addEventListener('deviceorientationabsolute', handler, true);
            window.addEventListener('deviceorientation', handler, true);

            // Timeout fallback
            setTimeout(() => {
                window.removeEventListener('deviceorientationabsolute', handler);
                window.removeEventListener('deviceorientation', handler);
                resolve(null);
            }, 2000);
        });
    },

    /**
     * Calculate distance between two coordinates in km
     */
    getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
        const R = 6371; // Radius of the earth in km
        const dLat = this.deg2rad(lat2 - lat1);
        const dLon = this.deg2rad(lon2 - lon1);
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    },

    deg2rad(deg) {
        return deg * (Math.PI / 180);
    }
};

export default GPS;
