import pandas as pd
import numpy as np
import os

def generate_synthetic_data(num_samples=10000):
    """
    Generates synthetic mmWave beam selection data.
    
    Features:
    - pos_x, pos_y: User position (0-1 normalized later, here 0-100m)
    - speed: User speed (0-100 km/h)
    - snr: Signal to Noise Ratio (0-40 dB)
    - aoa: Angle of Arrival (0-360 degrees)
    
    Target:
    - best_beam: Integer index (0-31 for 32 beams)
    """
    np.random.seed(42)
    
    # 1. Generate random features
    pos_x = np.random.uniform(0, 100, num_samples)
    pos_y = np.random.uniform(0, 100, num_samples)
    speed = np.random.uniform(0, 100, num_samples) # km/h
    snr = np.random.normal(20, 5, num_samples)     # Mean 20dB, std 5
    snr = np.clip(snr, 0, 40)
    
    # 2. Derive Angle of Arrival (AoA) relative to Base Station at (50, 50)
    bs_x, bs_y = 50, 50
    delta_x = pos_x - bs_x
    delta_y = pos_y - bs_y
    aoa_rad = np.arctan2(delta_y, delta_x)
    aoa_deg = np.degrees(aoa_rad)
    aoa_deg = (aoa_deg + 360) % 360  # Normalize to 0-360
    
    # 3. Determine Optimal Beam based on AoA
    # Assume 32 beams covering 360 degrees, so each beam covers ~11.25 degrees
    num_beams = 32
    beam_width = 360 / num_beams
    
    # Simple logic: Best beam is the one aligning with AoA
    # Add some noise to simulate multipath/real-world variations
    noise_deg = np.random.normal(0, 5, num_samples)
    noisy_aoa = (aoa_deg + noise_deg) % 360
    
    best_beam = (noisy_aoa // beam_width).astype(int)
    
    # Create DataFrame
    df = pd.DataFrame({
        'pos_x': pos_x,
        'pos_y': pos_y,
        'speed': speed,
        'aoa': aoa_deg, # We use the clean AoA as a feature, assuming device can estimate it
        'snr': snr,
        'best_beam': best_beam
    })
    
    return df

if __name__ == "__main__":
    print("Generating synthetic data...")
    df = generate_synthetic_data()
    
    # Save to CSV
    output_path = os.path.join(os.path.dirname(__file__), 'beam_data.csv')
    df.to_csv(output_path, index=False)
    print(f"Data saved to {output_path}")
    print(df.head())
