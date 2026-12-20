/** Only sources the site actually relies on. `note` says what a page takes from it, and whether we read the original. */
export interface Reference {
  readonly id: 'textbook' | 'nasa' | 'morrison' | 'hummel' | 'potts' | 'kamaruddin' | 'giljarhus' | 'honeycutt';
  readonly citation: string;
  readonly url?: string;
}

export const REFERENCES: readonly Reference[] = [
  { id: 'textbook', citation: 'Standard classical mechanics (projectile motion, rigid-body rotation, numerical integration), derived on the page. No particular textbook was consulted.' },
  { id: 'nasa', citation: 'Surface gravity of the Moon, Mars and Jupiter: rounded values in line with NASA’s planetary fact sheets. Earth uses standard gravity, 9.80665 m/s².' },
  { id: 'morrison', citation: 'V. R. Morrison, “The Physics of Frisbees”, 2005.', url: 'https://web.mit.edu/womens-ult/www/smite/frisbee_physics.pdf' },
  { id: 'hummel', citation: 'S. A. Hummel, “Frisbee Flight Simulation and Throw Biomechanics”, MS thesis, University of California, Davis, 2003.', url: 'https://morleyfielddgc.wordpress.com/wp-content/uploads/2009/04/hummelthesis.pdf' },
  { id: 'potts', citation: 'J. R. Potts and W. J. Crowther, wind-tunnel study of flying discs, 2002. Used as quoted by Hummel; we have not read the original.' },
  { id: 'kamaruddin', citation: 'N. M. Kamaruddin, J. R. Potts and W. J. Crowther, “Aerodynamic performance of flying discs”, Aircraft Engineering and Aerospace Technology 90(2), 390–397, 2018. We read the authors’ copy from Sheffield Hallam University’s research archive.', url: 'http://shura.shu.ac.uk/14521/' },
  { id: 'giljarhus', citation: 'K. E. T. Giljarhus, M. T. Gooding and J. Njærheim, “Disc golf trajectory modelling combining computational fluid dynamics and rigid body dynamics”, Sports Engineering 25, 26, 2022. Open access, CC BY 4.0 (creativecommons.org/licenses/by/4.0/).', url: 'https://doi.org/10.1007/s12283-022-00390-5' },
  { id: 'honeycutt', citation: 'D. B. Honeycutt, “Prediction of disc wing aerodynamic characteristics using computational fluid dynamics”, MS thesis, University of North Carolina at Charlotte, 2020.' },
];

type Id = Reference['id'];
type Entry = readonly [Id, string];

const AIR: readonly Entry[] = [
  ['morrison', 'The lift and drag formulas (attributed there to Hummel), the disc’s mass and area, and the air density.'],
  ['hummel', 'Its table of straight-line fits to wind-tunnel data, which we compare our formulas against.'],
  ['textbook', 'Dynamic pressure, relative wind, Reynolds number and the Runge–Kutta method.'],
];

/** What each page uses, keyed by route. */
export const PAGE_REFERENCES: Readonly<Record<string, readonly Entry[]>> = {
  '/trajectory': [
    ['textbook', 'All of the projectile equations and the best launch angle.'],
    ['nasa', 'The gravity settings.'],
  ],
  '/air': AIR,
  '/spin': [
    ['textbook', 'Moment of inertia, angular momentum, spin energy and the tilt from a knock.'],
    ['morrison', 'Disc mass, and the area from which the radius is worked out.'],
  ],
  '/complete': [
    ['hummel', 'The equations of motion, the coefficients fitted to filmed flights, the UltraStar’s mass, size and inertia, flight f2302 and the 25 m example.'],
    ['potts', 'Wind-tunnel lift, drag and pitching moment of the UltraStar, as tabulated by Hummel.'],
    ['kamaruddin', 'Wind-tunnel data for the golf driver, putter and mid-range.'],
    ['giljarhus', 'The figure from which the driver’s data points were taken.'],
    ['honeycutt', 'The driver’s diameter.'],
    ['textbook', 'Euler’s equations for a rigid body, quaternions and Runge–Kutta integration.'],
  ],
  '/numerics': [
    ['textbook', 'Euler’s method, semi-implicit Euler, the classical fourth-order Runge–Kutta method, their orders and their stability limits.'],
    ['morrison', 'The lift and drag formulas being solved, and the disc’s mass and area.'],
  ],
  '/wobble': [
    ['hummel', 'Measured moments of inertia of an UltraStar, the flight equations, and the example throw we check against.'],
    ['potts', 'Lift, drag and pitching-moment measurements, taken from the program listing in Hummel’s thesis.'],
    ['textbook', 'Torque, angular momentum and precession.'],
    ['kamaruddin', 'The disc golf driver’s wind-tunnel measurements; the putter’s and mid-range’s twist and lift-to-drag ratio (read by eye from Figs. 5a and 5b); their mass and diameter; the simulated distances used to estimate their drag; and the comparison figures.'],
    ['giljarhus', 'The chart (Fig. 5) from which we took the disc golf driver’s values. We converted its plotted points into tables.'],
    ['honeycutt', 'The disc golf driver’s diameter.'],
  ],
};
