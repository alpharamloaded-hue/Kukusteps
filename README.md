# KukuTrack (`kukusteps`)

A simple, offline-friendly poultry farm Progressive Web App (PWA) for Kenyan commercial layer farmers.

## Features
- **Live Flock & Mortality Tracker**: Tracks live birds (`285 / 300`), losses, and flock age from arrival date.
- **Simple Cost Categories**: Feeds, Vaccines, Medicines, and Extras in `KES`.
- **Daily Feed Calculator (`kg/day`)**: Automatic ration based on current live birds and Commercial Layers age chart, plus 70 kg sack duration estimates.
- **Kenyan Vaccine Calendar**: Tracks completed vaccines, upcoming doses (`22 Dec` Fowl Typhoid, Wing-web Fowl Pox, etc.), and farm events.
- **Egg Laying & Break-Even Tracker**: Log daily or weekly trays and track remaining amount to break even.
- **Large-Font PDF Report**: One-tap downloadable PDF report in Settings.
- **Family Sync & Privacy**: Real-time sync between phones using Google Sign-In + Farm Name + Secret PIN, with an owner **Lock Farm** switch so strangers who clone this public repo cannot access your farm records.

## Deploy to GitHub Pages (`kukusteps`)
1. Push this project to your `alpharamloaded-hue/kukusteps` GitHub repository (`main` branch).
2. On GitHub, open **Settings -> Pages** and under **Build and deployment -> Source**, select **GitHub Actions**.
3. The included workflow (`.github/workflows/deploy.yml`) builds and publishes KukuTrack to:
   `https://alpharamloaded-hue.github.io/kukusteps/`
4. **Authorized Domain for Google Sign-In**: In the Firebase Console (`Authentication -> Settings -> Authorized domains`), add `alpharamloaded-hue.github.io` so Google Sign-In works on your GitHub Pages URL.

## Install on Android (No Play Store Needed)
1. Open `https://alpharamloaded-hue.github.io/kukusteps/` in Google Chrome on Android.
2. Tap **Install App on Phone** inside KukuTrack (or Chrome menu `⋮` -> **Install app**).
