"""
EV Battery Health Prediction Model
Trains ML model using real ESP32 charging data

Uses actual charging data with:
- SOC (%)
- Voltage (V)
- Current (A)
- Battery Temperature (°C)
- Charging Cycles
- Charging Duration (min)
- Degradation Rate (%)
"""

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import math
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
import warnings
warnings.filterwarnings("ignore")

# Set plot style
plt.style.use('seaborn-v0_8-darkgrid')
sns.set_palette("husl")


def load_and_clean_data(filepath="ml-model/ev_battery_charging_data.csv"):
    """Load and clean EV charging data - keep only relevant columns"""
    print("📁 Loading EV battery charging data...")
    
    # Load data
    data = pd.read_csv(filepath)
    
    # Keep only relevant columns (matching ESP32 interface)
    relevant_columns = [
        'SOC (%)',
        'Voltage (V)',
        'Current (A)',
        'Battery Temp (°C)',
        'Charging Cycles',
        'Charging Duration (min)',
        'Degradation Rate (%)'
    ]
    
    data_clean = data[relevant_columns].copy()
    
    # Rename for easier use
    data_clean.columns = ['soc', 'voltage', 'current', 'temperature', 
                          'cycles', 'duration', 'degradation']
    
    print(f"✅ Loaded {len(data_clean):,} charging sessions")
    print(f"\n📊 Data Overview:")
    print(f"   SOC range: {data_clean['soc'].min():.1f}% - {data_clean['soc'].max():.1f}%")
    print(f"   Voltage range: {data_clean['voltage'].min():.2f}V - {data_clean['voltage'].max():.2f}V")
    print(f"   Current range: {data_clean['current'].min():.2f}A - {data_clean['current'].max():.2f}A")
    print(f"   Temperature range: {data_clean['temperature'].min():.1f}°C - {data_clean['temperature'].max():.1f}°C")
    print(f"   Cycles range: {data_clean['cycles'].min():.0f} - {data_clean['cycles'].max():.0f}")
    print(f"   Degradation range: {data_clean['degradation'].min():.2f}% - {data_clean['degradation'].max():.2f}%")
    
    return data_clean


def calculate_soh(data):
    """Calculate State of Health based on degradation rate"""
    print("\n🔋 Calculating State of Health...")
    
    # SOH = 100% - Degradation Rate
    data['soh'] = 100 - data['degradation']
    data['soh_decimal'] = data['soh'] / 100
    
    print(f"   Average SOH: {data['soh'].mean():.2f}%")
    print(f"   Min SOH: {data['soh'].min():.2f}%")
    print(f"   Max SOH: {data['soh'].max():.2f}%")
    
    return data


def visualize_data_distribution(data):
    """Visualize the distribution of key metrics"""
    print("\n📊 Creating data distribution plots...")
    
    fig, axes = plt.subplots(2, 3, figsize=(18, 10))
    
    # SOC distribution
    axes[0, 0].hist(data['soc'], bins=30, color='#00ff88', alpha=0.7, edgecolor='black')
    axes[0, 0].set_title('SOC Distribution', fontsize=14, fontweight='bold')
    axes[0, 0].set_xlabel('SOC (%)')
    axes[0, 0].set_ylabel('Frequency')
    axes[0, 0].grid(True, alpha=0.3)
    
    # Voltage distribution
    axes[0, 1].hist(data['voltage'], bins=30, color='#00a8ff', alpha=0.7, edgecolor='black')
    axes[0, 1].set_title('Voltage Distribution', fontsize=14, fontweight='bold')
    axes[0, 1].set_xlabel('Voltage (V)')
    axes[0, 1].set_ylabel('Frequency')
    axes[0, 1].grid(True, alpha=0.3)
    
    # Current distribution
    axes[0, 2].hist(data['current'], bins=30, color='#7e57c2', alpha=0.7, edgecolor='black')
    axes[0, 2].set_title('Current Distribution', fontsize=14, fontweight='bold')
    axes[0, 2].set_xlabel('Current (A)')
    axes[0, 2].set_ylabel('Frequency')
    axes[0, 2].grid(True, alpha=0.3)
    
    # Temperature distribution
    axes[1, 0].hist(data['temperature'], bins=30, color='#ff3b5c', alpha=0.7, edgecolor='black')
    axes[1, 0].set_title('Temperature Distribution', fontsize=14, fontweight='bold')
    axes[1, 0].set_xlabel('Temperature (°C)')
    axes[1, 0].set_ylabel('Frequency')
    axes[1, 0].grid(True, alpha=0.3)
    
    # Cycles distribution
    axes[1, 1].hist(data['cycles'], bins=30, color='#ffc107', alpha=0.7, edgecolor='black')
    axes[1, 1].set_title('Charging Cycles Distribution', fontsize=14, fontweight='bold')
    axes[1, 1].set_xlabel('Cycles')
    axes[1, 1].set_ylabel('Frequency')
    axes[1, 1].grid(True, alpha=0.3)
    
    # Degradation distribution
    axes[1, 2].hist(data['degradation'], bins=30, color='#e67e22', alpha=0.7, edgecolor='black')
    axes[1, 2].set_title('Degradation Rate Distribution', fontsize=14, fontweight='bold')
    axes[1, 2].set_xlabel('Degradation (%)')
    axes[1, 2].set_ylabel('Frequency')
    axes[1, 2].grid(True, alpha=0.3)
    
    plt.tight_layout()
    plt.savefig('ml-model/data_distribution.png', dpi=300, bbox_inches='tight')
    print("   ✅ Saved: data_distribution.png")
    plt.close()


def visualize_degradation_vs_cycles(data):
    """Visualize how degradation increases with cycles"""
    print("\n📈 Creating degradation vs cycles plot...")
    
    # Group by cycles and get average degradation
    cycle_groups = data.groupby('cycles').agg({
        'degradation': 'mean',
        'soh': 'mean'
    }).reset_index()
    
    fig, axes = plt.subplots(1, 2, figsize=(16, 6))
    
    # Degradation vs Cycles
    axes[0].scatter(data['cycles'], data['degradation'], alpha=0.3, s=20, color='#ff3b5c')
    axes[0].plot(cycle_groups['cycles'], cycle_groups['degradation'], 
                 color='red', linewidth=3, label='Average')
    axes[0].set_xlabel('Charging Cycles', fontsize=12)
    axes[0].set_ylabel('Degradation Rate (%)', fontsize=12)
    axes[0].set_title('Battery Degradation vs Charging Cycles', fontsize=14, fontweight='bold')
    axes[0].legend()
    axes[0].grid(True, alpha=0.3)
    
    # SOH vs Cycles
    axes[1].scatter(data['cycles'], data['soh'], alpha=0.3, s=20, color='#00ff88')
    axes[1].plot(cycle_groups['cycles'], cycle_groups['soh'], 
                 color='green', linewidth=3, label='Average')
    axes[1].axhline(y=80, color='red', linestyle='--', linewidth=2, label='80% SOH Threshold')
    axes[1].set_xlabel('Charging Cycles', fontsize=12)
    axes[1].set_ylabel('State of Health (%)', fontsize=12)
    axes[1].set_title('Battery SOH vs Charging Cycles', fontsize=14, fontweight='bold')
    axes[1].legend()
    axes[1].grid(True, alpha=0.3)
    
    plt.tight_layout()
    plt.savefig('ml-model/degradation_vs_cycles.png', dpi=300, bbox_inches='tight')
    print("   ✅ Saved: degradation_vs_cycles.png")
    plt.close()


def train_degradation_model(data):
    """Train model to predict degradation based on cycles"""
    print("\n🤖 Training Degradation Prediction Model...")
    
    # Prepare data
    X = data[['cycles']]
    y = data['degradation']
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # Train Linear Regression
    model_lr = LinearRegression()
    model_lr.fit(X_train, y_train)
    y_pred_lr = model_lr.predict(X_test)
    
    # Calculate metrics
    mse_lr = mean_squared_error(y_test, y_pred_lr)
    rmse_lr = math.sqrt(mse_lr)
    mae_lr = mean_absolute_error(y_test, y_pred_lr)
    r2_lr = r2_score(y_test, y_pred_lr)
    
    print(f"\n   Linear Regression Performance:")
    print(f"   - R² Score: {r2_lr:.6f} ({r2_lr*100:.2f}%)")
    print(f"   - RMSE: {rmse_lr:.6f}")
    print(f"   - MAE: {mae_lr:.6f}")
    print(f"\n   Model Coefficients:")
    print(f"   - Coefficient: {model_lr.coef_[0]:.10f}")
    print(f"   - Intercept: {model_lr.intercept_:.10f}")
    
    # Train Random Forest for comparison
    model_rf = RandomForestRegressor(n_estimators=100, random_state=42, max_depth=10)
    model_rf.fit(X_train, y_train)
    y_pred_rf = model_rf.predict(X_test)
    
    r2_rf = r2_score(y_test, y_pred_rf)
    rmse_rf = math.sqrt(mean_squared_error(y_test, y_pred_rf))
    
    print(f"\n   Random Forest Performance:")
    print(f"   - R² Score: {r2_rf:.6f} ({r2_rf*100:.2f}%)")
    print(f"   - RMSE: {rmse_rf:.6f}")
    
    return model_lr, model_rf, r2_lr, rmse_lr


def visualize_model_predictions(data, model):
    """Visualize model predictions"""
    print("\n📊 Creating prediction visualization...")
    
    # Get predictions for all data
    X = data[['cycles']].values
    y_actual = data['degradation'].values
    y_pred = model.predict(X)
    
    plt.figure(figsize=(14, 7))
    
    # Scatter plot of actual data
    plt.scatter(data['cycles'], y_actual, alpha=0.3, s=30, 
                label='Actual Data', color='blue')
    
    # Prediction line
    cycles_sorted = np.sort(data['cycles'].unique())
    pred_sorted = model.predict(cycles_sorted.reshape(-1, 1))
    plt.plot(cycles_sorted, pred_sorted, 
             color='red', linewidth=3, label='ML Prediction')
    
    # Threshold lines
    plt.axhline(y=20, color='green', linestyle='--', linewidth=2, 
                label='20% Degradation (80% SOH)')
    
    plt.xlabel('Charging Cycles', fontsize=12)
    plt.ylabel('Degradation Rate (%)', fontsize=12)
    plt.title('ML Model: Degradation Prediction', fontsize=14, fontweight='bold')
    plt.legend(fontsize=10)
    plt.grid(True, alpha=0.3)
    
    plt.tight_layout()
    plt.savefig('ml-model/model_predictions.png', dpi=300, bbox_inches='tight')
    print("   ✅ Saved: model_predictions.png")
    plt.close()


def calculate_battery_metrics(data):
    """Calculate key battery metrics"""
    print("\n📊 Calculating Battery Metrics...")
    
    # Average metrics by cycle ranges
    cycle_ranges = [(0, 200), (200, 400), (400, 600), (600, 800), (800, 1000)]
    
    print("\n   Average Metrics by Cycle Range:")
    print("   " + "="*70)
    
    for start, end in cycle_ranges:
        range_data = data[(data['cycles'] >= start) & (data['cycles'] < end)]
        if len(range_data) > 0:
            print(f"\n   Cycles {start}-{end}:")
            print(f"     • Sessions: {len(range_data)}")
            print(f"     • Avg SOH: {range_data['soh'].mean():.2f}%")
            print(f"     • Avg Degradation: {range_data['degradation'].mean():.2f}%")
            print(f"     • Avg Temperature: {range_data['temperature'].mean():.2f}°C")
            print(f"     • Avg Duration: {range_data['duration'].mean():.2f} min")


def export_model_config(model, data):
    """Export model configuration for website"""
    print("\n💾 Exporting model configuration...")
    
    # Calculate key statistics
    max_cycles = int(data['cycles'].max())
    avg_degradation_rate = model.coef_[0]
    
    # Estimate EOL cycle (when degradation reaches 20% = 80% SOH)
    eol_degradation = 20
    if avg_degradation_rate > 0:
        eol_cycle = int((eol_degradation - model.intercept_) / avg_degradation_rate)
    else:
        eol_cycle = max_cycles
    
    config = f"""// ML Model Configuration - Real EV Data
// Auto-generated from train_model.py using real ESP32 charging data

export const ML_CONFIG = {{
  // Linear Regression Model Coefficients
  DEGRADATION_COEFFICIENT: {model.coef_[0]:.10f},
  DEGRADATION_INTERCEPT: {model.intercept_:.10f},
  
  // Battery Specifications (from real data)
  MAX_CYCLES: {max_cycles},
  EOL_CYCLE: {eol_cycle},  // Cycle at 20% degradation (80% SOH)
  EOL_THRESHOLD: 80,  // 80% SOH threshold
  
  // Data Statistics
  AVG_VOLTAGE: {data['voltage'].mean():.2f},  // V
  AVG_CURRENT: {data['current'].mean():.2f},  // A
  AVG_TEMP: {data['temperature'].mean():.2f},  // °C
  AVG_DURATION: {data['duration'].mean():.2f},  // min
}};

// Prediction Functions
export function predictDegradation(cycles: number): number {{
  return ML_CONFIG.DEGRADATION_COEFFICIENT * cycles + ML_CONFIG.DEGRADATION_INTERCEPT;
}}

export function calculateSOH(cycles: number): number {{
  const degradation = predictDegradation(cycles);
  return Math.max(0, 100 - degradation);
}}

export function calculateRUL(cycles: number): number {{
  return Math.max(0, ML_CONFIG.EOL_CYCLE - cycles);
}}

export function getBatteryStatus(soh: number): {{
  status: "excellent" | "good" | "fair" | "critical";
  text: string;
  color: string;
}} {{
  if (soh >= 90) return {{ status: "excellent", text: "Excellent", color: "#00ff88" }};
  if (soh >= 80) return {{ status: "good", text: "Good", color: "#00a8ff" }};
  if (soh >= 70) return {{ status: "fair", text: "Fair", color: "#ffc107" }};
  return {{ status: "critical", text: "Replace Soon", color: "#ff3b5c" }};
}}
"""
    
    with open('ml-model/model_config.ts', 'w') as f:
        f.write(config)
    
    print("   ✅ Saved: model_config.ts")
    print(f"   • EOL Cycle: {eol_cycle}")
    print(f"   • Degradation Rate: {avg_degradation_rate:.6f}% per cycle")


def print_summary(data, model, r2, rmse):
    """Print comprehensive summary"""
    print("\n" + "="*80)
    print("EV BATTERY HEALTH ML MODEL - TRAINING SUMMARY")
    print("="*80)
    
    print(f"\n📊 DATASET:")
    print(f"   - Total sessions: {len(data):,}")
    print(f"   - Cycle range: {data['cycles'].min():.0f} - {data['cycles'].max():.0f}")
    print(f"   - SOH range: {data['soh'].min():.2f}% - {data['soh'].max():.2f}%")
    
    print(f"\n🔋 BATTERY METRICS:")
    print(f"   - Average SOH: {data['soh'].mean():.2f}%")
    print(f"   - Average Degradation: {data['degradation'].mean():.2f}%")
    print(f"   - Average Voltage: {data['voltage'].mean():.2f}V")
    print(f"   - Average Current: {data['current'].mean():.2f}A")
    print(f"   - Average Temperature: {data['temperature'].mean():.2f}°C")
    
    print(f"\n🤖 MODEL PERFORMANCE:")
    print(f"   - R² Score: {r2:.6f} ({r2*100:.2f}%)")
    print(f"   - RMSE: {rmse:.6f}%")
    print(f"   - Degradation Rate: {model.coef_[0]:.6f}% per cycle")
    
    print("\n📁 GENERATED FILES:")
    print("   ✅ data_distribution.png")
    print("   ✅ degradation_vs_cycles.png")
    print("   ✅ model_predictions.png")
    print("   ✅ model_config.ts")
    
    print("\n" + "="*80)
    print("✅ TRAINING COMPLETE!")
    print("="*80)


def main():
    """Main training pipeline"""
    print("="*80)
    print("🔋 EV BATTERY HEALTH ML MODEL TRAINING")
    print("   Using Real ESP32 Charging Data")
    print("="*80)
    
    # Load and clean data
    data = load_and_clean_data()
    
    # Calculate SOH
    data = calculate_soh(data)
    
    # Visualize data distribution
    visualize_data_distribution(data)
    
    # Visualize degradation vs cycles
    visualize_degradation_vs_cycles(data)
    
    # Train model
    model, model_rf, r2, rmse = train_degradation_model(data)
    
    # Visualize predictions
    visualize_model_predictions(data, model)
    
    # Calculate metrics
    calculate_battery_metrics(data)
    
    # Export config
    export_model_config(model, data)
    
    # Print summary
    print_summary(data, model, r2, rmse)


if __name__ == "__main__":
    main()







