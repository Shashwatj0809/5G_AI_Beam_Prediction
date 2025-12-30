import pandas as pd
import joblib
import os
from sklearn.neural_network import MLPClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
from preprocess import load_and_preprocess_data

# Configuration
DATA_FILE = 'beam_data.csv'
MODEL_FILE = 'beam_model.pkl'
SCALER_FILE = 'scaler.pkl'

def train():
    current_dir = os.path.dirname(__file__)
    data_path = os.path.join(current_dir, DATA_FILE)
    
    if not os.path.exists(data_path):
        print(f"Error: {data_path} not found. Please run generate_data.py first.")
        return

    print("Loading and preprocessing data...")
    X, y, scaler = load_and_preprocess_data(data_path)
    
    # Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # Model: 3-layer NN (Input -> Hidden -> Hidden -> Output is implicit in sklearn MLP)
    # MLPClassifier default has 1 hidden layer (100,).
    # Request: "3-layer Neural Network" -> usually means Input, Hidden, Output or Input, Hidden1, Hidden2, Output?
    # Let's assume 2 hidden layers to make it "deep" enough or strictly following user intent for a NN structure.
    # User said "3-layer Neural Network". Usually means 1 Hidden Layer (Input-Hidden-Output).
    # But often in deep learning context, could mean depth. I'll stick to a robust config: (64, 32)
    
    print("Training model...")
    clf = MLPClassifier(hidden_layer_sizes=(64, 32), max_iter=500, random_state=42, verbose=True)
    clf.fit(X_train, y_train)
    
    # Evaluate
    y_pred = clf.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"Model Accuracy: {acc:.4f}")
    print(classification_report(y_test, y_pred))
    
    # Save
    model_path = os.path.join(current_dir, MODEL_FILE)
    scaler_path = os.path.join(current_dir, SCALER_FILE)
    
    joblib.dump(clf, model_path)
    joblib.dump(scaler, scaler_path)
    print(f"Model saved to {model_path}")
    print(f"Scaler saved to {scaler_path}")

if __name__ == "__main__":
    train()
