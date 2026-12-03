# Memento for iOS

A native iOS shell (Capacitor 8) around the live web app, plus native notifications so deadline
alarms fire when the app is closed. Bundle id: `com.mementoclock.app`.

## Ship to TestFlight without a Mac

1. Apple Developer Program account (99 USD/year).
2. App Store Connect: create the app with bundle id `com.mementoclock.app`, then create an API key
   (Users and Access → Integrations → App Store Connect API).
3. codemagic.io: connect this GitHub repository, add the API key as an integration named `memento_asc`.
4. Start the `ios-testflight` workflow (`codemagic.yaml` at the repository root). The build lands in TestFlight.

## With a Mac

```bash
npm install
```

```bash
npx cap sync ios
```

```bash
npx cap open ios
```

Then Product → Archive → Distribute App in Xcode.

## Review notes

- In-app purchase is required for digital subscriptions bought inside an iOS app, so the app hides the
  checkout (`S.native` in `core.js`). Ads are also hidden inside the app for now.
- Account deletion is in You → Delete account (guideline 5.1.1(v)).
- Privacy policy URL: `https://dong-ho-doi-nguoi.vercel.app/terms#privacy`.
