import os
import joblib
import numpy as np
import pandas as pd
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend

# Load model and scaler on startup
current_dir = os.path.dirname(__file__)
model = joblib.load(os.path.join(current_dir, 'beam_model.pkl'))
scaler = joblib.load(os.path.join(current_dir, 'scaler.pkl'))

# Load sample data for statistics
data_path = os.path.join(current_dir, 'beam_data.csv')
df = pd.read_csv(data_path)

@app.route('/predict', methods=['POST'])
def predict():
    """
    Predict the optimal beam index given user context.
    
    Expected JSON payload:
    {
        "pos_x": float (0-100),
        "pos_y": float (0-100),
        "speed": float (0-100 km/h),
        "aoa": float (0-360 degrees),
        "snr": float (0-40 dB)
    }
    
    Returns:
    {
        "predicted_beam": int,
        "confidence": float (optional, not available for MLP directly)
    }
    """
    try:
        data = request.get_json()
        
        # Extract features
        pos_x = float(data.get('pos_x', 50))
        pos_y = float(data.get('pos_y', 50))
        speed = float(data.get('speed', 10))
        aoa = float(data.get('aoa', 0))
        snr = float(data.get('snr', 20))
        
        # Prepare input
        X_input = pd.DataFrame([[pos_x, pos_y, speed, aoa, snr]], 
                                columns=['pos_x', 'pos_y', 'speed', 'aoa', 'snr'])
        
        # Normalize (apply same scaling as training)
        X_scaled = scaler.transform(X_input)
        
        # Predict
        predicted_beam = int(model.predict(X_scaled)[0])
        
        # Get probability if available
        proba = model.predict_proba(X_scaled)[0]
        confidence = float(max(proba))
        
        return jsonify({
            'predicted_beam': predicted_beam,
            'confidence': confidence,
            'input': {
                'pos_x': pos_x,
                'pos_y': pos_y,
                'speed': speed,
                'aoa': aoa,
                'snr': snr
            }
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@app.route('/stats', methods=['GET'])
def stats():
    """
    Return statistics about the dataset for visualization.
    """
    # Beam usage distribution
    beam_counts = df['best_beam'].value_counts().sort_index().to_dict()
    
    # SNR distribution (binned)
    snr_bins = pd.cut(df['snr'], bins=10).value_counts().sort_index()
    snr_distribution = {str(k): int(v) for k, v in snr_bins.items()}
    
    # Average SNR per beam
    avg_snr_per_beam = df.groupby('best_beam')['snr'].mean().to_dict()
    
    return jsonify({
        'beam_usage': beam_counts,
        'snr_distribution': snr_distribution,
        'avg_snr_per_beam': avg_snr_per_beam,
        'total_samples': len(df),
        'num_beams': int(df['best_beam'].nunique())
    })

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint."""
    return jsonify({'status': 'ok', 'model_loaded': model is not None})

if __name__ == '__main__':
    print("Starting Beam Prediction API...")
    app.run(debug=True, port=5000)
