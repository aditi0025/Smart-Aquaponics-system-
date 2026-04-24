import os
import json
import pickle
from datetime import datetime, timedelta
from functools import wraps
from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import jwt
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)
CORS(app)

JWT_SECRET = os.environ.get('JWT_SECRET', 'super-secret-key')
JWT_ALGO = 'HS256'
JWT_EXP_SEC = int(os.environ.get('JWT_EXP_SEC', 3600))
USER_DATA_FILE = os.path.join(os.path.dirname(__file__), 'users.json')

MODEL_PATH = os.path.join(os.path.dirname(__file__), 'model.pkl')

# Load pre-trained multi-output aquaponics model
with open(MODEL_PATH, 'rb') as f:
    model_bundle = pickle.load(f)

model = model_bundle['model']
scaler = model_bundle['scaler']
feature_means = model_bundle['feature_means']
feature_stds = model_bundle['feature_stds']


def load_users():
    if not os.path.exists(USER_DATA_FILE):
        return {}
    try:
        with open(USER_DATA_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return {}


def save_users(users):
    with open(USER_DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(users, f, indent=2)


def create_token(email):
    payload = {
        'sub': email,
        'exp': datetime.utcnow() + timedelta(seconds=JWT_EXP_SEC)
    }
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)
    if isinstance(token, bytes):
        token = token.decode('utf-8')
    return token


def token_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get('Authorization', '')
        token = None
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]

        if not token:
            return jsonify({'error': 'Missing or invalid token'}), 401

        try:
            decoded = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
            request.user = decoded.get('sub')
        except jwt.ExpiredSignatureError:
            return jsonify({'error': 'Token expired'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'error': 'Invalid token'}), 401

        return f(*args, **kwargs)
    return wrapper


# ==========================================
# AQUAPONICS-SPECIFIC HELPER FUNCTIONS
# ==========================================

FEATURES = ['temperature', 'ph', 'oxygen', 'ammonia', 'nitrate']
THRESHOLDS = {
    'temperature_min': 18,
    'temperature_max': 32,
    'ph_min': 6.5,
    'ph_max': 8.0,
    'oxygen_min': 4,
    'ammonia_max': 2,
    'nitrate_min': 30,
    'nitrate_max': 150,
}

WATER_QUALITY_LABELS = {0: 'Good', 1: 'Moderate', 2: 'Poor'}
FISH_HEALTH_LABELS = {0: 'Healthy', 1: 'Risk'}
PLANT_GROWTH_LABELS = {0: 'Optimal', 1: 'Low'}


def generate_recommendation(temp, ph, oxygen, ammonia, nitrate, water_quality, fish_health, plant_growth):
    """Generate AI recommendation based on sensor readings"""
    recommendations = []
    
    if ammonia > THRESHOLDS['ammonia_max']:
        recommendations.append("CRITICAL: High ammonia detected. Increase water change frequency and check biofilter.")
    
    if oxygen < THRESHOLDS['oxygen_min']:
        recommendations.append("Low dissolved oxygen. Increase aeration or run air pump continuously.")
    
    if temp < THRESHOLDS['temperature_min']:
        recommendations.append("Temperature too low. Check heater and insulation.")
    elif temp > THRESHOLDS['temperature_max']:
        recommendations.append("Temperature too high. Improve cooling or add shade.")
    
    if ph < THRESHOLDS['ph_min']:
        recommendations.append("pH too acidic. Add calcium hydroxide to raise pH.")
    elif ph > THRESHOLDS['ph_max']:
        recommendations.append("pH too alkaline. Use acid buffer to adjust.")
    
    if nitrate < THRESHOLDS['nitrate_min']:
        recommendations.append("Nitrate levels low. System needs more biological activity.")
    elif nitrate > THRESHOLDS['nitrate_max']:
        recommendations.append("Nitrate too high. Do partial water change.")
    
    if not recommendations:
        recommendations.append("System running optimally. Monitor regularly.")
    
    return recommendations[0] if recommendations else "System operating normally"


def format_prediction(temp, ph, oxygen, ammonia, nitrate, predictions):
    """Format model predictions with recommendations"""
    water_quality = WATER_QUALITY_LABELS[int(predictions[0])]
    fish_health = FISH_HEALTH_LABELS[int(predictions[1])]
    plant_growth = PLANT_GROWTH_LABELS[int(predictions[2])]
    
    recommendation = generate_recommendation(
        temp, ph, oxygen, ammonia, nitrate,
        water_quality, fish_health, plant_growth
    )
    
    # Calculate confidence (simplified as 0.85-0.98)
    confidence = 0.85 + (min(oxygen, 8) / 8) * 0.13
    
    return {
        'timestamp': datetime.utcnow().isoformat(),
        'water_quality': water_quality,
        'fish_health': fish_health,
        'plant_growth': plant_growth,
        'recommendation': recommendation,
        'confidence': round(min(confidence, 0.98), 3)
    }


# In-memory prediction history
prediction_history = []


FEATURES = ['temperature', 'ph', 'oxygen', 'ammonia', 'nitrate']


def _format_prediction(record):
    rul = float(record['rul'])
    return {
        'prediction': 'Failure' if rul <= threshold else 'Warning' if rul <= threshold * 2 else 'Healthy',
        'confidence': float(min(1.0, max(0.0, (threshold * 2.0 - rul) / (threshold * 2.0)))),
        'rul': round(rul, 2),
        'timestamp': record.get('timestamp', datetime.utcnow().isoformat())
    }


@app.route('/auth/register', methods=['POST'])
def register():
    data = request.get_json(force=True)
    if not data or 'email' not in data or 'password' not in data:
        return jsonify({'error': 'Email and password required.'}), 400

    email = data['email'].strip().lower()
    password = data['password']

    if not email or not password or len(password) < 6:
        return jsonify({'error': 'Invalid email or password (min 6 chars).'}), 400

    users = load_users()
    if email in users:
        return jsonify({'error': 'User already exists.'}), 400

    users[email] = {
        'password_hash': generate_password_hash(password)
    }
    save_users(users)

    return jsonify({'status': 'success', 'message': 'Registered successfully.'})


@app.route('/auth/login', methods=['POST'])
def login():
    data = request.get_json(force=True)
    if not data or 'email' not in data or 'password' not in data:
        return jsonify({'error': 'Email and password required.'}), 400

    email = data['email'].strip().lower()
    password = data['password']

    users = load_users()
    if email not in users or not check_password_hash(users[email].get('password_hash', ''), password):
        return jsonify({'error': 'Invalid credentials.'}), 401

    token = create_token(email)
    return jsonify({'status': 'success', 'token': token, 'email': email})


@app.route('/auth/me', methods=['GET'])
@token_required
def me():
    return jsonify({'status': 'success', 'email': request.user})


@app.route('/metric', methods=['GET'])
@token_required
def metrics():
    response = {
        'status': 'ok',
        'metric': {
            'system_health': 98.5,
            'uptime_days': 45,
            'total_predictions': len(prediction_history)
        }
    }
    response.update(response['metric'])
    return jsonify(response)


@app.route('/predict', methods=['POST'])
@token_required
def predict():
    """Make aquaponics prediction based on sensor readings"""
    payload = request.get_json(force=True)
    
    if not payload:
        return jsonify({'error': 'Empty input'}), 400
    
    # Handle single object or array
    rows = []
    if isinstance(payload, dict):
        rows = [payload]
    elif isinstance(payload, list):
        rows = payload
    else:
        return jsonify({'error': 'Invalid JSON format, expected object or array'}), 400
    
    # Validate and prepare data
    prepared = []
    for row in rows:
        if not all(col in row for col in FEATURES):
            return jsonify({'error': f'Missing required features: {FEATURES}'}), 400
        prepared.append([float(row[c]) for c in FEATURES])
    
    # Create DataFrame and scale
    df = pd.DataFrame(prepared, columns=FEATURES)
    df_scaled = scaler.transform(df)
    
    # Make predictions
    predictions = model.predict(df_scaled)
    
    # Format results
    responses = []
    for i, row in enumerate(df.itertuples(index=False)):
        result = format_prediction(
            row.temperature, row.ph, row.oxygen, row.ammonia, row.nitrate,
            predictions[i]
        )
        responses.append(result)
        prediction_history.append(result)
    
    return jsonify({'status': 'success', 'results': responses})


@app.route('/upload', methods=['POST'])
@token_required
def upload():
    """Batch process CSV file for aquaponics predictions"""
    if 'file' not in request.files:
        return jsonify({'error': 'File key missing: use name=file'}), 400
    
    csv_file = request.files['file']
    if csv_file.filename == '':
        return jsonify({'error': 'No selected file'}), 400
    
    try:
        df = pd.read_csv(csv_file)
    except Exception as e:
        return jsonify({'error': f'Could not read CSV: {e}'}), 400
    
    if not all(col in df.columns for col in FEATURES):
        return jsonify({'error': f'CSV missing required columns: {FEATURES}'}), 400
    
    # Scale and predict
    X = df[FEATURES].astype(float)
    X_scaled = scaler.transform(X)
    predictions = model.predict(X_scaled)
    
    results = []
    for i, row in enumerate(X.itertuples(index=False)):
        result = format_prediction(
            row.temperature, row.ph, row.oxygen, row.ammonia, row.nitrate,
            predictions[i]
        )
        results.append({**df.iloc[i].to_dict(), **result})
        prediction_history.append(result)
    
    return jsonify({'status': 'success', 'count': len(results), 'results': results})


@app.route('/history', methods=['GET'])
@token_required
def history():
    """Get prediction history (last 100)"""
    return jsonify({'status': 'success', 'history': list(prediction_history[-100:])})


@app.route('/', methods=['GET'])
def home():
    return jsonify({
        'message': 'Smart Aquaponics AI System',
        'version': '1.0',
        'system_health': 98.5
    })


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
