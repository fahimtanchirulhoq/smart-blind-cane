/**
 * TTS Module
 * Text-to-Speech logic with Mobile Unlock pattern.
 */

import { SPEECH } from './constants.js';

const TTS = {
    synth: window.speechSynthesis,
    initialized: false,

    init() {
        if (this.initialized) return;

        // Try to unlock immediately (desktop)
        this.unlock();

        // Fallback for mobile (requires interaction)
        const unlockHandler = () => {
            this.unlock();
            // Remove listeners once unlocked
            ['click', 'touchstart', 'keydown'].forEach(evt =>
                document.removeEventListener(evt, unlockHandler)
            );
        };

        ['click', 'touchstart', 'keydown'].forEach(evt =>
            document.addEventListener(evt, unlockHandler, { once: true })
        );
    },

    unlock() {
        if (!this.synth) return;

        // Speak empty string to "warm up" the engine
        const utterance = new SpeechSynthesisUtterance('');
        this.synth.speak(utterance);
        this.initialized = true;

        // Announce readiness if not already announced
        // We use a small timeout to ensure the engine is ready
        setTimeout(() => {
            if (!this.synth.speaking) {
                this.speak(SPEECH.WELCOME);
            }
        }, 300);
    },

    speak(text, priority = true) {
        if (!this.synth) return;

        if (priority) {
            this.synth.cancel();
        }

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        utterance.rate = 1.0;
        utterance.pitch = 1.0;

        // Optional: Select better voice
        const voices = this.synth.getVoices();
        const preferred = voices.find(v => v.lang.includes('en-US') && v.name.includes('Google'));
        if (preferred) utterance.voice = preferred;

        this.synth.speak(utterance);
        console.log("TTS:", text);
    }
};

export default TTS;
