/**
 * Emergency Module
 * Handles SOS logic and location sharing.
 */

import TTS from './tts.js';
import GPS from './gps.js';
import { SPEECH } from './constants.js';

const Emergency = {
    async triggerSOS() {
        TTS.speak("Sending Emergency Alert", true);

        // Get Contact from Profile
        const profileData = JSON.parse(localStorage.getItem('cane_profile') || '{}');
        const contact = profileData.sosContact || '';

        let locationText = "Location Unavailable";
        try {
            const pos = await GPS.getCurrentLocation();
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            locationText = `https://maps.google.com/?q=${lat},${lng}`;
        } catch (e) {
            console.error("GPS Error in SOS");
        }

        const message = `SOS! I need help. My location: ${locationText}`;
        console.log("SOS Message:", message);

        // 1. Web Share API (Mobile Native Share)
        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'Smart Cane SOS',
                    text: message,
                    url: locationText
                });
                TTS.speak(SPEECH.SOS_SENT);
            } catch (err) {
                console.log("Share cancelled/failed");
            }
        } else {
            // Fallback: SMS Link 
            const separator = (navigator.userAgent.match(/iPhone|iPad/i)) ? '&' : '?';
            const smsUri = `sms:${contact}${separator}body=${encodeURIComponent(message)}`;
            window.location.href = smsUri;
            TTS.speak("Opening Messaging App");
        }
    }
};

export default Emergency;
