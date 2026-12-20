/** Fixed-decimal formatting that never prints "-0.00". */
export const fmt = (v: number, digits = 2): string => {
  const s = v.toFixed(digits);
  return Number(s) === 0 ? (0).toFixed(digits) : s;
};
