/**
 * Smart Guidance Cane - Core Application Logic
 */

const state = {
    isConnected: false,
    activeView: 'home',
    hazardsAvoided: 12,
    battery: 84,
    emergencyContact: '+8801700000000',
    location: {
        lat: 23.8103,
        lng: 90.4125
    }
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    speak('Welcome to Smart Guidance Cane. Connection active.');
    updateConnectionUI(true);
});

// --- Speech Engine ---
function speak(text) {
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
    }
}

// --- Hardware Data Manager (Compass, TinyML, ToF, Ultrasonic) ---
const HardwareManager = {
    sensors: {
        ultrasonic: 0, // Distance in cm
        tof: 0,        // Precise distance
        compass: 0,    // Heading in degrees
        tinyML: 'clear' // Last detected object
    },

    processData(type, value) {
        this.sensors[type] = value;

        // Critical Logic: ToF/Ultrasonic (Safety)
        if (type === 'ultrasonic' && value < 30) {
            triggerAlertUI({ type: 'OBSTACLE', desc: 'Object very close!', icon: 'fa-user-nurse' });
        }

        // Context Logic: TinyML (Intelligence)
        if (type === 'tinyML' && value !== 'clear') {
            triggerAlertUI({ type: 'AI DETECTION', desc: `Detected: ${value}`, icon: 'fa-robot' });
        }
    },

    getSnapshot() {
        return `Current heading is ${this.sensors.compass} degrees. ` +
            `The path ahead is ${this.sensors.tinyML}. ` +
            `Nearest obstacle at ${this.sensors.ultrasonic} centimeters.`;
    }
};

// --- Voice Transcription (Speech-To-Text) - Enhanced ---
function startListening() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        speak("Voice recognition is not supported on this browser.");
        return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    speak("I am listening. Ask about your surroundings.");

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript.toLowerCase();
        console.log("Transcription:", transcript);

        if (transcript.includes("what is in front") || transcript.includes("status")) {
            speak(HardwareManager.getSnapshot());
        } else if (transcript.includes("where am i")) {
            speak("You are currently navigating with your Smart Guidance Cane.");
        } else {
            speak(`Searching for: ${transcript}`);
        }
    };

    recognition.onerror = (event) => speak("Could not hear you.");
    recognition.start();
}

// --- Navigation ---
function navigateTo(viewId) {
    // Update State
    state.activeView = viewId;

    // Update UI
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    const targetView = document.getElementById(`${viewId}View`);
    if (targetView) targetView.classList.add('active');

    // Update Bottom Nav Styling
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.innerText.toLowerCase().includes(viewId)) {
            item.classList.add('active');
        }
    });

    // Voice feedback for navigation
    const viewName = viewId === 'home' ? 'Home' : (viewId === 'stats' ? 'Activity Stats' : viewId);
    speak(`Switched to ${viewName} view`);
}

// --- Connection Simulation ---
function updateConnectionUI(connected) {
    state.isConnected = connected;
    const badge = document.getElementById('connectionStatus');
    const badgeText = badge.querySelector('span');
    const badgeIcon = badge.querySelector('i');

    if (connected) {
        badge.classList.remove('disconnected');
        badgeText.innerText = 'Cane Connected';
        badgeIcon.className = 'fa-solid fa-link';
    } else {
        badge.classList.add('disconnected');
        badgeText.innerText = 'Cane Disconnected';
        badgeIcon.className = 'fa-solid fa-link-slash';
    }
}

// --- Emergency SOS ---
function triggerSOS() {
    speak('Emergency SOS triggered. Sending location to contact.');

    // Attempt to get real location
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(position => {
            state.location.lat = position.coords.latitude;
            state.location.lng = position.coords.longitude;
            sendSOSLink();
        }, () => {
            // Fallback to default if location blocked
            sendSOSLink();
        });
    } else {
        sendSOSLink();
    }
}

function sendSOSLink() {
    const mapsLink = `https://www.google.com/maps?q=${state.location.lat},${state.location.lng}`;
    const contact = document.getElementById('emergencyContact').value || state.emergencyContact;
    const message = `SOS! I need help. My current location: ${mapsLink}`;

    // Create an SMS link and click it
    const smsLink = `sms:${contact}?body=${encodeURIComponent(message)}`;

    // Use Web Share API if available
    if (navigator.share) {
        navigator.share({
            title: 'EMERGENCY SOS',
            text: message,
            url: mapsLink
        }).catch(err => {
            console.log('Share failed, falling back to SMS link');
            window.location.href = smsLink;
        });
    } else {
        window.location.href = smsLink;
    }
}

// --- AI Simulation ---
function simulateAlert() {
    const alerts = [
        { type: 'ultrasonic', value: Math.floor(Math.random() * 50) + 10 },
        { type: 'tinyML', value: ['vehicle', 'stairs', 'human', 'wall'][Math.floor(Math.random() * 4)] },
        { type: 'compass', value: Math.floor(Math.random() * 360) }
    ];

    const random = alerts[Math.floor(Math.random() * alerts.length)];
    HardwareManager.processData(random.type, random.value);
}

// Global function to trigger alerts (called by HardwareManager or UI)
function triggerAlertUI(alert) {
    const banner = document.getElementById('aiAlert');
    const typeEl = document.getElementById('alertType');
    const descEl = document.getElementById('alertDescription');
    const iconEl = document.getElementById('alertIcon');

    typeEl.innerText = alert.type;
    descEl.innerText = alert.desc;
    iconEl.className = `fa-solid ${alert.icon}`;

    // Show banner
    banner.classList.add('active');

    // Update stats
    state.hazardsAvoided++;
    document.getElementById('hazardCount').innerText = state.hazardsAvoided;

    // Voice Alert
    speak(`${alert.type}. ${alert.desc}`);

    // Hide after 5 seconds
    setTimeout(() => {
        banner.classList.remove('active');
    }, 5000);
}

// --- REAL Hardware Integration (Web Bluetooth) ---
async function connectCane() {
    try {
        speak("Searching for your Smart Guidance Cane via Bluetooth.");
        const device = await navigator.bluetooth.requestDevice({
            filters: [{ namePrefix: 'SmartCane' }],
            optionalServices: ['0000ffe1-0000-1000-8000-00805f9b34fb']
        });

        const server = await device.gatt.connect();
        updateConnectionUI(true);
        speak("Cane connected successfully.");

        const service = await server.getPrimaryService('0000ffe1-0000-1000-8000-00805f9b34fb');
        const characteristic = await service.getCharacteristic('0000ffe1-0000-1000-8000-00805f9b34fb');

        // Listen for hardware notifications (Compass, Ultrasonic, etc)
        characteristic.startNotifications();
        characteristic.addEventListener('characteristicvaluechanged', (event) => {
            const dataString = new TextDecoder().decode(event.target.value);
            // Expected format: "U:25" (Ultrasonic), "C:180" (Compass), "T:stairs" (TinyML)
            const [type, value] = dataString.split(':');

            if (type === 'U') HardwareManager.processData('ultrasonic', parseInt(value));
            if (type === 'C') HardwareManager.processData('compass', parseInt(value));
            if (type === 'T') HardwareManager.processData('tinyML', value);
            if (type === 'S') triggerSOS(); // Emergency button on cane
            if (type === 'V') startListening(); // Voice command button on cane
        });

    } catch (error) {
        console.error("Bluetooth Error:", error);
        speak("Connection to hardware failed.");
    }
}

// --- Data Binding ---
// (Normally we'd use a framework, but for vanilla we manually sync these)
function updateStatsUI() {
    document.getElementById('batteryLevel').innerText = `${state.battery}%`;
    document.getElementById('hazardCount').innerText = state.hazardsAvoided;
}
setInterval(updateStatsUI, 1000);
