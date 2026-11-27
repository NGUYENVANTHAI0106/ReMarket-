# ReMarket Release

## Android
1. Generate native project: `pnpm prebuild --platform android`.
2. Provide `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
3. Configure the Gradle signing config in `android/app/build.gradle`.
4. Run `fastlane android release`.

## iOS
1. Generate native project: `pnpm prebuild --platform ios`.
2. Configure Apple Team/API key/certificates or match secrets.
3. Run `fastlane ios release`.
4. Without Apple credentials, the iOS workflow is `BLOCKED_EXTERNAL`.

## CI
Pull requests and pushes to develop/main run lint, typecheck, architecture, unit, performance and web build.
