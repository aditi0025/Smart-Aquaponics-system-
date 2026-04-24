"""
Smart Aquaponics AI System - ML Model Training
Generates synthetic aquaponics data and trains multi-output classifier
"""

import numpy as np
import pandas as pd
import pickle
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.multioutput import MultiOutputClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report

# Set random seed for reproducibility
np.random.seed(42)

# ==========================================
# 1. GENERATE SYNTHETIC AQUAPONICS DATASET
# ==========================================

def generate_synthetic_data(n_samples=500):
    """
    Generate realistic aquaponics sensor data
    Features: temperature, pH, oxygen, ammonia, nitrate
    Targets: water_quality, fish_health, plant_growth
    """
    print("[1/3] Generating synthetic aquaponics data...")
    
    # Simulate realistic sensor values
    data = {
        'temperature': np.random.normal(loc=26, scale=2, size=n_samples),  # 20-32°C
        'ph': np.random.normal(loc=7.0, scale=0.5, size=n_samples),        # 5.5-8.5
        'oxygen': np.random.normal(loc=7.0, scale=1.5, size=n_samples),    # 3-10 mg/L
        'ammonia': np.random.normal(loc=0.8, scale=0.5, size=n_samples),   # 0-3 ppm
        'nitrate': np.random.normal(loc=80, scale=30, size=n_samples),     # 20-150 ppm
    }
    
    X = pd.DataFrame(data)
    
    # Clamp values to realistic ranges
    X['temperature'] = X['temperature'].clip(15, 35)
    X['ph'] = X['ph'].clip(5.0, 8.5)
    X['oxygen'] = X['oxygen'].clip(2, 12)
    X['ammonia'] = X['ammonia'].clip(0, 5)
    X['nitrate'] = X['nitrate'].clip(0, 200)
    
    # ==========================================
    # CREATE LABELS using rule-based logic
    # ==========================================
    
    # Water Quality: Good (0), Moderate (1), Poor (2)
    water_quality = []
    for idx, row in X.iterrows():
        score = 0
        if row['temperature'] < 18 or row['temperature'] > 32: score += 1
        if row['ph'] < 6.5 or row['ph'] > 8.0: score += 1
        if row['oxygen'] < 4: score += 1
        if row['ammonia'] > 2: score += 1
        if row['nitrate'] < 30 or row['nitrate'] > 150: score += 1
        
        if score <= 1: water_quality.append(0)  # Good
        elif score <= 3: water_quality.append(1)  # Moderate
        else: water_quality.append(2)  # Poor
    
    # Fish Health: Healthy (0), Risk (1)
    fish_health = []
    for idx, row in X.iterrows():
        if row['oxygen'] < 5 or row['ammonia'] > 2 or row['temperature'] < 20 or row['temperature'] > 30:
            fish_health.append(1)  # Risk
        else:
            fish_health.append(0)  # Healthy
    
    # Plant Growth: Optimal (0), Low (1)
    plant_growth = []
    for idx, row in X.iterrows():
        if row['ph'] < 6.8 or row['ph'] > 7.8 or row['nitrate'] < 50 or row['nitrate'] > 120:
            plant_growth.append(1)  # Low
        else:
            plant_growth.append(0)  # Optimal
    
    y = pd.DataFrame({
        'water_quality': water_quality,
        'fish_health': fish_health,
        'plant_growth': plant_growth
    })
    
    print(f"   Generated {n_samples} samples")
    print(f"   Features: {list(X.columns)}")
    print(f"   Targets: {list(y.columns)}")
    
    return X, y

# ==========================================
# 2. TRAIN MODEL
# ==========================================

def train_model(X, y):
    """Train multi-output RandomForest classifier"""
    print("\n[2/3] Training multi-output RandomForest model...")
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    
    # Scale features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    # Train multi-output classifier
    model = MultiOutputClassifier(
        RandomForestClassifier(n_estimators=100, random_state=42, max_depth=10)
    )
    model.fit(X_train_scaled, y_train)
    
    # Evaluate
    y_pred = model.predict(X_test_scaled)
    accuracy = accuracy_score(y_test, y_pred)
    
    print(f"   Train set size: {len(X_train)} samples")
    print(f"   Test set size: {len(X_test)} samples")
    print(f"   Overall accuracy: {accuracy:.4f}")
    
    # Per-target accuracy
    print("\n   Per-target accuracy:")
    for i, target in enumerate(['water_quality', 'fish_health', 'plant_growth']):
        acc = accuracy_score(y_test.iloc[:, i], y_pred[:, i])
        print(f"      {target}: {acc:.4f}")
    
    return model, scaler, X_train, y_train

# ==========================================
# 3. SAVE MODEL
# ==========================================

def save_model(model, scaler, X_train):
    """Save model and preprocessing objects"""
    print("\n[3/3] Saving model...")
    
    model_bundle = {
        'model': model,
        'scaler': scaler,
        'feature_means': X_train.mean().to_dict(),
        'feature_stds': X_train.std().to_dict(),
    }
    
    with open('model.pkl', 'wb') as f:
        pickle.dump(model_bundle, f)
    
    print(f"   Model saved to model.pkl")

# ==========================================
# MAIN EXECUTION
# ==========================================

if __name__ == '__main__':
    print("=" * 60)
    print("SMART AQUAPONICS AI SYSTEM - MODEL TRAINING")
    print("=" * 60)
    
    # Generate data
    X, y = generate_synthetic_data(n_samples=500)
    
    # Train model
    model, scaler, X_train, y_train = train_model(X, y)
    
    # Save model
    save_model(model, scaler, X_train)
    
    print("\n" + "=" * 60)
    print("TRAINING COMPLETE!")
    print("=" * 60)
    print("\nModel is ready for aquaponics predictions.")
