/**
 * Wind-tunnel coefficients for a flying disc from Potts and Crowther (2002), as tabulated in the program listing of
 * S. A. Hummel, "Frisbee Flight Simulation and Throw Biomechanics" (MS thesis, UC Davis, 2003), Appendix A.
 * Inertias are Hummel's experimentally determined values for a 175 g Discraft UltraStar (Table 2-2).
 */
import { radToDeg } from '../constants';

type Table = readonly (readonly [alphaDeg: number, value: number])[];

export const CL_TABLE: Table = [[-10, -0.225], [-3, 0], [0, 0.15], [5, 0.45], [10, 0.725], [15, 0.975], [20, 1.2], [25, 1.45], [30, 1.675]];
export const CD_TABLE: Table = [[-10, 0.15], [-3, 0.08], [0, 0.1], [5, 0.15], [10, 0.26], [15, 0.39], [20, 0.57], [25, 0.75], [30, 0.92]];
/** Pitching moment about the centre of mass, positive nose-up. */
export const CM_TABLE: Table = [
  [-10, -0.038], [-5, -0.022], [-3, -0.014], [0, -0.006], [3, -0.006], [6, -0.002], [9, 0], [12, 0.01],
  [15, 0.022], [20, 0.044], [23, 0.06], [26, 0.084], [30, 0.11],
];

export const DATA_RANGE_DEG = [-10, 30] as const;

export const ULTRASTAR = { mass: 0.175, diameter: 0.269, area: 0.057, inertiaSpin: 0.00235, inertiaTilt: 0.00122 } as const;

/**
 * A distance driver (Innova Wraith). Wind-tunnel points of Kamaruddin, Potts and Crowther (2018), taken from the marker
 * positions in Fig. 5 of Giljarhus et al. (2022), CC BY 4.0. One point per degree from -5 to 15.
 */
const perDegree = (values: number[]): Table => values.map((v, i) => [i - 5, v] as const);
export const DRIVER_CL = perDegree([-0.041, 0.004, 0.041, 0.07, 0.104, 0.141, 0.178, 0.211, 0.248, 0.285, 0.322, 0.361, 0.404, 0.463, 0.507, 0.544, 0.589, 0.637, 0.681, 0.73, 0.77]);
export const DRIVER_CD = perDegree([0.056, 0.049, 0.053, 0.05, 0.05, 0.055, 0.059, 0.062, 0.072, 0.074, 0.084, 0.089, 0.102, 0.117, 0.126, 0.14, 0.151, 0.166, 0.184, 0.198, 0.218]);
export const DRIVER_CM = perDegree([-0.061, -0.049, -0.04, -0.036, -0.026, -0.02, -0.017, -0.01, -0.004, 0, 0.009, 0.017, 0.02, 0.025, 0.031, 0.038, 0.05, 0.056, 0.063, 0.071, 0.08]);

/**
 * The driver's diameter is from Honeycutt (2020). Its mass is our assumption, and no source gives its inertia, so we
 * assume the same I / (m d^2) as the UltraStar. A real driver carries more of its mass in the rim.
 */
const DRIVER_SIZE = (0.211 / ULTRASTAR.diameter) ** 2;
export const DRIVER = {
  mass: 0.175, diameter: 0.211, area: (Math.PI * 0.211 ** 2) / 4,
  inertiaSpin: ULTRASTAR.inertiaSpin * DRIVER_SIZE, inertiaTilt: ULTRASTAR.inertiaTilt * DRIVER_SIZE,
} as const;

/**
 * Disc golf putter (Innova Aviar) and mid-range (Innova Roc), same wind tunnel study. It gives only CL/CD and CM, as charts
 * (Figs. 5a and 5b), so both were read by eye. It gives no separate drag, so drag here is an ESTIMATE: the driver's curve
 * times one factor per disc, chosen so that the study's own simulated throw lands at the study's distance. Lift = ratio x drag.
 */
export const PUTTER_LD = perDegree([-1.2, -0.8, -0.15, 0.45, 1.2, 1.8, 2.4, 3, 2.95, 3, 2.9, 3.05, 2.95, 2.9, 2.9, 2.9, 2.9, 2.95, 2.85, 2.75, 2.75]);
export const MID_LD = perDegree([-1.6, -1.25, -0.95, -0.35, 0.15, 0.8, 1.2, 1.9, 2.15, 2.5, 2.85, 3.15, 3, 3.25, 3.25, 3.2, 3.2, 3.2, 3.2, 3.15, 3.1]);
export const PUTTER_CM = perDegree([-0.015, -0.015, -0.012, -0.012, -0.013, -0.018, -0.018, -0.018, -0.015, -0.015, -0.011, -0.01, -0.005, -0.002, 0.003, 0.008, 0.009, 0.02, 0.024, 0.032, 0.039]);
export const MID_CM = perDegree([-0.029, -0.025, -0.025, -0.019, -0.017, -0.016, -0.015, -0.015, -0.012, -0.01, -0.007, -0.004, -0.006, -0.001, 0.005, 0.011, 0.017, 0.025, 0.028, 0.034, 0.041]);
export const DRAG_FACTOR = { putter: 1.8, mid: 1.4 } as const;

const round = (v: number) => Math.round(v * 1000) / 1000;
const estimatedDrag = (factor: number): Table => DRIVER_CD.map(([a, v]) => [a, round(v * factor)] as const);
const liftFrom = (ratio: Table, drag: Table): Table => ratio.map(([a, v], i) => [a, round(v * drag[i][1])] as const);
const PUTTER_CD = estimatedDrag(DRAG_FACTOR.putter);
const MID_CD = estimatedDrag(DRAG_FACTOR.mid);

/** Mass and diameter the study used in its own simulation of the golf discs; inertia assumed as for the driver. */
const GOLF_SIZE = (0.214 / ULTRASTAR.diameter) ** 2;
const GOLF_INERTIA = (0.177 / ULTRASTAR.mass) * GOLF_SIZE;
export const GOLF_BASE = {
  mass: 0.177, diameter: 0.214, area: (Math.PI * 0.214 ** 2) / 4,
  inertiaSpin: ULTRASTAR.inertiaSpin * GOLF_INERTIA, inertiaTilt: ULTRASTAR.inertiaTilt * GOLF_INERTIA,
} as const;

export const DISCS = {
  ultrastar: { name: 'Ultimate frisbee (UltraStar)', base: ULTRASTAR, cl: CL_TABLE, cd: CD_TABLE, cm: CM_TABLE, range: DATA_RANGE_DEG },
  putter: { name: 'Disc golf putter (Aviar)', base: GOLF_BASE, cl: liftFrom(PUTTER_LD, PUTTER_CD), cd: PUTTER_CD, cm: PUTTER_CM, range: [-5, 15] },
  mid: { name: 'Disc golf mid-range (Roc)', base: GOLF_BASE, cl: liftFrom(MID_LD, MID_CD), cd: MID_CD, cm: MID_CM, range: [-5, 15] },
  driver: { name: 'Disc golf driver (Wraith)', base: DRIVER, cl: DRIVER_CL, cd: DRIVER_CD, cm: DRIVER_CM, range: [-5, 15] },
} as const;
export type DiscId = keyof typeof DISCS;

/**
 * A disc of another mass or size with the same shape: area scales as d^2 and inertia as m d^2.
 * The aerodynamic coefficients are assumed unchanged.
 */
export function discWith(mass: number, diameter: number, id: DiscId = 'ultrastar') {
  const base = DISCS[id].base;
  const size = (diameter / base.diameter) ** 2;
  const inertia = (mass / base.mass) * size;
  return { mass, diameter, area: base.area * size, inertiaSpin: base.inertiaSpin * inertia, inertiaTilt: base.inertiaTilt * inertia };
}

/** Straight-line interpolation; held at the end values outside the measured range. */
export function lookup(table: Table, alphaRad: number): number {
  const a = radToDeg(alphaRad);
  if (a <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [x1, y1] = table[i];
    if (a <= x1) {
      const [x0, y0] = table[i - 1];
      return y0 + ((y1 - y0) * (a - x0)) / (x1 - x0);
    }
  }
  return table[table.length - 1][1];
}
