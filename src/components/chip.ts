/** Classes for the small bordered toggle buttons in the labs. */
export const chip = (on: boolean) =>
  `border px-3 py-1 text-sm transition-colors ${on ? 'border-aqua bg-aqua/15 text-paper' : 'border-white/20 text-mist hover:text-paper'}`;
