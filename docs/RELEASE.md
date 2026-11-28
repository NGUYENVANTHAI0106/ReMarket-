# ReMarket Release

## Android
1. Generate native project: `pnpm prebuild --platform android`.
2. Set `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` as GitHub Actions secrets.
3. The workflow decodes the key to an ignored workspace file and Fastlane passes signing properties to Gradle.
4. Run `fastlane android release`; CI uploads the signed APK and AAB outputs.

The local `fastlane/keystores/remarket-debug.jks` is a development-only key for local signing checks. It is ignored by Git and must not be used for Play Store distribution or supplied as a production signing secret.
For local use only, point `ANDROID_KEYSTORE_PATH` at that file and use alias `remarket-local-debug` with the development-only password `android` for both store and key.

## iOS
1. Generate native project: `pnpm prebuild --platform ios`.
2. Configure Apple Team/API key/certificates or match secrets.
3. Run `fastlane ios release`.
4. Without Apple credentials, the iOS workflow is `BLOCKED_EXTERNAL`.

## CI
Pull requests and pushes to develop/main run lint, typecheck, architecture, unit, performance and web build.
