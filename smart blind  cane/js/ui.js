/**
 * UI Module
 * Manages Page State, Focus Registration, and Visual Updates.
 */

import Focus from './focus.js';
import TTS from './tts.js';
import { SPEECH, VIBRATION } from './constants.js';

const UI = {
    currentPage: 'home',

    init() {
        this.detectPage();
        this.registerFocusables();
        this.announcePage();
    },

    detectPage() {
        const path = window.location.pathname;
        if (path.includes('favorites')) this.currentPage = 'favorites';
        else if (path.includes('settings')) this.currentPage = 'settings';
        else if (path.includes('map')) this.currentPage = 'navigation';
        else this.currentPage = 'home';

        console.log("Current Page:", this.currentPage);
    },

    registerFocusables() {
        // Collect all focusable items based on current page structure
        const selectors = [
            '.grid-btn',       // Dashboard buttons
            '.list-item',      // List items (Favorites, Settings)
            '.sos-btn',        // Emergency button
            '.back-btn',       // Back buttons
            '.icon-btn'        // Settings/Header buttons
        ];

        const elements = document.querySelectorAll(selectors.join(', '));
        Focus.register(elements);
    },

    announcePage() {
        let text = "";
        switch (this.currentPage) {
            case 'home': text = SPEECH.PAGE_ROOT; break;
            case 'favorites': text = SPEECH.PAGE_FAV; break;
            case 'settings': text = SPEECH.PAGE_SETTINGS; break;
            case 'navigation': text = "Navigation"; break;
        }

        // We delay slightly to allow the "Ready" message to play first if it's the first load
        // Or we manage priority in TTS
        // For page changes (reloads), we want to announce the page.
        // However, TTS.init() also announces "Ready" on first unlock.
        // We can check if it's a reload vs first open using sessionStorage if needed.

        // Simple logic: Just announce page name.
        // TTS.speak(text, false); // false = don't interrupt "Ready"
    },

    setConnected(isConnected) {
        const badge = document.getElementById('connection-status');
        const connectBtn = document.getElementById('btn-connect');

        if (isConnected) {
            badge.classList.add('connected');
            badge.innerHTML = '<i class="fa-solid fa-link"></i> <span>Connected</span>';
            if (connectBtn) {
                // Update button text/icon if needed
                connectBtn.querySelector('span').innerText = "Disconnect";
            }
            if (navigator.vibrate) navigator.vibrate(VIBRATION.SUCCESS);
        } else {
            badge.classList.remove('connected');
            badge.innerHTML = '<i class="fa-solid fa-link-slash"></i> <span>Disconnected</span>';
            if (connectBtn) {
                connectBtn.querySelector('span').innerText = "Connect";
            }
            if (navigator.vibrate) navigator.vibrate(VIBRATION.TAP);
        }
    }
};

export default UI;
