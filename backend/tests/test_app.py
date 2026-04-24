import json
import os
import pytest
from app import app

@pytest.fixture
def client():
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client


def get_auth_headers(client):
    email = 'test_user@example.com'
    password = 'StrongP@ssw0rd'

    # ensure user registration each test run (idempotent)
    client.post('/auth/register', json={'email': email, 'password': password})

    login = client.post('/auth/login', json={'email': email, 'password': password})
    assert login.status_code == 200
    token = login.get_json().get('token')
    assert token
    return {'Authorization': f'Bearer {token}'}


def test_home(client):
    resp = client.get('/')
    assert resp.status_code == 200
    data = resp.get_json()
    assert 'message' in data
    assert data['message'] == 'Smart Aquaponics AI System'


def test_metric(client):
    headers = get_auth_headers(client)
    resp = client.get('/metric', headers=headers)
    assert resp.status_code == 200
    data = resp.get_json()
    assert data['status'] == 'ok'
    assert 'metric' in data
    assert data['metric']['system_health'] == 98.5


def test_predict_valid(client):
    headers = get_auth_headers(client)
    payload = {
        'temperature': 26.0,
        'ph': 7.0,
        'oxygen': 7.0,
        'ammonia': 0.5,
        'nitrate': 80.0
    }
    resp = client.post('/predict', headers=headers, data=json.dumps(payload), content_type='application/json')
    assert resp.status_code == 200
    data = resp.get_json()
    assert data['status'] == 'success'
    assert 'results' in data
    assert isinstance(data['results'], list)
    assert 'water_quality' in data['results'][0]
    assert 'fish_health' in data['results'][0]
    assert 'plant_growth' in data['results'][0]


def test_predict_missing_field(client):
    headers = get_auth_headers(client)
    payload = {'temperature': 90.0, 'pressure': 45.0}
    resp = client.post('/predict', headers=headers, data=json.dumps(payload), content_type='application/json')
    assert resp.status_code == 400
    data = resp.get_json()
    assert 'error' in data


def test_upload_invalid(client):
    # Simulate no file
    headers = get_auth_headers(client)
    resp = client.post('/upload', headers=headers, data={})
    assert resp.status_code == 400
    data = resp.get_json()
    assert 'error' in data


def test_history_initial(client):
    headers = get_auth_headers(client)
    resp = client.get('/history', headers=headers)
    assert resp.status_code == 200
    data = resp.get_json()
    assert data['status'] == 'success'
    assert 'history' in data
