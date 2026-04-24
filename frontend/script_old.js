// ==========================================
// Configuration & DOM Elements
// ==========================================

const API_BASE = 'http://127.0.0.1:5000';
const API_TIMEOUT = 15000; // 15 seconds

// Dashboard elements
const totalPredEl = document.getElementById('total-predictions');
const accuracyEl = document.getElementById('model-accuracy');
const lastPredEl = document.getElementById('last-prediction');
const resultEl = document.getElementById('pred-result');
const confidenceEl = document.getElementById('pred-confidence');
const rulEl = document.getElementById('pred-rul');
const alertBox = document.getElementById('alert-box');
const spinner = document.getElementById('spinner');
const historyTable = document.getElementById('history-table');

// Auth elements
const authOverlay = document.getElementById('auth-overlay');
const loginTab = document.getElementById('login-tab');
const signupTab = document.getElementById('signup-tab');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const authMessage = document.getElementById('auth-message');
const userWelcome = document.getElementById('user-welcome');
const userNameEl = document.getElementById('user-name');
const logoutBtn = document.getElementById('logout-btn');
const logoutBtnSidebar = document.getElementById('logout-btn-sidebar');
const avatarInitial = document.getElementById('avatar-initial');

// Form elements
const loginEmail = document.getElementById('login-email');
const rememberCheckbox = document.getElementById('remember-checkbox');
const csvFile = document.getElementById('csv-file');
const fileNameDisplay = document.getElementById('file-name');

// State
let isAuthenticated = false;
let authEmail = '';
let totalPredictions = 0;

// ==========================================
// Authentication Functions
// ==========================================

function getToken() {
    return sessionStorage.getItem('pm_token') || localStorage.getItem('pm_token');
}

function setToken(token, email, remember) {
    if (remember) {
        localStorage.setItem('pm_token', token);
        localStorage.setItem('pm_email', email);
    } else {
        sessionStorage.setItem('pm_token', token);
        sessionStorage.setItem('pm_email', email);
    }
}

function clearToken() {
    localStorage.removeItem('pm_token');
    localStorage.removeItem('pm_email');
    sessionStorage.removeItem('pm_token');
    sessionStorage.removeItem('pm_email');
}

function setAuthState(isAuth, email = '') {
    isAuthenticated = isAuth;
    authEmail = email;

    if (isAuth) {
        authOverlay.classList.add('hidden');
        userWelcome.classList.remove('hidden');
        logoutBtn.classList.remove('hidden');
        logoutBtnSidebar.classList.remove('hidden');
        userNameEl.textContent = email.split('@')[0];
        avatarInitial.textContent = email[0].toUpperCase();
        console.log('User authenticated:', email);
    } else {
        authOverlay.classList.remove('hidden');
        userWelcome.classList.add('hidden');
        logoutBtn.classList.add('hidden');
        logoutBtnSidebar.classList.add('hidden');
        console.log('User logged out');
    }
}

function showAuthMessage(message, isError = true) {
    authMessage.textContent = message;
    authMessage.style.color = isError ? '#ffb3ba' : '#4bff9d';
    if (!isError && message) {
        setTimeout(() => {
            authMessage.textContent = '';
        }, 4000);
    }
}

function requireAuth(callback) {
    if (!isAuthenticated) {
        showAuthMessage('Please login to continue.', true);
        loginEmail.focus();
        return;
    }
    callback();
}

// ==========================================
// Enhanced fetch with timeout
// ==========================================

function authFetch(url, options = {}) {
    const token = getToken();
    const headers = options.headers || {};
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    headers['Content-Type'] = 'application/json';
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT);
    
    return fetch(url, { ...options, headers, signal: controller.signal })
        .finally(() => clearTimeout(timeoutId));
}

// ==========================================
// Auth Tab Switching
// ==========================================

loginTab.addEventListener('click', () => {
    loginTab.classList.add('active');
    signupTab.classList.remove('active');
    loginForm.classList.remove('hidden');
    signupForm.classList.add('hidden');
    authMessage.textContent = '';
    loginEmail.focus();
});

signupTab.addEventListener('click', () => {
    loginTab.classList.remove('active');
    signupTab.classList.add('active');
    loginForm.classList.add('hidden');
    signupForm.classList.remove('hidden');
    authMessage.textContent = '';
});

// ==========================================
// Sign Up Handler
// ==========================================

signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('signup-email').value.toLowerCase().trim();
    const password = document.getElementById('signup-password').value;

    if (!email || !password) {
        return showAuthMessage('Please complete all fields.', true);
    }

    if (password.length < 6) {
        return showAuthMessage('Password must be at least 6 characters.', true);
    }

    if (!email.includes('@')) {
        return showAuthMessage('Please enter a valid email address.', true);
    }

    try {
        const res = await authFetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        
        if (!res.ok) {
            return showAuthMessage(data.error || 'Registration failed. Please try again.', true);
        }
        
        showAuthMessage('Account created successfully! Please log in.', false);
        document.getElementById('signup-email').value = '';
        document.getElementById('signup-password').value = '';
        
        setTimeout(() => {
            loginEmail.value = email;
            loginTab.click();
            loginEmail.focus();
        }, 1500);
    } catch (err) {
        console.error('Signup error:', err);
        showAuthMessage('Registration failed. Check your internet connection and try again.', true);
    }
});

// ==========================================
// Login Handler
// ==========================================

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('login-email').value.toLowerCase().trim();
    const password = document.getElementById('login-password').value;
    const remember = rememberCheckbox.checked;

    if (!email || !password) {
        return showAuthMessage('Please enter email and password.', true);
    }

    if (!email.includes('@')) {
        return showAuthMessage('Please enter a valid email address.', true);
    }

    try {
        const res = await authFetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        
        if (!res.ok) {
            return showAuthMessage(data.error || 'Invalid email or password.', true);
        }

        setToken(data.token, email, remember);
        setAuthState(true, email);
        showAuthMessage('Logged in successfully!', false);
        
        // Clear form
        document.getElementById('login-email').value = '';
        document.getElementById('login-password').value = '';
        rememberCheckbox.checked = false;
    } catch (err) {
        console.error('Login error:', err);
        if (err.name === 'AbortError') {
            showAuthMessage('Request timed out. Please check your connection.', true);
        } else {
            showAuthMessage('Login failed. Check your connection and try again.', true);
        }
    }
});

// ==========================================
// Logout Handler
// ==========================================

function handleLogout() {
    clearToken();
    setAuthState(false);
    totalPredictions = 0;
    totalPredEl.textContent = '0';
    historyTable.innerHTML = '';
    console.log('User logged out');
}

logoutBtn.addEventListener('click', handleLogout);
if (logoutBtnSidebar) {
    logoutBtnSidebar.addEventListener('click', handleLogout);
}

// ==========================================
// Check Auth on Page Load
// ==========================================

window.addEventListener('load', () => {
    const tokenCheck = getToken();
    const emailCheck = sessionStorage.getItem('pm_email') || localStorage.getItem('pm_email');
    
    if (tokenCheck && emailCheck) {
        setAuthState(true, emailCheck);
        fetchModelInfo();
    } else {
        setAuthState(false);
    }
});

// ==========================================
// Auto-logout on token expiry (401)
// ==========================================

window.addEventListener('error', (event) => {
    if (event.message && event.message.includes('401')) {
        handleLogout();
        showAuthMessage('Your session has expired. Please log in again.', true);
    }
});


// ==========================================
// Auto-Simulation
// ==========================================

let simulationTimer = null;

function beginAutoSimulation() {
    if (simulationTimer) return;
    if (!isAuthenticated) return;

    console.log('Starting auto-simulation...');
    simulationTimer = setInterval(() => {
        if (!isAuthenticated) {
            stopAutoSimulation();
            return;
        }

        const baseTemp = 75 + Math.random() * 30;
        const basePress = 35 + Math.random() * 15;
        const baseVib = 0.3 + Math.random() * 1.2;
        const baseRpm = 1300 + Math.random() * 400;

        document.getElementById('temperature').value = baseTemp.toFixed(2);
        document.getElementById('pressure').value = basePress.toFixed(2);
        document.getElementById('vibration').value = baseVib.toFixed(3);
        document.getElementById('rpm').value = Math.round(baseRpm);

        sendPrediction({
            temperature: baseTemp,
            pressure: basePress,
            vibration: baseVib,
            rpm: baseRpm
        });
    }, 18000); // 18 seconds
}

function stopAutoSimulation() {
    if (simulationTimer) {
        clearInterval(simulationTimer);
        simulationTimer = null;
        console.log('Auto-simulation stopped');
    }
}

// Start simulation after authentication
window.addEventListener('authSuccess', beginAutoSimulation);

// ==========================================
// Chart Setup
// ==========================================

let lineChart, trendChart;
let historyData = [];

function initializeCharts() {
    const lineCtx = document.getElementById('lineChart');
    const trendCtx = document.getElementById('trendChart');
    
    if (!lineCtx || !trendCtx) {
        console.error('Chart canvas elements not found');
        return;
    }

    lineChart = new Chart(lineCtx.getContext('2d'), {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                { 
                    label: 'Temperature (°C)', 
                    data: [], 
                    borderColor: '#ff6b5d', 
                    backgroundColor: 'rgba(255, 107, 93, 0.1)',
                    tension: 0.4, 
                    fill: false,
                    pointRadius: 3,
                    pointHoverRadius: 5
                },
                { 
                    label: 'Pressure (bar)', 
                    data: [], 
                    borderColor: '#fac858', 
                    backgroundColor: 'rgba(250, 200, 88, 0.1)',
                    tension: 0.4, 
                    fill: false,
                    pointRadius: 3,
                    pointHoverRadius: 5
                },
                { 
                    label: 'Vibration (m/s²)', 
                    data: [], 
                    borderColor: '#4a9eff', 
                    backgroundColor: 'rgba(74, 158, 255, 0.1)',
                    tension: 0.4, 
                    fill: false,
                    pointRadius: 3,
                    pointHoverRadius: 5
                },
                { 
                    label: 'RPM', 
                    data: [], 
                    borderColor: '#2dd9d9', 
                    backgroundColor: 'rgba(45, 217, 217, 0.1)',
                    tension: 0.4, 
                    fill: false,
                    pointRadius: 3,
                    pointHoverRadius: 5
                }
            ]
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: '#9db4e8' }
                }
            },
            scales: {
                y: {
                    ticks: { color: '#6b7fa8' },
                    grid: { color: 'rgba(100, 150, 255, 0.1)' }
                },
                x: {
                    ticks: { color: '#6b7fa8' },
                    grid: { color: 'rgba(100, 150, 255, 0.1)' }
                }
            }
        }
    });

    trendChart = new Chart(trendCtx.getContext('2d'), {
        type: 'bar',
        data: { 
            labels: [], 
            datasets: [{ 
                label: 'RUL (Hours)', 
                data: [], 
                backgroundColor: '#4bff9d',
                borderRadius: 6,
                borderSkipped: false
            }] 
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: '#9db4e8' }
                }
            },
            scales: {
                y: {
                    ticks: { color: '#6b7fa8' },
                    grid: { color: 'rgba(100, 150, 255, 0.1)' }
                },
                x: {
                    ticks: { color: '#6b7fa8' },
                    grid: { color: 'rgba(100, 150, 255, 0.1)' }
                }
            }
        }
    });
}

// Initialize charts after DOM is ready
document.addEventListener('DOMContentLoaded', initializeCharts);

// ==========================================
// Alert Management
// ==========================================

function setAlert(data) {
    const { prediction, confidence, rul } = data;
    alertBox.classList.remove('hidden', 'high', 'warn', 'normal');

    if (prediction === 'Failure' || rul < 15) {
        alertBox.textContent = '⚠️ CRITICAL: Immediate maintenance required!';
        alertBox.classList.add('high');
    } else if (prediction === 'Warning' || rul < 30) {
        alertBox.textContent = '⚡ WARNING: Schedule maintenance soon.';
        alertBox.classList.add('warn');
    } else {
        alertBox.textContent = '✅ Healthy: Operating normally.';
        alertBox.classList.add('normal');
    }
}

// ==========================================
// History Management
// ==========================================

function appendHistory(entry) {
    historyData.push(entry);
    totalPredictions += 1;
    totalPredEl.textContent = totalPredictions;
    lastPredEl.textContent = new Date(entry.timestamp).toLocaleString();

    const row = document.createElement('tr');
    const timestamp = new Date(entry.timestamp).toLocaleTimeString();
    const confidence = (entry.confidence * 100).toFixed(1);
    const rul = entry.rul.toFixed(1);
    const actionBtn = `<button class="btn-action" onclick="alert('Details: ${entry.prediction}\\nConfidence: ${confidence}%\\nRUL: ${rul}h')">View</button>`;
    
    row.innerHTML = `<td>${timestamp}</td><td><span class="badge-${entry.prediction.toLowerCase()}">${entry.prediction}</span></td><td>${confidence}%</td><td>${rul}</td><td>${actionBtn}</td>`;
    historyTable.prepend(row);

    // Keep only last 20 rows
    while (historyTable.rows.length > 20) {
        historyTable.deleteRow(-1);
    }

    // Update trend chart
    const label = timestamp;
    if (trendChart) {
        trendChart.data.labels.push(label);
        trendChart.data.datasets[0].data.push(rul);
        
        if (trendChart.data.labels.length > 10) {
            trendChart.data.labels.shift();
            trendChart.data.datasets[0].data.shift();
        }
        trendChart.update('none');
    }
}

function updateSensorChart(temperature, pressure, vibration, rpm) {
    if (!lineChart) return;
    
    const now = new Date().toLocaleTimeString();
    lineChart.data.labels.push(now);
    lineChart.data.datasets[0].data.push(temperature);
    lineChart.data.datasets[1].data.push(pressure);
    lineChart.data.datasets[2].data.push(vibration);
    lineChart.data.datasets[3].data.push(rpm);

    if (lineChart.data.labels.length > 18) {
        lineChart.data.labels.shift();
        lineChart.data.datasets.forEach(ds => ds.data.shift());
    }
    lineChart.update('none');
}

// ==========================================
// Model Info Fetching
// ==========================================

async function fetchModelInfo() {
    if (!isAuthenticated) return;
    
    try {
        const res = await authFetch(`${API_BASE}/metric`);
        
        if (res.status === 401) {
            handleLogout();
            return;
        }

        if (!res.ok) {
            throw new Error(`API error: ${res.status}`);
        }

        const data = await res.json();
        if (data.metric) {
            const accuracy = (data.metric.classification_accuracy * 100).toFixed(1);
            const rmse = data.metric.rmse.toFixed(2);
            const threshold = data.metric.threshold || 30;
            
            accuracyEl.textContent = `${accuracy}%`;
            
            const modelDesc = document.getElementById('model-description');
            if (modelDesc) {
                modelDesc.innerHTML = `
                    <strong>Model Performance:</strong><br>
                    Accuracy: ${accuracy}%<br>
                    RMSE: ${rmse}<br>
                    RUL Threshold: ${threshold}h<br>
                    <small style="color: #6b7fa8; margin-top: 1rem; display: block;">
                        Model: RandomForest | Updated: Today
                    </small>
                `;
            }
        }
    } catch (error) {
        console.error('Error fetching model info:', error);
        const modelDesc = document.getElementById('model-description');
        if (modelDesc) {
            modelDesc.textContent = 'Unable to load model info. Please try refreshing.';
        }
    }
}

// ==========================================
// Spinner Control
// ==========================================

function setSpinner(show) {
    if (spinner) {
        spinner.classList.toggle('hidden', !show);
    }
}

// ==========================================
// Prediction Sending
// ==========================================

async function sendPrediction(payload) {
    setSpinner(true);
    try {
        const res = await authFetch(`${API_BASE}/predict`, {
            method: 'POST',
            body: JSON.stringify(payload)
        });

        if (res.status === 401) {
            handleLogout();
            showAuthMessage('Your session expired. Please log in again.', true);
            return;
        }

        if (!res.ok) {
            const data = await res.json();
            console.error('Prediction error:', data);
            alert(`Prediction failed: ${data.error || 'Unknown error'}`);
            return;
        }

        const data = await res.json();
        const entry = data.results[0];
        
        resultEl.textContent = entry.prediction;
        confidenceEl.textContent = `${(entry.confidence * 100).toFixed(1)}%`;
        rulEl.textContent = `${entry.rul.toFixed(1)} hrs`;

        setAlert(entry);
        appendHistory(entry);

        updateSensorChart(
            parseFloat(document.getElementById('temperature').value),
            parseFloat(document.getElementById('pressure').value),
            parseFloat(document.getElementById('vibration').value),
            parseFloat(document.getElementById('rpm').value)
        );
    } catch (err) {
        console.error('Prediction request error:', err);
        if (err.name === 'AbortError') {
            alert('Request timed out. Please try again.');
        } else {
            alert('Prediction failed. Check your connection and try again.');
        }
    } finally {
        setSpinner(false);
    }
}

// ==========================================
// CSV Upload
// ==========================================

async function uploadCsv(file) {
    setSpinner(true);
    try {
        const formData = new FormData();
        formData.append('file', file);
        
        const token = getToken();
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT);
        
        const res = await fetch(`${API_BASE}/upload`, {
            method: 'POST',
            headers,
            body: formData,
            signal: controller.signal
        }).finally(() => clearTimeout(timeoutId));
        
        if (res.status === 401) {
            handleLogout();
            return;
        }

        const data = await res.json();

        if (!res.ok || data.error) {
            alert(`Upload failed: ${data.error || 'Unknown error'}`);
            return;
        }

        if (data.results && data.results.length) {
            const lastResult = data.results[data.results.length - 1];
            resultEl.textContent = lastResult.prediction;
            confidenceEl.textContent = `${(lastResult.confidence * 100).toFixed(1)}%`;
            rulEl.textContent = `${lastResult.rul.toFixed(1)} hrs`;
            setAlert(lastResult);
            
            data.results.forEach(entry => {
                appendHistory(entry);
            });
            
            const uploadStatus = document.getElementById('upload-status');
            if (uploadStatus) {
                uploadStatus.innerHTML = `<span style="color: #4bff9d;">✅ Successfully processed ${data.count} rows</span>`;
                setTimeout(() => {
                    uploadStatus.innerHTML = '';
                }, 5000);
            }
        }
    } catch (err) {
        console.error('Upload error:', err);
        if (err.name === 'AbortError') {
            alert('Upload timed out. Please try again with a smaller file.');
        } else {
            alert('Upload failed. Check your connection and try again.');
        }
    } finally {
        setSpinner(false);
    }
}

// ==========================================
// File Input Handling
// ==========================================

if (csvFile) {
    csvFile.addEventListener('change', () => {
        if (csvFile.files[0]) {
            fileNameDisplay.textContent = csvFile.files[0].name;
            fileNameDisplay.classList.remove('hidden');
        }
    });
}

// ==========================================
// User Event Handlers
// ==========================================

document.getElementById('predict-btn').addEventListener('click', () => {
    requireAuth(() => {
        const payload = {
            temperature: Number(document.getElementById('temperature').value),
            pressure: Number(document.getElementById('pressure').value),
            vibration: Number(document.getElementById('vibration').value),
            rpm: Number(document.getElementById('rpm').value)
        };

        if (Object.values(payload).some(v => Number.isNaN(v))) {
            alert('Please enter valid numbers for all sensor values.');
            return;
        }

        sendPrediction(payload);
    });
});

document.getElementById('upload-form').addEventListener('submit', (e) => {
    e.preventDefault();
    requireAuth(() => {
        const file = csvFile.files[0];
        if (!file) {
            alert('Please select a CSV file first.');
            return;
        }
        if (!file.name.endsWith('.csv')) {
            alert('Please select a CSV file (.csv format only).');
            return;
        }
        uploadCsv(file);
    });
});

// ==========================================
// Sidebar Navigation
// ==========================================

document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');
    });
});

// ==========================================
// Initial Setup
// ==========================================

// Fetch model info on load
window.addEventListener('load', () => {
    if (isAuthenticated) {
        fetchModelInfo();
        beginAutoSimulation();
    }
});

console.log('Dashboard loaded and ready');
