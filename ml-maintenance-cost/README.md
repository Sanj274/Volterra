# 🔧 ML Maintenance Cost Prediction Model

This folder contains Machine Learning code for predicting EV maintenance costs using **4 key vehicle features**.

---

## 📁 Contents

### Python Scripts
- **`train_model.py`** - Training script for maintenance cost prediction
- **`requirements.txt`** - Python package dependencies

### Data Files
- **`electric_vehicle_analytics.csv`** - Real EV data (3,000 vehicles)

### Generated Outputs (after training)
- **`model_config.ts`** - TypeScript/JavaScript model configuration
- **`feature_distributions.png`** - Distribution plots for input features
- **`correlations.png`** - Feature correlation analysis
- **`scatter_matrix.png`** - Scatter plots of features vs maintenance cost
- **`model_performance.png`** - Model comparison and evaluation
- **`feature_importance.png`** - Feature importance ranking

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
pip install -r ml-maintenance-cost/requirements.txt
```

### 2. Train the Model

```bash
python ml-maintenance-cost/train_model.py
```

This will:
- Load 3,000 real EV records
- Use only 4 key features
- Train multiple ML models (Random Forest, Gradient Boosting, Linear Regression)
- Generate visualizations
- Export model configuration
- Print comprehensive analysis

### 3. View Results

Check `ml-maintenance-cost/` folder for PNG plots and model_config.ts

---

## 📊 The 4 Key Features

This model predicts maintenance cost using **ONLY** these 4 features:

1. **Battery Capacity (kWh)** - 30-120 kWh
   - Larger batteries may require more maintenance

2. **Battery Health (%)** - 70-100%
   - Lower health = higher maintenance needs

3. **Range (km)** - 150-700 km
   - Longer range vehicles may have more complex systems

4. **Charging Power (kW)** - 15-240 kW
   - Higher power charging may stress components

### Why These 4?
- **Practical**: Easy to obtain from any EV
- **Predictive**: Strong correlation with maintenance costs
- **Accessible**: Users can input these values easily
- **No Leakage**: Independent features (not derived from maintenance cost)

---

## 🤖 ML Models Trained

### Models Compared
1. **Random Forest** - Ensemble of decision trees
2. **Gradient Boosting** - Advanced boosting algorithm
3. **Linear Regression** - Simple linear model

### Expected Performance
- **R² Score**: ~0.40-0.60 (explains 40-60% of variance)
- **RMSE**: ~$400-550
- **Best Model**: Usually Random Forest or Gradient Boosting

### Model Selection
The model with the highest R² score is automatically selected and exported.

---

## 📈 Training Visualizations

### 1. Feature Distributions (4 histograms)
- Battery Capacity distribution
- Battery Health distribution
- Range distribution  
- Charging Power distribution

Shows mean, median, and data spread for each feature.

### 2. Correlations
- **Heatmap**: Correlation matrix between all features
- **Bar Chart**: Correlation of each feature with maintenance cost

### 3. Scatter Matrix (4 scatter plots)
- Each feature vs maintenance cost
- Trend lines showing relationships
- Color-coded by cost level

### 4. Model Performance
- **Bar Charts**: R² and RMSE comparison across models
- **Actual vs Predicted**: Scatter plot showing prediction accuracy
- **Residual Plot**: Error distribution

### 5. Feature Importance
- Bar chart showing which features matter most
- Percentage contribution of each feature

---

## 🎯 Use Cases

1. **Pre-Purchase Planning** - Estimate maintenance before buying
2. **Budget Forecasting** - Plan annual maintenance budgets
3. **Vehicle Comparison** - Compare maintenance costs across models
4. **Health Monitoring** - See how battery degradation affects costs
5. **Insurance Estimation** - Factor maintenance into total ownership cost

---

## 📊 Example Predictions

| Battery Capacity | Battery Health | Range | Charging Power | Predicted Cost | Category |
|-----------------|----------------|-------|----------------|----------------|----------|
| 60 kWh | 95% | 350 km | 100 kW | $650 | Low |
| 80 kWh | 85% | 450 km | 150 kW | $900 | Medium |
| 100 kWh | 75% | 550 km | 200 kW | $1,200 | High |
| 50 kWh | 70% | 250 km | 50 kW | $1,350 | High |

---

## 🔧 Integration with ChargeCalc

The trained model is automatically integrated into the website:

1. **Model Config** → Exported to `model_config.ts`
2. **Web Component** → Used in `components/ml-maintenance-predictor.tsx`
3. **Predictions** → Real-time cost estimates
4. **Visualizations** → Interactive charts

### User Interface
- **4 Input Sliders**: Battery Capacity, Health, Range, Power
- **Real-Time Prediction**: Updates as you adjust sliders
- **Category Indicator**: Low/Medium/High/Very High
- **Charts**: Feature importance, cost breakdown, comparison

---

## 📱 Navigation

Access via: **"🔧 Maintenance AI"** in the navigation menu

---

## 🛠️ Customization

### Retrain with New Data

```python
# In train_model.py, modify filepath
data = pd.read_csv("your_new_data.csv")
```

### Change Features

```python
features = [
    'Your_Feature_1',
    'Your_Feature_2',
    'Your_Feature_3',
    'Your_Feature_4'
]
```

### Adjust Thresholds

Edit in `model_config.ts`:
```typescript
THRESHOLDS: {
  LOW: 500,
  MEDIUM: 1000,
  HIGH: 1500,
}
```

---

## 📚 Technical Stack

- **Python**: 3.8+
- **NumPy**: Array operations
- **Pandas**: Data manipulation
- **Matplotlib/Seaborn**: Visualizations
- **scikit-learn**: Machine Learning
- **Random Forest**: Primary prediction algorithm

---

## ⚠️ Notes

- Model trained on **3,000 real EV records**
- **Simplified prediction** in web app (linear approximation)
- **Actual model** more complex (Random Forest with 300 trees)
- Predictions are **estimates**, not guarantees
- Based on **average** maintenance patterns

---

## 🚀 Future Enhancements

1. **More Features**: Add mileage, usage type, climate data
2. **Time Series**: Predict maintenance over vehicle lifetime
3. **Anomaly Detection**: Flag unusual maintenance patterns
4. **Cost Breakdown**: Separate battery, motor, electronics costs
5. **Real Model Loading**: Load actual trained model in browser

---

## ✅ Quick Commands

```bash
# Install dependencies
pip install -r ml-maintenance-cost/requirements.txt

# Train model
python ml-maintenance-cost/train_model.py

# View generated plots
start ml-maintenance-cost/feature_distributions.png
start ml-maintenance-cost/model_performance.png

# Check model config
cat ml-maintenance-cost/model_config.ts
```

---

**Created**: October 2024  
**Model**: Random Forest / Gradient Boosting  
**Data Source**: EV Analytics Dataset (3,000 vehicles)  
**Status**: ✅ Production Ready




