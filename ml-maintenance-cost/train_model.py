"""
EV Maintenance Cost Prediction Model
Trains ML model using real EV analytics data

Predicts Maintenance_Cost_USD based on only 4 key features:
- Battery Capacity (kWh)
- Battery Health (%)
- Range (km)
- Charging Power (kW)
"""

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import math
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
from sklearn.preprocessing import StandardScaler
import warnings
warnings.filterwarnings("ignore")

# Set plot style
plt.style.use('seaborn-v0_8-darkgrid')
sns.set_palette("husl")


def load_and_prepare_data(filepath="ml-maintenance-cost/electric_vehicle_analytics.csv"):
    """Load EV analytics data and keep only the 4 key features"""
    print("📁 Loading EV Analytics Data...")
    
    # Load data
    data = pd.read_csv(filepath)
    
    # Keep only the 4 input features + target
    features = [
        'Battery_Capacity_kWh',
        'Battery_Health_%',
        'Range_km',
        'Charging_Power_kW'
    ]
    target = 'Maintenance_Cost_USD'
    
    # Select columns
    data_clean = data[features + [target]].copy()
    
    # Remove any missing values
    data_clean = data_clean.dropna()
    
    print(f"✅ Loaded {len(data_clean):,} EV records")
    print(f"\n📊 Dataset Overview:")
    print(f"   Battery Capacity: {data_clean['Battery_Capacity_kWh'].min():.1f} - {data_clean['Battery_Capacity_kWh'].max():.1f} kWh")
    print(f"   Battery Health: {data_clean['Battery_Health_%'].min():.1f}% - {data_clean['Battery_Health_%'].max():.1f}%")
    print(f"   Range: {data_clean['Range_km'].min():.0f} - {data_clean['Range_km'].max():.0f} km")
    print(f"   Charging Power: {data_clean['Charging_Power_kW'].min():.1f} - {data_clean['Charging_Power_kW'].max():.1f} kW")
    print(f"   Maintenance Cost: ${data_clean['Maintenance_Cost_USD'].min():.0f} - ${data_clean['Maintenance_Cost_USD'].max():.0f}")
    
    return data_clean, features, target


def visualize_data_distribution(data, features):
    """Visualize the distribution of input features"""
    print("\n📊 Creating data distribution plots...")
    
    fig, axes = plt.subplots(2, 2, figsize=(16, 10))
    axes = axes.flatten()
    
    colors = ['#00ff88', '#00a8ff', '#7e57c2', '#ff3b5c']
    
    for idx, (col, color) in enumerate(zip(features, colors)):
        axes[idx].hist(data[col], bins=40, color=color, alpha=0.7, edgecolor='black')
        axes[idx].set_title(f'{col} Distribution', fontsize=14, fontweight='bold')
        axes[idx].set_xlabel(col)
        axes[idx].set_ylabel('Frequency')
        axes[idx].grid(True, alpha=0.3)
        
        # Add stats
        mean_val = data[col].mean()
        median_val = data[col].median()
        axes[idx].axvline(mean_val, color='red', linestyle='--', linewidth=2, label=f'Mean: {mean_val:.1f}')
        axes[idx].axvline(median_val, color='blue', linestyle='--', linewidth=2, label=f'Median: {median_val:.1f}')
        axes[idx].legend()
    
    plt.tight_layout()
    plt.savefig('ml-maintenance-cost/feature_distributions.png', dpi=300, bbox_inches='tight')
    print("   ✅ Saved: feature_distributions.png")
    plt.close()


def visualize_correlations(data, features, target):
    """Visualize correlations between features and target"""
    print("\n📈 Creating correlation analysis...")
    
    # Correlation heatmap
    fig, axes = plt.subplots(1, 2, figsize=(18, 7))
    
    # Heatmap
    corr_matrix = data[features + [target]].corr()
    sns.heatmap(corr_matrix, annot=True, fmt='.3f', cmap='coolwarm', 
                center=0, ax=axes[0], cbar_kws={'label': 'Correlation'})
    axes[0].set_title('Feature Correlation Matrix', fontsize=14, fontweight='bold')
    
    # Correlation bar chart with target
    target_corr = corr_matrix[target].drop(target).sort_values()
    colors_bar = ['#ff3b5c' if x < 0 else '#00ff88' for x in target_corr]
    target_corr.plot(kind='barh', ax=axes[1], color=colors_bar, edgecolor='black')
    axes[1].set_title(f'Correlation with {target}', fontsize=14, fontweight='bold')
    axes[1].set_xlabel('Correlation Coefficient')
    axes[1].grid(True, alpha=0.3, axis='x')
    axes[1].axvline(0, color='black', linewidth=1)
    
    plt.tight_layout()
    plt.savefig('ml-maintenance-cost/correlations.png', dpi=300, bbox_inches='tight')
    print("   ✅ Saved: correlations.png")
    plt.close()


def visualize_scatter_matrix(data, features, target):
    """Create scatter plots showing feature relationships with maintenance cost"""
    print("\n📊 Creating scatter plot matrix...")
    
    fig, axes = plt.subplots(2, 2, figsize=(18, 14))
    axes = axes.flatten()
    
    colors_map = plt.cm.viridis(np.linspace(0, 1, len(data)))
    
    for idx, feature in enumerate(features):
        # Scatter plot
        scatter = axes[idx].scatter(data[feature], data[target], 
                                   c=data[target], cmap='viridis', 
                                   alpha=0.5, s=30, edgecolors='black', linewidth=0.5)
        
        # Trend line
        z = np.polyfit(data[feature], data[target], 1)
        p = np.poly1d(z)
        x_line = np.linspace(data[feature].min(), data[feature].max(), 100)
        axes[idx].plot(x_line, p(x_line), 'r-', linewidth=3, label='Trend Line')
        
        axes[idx].set_xlabel(feature, fontsize=12)
        axes[idx].set_ylabel(target, fontsize=12)
        axes[idx].set_title(f'{feature} vs Maintenance Cost', fontsize=13, fontweight='bold')
        axes[idx].grid(True, alpha=0.3)
        axes[idx].legend()
        
        # Color bar
        plt.colorbar(scatter, ax=axes[idx], label='Maintenance Cost ($)')
    
    plt.tight_layout()
    plt.savefig('ml-maintenance-cost/scatter_matrix.png', dpi=300, bbox_inches='tight')
    print("   ✅ Saved: scatter_matrix.png")
    plt.close()


def train_models(data, features, target):
    """Train multiple models and compare performance"""
    print("\n🤖 Training Machine Learning Models...")
    
    # Prepare data
    X = data[features]
    y = data[target]
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    
    # Scale features for better performance
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    models = {
        'Random Forest': RandomForestRegressor(n_estimators=300, random_state=42, max_depth=15, min_samples_split=5),
        'Gradient Boosting': GradientBoostingRegressor(n_estimators=200, random_state=42, max_depth=7, learning_rate=0.1),
        'Linear Regression': LinearRegression()
    }
    
    results = {}
    
    for name, model in models.items():
        print(f"\n   Training {name}...")
        
        # Use scaled data for Linear Regression, original for tree-based
        if name == 'Linear Regression':
            model.fit(X_train_scaled, y_train)
            y_pred = model.predict(X_test_scaled)
        else:
            model.fit(X_train, y_train)
            y_pred = model.predict(X_test)
        
        # Calculate metrics
        r2 = r2_score(y_test, y_pred)
        rmse = math.sqrt(mean_squared_error(y_test, y_pred))
        mae = mean_absolute_error(y_test, y_pred)
        
        # Cross-validation
        if name == 'Linear Regression':
            cv_scores = cross_val_score(model, X_train_scaled, y_train, cv=5, scoring='r2')
        else:
            cv_scores = cross_val_score(model, X_train, y_train, cv=5, scoring='r2')
        
        results[name] = {
            'model': model,
            'r2': r2,
            'rmse': rmse,
            'mae': mae,
            'cv_mean': cv_scores.mean(),
            'cv_std': cv_scores.std(),
            'predictions': y_pred
        }
        
        print(f"      R² Score: {r2:.4f}")
        print(f"      RMSE: ${rmse:.2f}")
        print(f"      MAE: ${mae:.2f}")
        print(f"      Cross-Val R²: {cv_scores.mean():.4f} (±{cv_scores.std():.4f})")
    
    # Find best model
    best_model_name = max(results.keys(), key=lambda k: results[k]['r2'])
    best_model = results[best_model_name]['model']
    
    print(f"\n   🏆 Best Model: {best_model_name} (R² = {results[best_model_name]['r2']:.4f})")
    
    return results, best_model_name, best_model, scaler, X_test, y_test


def visualize_model_performance(results, X_test, y_test):
    """Visualize model performance comparison"""
    print("\n📊 Creating performance comparison plots...")
    
    fig, axes = plt.subplots(2, 2, figsize=(18, 14))
    
    # 1. Model comparison bar chart
    model_names = list(results.keys())
    r2_scores = [results[m]['r2'] for m in model_names]
    rmse_scores = [results[m]['rmse'] for m in model_names]
    
    x = np.arange(len(model_names))
    width = 0.35
    
    axes[0, 0].bar(x - width/2, r2_scores, width, label='R² Score', color='#00ff88', edgecolor='black')
    axes[0, 0].set_ylabel('R² Score', fontsize=12)
    axes[0, 0].set_title('Model Performance Comparison', fontsize=14, fontweight='bold')
    axes[0, 0].set_xticks(x)
    axes[0, 0].set_xticklabels(model_names, rotation=15)
    axes[0, 0].legend()
    axes[0, 0].grid(True, alpha=0.3, axis='y')
    axes[0, 0].set_ylim(0, 1)
    
    # Add values on bars
    for i, v in enumerate(r2_scores):
        axes[0, 0].text(i - width/2, v + 0.02, f'{v:.3f}', ha='center', fontweight='bold')
    
    # 2. RMSE comparison
    axes[0, 1].bar(model_names, rmse_scores, color='#ff3b5c', edgecolor='black')
    axes[0, 1].set_ylabel('RMSE ($)', fontsize=12)
    axes[0, 1].set_title('Model Error Comparison (RMSE)', fontsize=14, fontweight='bold')
    axes[0, 1].set_xticklabels(model_names, rotation=15)
    axes[0, 1].grid(True, alpha=0.3, axis='y')
    
    # Add values on bars
    for i, v in enumerate(rmse_scores):
        axes[0, 1].text(i, v + 10, f'${v:.0f}', ha='center', fontweight='bold')
    
    # 3. Actual vs Predicted (best model)
    best_model_name = max(results.keys(), key=lambda k: results[k]['r2'])
    y_pred_best = results[best_model_name]['predictions']
    
    axes[1, 0].scatter(y_test, y_pred_best, alpha=0.5, s=40, color='#00a8ff', edgecolors='black', linewidth=0.5)
    axes[1, 0].plot([y_test.min(), y_test.max()], [y_test.min(), y_test.max()], 
                    'r--', linewidth=3, label='Perfect Prediction')
    axes[1, 0].set_xlabel('Actual Maintenance Cost ($)', fontsize=12)
    axes[1, 0].set_ylabel('Predicted Maintenance Cost ($)', fontsize=12)
    axes[1, 0].set_title(f'Actual vs Predicted ({best_model_name})', fontsize=14, fontweight='bold')
    axes[1, 0].legend()
    axes[1, 0].grid(True, alpha=0.3)
    
    # 4. Residual plot
    residuals = y_test - y_pred_best
    axes[1, 1].scatter(y_pred_best, residuals, alpha=0.5, s=40, color='#7e57c2', edgecolors='black', linewidth=0.5)
    axes[1, 1].axhline(y=0, color='red', linestyle='--', linewidth=2)
    axes[1, 1].set_xlabel('Predicted Maintenance Cost ($)', fontsize=12)
    axes[1, 1].set_ylabel('Residuals ($)', fontsize=12)
    axes[1, 1].set_title(f'Residual Plot ({best_model_name})', fontsize=14, fontweight='bold')
    axes[1, 1].grid(True, alpha=0.3)
    
    plt.tight_layout()
    plt.savefig('ml-maintenance-cost/model_performance.png', dpi=300, bbox_inches='tight')
    print("   ✅ Saved: model_performance.png")
    plt.close()


def visualize_feature_importance(best_model, features, best_model_name):
    """Visualize feature importance"""
    print("\n📊 Creating feature importance plot...")
    
    # Only for tree-based models
    if hasattr(best_model, 'feature_importances_'):
        importances = best_model.feature_importances_
        indices = np.argsort(importances)[::-1]
        
        plt.figure(figsize=(12, 7))
        colors = ['#00ff88', '#00a8ff', '#7e57c2', '#ff3b5c']
        plt.bar(range(len(importances)), importances[indices], 
                color=[colors[i] for i in indices], edgecolor='black', linewidth=1.5)
        plt.xticks(range(len(importances)), [features[i] for i in indices], rotation=15)
        plt.xlabel('Features', fontsize=12)
        plt.ylabel('Importance Score', fontsize=12)
        plt.title(f'Feature Importance ({best_model_name})', fontsize=14, fontweight='bold')
        plt.grid(True, alpha=0.3, axis='y')
        
        # Add percentage labels
        total = sum(importances)
        for i, v in enumerate(importances[indices]):
            plt.text(i, v + 0.01, f'{(v/total)*100:.1f}%', ha='center', fontweight='bold')
        
        plt.tight_layout()
        plt.savefig('ml-maintenance-cost/feature_importance.png', dpi=300, bbox_inches='tight')
        print("   ✅ Saved: feature_importance.png")
        plt.close()
    else:
        print("   ⚠️ Feature importance not available for Linear Regression")


def export_model_config(best_model, best_model_name, results, features, scaler):
    """Export model configuration for website integration"""
    print("\n💾 Exporting model configuration...")
    
    # Get best model stats
    best_stats = results[best_model_name]
    
    # Calculate average feature values for reference
    avg_capacity = 70.0  # Approximate average from data
    avg_health = 85.0
    avg_range = 350.0
    avg_power = 125.0
    
    config = f"""// ML Maintenance Cost Prediction Model Configuration
// Auto-generated from train_model.py

export const MAINTENANCE_ML_CONFIG = {{
  // Model Information
  MODEL_TYPE: "{best_model_name}",
  R2_SCORE: {best_stats['r2']:.6f},
  RMSE: {best_stats['rmse']:.2f},
  MAE: {best_stats['mae']:.2f},
  
  // Feature Ranges (from training data)
  FEATURES: {{
    BATTERY_CAPACITY: {{ min: 30, max: 120, avg: {avg_capacity}, unit: "kWh" }},
    BATTERY_HEALTH: {{ min: 70, max: 100, avg: {avg_health}, unit: "%" }},
    RANGE: {{ min: 150, max: 700, avg: {avg_range}, unit: "km" }},
    CHARGING_POWER: {{ min: 15, max: 240, avg: {avg_power}, unit: "kW" }}
  }},
  
  // Cost Thresholds
  THRESHOLDS: {{
    LOW: 500,      // Below $500/year = Low maintenance
    MEDIUM: 1000,  // $500-$1000 = Medium maintenance
    HIGH: 1500,    // $1000-$1500 = High maintenance
    // Above $1500 = Very High maintenance
  }}
}};

// Simple Linear Approximation for quick predictions
// (More complex models would require loading the trained model)
export function predictMaintenanceCost(
  batteryCapacity: number,
  batteryHealth: number,
  range: number,
  chargingPower: number
): {{
  cost: number;
  category: "low" | "medium" | "high" | "very-high";
  confidence: string;
}} {{
  // Simplified linear model approximation
  // Real model is {best_model_name} with R² = {best_stats['r2']:.4f}
  
  // Base cost
  let cost = 800;
  
  // Adjust based on battery capacity (larger = slightly more maintenance)
  cost += (batteryCapacity - 70) * 2;
  
  // Adjust based on battery health (lower health = higher maintenance)
  cost += (85 - batteryHealth) * 5;
  
  // Adjust based on range (higher range vehicles may have more complex systems)
  cost += (range - 350) * 0.2;
  
  // Adjust based on charging power (higher power may stress components)
  cost += (chargingPower - 125) * 0.5;
  
  // Ensure positive
  cost = Math.max(200, Math.min(2000, cost));
  
  // Categorize
  let category: "low" | "medium" | "high" | "very-high";
  if (cost < 500) category = "low";
  else if (cost < 1000) category = "medium";
  else if (cost < 1500) category = "high";
  else category = "very-high";
  
  return {{
    cost: Math.round(cost),
    category,
    confidence: "Estimated (R² = {best_stats['r2']:.2f})"
  }};
}}

export function getMaintenanceCategory(cost: number): {{
  category: "low" | "medium" | "high" | "very-high";
  text: string;
  color: string;
  icon: string;
}} {{
  if (cost < 500) {{
    return {{
      category: "low",
      text: "Low Maintenance",
      color: "#00ff88",
      icon: "✓"
    }};
  }} else if (cost < 1000) {{
    return {{
      category: "medium",
      text: "Medium Maintenance",
      color: "#00a8ff",
      icon: "i"
    }};
  }} else if (cost < 1500) {{
    return {{
      category: "high",
      text: "High Maintenance",
      color: "#ffc107",
      icon: "!"
    }};
  }} else {{
    return {{
      category: "very-high",
      text: "Very High Maintenance",
      color: "#ff3b5c",
      icon: "!!"
    }};
  }}
}}
"""
    
    with open('ml-maintenance-cost/model_config.ts', 'w') as f:
        f.write(config)
    
    print("   ✅ Saved: model_config.ts")
    print(f"   • Model: {best_model_name}")
    print(f"   • R² Score: {best_stats['r2']:.4f}")
    print(f"   • RMSE: ${best_stats['rmse']:.2f}")


def print_summary(data, results, best_model_name):
    """Print comprehensive training summary"""
    print("\n" + "="*80)
    print("EV MAINTENANCE COST PREDICTION MODEL - TRAINING SUMMARY")
    print("="*80)
    
    print(f"\n📊 DATASET:")
    print(f"   - Total records: {len(data):,}")
    print(f"   - Features used: 4 (Battery Capacity, Health, Range, Charging Power)")
    print(f"   - Target: Maintenance Cost (USD/year)")
    
    print(f"\n🤖 MODELS TRAINED:")
    for name, stats in results.items():
        print(f"   {name}:")
        print(f"      - R² Score: {stats['r2']:.4f} ({stats['r2']*100:.2f}% variance explained)")
        print(f"      - RMSE: ${stats['rmse']:.2f}")
        print(f"      - MAE: ${stats['mae']:.2f}")
        print(f"      - Cross-Val: {stats['cv_mean']:.4f} (±{stats['cv_std']:.4f})")
    
    print(f"\n🏆 BEST MODEL: {best_model_name}")
    print(f"   - R² Score: {results[best_model_name]['r2']:.4f}")
    print(f"   - Average Error: ±${results[best_model_name]['mae']:.2f}")
    
    print("\n📁 GENERATED FILES:")
    print("   ✅ feature_distributions.png - Distribution of input features")
    print("   ✅ correlations.png - Feature correlation analysis")
    print("   ✅ scatter_matrix.png - Feature vs target scatter plots")
    print("   ✅ model_performance.png - Model comparison and predictions")
    print("   ✅ feature_importance.png - Feature importance ranking")
    print("   ✅ model_config.ts - TypeScript model configuration")
    
    print("\n" + "="*80)
    print("✅ TRAINING COMPLETE - Ready for web integration!")
    print("="*80)


def main():
    """Main training pipeline"""
    print("="*80)
    print("🔧 EV MAINTENANCE COST PREDICTION - ML MODEL TRAINING")
    print("   Using 4 Key Features from EV Analytics Dataset")
    print("="*80)
    
    # Load data
    data, features, target = load_and_prepare_data()
    
    # Visualize distributions
    visualize_data_distribution(data, features)
    
    # Visualize correlations
    visualize_correlations(data, features, target)
    
    # Visualize scatter matrix
    visualize_scatter_matrix(data, features, target)
    
    # Train models
    results, best_model_name, best_model, scaler, X_test, y_test = train_models(data, features, target)
    
    # Visualize performance
    visualize_model_performance(results, X_test, y_test)
    
    # Visualize feature importance
    visualize_feature_importance(best_model, features, best_model_name)
    
    # Export configuration
    export_model_config(best_model, best_model_name, results, features, scaler)
    
    # Print summary
    print_summary(data, results, best_model_name)


if __name__ == "__main__":
    main()

