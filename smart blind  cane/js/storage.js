/**
 * Storage Module
 * Manages favorites persistence.
 */

import Landmarks from './landmarks.js';

const STORAGE_KEY = 'smart_cane_favorites';

const Storage = {
    getFavorites() {
        const custom = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        return [...Landmarks, ...custom];
    },

    saveFavorite(fav) {
        const custom = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        custom.push({
            ...fav,
            addedBy: 'caretaker',
            timestamp: new Date().toISOString()
        });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
    },

    removeFavorite(index) {
        // Only removes custom favorites for now, or match by name
        const favorites = this.getFavorites();
        const custom = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');

        // Match logic: find in custom if it exists
        const nameToRemove = favorites[index].name;
        const filtered = custom.filter(f => f.name !== nameToRemove);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    },

    renameFavorite(index, newName) {
        const favorites = this.getFavorites();
        const custom = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        const target = favorites[index];

        // Find if it's a custom one to update
        const customIdx = custom.findIndex(f => f.name === target.name);
        if (customIdx !== -1) {
            custom[customIdx].name = newName;
        } else {
            // If it was a hardcoded landmark, save it as a custom one with new name
            custom.push({ ...target, name: newName });
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
    }
};

export default Storage;
