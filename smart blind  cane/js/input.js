/**
 * Input Module
 * Gestures, Keyboard, and Interaction Rules.
 */

import Focus from './focus.js';
import TTS from './tts.js';
import { SPEECH, VIBRATION, GESTURES } from './constants.js';

const Input = {
    touchStartX: 0,
    touchStartY: 0,
    isGesturing: false,

    init() {
        this.setupTouch();
        this.setupKeyboard();
    },

    setupTouch() {
        // Prevent default touch actions (scrolling, zooming) globally
        document.addEventListener('touchmove', (e) => {
            if (e.scale !== 1) e.preventDefault(); // Prevent zoom
        }, { passive: false });

        const container = document.body; // Capture all input

        container.addEventListener('touchstart', (e) => {
            if (e.touches.length > 1) return; // Ignore multi-touch
            this.touchStartX = e.touches[0].clientX;
            this.touchStartY = e.touches[0].clientY;
            this.isGesturing = true;
        }, { passive: false });

        container.addEventListener('touchmove', (e) => {
            if (this.isGesturing) {
                e.preventDefault(); // SUPPRESS SCROLL
            }
        }, { passive: false });

        container.addEventListener('touchend', (e) => {
            if (!this.isGesturing) return;

            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;

            this.handleGesture(
                touchEndX - this.touchStartX,
                touchEndY - this.touchStartY
            );

            this.isGesturing = false;
        }, { passive: false });
    },

    setupKeyboard() {
        document.addEventListener('keydown', (e) => {
            switch (e.key) {
                case 'ArrowRight':
                    this.onNavigate(1);
                    break;
                case 'ArrowLeft':
                    this.onNavigate(-1);
                    break;
                case 'Enter':
                case ' ':
                    this.onActivate();
                    break;
                case 'Backspace':
                case 'Escape':
                    this.onBack();
                    break;
            }
        });
    },

    handleGesture(dx, dy) {
        // Edge Swipe (Back)
        // Started near left edge (< 30px) and moved right
        if (this.touchStartX < GESTURES.EDGE_THRESHOLD && dx > GESTURES.SWIPE_THRESHOLD) {
            this.onBack();
            return;
        }

        // Standard Swipe
        if (Math.abs(dx) > Math.abs(dy)) {
            // Horizontal
            if (Math.abs(dx) > GESTURES.SWIPE_THRESHOLD) {
                this.onNavigate(dx > 0 ? 1 : -1); // Right (+1), Left (-1)
            } else if (Math.abs(dx) < GESTURES.TAP_THRESHOLD && Math.abs(dy) < GESTURES.TAP_THRESHOLD) {
                this.onActivate(); // Tap
            }
        } else {
            // Vertical - treat as tap if small movement
            if (Math.abs(dy) < GESTURES.TAP_THRESHOLD) {
                this.onActivate();
            }
        }
    },

    // --- Actions ---

    onNavigate(direction) {
        if (navigator.vibrate) navigator.vibrate(VIBRATION.SWIPE); // Micro-feedback
        Focus.move(direction);
    },

    onActivate() {
        const el = Focus.getCurrent();
        if (el) {
            if (navigator.vibrate) navigator.vibrate(VIBRATION.TAP);

            // Announce selection pattern: "{item} selected"
            const text = el.getAttribute('aria-label') || el.innerText;
            TTS.speak(`${text}${SPEECH.SELECTED_SUFFIX}`);

            // Trigger click
            el.click();
        }
    },

    onBack() {
        if (navigator.vibrate) navigator.vibrate(VIBRATION.SWIPE);
        TTS.speak(SPEECH.BACK);
        // Custom event for app to handle
        window.dispatchEvent(new CustomEvent('app-back'));
    }
};

export default Input;
