# Alemeno Frontend Internship Assignment - Approach

## Objective

Build an Android React Native app that:

1. reads a high-resolution live camera feed,
2. detects a custom black/white square marker only,
3. extracts and orientation-corrects the marker, and
4. displays 20 processed markers (each exactly 300x300 px) captured from 20 frames.

## Marker Choice and Design

I used a custom marker (not Marker1/Marker2) with:

- square canvas: 200x200 units,
- thick black border: 20 units,
- white interior: 160x160 units (64% empty area),
- asymmetric key-cells on top/right edges for orientation and false-positive rejection.

Detailed dimensions: `docs/MARKER_SPEC.md`  
Marker asset: `assets/marker-custom.svg`

## Tech Stack

- React Native CLI 0.74.x + TypeScript
- Camera: `react-native-vision-camera`
- Frame processing threading: `react-native-worklets-core`
- CV operations: `react-native-fast-opencv`
- Resize plugin: `vision-camera-resize-plugin`
- Navigation: `@react-navigation/native` + `@react-navigation/native-stack`

## Detection Pipeline

Implemented in `src/cv/markerDetectionWorklet.ts` and called from `src/cv/useMarkerFrameProcessor.ts`.

Per processed frame:

1. Resize to square working resolution (`1024x1024`) for speed.
2. Convert BGR -> grayscale.
3. Gaussian blur + adaptive threshold (binary inverse).
4. Find external contours.
5. Keep convex 4-point candidates above minimum area threshold.
6. Select best candidate and order corners.
7. Perspective warp into normalized marker space (`200x200`).
8. Evaluate orientation key pattern across 0/90/180/270 rotations.
9. Accept only if orientation score passes threshold.
10. Resize accepted marker to final `300x300`.
11. Return PNG base64 payload to JS and store in state.

## Orientation and False Positives

False positives are limited by combining:

- geometric checks (convex quad + contour area filter),
- perspective normalization,
- strict key-cell verification against asymmetric marker pattern,
- score threshold (`>= 0.85`).

Because key-cells are asymmetric, rotation is also resolved reliably.

## UI Flow

- `CameraScreen`: live feed, marker guide overlay, capture count, confidence.
- Once 20 captures are stored, auto-navigate to `ResultsScreen`.
- `ResultsScreen`: grid list of the processed 300x300 outputs and rescan action.

## Performance Choices

- Frame processor FPS capped to 12 (good throughput without overloading UI thread).
- Processing done in worklet/native path (OpenCV + frame processor).
- Single fixed working resolution for predictable compute cost.
- Immediate in-memory dedupe window (~250 ms) to avoid rapid duplicate captures.

## Validation Notes

- Lint passes (`npm run lint`).
- Android build reached packaging stage successfully in this environment, but final APK packaging failed due low disk space on the host machine.
- Once disk space is available, run `npm run build:apk` to generate release APK.

