/**
 * BLE Module
 * Handles Bluetooth Low Energy connections and JSON data parsing.
 */

import TTS from './tts.js';
import Profile from './profile.js';
import { SPEECH, VIBRATION } from './constants.js';

const BLE = {
    device: null,
    server: null,
    characteristic: null,
    isConnected: false,
    serviceUUID: '0000ffe1-0000-1000-8000-00805f9b34fb', // standard HM-10
    charUUID: '0000ffe1-0000-1000-8000-00805f9b34fb',
    currentHeading: 0,

    async connect() {
        try {
            TTS.speak(SPEECH.CONNECT_SEARCH);
            this.device = await navigator.bluetooth.requestDevice({
                filters: [{ namePrefix: 'SmartCane' }],
                optionalServices: [this.serviceUUID]
            });

            this.device.addEventListener('gattserverdisconnected', this.onDisconnected.bind(this));

            this.server = await this.device.gatt.connect();
            const service = await this.server.getPrimaryService(this.serviceUUID);
            this.characteristic = await service.getCharacteristic(this.charUUID);

            await this.characteristic.startNotifications();
            this.characteristic.addEventListener('characteristicvaluechanged', this.handleData.bind(this));

            this.isConnected = true;
            localStorage.setItem('lastCaneId', this.device.id); // Store for settings page hint
            return true;
        } catch (error) {
            console.error('BLE Connection Error:', error);
            return false;
        }
    },

    disconnect() {
        if (this.device && this.device.gatt.connected) {
            this.device.gatt.disconnect();
        }
    },

    onDisconnected() {
        this.isConnected = false;
        window.dispatchEvent(new CustomEvent('ble-disconnected'));
    },

    handleData(event) {
        const value = event.target.value;
        const decoder = new TextDecoder('utf-8');
        const raw = decoder.decode(value).trim();
        console.log("BLE RX:", raw);

        try {
            // EXPECTED JSON: { "event": "OBSTACLE", "type": "OVERHEAD", "distance": 120 }
            const data = JSON.parse(raw);
            this.processEvent(data);
        } catch (e) {
            console.warn("BLE Parse Error (Non-JSON?):", raw);
        }
    },

    processEvent(data) {
        if (!data || !data.event) return;

        switch (data.event) {
            case 'OBSTACLE':
                // { "event": "OBSTACLE", "type": "OVERHEAD", "distance": 120 }
                if (navigator.vibrate) navigator.vibrate(VIBRATION.OBSTACLE);
                TTS.speak(`${SPEECH.OBSTACLE}: ${data.type || 'Unknown'}`);
                Profile.incrementHazards();
                break;

            case 'HEADING':
                // { "event": "HEADING", "degree": 65 }
                this.currentHeading = data.degree;
                window.dispatchEvent(new CustomEvent('ble-heading', { detail: data.degree }));
                break;

            case 'SOS':
                // { "event": "SOS" }
                window.dispatchEvent(new CustomEvent('ble-sos'));
                break;
        }
    },

    /**
     * Send Guidance Command (JSON Schema)
     * @param {Object} guidance - { cmd: "TURN", dir: "LEFT/RIGHT", strength: 160 }
     */
    async sendGuidance(guidance) {
        if (!this.isConnected) return;
        await this.sendCommand(JSON.stringify(guidance));
    },

    async sendCommand(cmd) {
        if (!this.characteristic) return;
        const encoder = new TextEncoder();
        await this.characteristic.writeValue(encoder.encode(cmd));
    }
};

export default BLE;
