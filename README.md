# Alemeno Marker Scanner (React Native)

React Native Android app for the Alemeno Frontend Internship assignment:

- detects a custom black/white square marker from live camera feed,
- corrects orientation with perspective normalization,
- extracts tight marker crops, and
- displays 20 processed marker images (`300x300`) from 20 frames.

## Assignment Mapping

- Marker design + measurements: `docs/MARKER_SPEC.md`
- Marker image asset: `assets/marker-custom.svg`
- Approach/write-up: `docs/approach.md`
- Detection worklet: `src/cv/markerDetectionWorklet.ts`
- Camera integration: `src/screens/CameraScreen.tsx`

## Stack

- React Native CLI (`0.74.x`)
- `react-native-vision-camera`
- `react-native-fast-opencv`
- `react-native-worklets-core`
- `vision-camera-resize-plugin`
- React Navigation (`@react-navigation/native`, `@react-navigation/native-stack`)

## Prerequisites

- Node.js 18+
- JDK 17
- Android SDK + NDK (Android Studio)
- An Android device/emulator

## Install

```bash
npm install
```

## Run in Development

```bash
npm start
```

In a second terminal:

```bash
npm run android
```

## Build APK

Release APK:

```bash
npm run build:apk
```

Output path:

`android/app/build/outputs/apk/release/app-release.apk`

Debug APK:

```bash
cd android
gradlew.bat assembleDebug
```

Output path:

`android/app/build/outputs/apk/debug/app-debug.apk`

## Notes

- This implementation uses a custom marker as allowed by the assignment.
- Frame processing is configured for robustness and practical speed (12 FPS worklet processing, fixed-size preprocessing).
- If build fails with disk space errors, free local disk and re-run build commands.
