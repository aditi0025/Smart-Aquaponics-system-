import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import mean_squared_error, accuracy_score
from sklearn.pipeline import Pipeline
import pickle

# Generate synthetic predictive maintenance dataset
n_samples = 2500
np.random.seed(42)

cycles = np.random.randint(10, 300, size=n_samples)
temperature = np.random.normal(80, 12, size=n_samples) + cycles * 0.03
pressure = np.random.normal(40, 8, size=n_samples) + cycles * 0.02
vibration = np.random.normal(0.5, 0.2, size=n_samples) + cycles * 0.004
rpm = np.random.normal(1500, 130, size=n_samples) + cycles * 0.5

# Remaining Useful Life (RUL) simulated from cycles, decreasing over time
rul = np.maximum(1, (300 - cycles) + np.random.normal(0, 15, size=n_samples)).astype(float)

# Failure label for classification demonstration
failure = (rul <= 20).astype(int)

# Create DataFrame
data = pd.DataFrame({
    'temperature': temperature,
    'pressure': pressure,
    'vibration': vibration,
    'rpm': rpm,
    'rul': rul,
    'failure': failure
})

features = ['temperature', 'pressure', 'vibration', 'rpm']

X = data[features]
y = data['rul']

# Use pipeline with standard scaling and random forest regressor
pipeline = Pipeline([
    ('scaler', StandardScaler()),
    ('regressor', RandomForestRegressor(n_estimators=150, random_state=42, n_jobs=-1))
])

pipeline.fit(X, y)

# Evaluate model
y_pred = pipeline.predict(X)
rmse = np.sqrt(mean_squared_error(y, y_pred))

# Derive classification from predicted RUL
threshold = 30
clf_pred = (y_pred <= threshold).astype(int)
clf_acc = accuracy_score(failure, clf_pred)

print(f"Trained model RMSE: {rmse:.2f}")
print(f"Failure classification accuracy (approx): {clf_acc:.4f}")

# Save model pipeline and evaluation metadata
model_blob = {
    'pipeline': pipeline,
    'threshold': threshold,
    'metric': {
        'rmse': float(rmse),
        'classification_accuracy': float(clf_acc)
    }
}

with open('model.pkl', 'wb') as f:
    pickle.dump(model_blob, f)

print('Saved model to model.pkl')
