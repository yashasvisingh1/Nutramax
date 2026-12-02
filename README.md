# Thali: a free calorie and macro coach

A HealthifyMe/MacroFactor-style tracker for Android and iOS, built with Expo (React Native).
It has **no backend**. Your profile, logs, weights and targets are stored on the phone (AsyncStorage) and all maths runs on the phone.

## Features
- Onboarding → calorie and macro targets (Mifflin–St Jeor BMR × activity, goal rate in kg/week, protein 1.8–2.0 g/kg)
- Food diary by meal (Breakfast, Lunch, Snacks, Dinner) with a calorie ring and protein/carbs/fat/fibre bars
- ~160 built-in Indian and everyday foods with real servings (roti, katori, idli, plate…). Works offline.
- Online search and **barcode scanning** via Open Food Facts (free, no API key)
- Custom foods (per 100 g or per serving, optionally linked to a barcode), quick add, recents, copy previous day
- Water and weigh-in tracking
- **Adaptive expenditure (MacroFactor-style)**: from the last 21 days of intake and weigh-ins it works out what you actually burn
  (avg intake − weight change × 7700 kcal/kg), blends that with the previous estimate, and a weekly check-in updates your targets
- Smoothed trend-weight chart, 7-day calorie chart
- Manual target override, export/restore backup as text, erase all

## Run it on your phone (5 minutes)
1. Install Node.js 20+.
2. In this folder:
   ```bash
   npm install
   npx expo install --fix     # aligns package versions with your Expo SDK
   npx expo start
   ```
3. Install **Expo Go** on your phone and scan the QR code.

## Build installable apps (free Expo account)
```bash
npm install -g eas-cli
eas login
eas build:configure
```
- **Android APK** (side-load or share): `npm run build:apk`
- **Play Store (AAB)**: `npm run build:android`, then `eas submit -p android`. A Google Play developer account costs a one-time US$25.
- **iOS**: `npm run build:ios`, then `eas submit -p ios`. Apple charges US$99/year for a developer account, which is
  required for TestFlight/App Store and for installing on an iPhone outside Expo Go.

Before you publish, change `com.yourname.thali` in `app.json` to your own ID, and add `icon` / `splash` images in `app.json`.

## Project layout
```
App.js                    navigation (tabs + stack), onboarding gate
src/store.js              on-device state + persistence
src/calc.js               BMR/TDEE, targets, trend weight, adaptive expenditure
src/foods.js              built-in food list + local search
src/openfoodfacts.js      barcode lookup + online search
src/components/ui.js      buttons, chips, ring, bars, charts (react-native-svg)
src/screens/*             Onboarding, Diary, AddFood, FoodDetail, Scanner, CustomFood, Progress, Settings
```

## Notes
- Built-in values are typical home-style averages. Recipes vary, especially in oil and ghee. Create your own versions for foods you eat often.
- Open Food Facts data is under the ODbL licence. The About screen gives attribution; keep it if you publish.
- AI photo food recognition is left out because every vision API costs money per request.
- Not medical advice.
