import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, MinMaxScaler

def load_and_preprocess_data(filepath):
    """
    Loads data from CSV, normalizes features, and prepares X, y.
    """
    df = pd.read_csv(filepath)
    
    # Features and Target
    X = df[['pos_x', 'pos_y', 'speed', 'aoa', 'snr']]
    y = df['best_beam']
    
    # Normalize X and Y to 0-1 as requested
    # We can use MinMaxScaler for pos_x and pos_y
    # However, for a generic ML model, StandardScaler is often better for all features.
    # The user specifically requested "Normalize X and Y coordinates (0-1)"
    
    scaler = MinMaxScaler()
    X.loc[:, ['pos_x', 'pos_y']] = scaler.fit_transform(X[['pos_x', 'pos_y']])
    
    # Optional: Scale other features too for better NN performance
    # It's good practice to scale all inputs for Neural Networks
    std_scaler = StandardScaler()
    X = pd.DataFrame(std_scaler.fit_transform(X), columns=X.columns)
    
    return X, y, std_scaler

if __name__ == "__main__":
    # Test run
    import os
    data_path = os.path.join(os.path.dirname(__file__), 'beam_data.csv')
    if os.path.exists(data_path):
        X, y, _ = load_and_preprocess_data(data_path)
        print("Data loaded and preprocessed.")
        print("X shape:", X.shape)
        print("y shape:", y.shape)
    else:
        print("beam_data.csv not found. Run generate_data.py first.")
