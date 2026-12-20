# Password Generator

A privacy-first React Native app built with Expo. Android is the first release target, with iOS support kept in the project.

## Included in the first build

- Adjustable password length (4–64 characters)
- Uppercase, lowercase, numbers, and symbols
- Cryptographically secure random generation with unbiased selection
- At least one character from every enabled character category
- Option to exclude confusing characters (O, 0, I, l, 1)
- Password strength feedback
- One-tap copy, marked sensitive on supported Android versions
- Offline password generation; no account or server required

## Development

Requirements: Node.js 22.13 or newer (Node.js LTS recommended).

```bash
npm install
npx expo start
```

Install Expo Go on your Android phone and scan the QR code to preview the app. If Expo Go reports an SDK mismatch, install the matching Expo Go version or use an EAS development build.

## Privacy

Passwords are generated on-device using Expo Crypto. The app does not send generated passwords to a server. Copying uses the device clipboard and marks the copied value as sensitive on Android where supported.

## Build an Android APK

After the app has been tested, configure EAS Build and create an Android preview APK. Production Play Store builds should be created only after final device testing.
