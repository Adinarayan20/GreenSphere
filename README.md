<!-- PROJECT LOGO -->
<br />
<div align="center">
  <a href="https://github.com/your-username/GreenSphere">
    <img src="./assets/images/icon.png" alt="Logo" width="80" height="80">
  </a>

  <h3 align="center">GreenSphere</h3>

  <p align="center">
    A unified digital ecosystem for precision agriculture and resource management.
    <br />
    <br />
    <a href="#getting-started">Quick Start</a>
    ·
    <a href="https://github.com/your-username/GreenSphere/issues">Report Bug</a>
    ·
    <a href="https://github.com/your-username/GreenSphere/issues">Request Feature</a>
  </p>
</div>

<!-- BADGES -->
<p align="center">
  <img src="https://img.shields.io/badge/React%20Native-0.81-61DAFB?logo=react&logoColor=white" alt="React Native" />
  <img src="https://img.shields.io/badge/Expo-SDK%2054-000020?logo=expo&logoColor=white" alt="Expo" />
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Firebase-12.6-FFCA28?logo=firebase&logoColor=black" alt="Firebase" />
  <img src="https://img.shields.io/badge/Platform-Android%20|%20iOS%20|%20Web-brightgreen" alt="Platform" />
</p>

---

<!-- TABLE OF CONTENTS -->
<details>
  <summary>Table of Contents</summary>
  <ol>
    <li><a href="#about-the-project">About The Project</a></li>
    <li><a href="#built-with">Built With</a></li>
    <li><a href="#features">Features</a></li>
    <li>
      <a href="#getting-started">Getting Started</a>
      <ul>
        <li><a href="#prerequisites">Prerequisites</a></li>
        <li><a href="#installation">Installation</a></li>
        <li><a href="#environment-variables">Environment Variables</a></li>
      </ul>
    </li>
    <li><a href="#project-structure">Project Structure</a></li>
    <li><a href="#screenshots">Screenshots</a></li>
    <li><a href="#roadmap">Roadmap</a></li>
    <li><a href="#contributing">Contributing</a></li>
    <li><a href="#license">License</a></li>
    <li><a href="#acknowledgments">Acknowledgments</a></li>
  </ol>
</details>

---

## About The Project

**GreenSphere** is a cross-platform mobile application designed to bridge the digital divide in the agricultural sector. It combines advisory services, a commercial marketplace, and government aid aggregation into a single, farmer-friendly interface — built for reliability even in low-connectivity rural environments.

**Why GreenSphere?**

- Farmers lack access to localized, actionable agricultural data
- High costs of farm machinery prevent modernization for smallholders
- Navigating government subsidy portals is complex and time-consuming
- Most existing solutions fail in areas with poor internet

GreenSphere solves all of these through an offline-first, multi-language platform that works on affordable smartphones.

<p align="right">(<a href="#greensphere">back to top</a>)</p>

## Built With

| Category | Technology |
|---|---|
| Framework | React Native 0.81 · Expo SDK 54 |
| Language | TypeScript 5.9 |
| Routing | Expo Router 6 (file-based) |
| Backend | Firebase (Auth + Cloud Firestore) |
| Payments | Razorpay SDK |
| State / Storage | React Hooks · AsyncStorage |
| Animations | React Native Reanimated 4 |
| Localization | i18n-js · expo-localization |
| APIs | OpenWeatherMap · NewsAPI · Pollinations.ai |

<p align="right">(<a href="#greensphere">back to top</a>)</p>

## Features

**🏠 Home Dashboard**
Real-time weather, agriculture news feed, and quick-access navigation to all modules.

**🌾 Crop Catalog**
500+ crops with search, filtering, rarity badges, and detailed growing information. Images use a 3-tier failover: local assets → Google Drive → AI-generated fallback (zero broken images).

**🤖 Smart Recommendations**
Input soil type and season → get a ranked list of suitable crops via weighted keyword analysis.

**🛒 Equipment Marketplace**
100+ items with a dual-mode system — buy outright or rent by the day. The polymorphic cart handles both pricing models simultaneously.

**💳 Full Checkout Pipeline**
Cart → Delivery Address → Payment Selection (COD / UPI / Card) → Order Confirmation. Includes demo payment flows with realistic UI.

**📋 Government Schemes**
Aggregated subsidies and programs, contextually filtered based on the crop being viewed.

**🌐 Multi-Language**
Full string coverage across English, Hindi (हिंदी), Kannada (ಕನ್ನಡ), and Punjabi (ਪੰਜਾਬੀ). Auto-detects device locale with manual override.

**🔌 Offline-First**
Persistent caching of weather, news, and user data via AsyncStorage — the app remains functional without internet.

<p align="right">(<a href="#greensphere">back to top</a>)</p>

## Getting Started

### Prerequisites

- Node.js ≥ 18
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Android Studio or Xcode (for emulators)
- A Firebase project with **Authentication** and **Firestore** enabled

### Installation

1. Clone the repo
   ```sh
   git clone https://github.com/your-username/GreenSphere.git
   cd GreenSphere
   ```
2. Install dependencies
   ```sh
   npm install
   ```
3. Set up environment variables (see below)
4. Start the dev server
   ```sh
   npx expo start
   ```
5. Run on your target:
   - Press `a` for Android
   - Press `i` for iOS
   - Press `w` for Web

### Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```sh
cp .env.example .env
```

| Variable | Source |
|---|---|
| `EXPO_PUBLIC_FIREBASE_API_KEY` | [Firebase Console](https://console.firebase.google.com) |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase Console |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Firebase Console |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | Firebase Console |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Firebase Console |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | Firebase Console |
| `EXPO_PUBLIC_NEWS_API_KEY` | [newsapi.org](https://newsapi.org) |
| `EXPO_PUBLIC_OPENWEATHER_API_KEY` | [openweathermap.org](https://openweathermap.org/api) |
| `EXPO_PUBLIC_RAZORPAY_KEY_ID` | [Razorpay Dashboard](https://dashboard.razorpay.com) |
| `EXPO_PUBLIC_RAZORPAY_KEY_SECRET` | Razorpay Dashboard |

<p align="right">(<a href="#greensphere">back to top</a>)</p>

## Project Structure

```
GreenSphere/
├── app/                        # Screens (Expo Router)
│   ├── index.tsx               # Entry → redirects to splash
│   ├── splash.tsx              # Animated splash + auth check
│   ├── profile.tsx             # User profile & language toggle
│   ├── cart.tsx                # Shopping cart
│   ├── orders.tsx              # Order history
│   ├── auth/                   # Login, Register, Verify, Forgot Password
│   ├── tabs/                   # Home, Crops, Equipment, Recommend, Schemes
│   ├── checkout/               # Delivery address form
│   ├── payment/                # Payment method selection + demo flows
│   └── order/                  # Order confirmation
├── components/                 # Reusable UI components
│   ├── crop/                   # Crop card & detail
│   ├── equipment/              # Equipment card & detail
│   ├── scheme/                 # Scheme card & detail
│   ├── payment/                # Payment button
│   └── home/                   # Weather, news, quick-action widgets
├── constants/                  # Config, design tokens, crop image mappings
├── lib/                        # Firebase init, helpers, payment service, cart events
├── types/                      # TypeScript declarations
├── assets/                     # Icons, splash, static images
├── i18n.ts                     # 4-language translations (EN, HI, KN, PA)
├── app.json                    # Expo config
└── .env.example                # Environment variable template
```

<p align="right">(<a href="#greensphere">back to top</a>)</p>

## Screenshots

<!-- Replace the placeholder rows below with actual screenshots -->
<!-- Example: ![Home Screen](./screenshots/home.png) -->

| Home | Crops | Equipment | Cart |
|:---:|:---:|:---:|:---:|
| *Coming soon* | *Coming soon* | *Coming soon* | *Coming soon* |

| Recommendations | Schemes | Profile | Checkout |
|:---:|:---:|:---:|:---:|
| *Coming soon* | *Coming soon* | *Coming soon* | *Coming soon* |

<p align="right">(<a href="#greensphere">back to top</a>)</p>

## Roadmap

- [x] Email/password authentication with verification
- [x] Home dashboard — weather, news, quick access
- [x] Crop catalog (500+ entries) with AI image fallback
- [x] Equipment marketplace with buy/rent modes
- [x] Full checkout flow (Cart → Address → Payment → Confirmation)
- [x] Order history and tracking
- [x] Government scheme aggregator with contextual filtering
- [x] Crop recommendation engine
- [x] Multi-language support (EN, HI, KN, PA)
- [ ] Google Sign-In
- [ ] Profile editing
- [ ] Push notifications
- [ ] IoT sensor integration
- [ ] On-device crop disease detection (ML)

See the [open issues](https://github.com/your-username/GreenSphere/issues) for a full list of proposed features and known issues.

<p align="right">(<a href="#greensphere">back to top</a>)</p>

## Contributing

Contributions make the open source community an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

<p align="right">(<a href="#greensphere">back to top</a>)</p>

## License

Distributed under the MIT License. See `LICENSE` for more information.

<p align="right">(<a href="#greensphere">back to top</a>)</p>

## Acknowledgments

- [React Native](https://reactnative.dev/)
- [Expo](https://expo.dev/)
- [Firebase](https://firebase.google.com/)
- [Razorpay](https://razorpay.com/)
- [OpenWeatherMap](https://openweathermap.org/)
- [NewsAPI](https://newsapi.org/)
- [Pollinations.ai](https://pollinations.ai/) — Generative AI image fallback
- [Best-README-Template](https://github.com/othneildrew/Best-README-Template)

<p align="right">(<a href="#greensphere">back to top</a>)</p>
