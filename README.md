# Nutramax: a free calorie, macro and micronutrient coach

A HealthifyMe/MacroFactor-style tracker for Android and iOS, built with Expo (React Native).
It has **no backend**. Your profile, logs, weights and targets are stored on the phone (AsyncStorage), and all maths runs on the phone.

## Features
- Onboarding → calorie and macro targets (Mifflin–St Jeor BMR × activity, goal rate in kg/week, protein 1.8–2.0 g/kg)
- Food diary by meal with a calorie ring and protein/carbs/fat/fibre bars
- **Micronutrients**: sugar, saturated fat, cholesterol, sodium, potassium, calcium, iron, magnesium, zinc, and vitamins A, C, D, B12
  and folate, tracked against ICMR-NIN 2020 needs and WHO/ICMR limits, per day or as a 7-day average
- **Speak a meal (English)**: say "2 rotis and a katori of dal for lunch". The phone's speech service turns it into text,
  Nutramax matches foods, amounts and the meal on-device, and you confirm before it saves.
- 159 built-in Indian and everyday foods with real servings and micronutrients. Works offline.
- Online search and **barcode scanning** via Open Food Facts (free, no API key)
- Custom foods (per 100 g or per serving, optional micronutrients, optional barcode link), quick add, recents, copy previous day
- Water and weigh-in tracking
- **Adaptive expenditure (MacroFactor-style)**: weekly check-ins update your targets from your actual intake and weight trend
- **Groups (peer-to-peer, no Nutramax server)**: create a group, invite people by QR or code, and see each other's daily
  calories vs target, streaks, weekly weight change and meals, plus a group chat
- Export/restore a backup as text, manual target override, erase all

## How groups work
- Each phone creates its own Nostr identity key (secp256k1/Schnorr). Each group has a random 256-bit key that lives only inside the invite.
- Updates are encrypted with XChaCha20-Poly1305 under the group key, signed, and posted to free public Nostr relays
  (`relay.damus.io`, `nos.lol`, `relay.primal.net`, `offchain.pub`). Members subscribe to the group's tag and decrypt on their phones.
- Relays can see that an anonymous key posted something and when, but not the content. Anyone holding the invite can read the
  group, and there's no way to revoke someone. To remove a person, start a new group.
- Sharing controls (in Groups): meals on/off; weight change in kg, % only, or hidden.

## Build the APK (GitHub Actions)
Every push to `main` builds a release APK. Open **Actions → Build Android APK → latest run → Artifacts → nutramax-apk**.
It's signed with a test key: fine for your phone and friends, not for the Play Store.

## Run locally
Voice input needs a native module, so **Expo Go can't run this app any more**. Use a development build:
```bash
npm install
npx expo install --fix
npx expo run:android      # needs Android Studio / SDK
```

## Build with EAS (optional)
```bash
npm install -g eas-cli && eas login
npm run build:apk          # Android APK
npm run build:ios          # iOS, needs an Apple Developer account (US$99/year)
```

## Project layout
```
App.js                    navigation (tabs + stack), providers
src/store.js              on-device state + persistence
src/calc.js               BMR/TDEE, targets, micronutrient targets, trend weight, adaptive expenditure
src/foods.js              built-in food list + local search
src/foodsMicro.js         micronutrients for the built-in foods
src/voice.js              spoken sentence → food items parser
src/openfoodfacts.js      barcode lookup + online search (macros and label micros)
src/groups/crypto.js      identity keys, group encryption, event signing, invites
src/groups/relay.js       minimal Nostr relay client (WebSocket)
src/groups/sync.js        group sync engine (status, chat)
src/screens/*             Onboarding, Diary, AddFood, FoodDetail, Scanner, CustomFood, Voice, Micros,
                          Progress, Groups, GroupDetail, QRScan, Settings
```

## Data sources and notes
- Built-in food values (macros and micros) are typical home-style averages estimated from IFCT 2017 and USDA references.
  They are not imported from a dataset; recipes vary, especially in oil, ghee and salt.
- Packaged foods come from Open Food Facts (ODbL licence; attribution in the About section). Micronutrients show only when the label lists them.
- Speech recognition uses the phone's own service (Google on Android, Apple on iOS), which may process audio online.
- Not medical advice.
