import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Platform, StyleSheet, Text, View} from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
} from 'react-native-vision-camera';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';

import type {RootStackParamList} from '../navigation/RootNavigator';
import {useMarkers} from '../context/MarkerContext';
import {useMarkerFrameProcessor} from '../cv/useMarkerFrameProcessor';
import type {DetectedMarker} from '../cv/markerDetectionWorklet';

type Props = NativeStackScreenProps<RootStackParamList, 'Camera'>;

export function CameraScreen({navigation}: Props) {
  const device = useCameraDevice('back');
  const {hasPermission, requestPermission} = useCameraPermission();
  const {markers, addMarker, reset} = useMarkers();

  const [lastScore, setLastScore] = useState<number | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    reset();
  }, [reset]);

  useEffect(() => {
    if (!hasPermission) {
      requestPermission();
    }
  }, [hasPermission, requestPermission]);

  useEffect(() => {
    if (markers.length >= 20) {
      navigation.replace('Results');
    }
  }, [markers.length, navigation]);

  const onMarkerDetected = useCallback(
    (m: DetectedMarker) => {
      setLastScore(m.score);
      addMarker({base64Png: m.base64Png, score: m.score});
    },
    [addMarker],
  );

  const {frameProcessor} = useMarkerFrameProcessor(onMarkerDetected, {
    processSize: 1024,
  });

  const format = useMemo(() => {
    // Prefer a high-resolution square-ish format if available; VisionCamera will pick closest.
    return device?.formats
      ?.slice()
      .sort((a, b) => (b.photoWidth ?? 0) - (a.photoWidth ?? 0))
      .find(f => {
        const w = f.videoWidth ?? 0;
        const h = f.videoHeight ?? 0;
        const min = Math.min(w, h);
        return min >= 2000 && min <= 3000;
      });
  }, [device]);

  if (!device) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Loading camera…</Text>
      </View>
    );
  }

  if (!hasPermission) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Camera permission is required.</Text>
        <Text style={styles.subText}>
          Please grant permission and reopen the screen.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={true}
        format={format}
        fps={30}
        photo={false}
        video={true}
        frameProcessor={frameProcessor}
        frameProcessorFps={12}
        onInitialized={() => setReady(true)}
      />

      <View style={styles.overlay}>
        <View style={styles.topBar}>
          <Text style={styles.overlayTitle}>Align marker inside the box</Text>
          <Text style={styles.overlayMeta}>
            Captured: {markers.length}/20
            {lastScore != null
              ? `  |  match ${(lastScore * 100).toFixed(0)}%`
              : ''}
          </Text>
          <Text style={styles.overlayHint}>
            {Platform.OS === 'android'
              ? 'Keep it steady for a moment to capture.'
              : 'Keep it steady to capture.'}
            {!ready ? ' (initializing…)' : ''}
          </Text>
        </View>

        <View style={styles.guideBox} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#000'},
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  text: {color: '#111', fontSize: 16, fontWeight: '600'},
  subText: {color: '#333', marginTop: 8, textAlign: 'center'},
  overlay: {flex: 1},
  topBar: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  overlayTitle: {color: '#fff', fontSize: 16, fontWeight: '700'},
  overlayMeta: {color: '#fff', marginTop: 4, fontSize: 13},
  overlayHint: {color: 'rgba(255,255,255,0.85)', marginTop: 6, fontSize: 12},
  guideBox: {
    alignSelf: 'center',
    marginTop: 36,
    width: 260,
    height: 260,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.9)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
});
