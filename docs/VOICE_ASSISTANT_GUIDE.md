# ScamCheck — Smart AI Voice Assistant Setup & Architecture Guide

## 1. Compatibility & Library Selection (Expo SDK `~58.1.0`)

| Feature | Package | Version | Works in Expo Go? | Notes |
| :--- | :--- | :--- | :--- | :--- |
| Text-to-Speech (TTS) | `expo-speech` | `~58.0.4` | Yes | Speaks verdicts, risk scores, and safety guidance in English, Hindi, Gujarati, Marathi, and Telugu when device TTS voice data is installed. |
| Speech-to-Text (STT) | `expo-speech-recognition` | `^58.1.0` | **No** (Requires Dev/Prod Build) | Uses native Android `SpeechRecognizer` and Apple `SFSpeechRecognizer`. Automatically guarded with `requireOptionalNativeModule` so Expo Go never crashes and falls back to manual typing. |

Install command:
```powershell
cd "d:\Native Project\Nativeproject\frontend"
npx expo install expo-speech expo-speech-recognition
```

Native Development Build commands (required for live microphone speech-to-text & OS Share Sheet):
```powershell
cd "d:\Native Project\Nativeproject\frontend"
npx expo prebuild --clean
npx expo run:android
# Or macOS / EAS iOS build:
npx expo run:ios
```

---

## 2. Privacy & Permissions Design

- **Explicit Mic Trigger**: Microphone permission (`requestVoicePermissionsSafely`) is requested only when the user taps the microphone button—never at startup or in the background.
- **No Raw Audio Storage or Upload**: Speech recognition sends audio only to the OS speech recognizer service (`android.speech.SpeechRecognizer` / Apple `SFSpeechRecognizer`). Raw audio is never saved to `AsyncStorage`, files, or uploaded to the Node.js/MongoDB backend.
- **Immediate Cleanup**: Stopping listening, tapping Cancel, leaving `VoiceAssistantScreen`, or backgrounding immediately cancels STT (`abort()`) and stops TTS (`Speech.stop()`).
- **Safe Command Scope**: Only predefined safe commands (`Analyze message`, `Analyze link`, `Repeat result`, `Stop speaking`, `Open scan history` [requires confirm], `Open report scam` [requires confirm], `Open Dashboard`) are parsed—zero unrestricted device control.
