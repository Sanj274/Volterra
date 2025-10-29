# ⚡ EV Charging Calculator

A comprehensive web application for tracking and analyzing electric vehicle charging costs with ML-powered battery health predictions, real-time ESP32 hardware integration, and environmental impact tracking.

## 🌟 Key Features

### Core Functionality
- **💰 Cost Calculator** - Real-time charging cost calculations with achievements
- **📊 Live Dashboard** - Monitor charging sessions with ThingSpeak integration
- **📅 History** - Complete session tracking with charts and export (CSV/PDF)
- **📈 Statistics** - Advanced analytics with multiple chart types
- **⚙️ Settings** - Customizable defaults and data management

### Advanced Features
- **🧠 AI Battery Health** - ML-powered State of Health (SOH) and Remaining Useful Life (RUL) predictions
- **🔧 AI Maintenance Predictor** - Predict annual maintenance costs using vehicle specs
- **🌍 Carbon Footprint** - Track environmental impact vs gasoline vehicles
- **🔋 Battery Health** - Monitor degradation and charge cycles
- **⚖️ Cost Comparison** - EV vs gasoline cost analysis
- **💰 Energy Savings** - Long-term savings calculator

### Hardware Integration
- **🔌 ESP32 Live** - Real-time data from ESP32 via ThingSpeak
- **🎛️ ESP32 Panel** - Embedded control interface for ESP32 charging hardware
- Auto-import charging sessions from hardware
- Live monitoring of voltage, current, temperature, and SoC

### ML Models
- **Battery Health Model** - Trained on 1,000 real charging sessions
- **Maintenance Cost Model** - Trained on 3,000 EV vehicle records
- Real-time predictions with interactive visualizations

## 🚀 Quick Start

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd ev-charging-calculator

# Install dependencies
npm install
# or
pnpm install

# Run development server
npm run dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
npm run start
```

## 🎯 Usage

1. **Sign up/Login** to access the application
2. **Calculator** - Quick cost calculations
3. **Dashboard** - Real-time session monitoring
4. **History** - View all past sessions with analytics
5. **AI Health** - Check battery health predictions
6. **ESP32 Live** - Connect hardware for automatic data collection

## 🔌 ESP32 Hardware Integration

### ThingSpeak Setup
1. Create a ThingSpeak account and channel
2. Configure ESP32 to upload 9 data fields (voltage, current, SoC, temperature, etc.)
3. In Settings, enter your Channel ID and Read API Key
4. Enable auto-refresh for live monitoring

### ESP32 Panel
1. Navigate to "🎛️ ESP32 Panel"
2. Enter your ESP32's IP address
3. Control your charger directly through the embedded interface

See `ml-battery-health/README.md` and `ml-maintenance-cost/README.md` for ML model details.

## 🤖 Machine Learning Models

### Battery Health Prediction
- **Location**: `ml-battery-health/`
- **Purpose**: Predict battery SOH and RUL
- **Data**: 1,000 real charging sessions
- **Algorithm**: Linear Regression
- **Accuracy**: R² = 0.85

### Maintenance Cost Prediction
- **Location**: `ml-maintenance-cost/`
- **Purpose**: Predict annual maintenance costs
- **Data**: 3,000 EV vehicle records
- **Features**: Battery capacity, health, range, charging power
- **Algorithm**: Random Forest
- **Accuracy**: R² = 0.50

### Training Models (Optional)

```bash
# Battery Health Model
pip install -r ml-battery-health/requirements.txt
python ml-battery-health/train_model.py

# Maintenance Cost Model
pip install -r ml-maintenance-cost/requirements.txt
python ml-maintenance-cost/train_model.py
```

## 📊 Data Export

- **CSV Export** - Complete session history for Excel/Sheets
- **PDF Reports** - Formatted reports with statistics
- **JSON Backup** - Full data backup and restore

## 🛠️ Technology Stack

- **Framework**: Next.js 16 (React 19)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI / shadcn/ui
- **Charts**: Recharts
- **Theme**: next-themes (dark/light mode)
- **ML**: Python (scikit-learn, pandas, matplotlib)

## 📂 Project Structure

```
ev-charging-calculator/
├── app/                      # Next.js app directory
├── components/               # React components
│   ├── auth/                # Login/signup
│   ├── ui/                  # Reusable UI components
│   ├── calculator.tsx       # Cost calculator
│   ├── dashboard.tsx        # Live charging dashboard
│   ├── history.tsx          # Session history
│   ├── statistics.tsx       # Analytics
│   ├── ml-battery-health.tsx        # ML battery predictions
│   ├── ml-maintenance-predictor.tsx # ML cost predictions
│   ├── carbon-footprint.tsx # Environmental impact
│   └── battery-health.tsx   # Battery monitoring
├── ml-battery-health/       # ML battery model
│   ├── train_model.py
│   ├── ev_battery_charging_data.csv
│   └── README.md
├── ml-maintenance-cost/     # ML maintenance model
│   ├── train_model.py
│   ├── electric_vehicle_analytics.csv
│   └── README.md
├── lib/                     # Utilities
└── public/                  # Static assets
```

## 🚀 Deployment

### Vercel (Recommended)

1. Push to GitHub:
```bash
git add .
git commit -m "Initial commit"
git push
```

2. Go to [vercel.com](https://vercel.com)
3. Import your GitHub repository
4. Deploy (auto-configured for Next.js)

### Environment Variables
No environment variables required! All data is stored locally.

## 🌟 Features Highlight

- ✅ **100% Free** - No cost to use
- ✅ **Privacy First** - All data stored locally
- ✅ **No Account Required** - Demo mode available
- ✅ **Dark Mode** - Beautiful theme support
- ✅ **Responsive** - Works on all devices
- ✅ **Achievement System** - Milestone celebrations
- ✅ **Hardware Integration** - ESP32 support
- ✅ **ML Predictions** - AI-powered insights

## 📱 Mobile Support

Fully responsive design with mobile-optimized navigation, touch-friendly controls, and adaptive layouts.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

This project is open source and available under the MIT License.

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org)
- Icons by [Lucide](https://lucide.dev)
- Charts by [Recharts](https://recharts.org)
- UI components by [Radix UI](https://radix-ui.com)

---

Made with ⚡ for EV enthusiasts!

**Start tracking your charging costs smarter today!** 🚗💚
