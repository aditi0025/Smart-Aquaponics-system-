// ==========================================
// SMART AQUAPONICS AI SYSTEM - FRONTEND
// ==========================================

const API_BASE = 'http://127.0.0.1:5000';
const API_TIMEOUT = 15000;

// ==========================================
// DOM ELEMENT CACHES
// ==========================================

// Auth elements
const authOverlay = document.getElementById('auth-overlay');
const loginTab = document.getElementById('login-tab');
const signupTab = document.getElementById('signup-tab');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const authMessage = document.getElementById('auth-message');
const loginEmail = document.getElementById('login-email');
const rememberCheckbox = document.getElementById('remember-checkbox');
const userWelcome = document.getElementById('user-welcome');
const userNameEl = document.getElementById('user-name');
const logoutBtnHeader = document.getElementById('logout-btn-header');
const logoutBtnSidebar = document.getElementById('logout-btn-sidebar');

// Navigation
const navItems = document.querySelectorAll('.nav-item');
const contentSections = document.querySelectorAll('.content-section');

// Alerts & feedback
const alertBox = document.getElementById('alert-box');
const spinner = document.getElementById('spinner');

// Input elements - Aquaponics sensors
const inputTemp = document.getElementById('input-temp');
const inputPh = document.getElementById('input-ph');
const inputOxygen = document.getElementById('input-oxygen');
const inputAmmonia = document.getElementById('input-ammonia');
const inputNitrate = document.getElementById('input-nitrate');

const sliderTemp = document.getElementById('slider-temp');
const sliderPh = document.getElementById('slider-ph');
const sliderOxygen = document.getElementById('slider-oxygen');
const sliderAmmonia = document.getElementById('slider-ammonia');
const sliderNitrate = document.getElementById('slider-nitrate');

// Control buttons
const criticalBtn = document.getElementById('critical-btn');
const resetBtn = document.getElementById('reset-btn');
const increaseAmmoniaBtn = document.getElementById('btn-increase-ammonia');
const dropOxygenBtn = document.getElementById('btn-drop-oxygen');
const resetSystemBtn = document.getElementById('btn-reset-system');
const aerationBtn = document.getElementById('btn-aeration');
const addNutrientsBtn = document.getElementById('btn-add-nutrients');
const waterPumpBtn = document.getElementById('btn-water-pump');
const exportCsvBtn = document.getElementById('export-csv-btn');
const fileNameDisplay = document.getElementById('file-name');

// Buttons
const predictBtn = document.getElementById('predict-btn');
const uploadBtn = document.getElementById('upload-btn');
const fileUpload = document.getElementById('file-upload');

// Results display
const predResult = document.getElementById('pred-result');
const predQuality = document.getElementById('pred-quality');
const predFish = document.getElementById('pred-fish');
const predPlant = document.getElementById('pred-plant');
const predConfidence = document.getElementById('pred-confidence');
const predRecommendation = document.getElementById('pred-recommendation');
const predSuggestion = document.getElementById('pred-suggestion');

// Dashboard cards
const cardTemp = document.getElementById('card-temp');
const cardPh = document.getElementById('card-ph');
const cardOxygen = document.getElementById('card-oxygen');
const cardAmmonia = document.getElementById('card-ammonia');
const cardNitrate = document.getElementById('card-nitrate');
const cardFish = document.getElementById('card-fish');
const cardPlant = document.getElementById('card-plant');
const cardQuality = document.getElementById('card-quality');

const sensorTemp = document.getElementById('sensor-temp');
const sensorPh = document.getElementById('sensor-ph');
const sensorOxygen = document.getElementById('sensor-oxygen');
const sensorAmmonia = document.getElementById('sensor-ammonia');
const sensorNitrate = document.getElementById('sensor-nitrate');

let waterPumpOn = false;

// Charts
let tempChart, phChart, oxygenChart, nutrientChart;
const chartData = {
    temp: [],
    ph: [],
    oxygen: [],
    ammonia: [],
    nitrate: [],
    labels: []
};

// History table
const historyTbody = document.getElementById('history-tbody');

// State
let isAuthenticated = false;
let authEmail = '';
let predictionCount = 0;

// ==========================================
// TOKEN MANAGEMENT
// ==========================================

function getToken() {
    return sessionStorage.getItem('aqua_token') || localStorage.getItem('aqua_token');
}

function setToken(token, email, remember) {
    if (remember) {
        localStorage.setItem('aqua_token', token);
        localStorage.setItem('aqua_email', email);
    } else {
        sessionStorage.setItem('aqua_token', token);
    }
}

function clearToken() {
    sessionStorage.removeItem('aqua_token');
    localStorage.removeItem('aqua_token');
    localStorage.removeItem('aqua_email');
}

function setAuthState(authenticated, email) {
    isAuthenticated = authenticated;
    authEmail = email;
    
    if (authenticated) {
        authOverlay.classList.add('hidden');
        userWelcome.classList.remove('hidden');
        userNameEl.textContent = email.split('@')[0];
        logoutBtnHeader.classList.remove('hidden');
        logoutBtnSidebar.classList.add('hidden'); // Keep sidebar logout hidden for cleaner UI
        startAutoSimulation(); // Start live monitoring
    } else {
        authOverlay.classList.remove('hidden');
        userWelcome.classList.add('hidden');
        logoutBtnHeader.classList.add('hidden');
        logoutBtnSidebar.classList.add('hidden');
        stopAutoSimulation(); // Stop live monitoring
    }
}

// ==========================================
// FETCH WITH AUTH & TIMEOUT
// ==========================================

async function authFetch(url, options = {}) {
    const token = getToken();
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };
    
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), API_TIMEOUT);
    
    try {
        const response = await fetch(url, {
            ...options,
            headers,
            signal: controller.signal
        });
        clearTimeout(timeout);
        return response;
    } catch (err) {
        clearTimeout(timeout);
        throw err;
    }
}

// ==========================================
// UI FEEDBACK
// ==========================================

function showAlert(message, severity = 'normal') {
    alertBox.textContent = message;
    alertBox.className = `alert alert-box ${severity}`;
    alertBox.classList.remove('hidden');
    
    if (severity !== 'high') {
        setTimeout(() => alertBox.classList.add('hidden'), 4000);
    }
}

function showAuthMessage(message, isError = false) {
    authMessage.textContent = message;
    authMessage.className = `auth-message ${isError ? 'error' : 'success'}`;
    authMessage.classList.remove('hidden');
    
    setTimeout(() => authMessage.classList.add('hidden'), 4000);
}

function setSpinner(show) {
    if (show) {
        spinner.classList.remove('hidden');
    } else {
        spinner.classList.add('hidden');
    }
}

// ==========================================
// AUTHENTICATION
// ==========================================

loginTab.addEventListener('click', () => {
    loginTab.classList.add('active');
    signupTab.classList.remove('active');
    loginForm.classList.remove('hidden');
    signupForm.classList.add('hidden');
    loginEmail.focus();
});

signupTab.addEventListener('click', () => {
    signupTab.classList.add('active');
    loginTab.classList.remove('active');
    signupForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
});

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.toLowerCase().trim();
    const password = document.getElementById('login-password').value;
    const remember = rememberCheckbox.checked;
    
    if (!email || !password) {
        showAuthMessage('Please complete all required fields', true);
        return;
    }
    
    if (!email.includes('@')) {
        showAuthMessage('Please enter a valid email address', true);
        return;
    }
    
    try {
        setSpinner(true);
        const res = await authFetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        setSpinner(false);
        
        if (res.status === 401) {
            showAuthMessage('Invalid email or password', true);
            return;
        }
        
        if (!res.ok) {
            const data = await res.json();
            showAuthMessage(data.error || 'Login failed', true);
            return;
        }
        
        const data = await res.json();
        setToken(data.token, email, remember);
        setAuthState(true, email);
        
        document.getElementById('login-email').value = '';
        document.getElementById('login-password').value = '';
        
        showAlert(`Welcome back, ${email.split('@')[0]}!`, 'normal');
        initializeDashboard();
    } catch (err) {
        setSpinner(false);
        if (err.name === 'AbortError') {
            showAuthMessage('Request timeout. Check your connection.', true);
        } else {
            showAuthMessage('Login failed. Please try again.', true);
        }
        console.error('Login error:', err);
    }
});

signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('signup-email').value.toLowerCase().trim();
    const password = document.getElementById('signup-password').value;
    
    if (!email || !password) {
        showAuthMessage('Please complete all fields', true);
        return;
    }
    
    if (!email.includes('@')) {
        showAuthMessage('Please enter a valid email address', true);
        return;
    }
    
    if (password.length < 6) {
        showAuthMessage('Password must be at least 6 characters', true);
        return;
    }
    
    try {
        setSpinner(true);
        const res = await authFetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        setSpinner(false);
        
        if (!res.ok) {
            const data = await res.json();
            showAuthMessage(data.error || 'Registration failed', true);
            return;
        }
        
        showAuthMessage('Account created! Please log in.', false);
        loginTab.click();
        document.getElementById('login-email').value = email;
        document.getElementById('login-password').focus();
    } catch (err) {
        setSpinner(false);
        showAuthMessage('Registration failed. Try again.', true);
        console.error('Signup error:', err);
    }
});

function handleLogout() {
    clearToken();
    setAuthState(false, '');
    predictionCount = 0;
    predResult.classList.add('hidden');
    historyTbody.innerHTML = '<tr><td colspan="5" class="text-center">No predictions yet</td></tr>';
    showAlert('You have been logged out', 'normal');
}

logoutBtnHeader.addEventListener('click', handleLogout);
logoutBtnSidebar.addEventListener('click', handleLogout);

// ==========================================
// SLIDER SYNCHRONIZATION
// ==========================================

sliderTemp.addEventListener('input', () => { inputTemp.value = sliderTemp.value; });
sliderPh.addEventListener('input', () => { inputPh.value = sliderPh.value; });
sliderOxygen.addEventListener('input', () => { inputOxygen.value = sliderOxygen.value; });
sliderAmmonia.addEventListener('input', () => { inputAmmonia.value = sliderAmmonia.value; });
sliderNitrate.addEventListener('input', () => { inputNitrate.value = sliderNitrate.value; });

inputTemp.addEventListener('input', () => { sliderTemp.value = inputTemp.value; });
inputPh.addEventListener('input', () => { sliderPh.value = inputPh.value; });
inputOxygen.addEventListener('input', () => { sliderOxygen.value = inputOxygen.value; });
inputAmmonia.addEventListener('input', () => { sliderAmmonia.value = inputAmmonia.value; });
inputNitrate.addEventListener('input', () => { sliderNitrate.value = inputNitrate.value; });

// ==========================================
// PREDICTION ENGINE
// ==========================================

predictBtn.addEventListener('click', async () => {
    if (!isAuthenticated) {
        showAlert('Please log in first', 'high');
        return;
    }
    
    try {
        setSpinner(true);
        await runPrediction();
        setSpinner(false);
        
        // Update prediction display
        const temp = parseFloat(inputTemp.value);
        const ph = parseFloat(inputPh.value);
        const oxygen = parseFloat(inputOxygen.value);
        const ammonia = parseFloat(inputAmmonia.value);
        const nitrate = parseFloat(inputNitrate.value);
        
        // This would need to be updated to get the latest result
        // For now, just show success
        showAlert('Prediction complete!', 'normal');
    } catch (err) {
        setSpinner(false);
        showAlert('Prediction failed. Try again.', 'high');
        console.error('Prediction error:', err);
    }
});

// ==========================================
// CONTROL BUTTONS
// ==========================================

criticalBtn.addEventListener('click', () => {
    if (!isAuthenticated) {
        showAlert('Please log in first', 'high');
        return;
    }
    
    // Simulate critical condition: high ammonia, low oxygen
    inputTemp.value = '30.0';
    inputPh.value = '6.0';
    inputOxygen.value = '3.0';
    inputAmmonia.value = '4.5';
    inputNitrate.value = '180';
    
    sliderTemp.value = '30.0';
    sliderPh.value = '6.0';
    sliderOxygen.value = '3.0';
    sliderAmmonia.value = '4.5';
    sliderNitrate.value = '180';
    
    showAlert('Critical condition simulated! High ammonia and low oxygen levels.', 'high');
});

resetBtn.addEventListener('click', () => {
    if (!isAuthenticated) {
        showAlert('Please log in first', 'high');
        return;
    }
    
    // Reset to normal values
    inputTemp.value = '26.0';
    inputPh.value = '7.2';
    inputOxygen.value = '7.5';
    inputAmmonia.value = '0.3';
    inputNitrate.value = '75';
    
    sliderTemp.value = '26.0';
    sliderPh.value = '7.2';
    sliderOxygen.value = '7.5';
    sliderAmmonia.value = '0.3';
    sliderNitrate.value = '75';
    
    // Clear alerts
    alerts = [];
    updateAlertDisplay();
    
    // Reset previous values for trend calculation
    previousValues = {};
    
    showAlert('System reset to normal operating conditions.', 'normal');
});

increaseAmmoniaBtn.addEventListener('click', () => {
    if (!isAuthenticated) {
        showAlert('Please log in first', 'high');
        return;
    }
    inputAmmonia.value = Math.min(5.0, parseFloat(inputAmmonia.value) + 2.0).toFixed(1);
    showAlert('Problem simulation: ammonia increased', 'high');
});

dropOxygenBtn.addEventListener('click', () => {
    if (!isAuthenticated) {
        showAlert('Please log in first', 'high');
        return;
    }
    inputOxygen.value = Math.max(1.0, parseFloat(inputOxygen.value) - 3.0).toFixed(1);
    showAlert('Problem simulation: oxygen dropped', 'high');
});

resetSystemBtn.addEventListener('click', () => {
    if (!isAuthenticated) {
        showAlert('Please log in first', 'high');
        return;
    }
    criticalBtn.click();
    resetBtn.click();
});

aerationBtn.addEventListener('click', () => {
    if (!isAuthenticated) {
        showAlert('Please log in first', 'high');
        return;
    }
    inputOxygen.value = Math.min(12, parseFloat(inputOxygen.value) + 2.0).toFixed(1);
    showAlert('Actuator: aeration increased', 'normal');
});

addNutrientsBtn.addEventListener('click', () => {
    if (!isAuthenticated) {
        showAlert('Please log in first', 'high');
        return;
    }
    inputNitrate.value = Math.min(200, parseFloat(inputNitrate.value) + 20).toFixed(0);
    showAlert('Actuator: nutrients added', 'normal');
});

waterPumpBtn.addEventListener('click', () => {
    if (!isAuthenticated) {
        showAlert('Please log in first', 'high');
        return;
    }
    waterPumpOn = !waterPumpOn;
    waterPumpBtn.textContent = waterPumpOn ? 'Water Pump OFF' : 'Water Pump ON';
    showAlert(`Water pump turned ${waterPumpOn ? 'ON' : 'OFF'}`, 'normal');
});

exportCsvBtn.addEventListener('click', () => {
    if (!isAuthenticated) {
        showAlert('Please log in first', 'high');
        return;
    }
    if (loggedReadings.length === 0) {
        showAlert('No data to export', 'high');
        return;
    }

    const csvRows = ['Timestamp,Temperature,PH,Oxygen,Ammonia,Nitrate,Suggestion'];
    loggedReadings.forEach(row => {
        csvRows.push(`${row.timestamp},${row.temperature},${row.ph},${row.oxygen},${row.ammonia},${row.nitrate},"${row.suggestion || ''}"`);
    });

    const csvData = csvRows.join('\n');
    const blob = new Blob([csvData], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aquaponics-log-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showAlert('CSV export complete', 'normal');
});


// ==========================================
// DASHBOARD CARDS
// ==========================================

function updateDashboardCards(temp, ph, oxygen, ammonia, nitrate, prediction) {
    // Update values
    cardTemp.textContent = temp.toFixed(1) + '°C';
    cardPh.textContent = ph.toFixed(1);
    cardOxygen.textContent = oxygen.toFixed(1) + ' mg/L';
    cardAmmonia.textContent = ammonia.toFixed(1) + ' ppm';
    cardNitrate.textContent = nitrate.toFixed(0) + ' ppm';
    cardFish.textContent = prediction.fish_health;
    cardPlant.textContent = prediction.plant_growth;
    cardQuality.textContent = prediction.water_quality;

    // Update trends and colors
    updateCardStatus('temp', temp, 18, 32, '°C');
    updateCardStatus('ph', ph, 6.5, 8.0, '');
    updateCardStatus('oxygen', oxygen, 4, null, ' mg/L'); // Only min threshold
    updateCardStatus('ammonia', ammonia, null, 2, ' ppm'); // Only max threshold
    updateCardStatus('nitrate', nitrate, 30, 150, ' ppm');

    // Update AI prediction cards
    updatePredictionCard(cardFish, prediction.fish_health, 'fish');
    updatePredictionCard(cardPlant, prediction.plant_growth, 'plant');
    updatePredictionCard(cardQuality, prediction.water_quality, 'quality');
}

function updateCardStatus(sensor, value, minThreshold, maxThreshold, unit) {
    const cardValueEl = document.getElementById(`card-${sensor}`);
    const statusEl = document.getElementById(`card-${sensor}-status`);
    const card = cardValueEl.closest('.card');
    
    let status = '';
    let color = 'green';
    let trend = '';

    // Determine status based on thresholds
    if (minThreshold !== null && value < minThreshold) {
        status = 'Low';
        color = 'red';
    } else if (maxThreshold !== null && value > maxThreshold) {
        status = 'High';
        color = 'red';
    } else if ((minThreshold !== null && value < minThreshold + (maxThreshold - minThreshold) * 0.1) || 
               (maxThreshold !== null && value > maxThreshold - (maxThreshold - minThreshold) * 0.1)) {
        status = 'Warning';
        color = 'yellow';
    } else {
        status = 'Normal';
        color = 'green';
    }

    // Calculate trend
    if (previousValues[sensor] !== undefined) {
        if (value > previousValues[sensor]) {
            trend = ' ↑';
        } else if (value < previousValues[sensor]) {
            trend = ' ↓';
        } else {
            trend = ' →';
        }
    }
    previousValues[sensor] = value;

    // Update status text
    statusEl.textContent = status + trend;
    
    // Update card color
    card.className = `card card-${color}`;
    
    // Trigger alerts for critical conditions
    if (color === 'red') {
        triggerAlert(`⚠️ ${sensor.charAt(0).toUpperCase() + sensor.slice(1)} ${status.toLowerCase()}: ${value.toFixed(1)}${unit}`);
    }
}

function updatePredictionCard(cardEl, value, type) {
    const statusEl = document.getElementById(`card-${type}-status`);
    const card = cardEl.closest('.card');
    
    let color = 'green';
    let status = 'Normal';
    
    if (value === 'Poor' || value === 'Critical' || value === 'Risk') {
        color = 'red';
        status = 'Critical';
    } else if (value === 'Moderate' || value === 'Low') {
        color = 'yellow';
        status = 'Warning';
    }
    
    statusEl.textContent = status;
    card.className = `card card-${color}`;
    
    if (color === 'red') {
        triggerAlert(`🚨 ${type.charAt(0).toUpperCase() + type.slice(1)}: ${value}`);
    }
}

// ==========================================
// DATA LOGGING & SENSOR STATUS
// ==========================================

let loggedReadings = [];

function addToLog(reading) {
    loggedReadings.unshift(reading);
    if (loggedReadings.length > 100) loggedReadings.pop();
    updateLogTable();
}

function updateLogTable() {
    const logTbody = document.getElementById('log-tbody');
    if (!logTbody) return;

    if (loggedReadings.length === 0) {
        logTbody.innerHTML = '<tr><td colspan="7" class="text-center">No log entries yet</td></tr>';
        return;
    }

    logTbody.innerHTML = loggedReadings.map(entry => `
        <tr>
            <td>${entry.timestamp}</td>
            <td>${entry.temperature.toFixed(1)}</td>
            <td>${entry.ph.toFixed(1)}</td>
            <td>${entry.oxygen.toFixed(1)}</td>
            <td>${entry.ammonia.toFixed(2)}</td>
            <td>${entry.nitrate.toFixed(0)}</td>
            <td>${entry.suggestion || '--'}</td>
        </tr>
    `).join('');
}

function setSensorStatus(key, active) {
    const element = {
        temp: sensorTemp,
        ph: sensorPh,
        oxygen: sensorOxygen,
        ammonia: sensorAmmonia,
        nitrate: sensorNitrate
    }[key];

    if (!element) return;

    element.textContent = active ? 'Active' : 'Faulty';
    element.style.color = active ? 'lime' : 'orangered';
}

function updateSensorStatus(temp, ph, oxygen, ammonia, nitrate) {
    setSensorStatus('temp', true);
    setSensorStatus('ph', true);
    setSensorStatus('oxygen', oxygen >= 2.0);
    setSensorStatus('ammonia', ammonia < 5.0);
    setSensorStatus('nitrate', nitrate < 200);
}

// ==========================================
// ALERT SYSTEM
// ==========================================

let alerts = [];
const MAX_ALERTS = 10;

function showAlertNotification(message) {
    const alertBox = document.getElementById('alert-box');
    alertBox.textContent = message;
    alertBox.className = 'alert alert-box high';
    alertBox.classList.remove('hidden');
    
    setTimeout(() => {
        alertBox.classList.add('hidden');
    }, 5000);
}

function updateAlertDisplay() {
    const alertsSection = document.getElementById('alerts-section');
    if (!alertsSection) return;
    
    const alertsList = alertsSection.querySelector('.alerts-list');
    if (!alertsList) return;

    if (alerts.length === 0) {
        alertsList.innerHTML = '<p class="no-alerts">No active alerts. System operating normally.</p>';
        return;
    }
    
    alertsList.innerHTML = alerts.map(alert => `
        <div class="alert-item ${alert.read ? 'read' : 'unread'}">
            <div class="alert-time">${alert.timestamp}</div>
            <div class="alert-message">${alert.message}</div>
        </div>
    `).join('');
}

function addToHistory(result) {
    const time = new Date(result.timestamp).toLocaleTimeString();
    const row = document.createElement('tr');
    row.innerHTML = `
        <td>${time}</td>
        <td>${result.water_quality}</td>
        <td>${result.fish_health}</td>
        <td>${result.plant_growth}</td>
        <td>${(result.confidence * 100).toFixed(0)}%</td>
    `;
    
    // Remove "no predictions yet" message if present
    if (historyTbody.children.length === 1 && historyTbody.children[0].children.length === 1) {
        historyTbody.innerHTML = '';
    }
    
    historyTbody.insertBefore(row, historyTbody.firstChild);
    
    // Keep only last 20
    while (historyTbody.children.length > 20) {
        historyTbody.removeChild(historyTbody.lastChild);
    }
}

// ==========================================
// CHARTS
// ==========================================

function updateChart(temp, ph, oxygen, ammonia, nitrate) {
    chartData.temp.push(temp);
    chartData.ph.push(ph);
    chartData.oxygen.push(oxygen);
    chartData.ammonia.push(ammonia);
    chartData.nitrate.push(nitrate);
    chartData.labels.push(new Date().toLocaleTimeString());
    
    // Keep only last N data points (configurable)
    const retained = settings.chartHistory || 20;
    while (chartData.labels.length > retained) {
        chartData.temp.shift();
        chartData.ph.shift();
        chartData.oxygen.shift();
        chartData.ammonia.shift();
        chartData.nitrate.shift();
        chartData.labels.shift();
    }
    
    if (tempChart) {
        tempChart.data.labels = chartData.labels;
        tempChart.data.datasets[0].data = chartData.temp;
        tempChart.update('none');
    }
    
    if (phChart) {
        phChart.data.labels = chartData.labels;
        phChart.data.datasets[0].data = chartData.ph;
        phChart.update('none');
    }
    
    if (oxygenChart) {
        oxygenChart.data.labels = chartData.labels;
        oxygenChart.data.datasets[0].data = chartData.oxygen;
        oxygenChart.update('none');
    }
    
    if (nutrientChart) {
        nutrientChart.data.labels = chartData.labels;
        nutrientChart.data.datasets[0].data = chartData.ammonia;
        nutrientChart.data.datasets[1].data = chartData.nitrate;
        nutrientChart.update('none');
    }
}

function initializeCharts() {
    const tempCtx = document.getElementById('tempChart');
    if (!tempCtx) {
        console.error('Chart canvas elements not found');
        return;
    }
    
    tempChart = new Chart(tempCtx.getContext('2d'), {
        type: 'line',
        data: {
            labels: chartData.labels,
            datasets: [{
                label: 'Temperature (°C)',
                data: chartData.temp,
                borderColor: '#ff6b6b',
                backgroundColor: 'rgba(255, 107, 107, 0.1)',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { min: 15, max: 35, ticks: { color: '#888' } }
            }
        }
    });
    
    const phCtx = document.getElementById('phChart');
    phChart = new Chart(phCtx.getContext('2d'), {
        type: 'line',
        data: {
            labels: chartData.labels,
            datasets: [{
                label: 'pH Level',
                data: chartData.ph,
                borderColor: '#4ecdc4',
                backgroundColor: 'rgba(78, 205, 196, 0.1)',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { min: 5, max: 8.5, ticks: { color: '#888' } }
            }
        }
    });
    
    const oxygenCtx = document.getElementById('oxygenChart');
    oxygenChart = new Chart(oxygenCtx.getContext('2d'), {
        type: 'line',
        data: {
            labels: chartData.labels,
            datasets: [{
                label: 'Dissolved O₂ (mg/L)',
                data: chartData.oxygen,
                borderColor: '#45b7d1',
                backgroundColor: 'rgba(69, 183, 209, 0.1)',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { min: 2, max: 12, ticks: { color: '#888' } }
            }
        }
    });
    
    const nutrientCtx = document.getElementById('nutrientChart');
    nutrientChart = new Chart(nutrientCtx.getContext('2d'), {
        type: 'line',
        data: {
            labels: chartData.labels,
            datasets: [
                {
                    label: 'Ammonia (ppm)',
                    data: chartData.ammonia,
                    borderColor: '#f0932b',
                    backgroundColor: 'rgba(240, 147, 43, 0.1)',
                    tension: 0.4
                },
                {
                    label: 'Nitrate (ppm)',
                    data: chartData.nitrate,
                    borderColor: '#27ae60',
                    backgroundColor: 'rgba(39, 174, 96, 0.1)',
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: true } },
            scales: {
                y: { ticks: { color: '#888' } }
            }
        }
    });
}

// ==========================================
// FILE UPLOAD
// ==========================================

fileUpload.addEventListener('change', (e) => {
    const filename = e.target.files[0]?.name || '';
    fileNameDisplay.textContent = filename ? `Selected: ${filename}` : '';
});

uploadBtn.addEventListener('click', async () => {
    if (!isAuthenticated) {
        showAlert('Please log in first', 'high');
        return;
    }
    
    const file = fileUpload.files[0];
    if (!file) {
        showAlert('Please select a CSV file', 'high');
        return;
    }
    
    if (!file.name.endsWith('.csv')) {
        showAlert('File must be CSV format', 'high');
        return;
    }
    
    try {
        setSpinner(true);
        const formData = new FormData();
        formData.append('file', file);
        
        const token = getToken();
        const headers = {};
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), API_TIMEOUT);
        
        const res = await fetch(`${API_BASE}/upload`, {
            method: 'POST',
            headers,
            body: formData,
            signal: controller.signal
        });
        clearTimeout(timeout);
        setSpinner(false);
        
        if (res.status === 401) {
            handleLogout();
            showAlert('Session expired', 'high');
            return;
        }
        
        if (!res.ok) {
            const data = await res.json();
            showAlert(data.error || 'Upload failed', 'high');
            return;
        }
        
        const data = await res.json();
        showAlert(`Processed ${data.count} records`, 'normal');
        
        // Add results to history
        data.results.forEach(result => {
            addToHistory(result);
            predictionCount++;
        });
        
        fileUpload.value = '';
        fileNameDisplay.textContent = '';
    } catch (err) {
        setSpinner(false);
        if (err.name === 'AbortError') {
            showAlert('Request timeout', 'high');
        } else {
            showAlert('Upload failed', 'high');
        }
        console.error('Upload error:', err);
    }
});

// ==========================================
// NAVIGATION
// ==========================================

navItems.forEach(item => {
    item.addEventListener('click', (e) => {
        if (item.classList.contains('nav-item')) {
            e.preventDefault();
            const section = item.getAttribute('data-section');
            
            navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            
            contentSections.forEach(sec => sec.classList.add('hidden'));
            const targetSection = document.getElementById(`${section}-section`);
            if (targetSection) {
                targetSection.classList.remove('hidden');
            }
        }
    });
});

// ==========================================
// HYBRID AI RULE ENGINE
// ==========================================

function getSystemSuggestion(temp, ph, oxygen, ammonia, nitrate, result) {
    if (ammonia > 3) return 'Reduce ammonia by water exchange immediately';
    if (oxygen < 4) return 'Increase aeration immediately';
    if (ph < 6.8 || ph > 7.8) return 'Adjust pH with buffer solution';
    if (nitrate > 160) return 'Perform partial drain and add plants';
    if (result && result.water_quality === 'Poor') return 'Conduct health check and maintenance';
    return 'Maintain current settings and monitor for 2 minutes';
}

function applyHybridRules(temp, ph, oxygen, ammonia, nitrate, mlResult) {
    const ruleResult = { ...mlResult };
    let ruleOverride = false;
    let ruleText = null;

    if (ammonia > 3) {
        ruleOverride = true;
        ruleText = 'High ammonia override: Critical, alert staff and do water change';
        ruleResult.water_quality = 'Critical';
        ruleResult.fish_health = 'Critical';
        ruleResult.plant_growth = 'Poor';
        ruleResult.confidence = 0.92;
    }

    if (oxygen < 4) {
        ruleOverride = true;
        ruleText = ruleText ? `${ruleText}; Low oxygen override: increase aeration` : 'Low oxygen override: increase aeration';
        ruleResult.water_quality = 'Critical';
        ruleResult.fish_health = 'Risk';
        ruleResult.plant_growth = 'Low';
        ruleResult.confidence = Math.min(ruleResult.confidence + 0.04, 0.99);
    }

    return { ruleResult, ruleOverride, ruleText };
}

// ==========================================
// AUTO PREDICTION
// ==========================================

async function runPrediction() {
    if (!isAuthenticated) return;
    
    const temp = parseFloat(inputTemp.value);
    const ph = parseFloat(inputPh.value);
    const oxygen = parseFloat(inputOxygen.value);
    const ammonia = parseFloat(inputAmmonia.value);
    const nitrate = parseFloat(inputNitrate.value);
    
    if (isNaN(temp) || isNaN(ph) || isNaN(oxygen) || isNaN(ammonia) || isNaN(nitrate)) {
        return; // Skip if invalid values
    }
    
    try {
        const res = await authFetch(`${API_BASE}/predict`, {
            method: 'POST',
            body: JSON.stringify({
                temperature: temp,
                ph: ph,
                oxygen: oxygen,
                ammonia: ammonia,
                nitrate: nitrate
            })
        });
        
        if (res.status === 401) {
            handleLogout();
            return;
        }
        
        if (!res.ok) {
            console.warn('Prediction failed:', res.status);
            return;
        }
        
        const data = await res.json();
        const result = data.results[0];

        const hybrid = applyHybridRules(temp, ph, oxygen, ammonia, nitrate, result);
        const usedResult = hybrid.ruleOverride ? hybrid.ruleResult : result;
        const suggestion = hybrid.ruleText || getSystemSuggestion(temp, ph, oxygen, ammonia, nitrate, usedResult);
        
        // Update prediction display
        predQuality.textContent = usedResult.water_quality;
        predFish.textContent = usedResult.fish_health;
        predPlant.textContent = usedResult.plant_growth;
        predConfidence.textContent = (usedResult.confidence * 100).toFixed(1) + '%';
        predRecommendation.textContent = usedResult.recommendation || 'No action required';
        predSuggestion.textContent = suggestion;
        predResult.classList.remove('hidden');

        // Update sensor status and dashboard cards
        updateSensorStatus(temp, ph, oxygen, ammonia, nitrate);
        updateDashboardCards(temp, ph, oxygen, ammonia, nitrate, usedResult);

        // Add to history and log
        addToHistory({ ...usedResult, timestamp: new Date().toISOString(), confidence: usedResult.confidence });
        addToLog({
            timestamp: new Date().toLocaleTimeString(),
            temperature: temp,
            ph,
            oxygen,
            ammonia,
            nitrate,
            suggestion
        });

        // Update chart and analytics
        updateChart(temp, ph, oxygen, ammonia, nitrate);

        // Metrics updates
        incrementPredictions();
        updateSystemHealth();
        updateAnalyticsCharts();

        // Smart alerts
        if (ammonia > 3) triggerAlert('🔴 CRITICAL: Ammonia spike; immediate action required');
        if (oxygen < 4) triggerAlert('⚠️ WARNING: Dissolved oxygen low; increase aeration');
        if (ph < 6.8 || ph > 7.8) triggerAlert('⚠️ WARNING: pH outside safe range');
        
    } catch (err) {
        if (err.name !== 'AbortError') {
            console.warn('Auto prediction error:', err);
        }
    }
}

function simulateAquaponics() {
    // Generate realistic aquaponics sensor values with some variation
    const baseTemp = 24 + Math.sin(Date.now() / 10000) * 2; // Daily temperature cycle
    const temp = Math.max(18, Math.min(35, baseTemp + (Math.random() - 0.5) * 2));
    
    const ph = 7.0 + (Math.random() - 0.5) * 0.4; // pH around 7.0
    const oxygen = 6 + Math.random() * 3; // 6-9 mg/L
    const ammonia = Math.max(0, 0.5 + (Math.random() - 0.5) * 0.4); // Around 0.5 ppm
    const nitrate = 60 + Math.random() * 60; // 60-120 ppm
    
    inputTemp.value = temp.toFixed(1);
    inputPh.value = ph.toFixed(1);
    inputOxygen.value = oxygen.toFixed(1);
    inputAmmonia.value = ammonia.toFixed(1);
    inputNitrate.value = nitrate.toFixed(0);
    
    sliderTemp.value = temp.toFixed(1);
    sliderPh.value = ph.toFixed(1);
    sliderOxygen.value = oxygen.toFixed(1);
    sliderAmmonia.value = ammonia.toFixed(1);
    sliderNitrate.value = nitrate.toFixed(0);
}

// Auto-simulate every 2 seconds when authenticated and auto-predict
let autoSimulationInterval;
let previousValues = {};

function startAutoSimulation() {
    if (autoSimulationInterval) clearInterval(autoSimulationInterval);
    autoSimulationInterval = setInterval(async () => {
        if (isAuthenticated) {
            simulateAquaponics();
            await runPrediction(); // Auto-run prediction after simulation
        }
    }, 2000); // Every 2 seconds
}

function stopAutoSimulation() {
    if (autoSimulationInterval) {
        clearInterval(autoSimulationInterval);
        autoSimulationInterval = null;
    }
}

// ==========================================
// INITIALIZATION
// ==========================================

async function initializeDashboard() {
    initializeCharts();
    simulateAquaponics();
    // Don't start auto simulation here, it's started in setAuthState
}

// ==========================================
// SYSTEM HEALTH & ANALYTICS
// ==========================================

let systemStartTime = Date.now();
let totalPredictions = 0;
let alertCount = 0;
let accuracySum = 0;
let maintenanceCount = 0;

// Health metrics elements
const uptimeEl = document.getElementById('uptime-value');
const predictionsEl = document.getElementById('predictions-value');
const accuracyEl = document.getElementById('accuracy-value');
const alertsEl = document.getElementById('alerts-value');
const maintenanceEl = document.getElementById('maintenance-value');
const savingsEl = document.getElementById('savings-value');

function updateSystemHealth() {
    if (!isAuthenticated) return;

    // Calculate uptime
    const uptime = Date.now() - systemStartTime;
    const hours = Math.floor(uptime / (1000 * 60 * 60));
    const minutes = Math.floor((uptime % (1000 * 60 * 60)) / (1000 * 60));
    uptimeEl.textContent = `${hours}h ${minutes}m`;

    // Update predictions count
    predictionsEl.textContent = totalPredictions.toLocaleString();

    // Calculate average accuracy (simulated)
    const avgAccuracy = totalPredictions > 0 ? (accuracySum / totalPredictions) * 100 : 95;
    accuracyEl.textContent = `${avgAccuracy.toFixed(1)}%`;

    // Update alerts count
    alertsEl.textContent = alertCount.toString();

    // Update maintenance count (simulated based on time)
    maintenanceEl.textContent = maintenanceCount.toString();

    // Calculate cost savings (simulated)
    const savings = totalPredictions * 2.5; // $2.50 saved per prediction
    savingsEl.textContent = `$${savings.toFixed(0)}`;
}

function incrementPredictions() {
    totalPredictions++;
    // Simulate accuracy (95-99%)
    accuracySum += 0.95 + Math.random() * 0.04;
}

// ==========================================
// SETTINGS MANAGEMENT
// ==========================================

// Settings elements
const themeSelect = document.getElementById('theme-select');
const soundToggle = document.getElementById('sound-alerts');
const emailToggle = document.getElementById('email-alerts');
const notificationsToggle = document.getElementById('push-alerts');
const updateIntervalSelect = document.getElementById('update-interval');
const chartHistorySelect = document.getElementById('chart-history');
const exportBtn = document.getElementById('export-btn');
const clearHistoryBtn = document.getElementById('clear-history-btn');
const resetSettingsBtn = document.getElementById('reset-settings-btn');

// Settings state
let settings = {
    theme: 'dark',
    soundEnabled: true,
    notificationsEnabled: true,
    emailAlertsEnabled: false,
    updateInterval: 2000,
    chartHistory: 20,
    autoSimulation: true
};

function loadSettings() {
    const saved = localStorage.getItem('aqua_settings');
    if (saved) {
        settings = { ...settings, ...JSON.parse(saved) };
    }
    applySettings();
}

function saveSettings() {
    localStorage.setItem('aqua_settings', JSON.stringify(settings));
}

function applySettings() {
    // Apply theme
    document.documentElement.setAttribute('data-theme', settings.theme);

    // Apply auto update interval
    if (autoSimulationInterval) {
        clearInterval(autoSimulationInterval);
    }
    if (settings.autoSimulation) {
        autoSimulationInterval = setInterval(async () => {
            if (isAuthenticated) {
                simulateAquaponics();
                await runPrediction();
            }
        }, settings.updateInterval);
    }

    // Update UI elements
    themeSelect.value = settings.theme;
    soundToggle.checked = settings.soundEnabled;
    emailToggle.checked = settings.emailAlertsEnabled;
    notificationsToggle.checked = settings.notificationsEnabled;
    updateIntervalSelect.value = settings.updateInterval;
    chartHistorySelect.value = settings.chartHistory;
}


// Settings event listeners
themeSelect.addEventListener('change', (e) => {
    settings.theme = e.target.value;
    saveSettings();
    applySettings();
    showAlert(`Theme changed to ${settings.theme}`, 'normal');
});

soundToggle.addEventListener('change', (e) => {
    settings.soundEnabled = e.target.checked;
    saveSettings();
    showAlert(`Sound ${settings.soundEnabled ? 'enabled' : 'disabled'}`, 'normal');
});

notificationsToggle.addEventListener('change', (e) => {
    settings.notificationsEnabled = e.target.checked;
    saveSettings();
    showAlert(`Notifications ${settings.notificationsEnabled ? 'enabled' : 'disabled'}`, 'normal');
});

updateIntervalSelect.addEventListener('change', (e) => {
    settings.updateInterval = parseInt(e.target.value);
    saveSettings();
    applySettings();
    showAlert(`Update interval set to ${settings.updateInterval / 1000}s`, 'normal');
});

chartHistorySelect.addEventListener('change', (e) => {
    settings.chartHistory = parseInt(e.target.value);
    saveSettings();
    showAlert(`Chart history set to ${settings.chartHistory} data points`, 'normal');
});

// ==========================================
// EXPORT FUNCTIONALITY
// ==========================================

exportBtn.addEventListener('click', () => {
    if (!isAuthenticated) {
        showAlert('Please log in first', 'high');
        return;
    }

    try {
        // Collect current data
        const exportData = {
            timestamp: new Date().toISOString(),
            system_health: {
                uptime: uptimeEl.textContent,
                total_predictions: totalPredictions,
                average_accuracy: accuracyEl.textContent,
                total_alerts: alertCount,
                maintenance_events: maintenanceCount,
                cost_savings: savingsEl.textContent
            },
            current_readings: {
                temperature: parseFloat(inputTemp.value),
                ph: parseFloat(inputPh.value),
                oxygen: parseFloat(inputOxygen.value),
                ammonia: parseFloat(inputAmmonia.value),
                nitrate: parseFloat(inputNitrate.value)
            },
            latest_prediction: {
                water_quality: predQuality.textContent,
                fish_health: predFish.textContent,
                plant_growth: predPlant.textContent,
                confidence: predConfidence.textContent,
                recommendation: predRecommendation.textContent
            },
            recent_alerts: alerts.slice(0, 10), // Last 10 alerts
            chart_data: chartData // Recent sensor data
        };

        // Create and download JSON file
        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `aquaponics-report-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        showAlert('System report exported successfully!', 'normal');
    } catch (err) {
        showAlert('Export failed. Please try again.', 'high');
        console.error('Export error:', err);
    }
});

// ==========================================
// MAINTENANCE FUNCTIONS
// ==========================================

clearHistoryBtn.addEventListener('click', () => {
    if (!isAuthenticated) {
        showAlert('Please log in first', 'high');
        return;
    }

    if (confirm('Are you sure you want to clear all prediction history? This cannot be undone.')) {
        historyTbody.innerHTML = '<tr><td colspan="5" class="text-center">No predictions yet</td></tr>';
        totalPredictions = 0;
        accuracySum = 0;
        alertCount = 0;
        maintenanceCount++;
        updateSystemHealth();
        showAlert('Prediction history cleared', 'normal');
    }
});

resetSettingsBtn.addEventListener('click', () => {
    if (!isAuthenticated) {
        showAlert('Please log in first', 'high');
        return;
    }

    if (confirm('Reset all settings to default values?')) {
        settings = {
            theme: 'dark',
            soundEnabled: true,
            notificationsEnabled: true,
            updateInterval: 2000,
            autoSimulation: true
        };
        saveSettings();
        applySettings();
        showAlert('Settings reset to defaults', 'normal');
    }
});

// ==========================================
// ANALYTICS CHARTS
// ==========================================

let trend50Chart, ammoniaFishChart, forecastChart;

function initializeAnalyticsCharts() {
    const trendCtx = document.getElementById('trend50Chart');
    if (trendCtx) {
        trend50Chart = new Chart(trendCtx.getContext('2d'), {
            type: 'line',
            data: {
                labels: chartData.labels,
                datasets: [
                    { label: 'Temp', borderColor: '#ff6b6b', data: chartData.temp, fill: false },
                    { label: 'pH', borderColor: '#4ecdc4', data: chartData.ph, fill: false },
                    { label: 'Oxygen', borderColor: '#45b7d1', data: chartData.oxygen, fill: false },
                    { label: 'Ammonia', borderColor: '#f0932b', data: chartData.ammonia, fill: false },
                    { label: 'Nitrate', borderColor: '#27ae60', data: chartData.nitrate, fill: false }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }

    const ammoniaFishCtx = document.getElementById('ammoniaFishChart');
    if (ammoniaFishCtx) {
        ammoniaFishChart = new Chart(ammoniaFishCtx.getContext('2d'), {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'Ammonia vs Fish Health',
                    data: [],
                    backgroundColor: 'rgba(255, 99, 132, 0.6)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { title: { display: true, text: 'Ammonia (ppm)' } },
                    y: { title: { display: true, text: 'Fish Health Score (0-5)' }, min: 0, max: 5 }
                }
            }
        });
    }

    const forecastCtx = document.getElementById('forecastChart');
    if (forecastCtx) {
        forecastChart = new Chart(forecastCtx.getContext('2d'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Ammonia Forecast',
                    data: [],
                    borderColor: '#ffb142',
                    fill: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { min: 0 }
                }
            }
        });
    }
}

function updateAnalyticsCharts() {
    if (trend50Chart) {
        trend50Chart.data.labels = chartData.labels;
        trend50Chart.data.datasets[0].data = chartData.temp;
        trend50Chart.data.datasets[1].data = chartData.ph;
        trend50Chart.data.datasets[2].data = chartData.oxygen;
        trend50Chart.data.datasets[3].data = chartData.ammonia;
        trend50Chart.data.datasets[4].data = chartData.nitrate;
        trend50Chart.update('none');
    }

    if (ammoniaFishChart) {
        const points = chartData.ammonia.map((value, i) => ({ x: value, y: Math.max(0, 5 - value / 1.5) }));
        ammoniaFishChart.data.datasets[0].data = points;
        ammoniaFishChart.update('none');
    }

    if (forecastChart && chartData.ammonia.length > 0) {
        const latest = chartData.ammonia[chartData.ammonia.length - 1];
        const forecast = [latest, latest + 0.2, latest + 0.35, latest + 0.3, latest + 0.2];
        const labels = ['+0', '+1', '+2', '+3', '+4'];
        forecastChart.data.labels = labels;
        forecastChart.data.datasets[0].data = forecast;
        forecastChart.update('none');
    }
}

// ==========================================
// ENHANCED ALERT SYSTEM
// ==========================================

function triggerAlert(message) {
    const now = new Date();
    const alert = {
        id: Date.now(),
        message: message,
        timestamp: now.toLocaleTimeString(),
        read: false
    };

    alerts.unshift(alert);
    if (alerts.length > MAX_ALERTS) {
        alerts.pop();
    }

    alertCount++;
    updateAlertDisplay();
    updateSystemHealth();

    // Play sound if enabled
    if (settings.soundEnabled) {
        playAlertSound();
    }

    // Show notification if enabled
    if (settings.notificationsEnabled) {
        showAlertNotification(message);
    }
}

function playAlertSound() {
    // Create a simple beep sound
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
        oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);

        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.2);
    } catch (err) {
        console.warn('Audio playback failed:', err);
    }
}

// ==========================================
// ENHANCED PREDICTION FUNCTION
// ==========================================

async function runPrediction() {
    if (!isAuthenticated) return;

    const temp = parseFloat(inputTemp.value);
    const ph = parseFloat(inputPh.value);
    const oxygen = parseFloat(inputOxygen.value);
    const ammonia = parseFloat(inputAmmonia.value);
    const nitrate = parseFloat(inputNitrate.value);

    if (isNaN(temp) || isNaN(ph) || isNaN(oxygen) || isNaN(ammonia) || isNaN(nitrate)) {
        return; // Skip if invalid values
    }

    try {
        const res = await authFetch(`${API_BASE}/predict`, {
            method: 'POST',
            body: JSON.stringify({
                temperature: temp,
                ph: ph,
                oxygen: oxygen,
                ammonia: ammonia,
                nitrate: nitrate
            })
        });

        if (res.status === 401) {
            handleLogout();
            return;
        }

        if (!res.ok) {
            console.warn('Prediction failed:', res.status);
            return;
        }

        const data = await res.json();
        const result = data.results[0];

        // Update prediction display
        predQuality.textContent = result.water_quality;
        predFish.textContent = result.fish_health;
        predPlant.textContent = result.plant_growth;
        predConfidence.textContent = (result.confidence * 100).toFixed(1) + '%';
        predRecommendation.textContent = result.recommendation;
        predResult.classList.remove('hidden');

        // Update dashboard cards
        updateDashboardCards(temp, ph, oxygen, ammonia, nitrate, result);

        // Add to history
        addToHistory(result);

        // Update chart
        updateChart(temp, ph, oxygen, ammonia, nitrate);

        // Update health metrics
        incrementPredictions();
        updateSystemHealth();

        // Update analytics charts
        updateAnalyticsCharts();

    } catch (err) {
        if (err.name !== 'AbortError') {
            console.warn('Auto prediction error:', err);
        }
    }
}

// ==========================================
// ENHANCED INITIALIZATION
// ==========================================

async function initializeDashboard() {
    initializeCharts();
    initializeAnalyticsCharts();
    loadSettings();
    simulateAquaponics();
    updateSystemHealth();
    // Don't start auto simulation here, it's started in setAuthState
}

document.addEventListener('DOMContentLoaded', () => {
    // Check for existing session
    const savedToken = getToken();
    const savedEmail = localStorage.getItem('aqua_email');

    if (savedToken && savedEmail) {
        setAuthState(true, savedEmail);
        initializeDashboard();
    } else {
        setAuthState(false, '');
        initializeCharts(); // Initialize charts even when not logged in
        initializeAnalyticsCharts(); // Initialize analytics charts
        loginEmail.focus();
    }
});
