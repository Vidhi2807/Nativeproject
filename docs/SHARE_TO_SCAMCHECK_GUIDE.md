# Smart Scam Detection — Share to ScamCheck & Build Guide

## 1. Architecture Overview (Reusing Existing ScamCheck Modules)

ScamCheck integrates OS Share-Sheet reception and tap-only Clipboard inspection directly into its existing flow—without creating a separate app, duplicate analyzer, or second history store:

1. **Incoming Share Listener** (`frontend/App.js`)
   - Wraps the app in `<ShareIntentProvider>` (`expo-share-intent`) with `disabled: Constants?.appOwnership === 'expo'`.
   - Uses `parseIncomingSharePayload()` (`frontend/src/services/shareIntake.js`) to inspect shared text/URLs, ignore empty payloads, block/warn on unsupported file/media shares, and deduplicate repeated events within `2.5s`.
   - Handles both cold-starts (waits until `SplashScreen` finishes and `navigationRef.isReady()` is `true`) and backgrounded app resumes, then opens `ScanMessage` / `ScanLink` (`ScanScreen.js`) with `{ mode, prefillText, intakeSource: 'share', intakeId }`.
2. **Smart Clipboard Action** (`HomeScreen.js` & `ScanScreen.js`)
   - **Check Clipboard** reads `Clipboard.getStringAsync()` **only** when explicitly tapped by the user (never in background hooks).
   - `classifyInputContent()` detects whether the copied string is a standalone URL (`mode: 'link'`) or message text (`mode: 'message'`), populates `ScanScreen`, and displays a confirmation banner so the user can review and tap **Analyze**.
3. **Existing Analysis, Backend & MongoDB Flow** (`AnalysisScreen.js` → `api.js` → `backend/server.js`)
   - Once the user taps **Analyze**, ScamCheck runs `analyzeContent({ text, mode, useBackend, apiUrl })`, calling `POST /api/analyze` (saving masked `ScanLog` entries to MongoDB) or falling back seamlessly to `analyzeMessageLocally()`, and shows `ResultScreen.js`.

---

## 2. Package Installation & Expo SDK 58 Compatibility

- Expo SDK in `frontend/package.json`: `~58.1.0`
- Compatible share-intent & linking packages installed:
  ```powershell
  cd "d:\Native Project\Nativeproject\frontend"
  npx expo install expo-share-intent expo-linking expo-constants
  ```
- Plugin configuration in `frontend/app.json`:
  - `"scheme": "scamcheck"`
  - `"ios": { "bundleIdentifier": "com.scamcheck.app" }`
  - `"plugins": [["expo-share-intent", { "iosActivationRules": { "NSExtensionActivationSupportsText": true, "NSExtensionActivationSupportsWebURLWithMaxCount": 1 }, "androidIntentFilters": ["text/*"] }]]`

---

## 3. Android & iOS Compatibility Notes

### Android (`ACTION_SEND` for `text/*`)
- Supported source apps on Android include WhatsApp, SMS/Messages, Chrome, Gmail (when sharing links/selected text), and other apps emitting `text/plain` / `text/*` share intents.
- Because `Expo Go` cannot inject custom `<intent-filter>` entries into AndroidManifest, **Share from other apps requires a Development Build or standalone APK**:
  ```powershell
  cd "d:\Native Project\Nativeproject\frontend"
  npx expo prebuild --clean
  npx expo run:android
  ```
  Or using EAS Build:
  ```powershell
  eas build --platform android --profile development
  ```

### iOS (Share Extension Target)
- iOS requires a native **App Extension (Share Extension)** + App Group configured by the `expo-share-intent` config plugin (`NSExtensionActivationSupportsText` and `NSExtensionActivationSupportsWebURLWithMaxCount: 1`).
- Building for iOS requires macOS / Xcode or EAS Cloud Build with Apple Developer signing:
  ```bash
  cd frontend
  npx expo prebuild --clean
  npx expo run:ios
  # or cloud build:
  eas build --platform ios --profile development
  ```

---

## 4. Optional Future Android Notification Listener (Phase 2 Plan)

Real-time notification inspection is **not** enabled in this release. A future optional version can explore Android `NotificationListenerService` under strict privacy rules:

1. Require explicit user opt-in in **Android Settings → Notification Access** after displaying a clear **Prominent Disclosure**.
2. Process only supported messaging notification text/URLs locally using ScamCheck's on-device `scamAnalyzer.js` engine.
3. Never read private SQLite databases/inboxes of WhatsApp, Gmail, or SMS apps, never collect OTPs/passwords/PINs, and never upload notification content automatically without explicit user report submission.
