/**
 * Focus Module
 * Global Focus Registry for managing navigation across all UI zones.
 */

import TTS from './tts.js';
import { SPEECH } from './constants.js';

const Focus = {
    registry: [], // Array of DOM elements
    currentIndex: -1,

    /**
     * Register a set of elements to be focusable.
     * @param {Array<HTMLElement>} elements 
     */
    register(elements) {
        this.registry = Array.from(elements).filter(el => !el.disabled && el.offsetParent !== null); // Only visible enabled items
        this.currentIndex = 0;
        console.log("Focus Registry Updated:", this.registry.length, "items");
    },

    /**
     * Clear the registry.
     */
    clear() {
        this.registry = [];
        this.currentIndex = -1;
    },

    /**
     * Move focus by a delta (e.g., +1 for next, -1 for prev).
     * @param {number} direction 
     */
    move(direction) {
        if (this.registry.length === 0) return;

        // Remove old focus class
        if (this.currentIndex >= 0 && this.currentIndex < this.registry.length) {
            this.registry[this.currentIndex].classList.remove('focused');
        }

        // Calculate new index
        this.currentIndex += direction;

        // Wrap around
        if (this.currentIndex >= this.registry.length) this.currentIndex = 0;
        if (this.currentIndex < 0) this.currentIndex = this.registry.length - 1;

        this.applyFocus();
    },

    /**
     * Apply focus to the current item and announce it.
     */
    applyFocus() {
        if (this.currentIndex === -1 || this.registry.length === 0) return;

        const el = this.registry[this.currentIndex];
        el.classList.add('focused');
        el.focus(); // Native focus for keyboard compatibility

        // Announce
        const text = el.getAttribute('aria-label') || el.innerText || "Unknown Item";
        TTS.speak(`${SPEECH.SELECT_PREFIX}${text}`);
    },

    /**
     * Get the currently focused element.
     */
    getCurrent() {
        if (this.currentIndex !== -1 && this.registry[this.currentIndex]) {
            return this.registry[this.currentIndex];
        }
        return null;
    }
};

export default Focus;
