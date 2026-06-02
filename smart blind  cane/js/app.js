/**
 * App Module
 * Bootstrap & Lifecycle Manager.
 */

import Input from './input.js';
import TTS from './tts.js';
import UI from './ui.js';
import Focus from './focus.js';
import BLE from './ble.js';
import GPS from './gps.js';
import Emergency from './emergency.js';
import { SPEECH } from './constants.js';

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Subsystems
    TTS.init();   // Try auto-unlock
    UI.init();    // Detect page & register focus
    Input.init(); // Bind listeners

    // 2. Bind Input Actions
    window.addEventListener('app-back', () => {
        if (UI.currentPage !== 'home') {
            window.history.back();
            // Fallback if history is empty (e.g. opened directly)
            setTimeout(() => window.location.href = 'index.html', 100);
        } else {
            TTS.speak("Top level");
        }
    });

    // 3. Bind Global BLE Events
    window.addEventListener('ble-disconnected', () => {
        TTS.speak(SPEECH.DISCONNECT);
        UI.setConnected(false);
    });

    // 4. Bind Interactions to Specific Actions (if not generic clicks)
    // The Input module triggers .click() on focused elements.
    // We just need to ensure the HTML elements have onclick handlers or we attach them here.

    bindPageSpecificActions();
});

function bindPageSpecificActions() {
    // Dashboard Actions
    const btnConnect = document.getElementById('btn-connect');
    if (btnConnect) {
        btnConnect.onclick = async () => {
            if (!BLE.isConnected) {
                const success = await BLE.connect();
                if (success) {
                    UI.setConnected(true);
                    TTS.speak(SPEECH.CONNECT_SUCCESS);
                } else {
                    TTS.speak(SPEECH.CONNECT_FAIL);
                }
            } else {
                BLE.disconnect();
                UI.setConnected(false);
            }
        };
    }

    const btnWhere = document.getElementById('btn-where');
    if (btnWhere) {
        btnWhere.onclick = async () => {
            TTS.speak(SPEECH.LOCATION_FETCHING);
            try {
                const pos = await GPS.getCurrentLocation();
                const address = await GPS.reverseGeocode(pos.coords.latitude, pos.coords.longitude);
                TTS.speak(`You are near ${address}`);
            } catch (e) {
                TTS.speak("Location unavailable");
            }
        };
    }

    const btnNav = document.getElementById('btn-nav');
    if (btnNav) {
        btnNav.onclick = () => {
            TTS.speak("Opening Navigation");
            window.location.href = 'map.html';
        };
    }

    const btnFav = document.getElementById('btn-fav');
    if (btnFav) {
        btnFav.onclick = () => {
            TTS.speak("Opening Favorites");
            window.location.href = 'favorites.html';
        };
    }

    // Settings Button (Header)
    const btnSettings = document.getElementById('btn-settings');
    if (btnSettings) {
        btnSettings.onclick = () => {
            TTS.speak("Opening Settings");
            window.location.href = 'settings.html';
        };
    }

    // Global SOS
    const btnSOS = document.getElementById('btn-sos');
    if (btnSOS) {
        btnSOS.onclick = () => {
            Emergency.triggerSOS();
        };
    }
}
