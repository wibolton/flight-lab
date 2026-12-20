/** Surface gravitational accelerations, m/s^2. Earth is standard gravity g0 (exact by definition); others are NASA fact-sheet values, rounded. */
export const GRAVITY = {
  moon: 1.62,
  mars: 3.73,
  earth: 9.80665,
  jupiter: 24.79,
} as const;

export const degToRad = (deg: number): number => (deg * Math.PI) / 180;
export const radToDeg = (rad: number): number => (rad * 180) / Math.PI;
