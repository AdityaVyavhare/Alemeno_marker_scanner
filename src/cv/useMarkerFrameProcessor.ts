import {useMemo} from 'react';
import {useFrameProcessor} from 'react-native-vision-camera';
import {useResizePlugin} from 'vision-camera-resize-plugin';
import {OpenCV} from 'react-native-fast-opencv';
import {useRunOnJS} from 'react-native-worklets-core';

import {
  detectAndExtractMarkerFromBgrMat,
  type DetectedMarker,
} from './markerDetectionWorklet';

export type OnMarkerDetected = (marker: DetectedMarker) => void;

export function useMarkerFrameProcessor(
  onMarkerDetected: (marker: DetectedMarker) => void,
  options?: {
    /**
     * Target processing resolution (square).
     * Detection runs on this resized frame for speed.
     */
    processSize?: number;
  },
) {
  const {resize} = useResizePlugin();
  const onMarkerDetectedJS = useRunOnJS(onMarkerDetected, [onMarkerDetected]);

  const processSize = options?.processSize ?? 1024;

  const frameProcessor = useFrameProcessor(
    frame => {
      'worklet';

      const resized = resize(frame, {
        scale: {width: processSize, height: processSize},
        pixelFormat: 'bgr',
        dataType: 'uint8',
      });

      const mat = OpenCV.frameBufferToMat(processSize, processSize, 3, resized);
      const result = detectAndExtractMarkerFromBgrMat(mat);

      if (result) {
        onMarkerDetectedJS(result).catch(() => {});
      }

      OpenCV.clearBuffers();
    },
    [onMarkerDetectedJS, resize, processSize],
  );

  return useMemo(() => ({frameProcessor}), [frameProcessor]);
}
