/**
 * Constants Module
 * Centralized registry for speech strings, vibration patterns, and settings.
 */

export const SPEECH = {
    WELCOME: "Smart Guidance Cane ready",
    CONNECT_SEARCH: "Searching for Smart Cane",
    CONNECT_SUCCESS: "Cane connected successfully",
    CONNECT_FAIL: "Connection cancelled or failed",
    DISCONNECT: "Cane disconnected",
    BACK: "Back",
    SELECT_PREFIX: "Select ",
    SELECTED_SUFFIX: " selected",
    PAGE_ROOT: "Home page",
    PAGE_FAV: "Favorites page",
    PAGE_SETTINGS: "Settings page",
    SOS_SENT: "Emergency message sent",
    OBSTACLE: "Obstacle detected",
    LOCATION_FETCHING: "Getting your current location",
};

export const VIBRATION = {
    TAP: 50,                // Short blip
    SWIPE: 30,             // Very short blip
    SUCCESS: [100, 50, 100], // Double bump
    ERROR: [200, 100, 200],  // Long double bump
    OBSTACLE: [200],
};

export const GESTURES = {
    SWIPE_THRESHOLD: 30,
    TAP_THRESHOLD: 10,
    EDGE_THRESHOLD: 30,
    DOUBLE_TAP_DELAY: 300,
};
