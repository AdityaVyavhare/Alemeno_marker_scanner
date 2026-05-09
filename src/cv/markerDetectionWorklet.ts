import {
  AdaptiveThresholdTypes,
  BorderTypes,
  ColorConversionCodes,
  ContourApproximationModes,
  DataTypes,
  DecompTypes,
  InterpolationFlags,
  ObjectType,
  OpenCV,
  RetrievalModes,
  RotateFlags,
  Scalar,
  ThresholdTypes,
} from 'react-native-fast-opencv';

export type DetectedMarker = {
  /**
   * Base64 encoded PNG (no data URL prefix).
   * Always normalized to 300x300px.
   */
  base64Png: string;
  /**
   * Detection score (0..1-ish) for debugging/thresholding.
   */
  score: number;
};

const MARKER_SIZE = 200; // marker spec units
const OUTPUT_SIZE = 300; // assignment requirement

type Pt = {x: number; y: number};

function orderQuad(pts: Pt[]): [Pt, Pt, Pt, Pt] {
  'worklet';
  // Order points: top-left, top-right, bottom-right, bottom-left
  // Using sum/diff heuristic.
  const sums = pts.map(p => p.x + p.y);
  const diffs = pts.map(p => p.x - p.y);

  const tl = pts[sums.indexOf(Math.min(...sums))];
  const br = pts[sums.indexOf(Math.max(...sums))];
  const tr = pts[diffs.indexOf(Math.max(...diffs))];
  const bl = pts[diffs.indexOf(Math.min(...diffs))];
  return [tl, tr, br, bl];
}

function meanInRect(
  gray: any,
  x: number,
  y: number,
  w: number,
  h: number,
): number {
  'worklet';
  // Compute mean(gray) over a rectangular ROI via a mask.
  const mask = OpenCV.createObject(
    ObjectType.Mat,
    MARKER_SIZE,
    MARKER_SIZE,
    DataTypes.CV_8UC1,
  );
  OpenCV.invoke(
    'rectangle',
    mask,
    OpenCV.createObject(ObjectType.Point, 0, 0),
    OpenCV.createObject(ObjectType.Point, MARKER_SIZE, MARKER_SIZE),
    OpenCV.createObject(ObjectType.Scalar, 0),
    -1,
    8,
  );
  OpenCV.invoke(
    'rectangle',
    mask,
    OpenCV.createObject(ObjectType.Point, x, y),
    OpenCV.createObject(ObjectType.Point, x + w, y + h),
    OpenCV.createObject(ObjectType.Scalar, 255),
    -1,
    8,
  );
  const scalar: Scalar = OpenCV.invoke('mean', gray, mask);
  const js = OpenCV.toJSValue(scalar);
  return js.a;
}

function scoreOrientation(gray200: any): number {
  'worklet';
  // Marker spec key-cells, expecting black at these cells and white at gaps.
  // A cell is considered black if mean < 90.
  const cell = 20;
  const isBlack = (mx: number) => mx < 90;

  // Expected black cells
  const checks: Array<{x: number; y: number; expectBlack: boolean}> = [
    {x: 20, y: 20, expectBlack: true},
    {x: 60, y: 20, expectBlack: true},
    {x: 140, y: 20, expectBlack: true},
    {x: 160, y: 60, expectBlack: true},
    {x: 160, y: 140, expectBlack: true},
    // Expected white gaps
    {x: 100, y: 20, expectBlack: false},
    {x: 160, y: 100, expectBlack: false},
  ];

  let ok = 0;
  for (const c of checks) {
    const m = meanInRect(gray200, c.x, c.y, cell, cell);
    const black = isBlack(m);
    if (black === c.expectBlack) {
      ok += 1;
    }
  }
  return ok / checks.length;
}

function normalizeOrientation(warpedBgr200: any): {bgr: any; score: number} {
  'worklet';
  const gray = OpenCV.createObject(
    ObjectType.Mat,
    MARKER_SIZE,
    MARKER_SIZE,
    DataTypes.CV_8UC1,
  );
  OpenCV.invoke(
    'cvtColor',
    warpedBgr200,
    gray,
    ColorConversionCodes.COLOR_BGR2GRAY,
  );

  // Try 0/90/180/270 rotations and pick the best score.
  let bestScore = -1;
  let best = warpedBgr200;

  const candidates: Array<{code: RotateFlags | null}> = [
    {code: null},
    {code: RotateFlags.ROTATE_90_CLOCKWISE},
    {code: RotateFlags.ROTATE_180},
    {code: RotateFlags.ROTATE_90_COUNTERCLOCKWISE},
  ];

  for (const c of candidates) {
    const bgr = c.code
      ? (() => {
          const dst = OpenCV.createObject(
            ObjectType.Mat,
            MARKER_SIZE,
            MARKER_SIZE,
            DataTypes.CV_8UC3,
          );
          OpenCV.invoke('rotate', warpedBgr200, dst, c.code);
          return dst;
        })()
      : warpedBgr200;

    const g = OpenCV.createObject(
      ObjectType.Mat,
      MARKER_SIZE,
      MARKER_SIZE,
      DataTypes.CV_8UC1,
    );
    OpenCV.invoke('cvtColor', bgr, g, ColorConversionCodes.COLOR_BGR2GRAY);
    const s = scoreOrientation(g);
    if (s > bestScore) {
      bestScore = s;
      best = bgr;
    }
  }

  return {bgr: best, score: bestScore};
}

export function detectAndExtractMarkerFromBgrMat(
  bgrMat: any,
): DetectedMarker | null {
  'worklet';
  // Returns 300x300 base64 PNG if a valid marker is found.
  // Designed for use inside a VisionCamera frame processor worklet.

  const gray = OpenCV.createObject(
    ObjectType.Mat,
    bgrMat.rows,
    bgrMat.cols,
    DataTypes.CV_8UC1,
  );
  OpenCV.invoke('cvtColor', bgrMat, gray, ColorConversionCodes.COLOR_BGR2GRAY);

  const blurred = OpenCV.createObject(
    ObjectType.Mat,
    gray.rows,
    gray.cols,
    DataTypes.CV_8UC1,
  );
  OpenCV.invoke(
    'GaussianBlur',
    gray,
    blurred,
    OpenCV.createObject(ObjectType.Size, 5, 5),
    0,
    0,
    BorderTypes.BORDER_REPLICATE,
  );

  const bin = OpenCV.createObject(
    ObjectType.Mat,
    gray.rows,
    gray.cols,
    DataTypes.CV_8UC1,
  );
  OpenCV.invoke(
    'adaptiveThreshold',
    blurred,
    bin,
    255,
    AdaptiveThresholdTypes.ADAPTIVE_THRESH_GAUSSIAN_C,
    ThresholdTypes.THRESH_BINARY_INV,
    31,
    5,
  );

  const contours = OpenCV.createObject(ObjectType.PointVectorOfVectors);
  OpenCV.invoke(
    'findContours',
    bin,
    contours,
    RetrievalModes.RETR_EXTERNAL,
    ContourApproximationModes.CHAIN_APPROX_SIMPLE,
  );

  const contoursJs = OpenCV.toJSValue(contours).array;
  if (!contoursJs || contoursJs.length === 0) {
    return null;
  }

  let bestContourIndex = -1;
  let bestArea = 0;
  let bestQuad: Pt[] | null = null;

  for (let i = 0; i < contoursJs.length; i += 1) {
    const contour = OpenCV.copyObjectFromVector(contours, i);

    const peri = OpenCV.invoke('arcLength', contour, true).value as number;
    const approx = OpenCV.createObject(ObjectType.PointVector);
    OpenCV.invoke('approxPolyDP', contour, approx, 0.02 * peri, true);

    const approxPts = OpenCV.toJSValue(approx).array as Pt[];
    if (!approxPts || approxPts.length !== 4) {
      continue;
    }

    const area = OpenCV.invoke('contourArea', approx, false).value as number;
    if (area < 0.08 * gray.rows * gray.cols) {
      continue;
    } // ignore small shapes

    const convex = OpenCV.invoke('isContourConvex', approx).value as boolean;
    if (!convex) {
      continue;
    }

    if (area > bestArea) {
      bestArea = area;
      bestContourIndex = i;
      bestQuad = approxPts;
    }
  }

  if (bestContourIndex < 0 || !bestQuad) {
    return null;
  }

  const [tl, tr, br, bl] = orderQuad(bestQuad);
  const srcPts = OpenCV.createObject(ObjectType.Point2fVector, [
    OpenCV.createObject(ObjectType.Point2f, tl.x, tl.y),
    OpenCV.createObject(ObjectType.Point2f, tr.x, tr.y),
    OpenCV.createObject(ObjectType.Point2f, br.x, br.y),
    OpenCV.createObject(ObjectType.Point2f, bl.x, bl.y),
  ]);

  const dstPts = OpenCV.createObject(ObjectType.Point2fVector, [
    OpenCV.createObject(ObjectType.Point2f, 0, 0),
    OpenCV.createObject(ObjectType.Point2f, MARKER_SIZE, 0),
    OpenCV.createObject(ObjectType.Point2f, MARKER_SIZE, MARKER_SIZE),
    OpenCV.createObject(ObjectType.Point2f, 0, MARKER_SIZE),
  ]);

  const M = OpenCV.invoke(
    'getPerspectiveTransform',
    srcPts,
    dstPts,
    DecompTypes.DECOMP_LU,
  );

  const warped = OpenCV.createObject(
    ObjectType.Mat,
    MARKER_SIZE,
    MARKER_SIZE,
    DataTypes.CV_8UC3,
  );
  OpenCV.invoke(
    'warpPerspective',
    bgrMat,
    warped,
    M,
    OpenCV.createObject(ObjectType.Size, MARKER_SIZE, MARKER_SIZE),
    InterpolationFlags.INTER_LINEAR,
    BorderTypes.BORDER_CONSTANT,
    OpenCV.createObject(ObjectType.Scalar, 255, 255, 255),
  );

  const {bgr: oriented, score} = normalizeOrientation(warped);
  if (score < 0.85) {
    return null;
  }

  const out = OpenCV.createObject(
    ObjectType.Mat,
    OUTPUT_SIZE,
    OUTPUT_SIZE,
    DataTypes.CV_8UC3,
  );
  OpenCV.invoke(
    'resize',
    oriented,
    out,
    OpenCV.createObject(ObjectType.Size, OUTPUT_SIZE, OUTPUT_SIZE),
    0,
    0,
    InterpolationFlags.INTER_AREA,
  );

  const js = OpenCV.toJSValue(out, 'png');
  return {base64Png: js.base64, score};
}
