# Custom Marker Spec (Alemeno Assignment)

This project uses a **custom black/white square marker** designed for robust detection and rotation recovery.

## Geometry (unit grid)

All dimensions below are defined on a **200 x 200** unit square (you can scale uniformly for printing).

- **Outer size**: 200 x 200
- **Border thickness**: 20 (all four sides)
- **Inner empty area**: 160 x 160 (white)

This keeps the interior **≥ 60% empty**:
\[
\frac{160^2}{200^2} = 0.64
\]

## Orientation key (asymmetric)

To make the marker unambiguous under 90° rotations, we add an asymmetric “key” of solid black squares *inside the border*, on the top and right sides:

- **Key cell size**: 20 x 20
- **Top key cells** (y = 20..40, inside the top border):
  - (x=20..40, y=20..40) **black**  (K1)
  - (x=60..80, y=20..40) **black**  (K2)
  - (x=100..120, y=20..40) **white** (gap)
  - (x=140..160, y=20..40) **black** (K3)
- **Right key cells** (x = 160..180, inside the right border):
  - (x=160..180, y=60..80) **black** (K4)
  - (x=160..180, y=100..120) **white** (gap)
  - (x=160..180, y=140..160) **black** (K5)

This pattern is intentionally not symmetric; it’s used by the detector to:

- confirm this is the **correct marker**, and
- determine the **rotation** to normalize orientation.

## Printable asset

See [`assets/marker-custom.svg`](../assets/marker-custom.svg).

Recommended print size: **4–8 cm** square, on matte paper, with good contrast.

