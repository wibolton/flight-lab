# Flight Lab — physics notes

The engine lives in `src/physics/`. It has no React or DOM dependencies, is deterministic, and is covered by `tests/`.

## Conventions
SI units throughout (m, s, kg, rad). World frame: x downrange, y lateral (left), z up.
Angles cross the API in degrees only where the name ends in `Deg`.

## Implemented: drag-free projectile (Experiment 01)
`models/projectile.ts`, closed form.

Assumptions: point mass; uniform gravity; no air; flat ground at z = 0; non-rotating, flat Earth.
Flight ends at the first return to z = 0. Release height must be >= 0.

| Quantity | Expression |
|---|---|
| Position | x = v0 cos(θ) t, z = z0 + v0 sin(θ) t − g t²/2 |
| Flight time | T = (v0 sinθ + √(v0² sin²θ + 2 g z0)) / g, floored at 0 |
| Range | v0 cosθ · T |
| Optimal angle | tan θ* = v0 / √(v0² + 2 g z0) |
| Maximum range | (v0/g) √(v0² + 2 g z0) |
| Impact speed | √(v0² + 2 g z0) |

Gravity: Earth uses standard gravity 9.80665 m/s². Moon 1.62, Mars 3.73, Jupiter 24.79 are rounded NASA fact-sheet values.

## Implemented: disc flight with lift, drag and wind (Experiment 02)
`forces/aerodynamics.ts`, `models/discFlight.ts`. Point-mass translation in 3D, RK4, dt = 0.01 s,
landing found by linear interpolation, 30 s time limit.

v_r = v − w, q = ρ|v_r|²/2, drag = −q A C_D v̂_r, lift = q A C_L n̂_L, where n̂_L is the part of the disc
normal perpendicular to v_r. sin α = −v̂_r · n̂. Disc normal fixed: nose-up pitch, no bank.

### Parameters and their status
| Value | Status | Source |
|---|---|---|
| C_L = 0.15 + 1.4 α | published estimate | Hummel 2003, via Morrison 2005. Morrison's code lists C_L0 = 0.10 |
| C_D = 0.08 + 2.72 (α − α0)² | published estimate | same |
| α0 = −4° | published estimate | Morrison's code listing |
| m = 0.175 kg, A = 0.0568 m², ρ = 1.23 kg/m³ | as used by Morrison | same |
| μ = 1.81e-5 Pa s | textbook value, dry air ~20 °C | used only to display Reynolds number |
| trusted range ±30° | illustrative, our judgement | none |

Morrison, V. R., "The Physics of Frisbees", 2005: https://web.mit.edu/womens-ult/www/smite/frisbee_physics.pdf
Hummel's thesis itself was not consulted. We do not reproduce Morrison's Euler program, which treats the
components differently (for example squaring only the horizontal velocity), so our paths differ from the paper's figures.

Limits: no stall model, no Reynolds dependence, fixed attitude, uniform steady wind.

## Implemented: spin (Experiment 03)
`rotation/spin.ts`. ω = 2π RPM / 60. Illustrative mass model: share f of mass M in a thin ring at radius R, the rest an
even plate, so I = MR²((1 − f)/2 + f). L = Iω, spin energy ½Iω². A sharp angular impulse J in the plane of the disc turns L
by δ, tan δ = J / L. This is the turn of the angular momentum vector only; the wobble that follows is not simulated.
R = 0.1345 m follows from Morrison's area 0.0568 m². f, spin rates and J are illustrative, not measured.
Spin does not yet affect the flight path.

## Implemented: curving flight (Experiment 04)
`forces/discData.ts`, `rotation/precession.ts`, `models/spinFlight.ts`. RK4, dt = 0.01 s.

State: position, velocity, unit disc normal n. Lift and drag from the Potts and Crowther (2002) points, moment
M = q A d C_M(alpha), linear interpolation, held constant outside -10..30 deg. Gyroscopic approximation:
dn/dt = s (M / (I_s w)) (f x n), f the in-plane forward direction, s = -1 backhand, +1 forehand.
I_s = 0.00235, I_t = 0.00122 kg m^2, d = 0.269 m, A = 0.057 m^2 (Hummel 2003, Table 2-2 and Appendix A).
Mass m and diameter d are settable: A scales as d^2, both inertias as m d^2, coefficients unchanged (an assumption).
Neglected: wobble, roll and damping moments, spin decay, wind (the model accepts it; the page does not set it).
The wobble scene uses the torque-free small-angle rate (I_s / I_t) w and is not part of the flight.
Check: 14 m/s, nose 11 deg, path 6 deg, 480 RPM gives about 26 m, 2.6 m high, 3.5 s, close to Hummel's simulated
example (about 25 m, 2.55 m, 3.5 s); it turns back left less than that fuller model does.

### Golf driver (Innova Wraith)
CL, CD, CM: wind-tunnel points of Kamaruddin, Potts and Crowther (2018), alpha -5..15 deg, read from the marker positions
in the vector chart Fig. 5 of Giljarhus et al. (2022), CC BY 4.0. Checked against the source's stated L/D, moment slope and trim.
d = 0.211 m (Honeycutt 2020). m = 0.175 kg is assumed. I_s, I_t are assumed to have the UltraStar's I / (m d^2).
### Putter (Aviar) and mid-range (Roc)
Measured, read by eye from Figs. 5a and 5b: CL/CD and CM, alpha -5..15 deg.
ESTIMATED: CD = driver CD x 1.8 (putter) or x 1.4 (mid); CL = (CL/CD) x CD. The factors make the source's throw
(20 m/s, nose and path 15 deg, advance ratio 0.5) land near its 49 m and 54 m. In the same throw this model gives the
driver 58 m against the source's 63 m, so the factors also absorb some model difference.
m = 0.177 kg, d = 0.214 m as in the source's simulation; inertia assumed as for the driver.

## Numerical integrators
`integration/integrators.ts` provides Euler, semi-implicit Euler and RK4 with a fixed step.
Experiment 02 uses RK4; the tests use all three to check the closed-form solution independently and
to confirm orders of convergence.

## Implemented: numerical methods (Experiment 05)
Test problems: the disc flight of Experiment 02, and x'' = -w^2 x (a point on a spinning disc).
Error = distance from an RK4 run with 1 ms steps, at the same time. Observed orders: Euler 1, semi-implicit 1, RK4 4.
Circle: Euler radius grows by sqrt(1 + (h w)^2) per step; semi-implicit bounded for h w < 2; RK4 decays for h w < 2 sqrt 2.

## Implemented: the complete model (Experiment 06)
Rigid axisymmetric disc after Hummel (2003). State: position, velocity, orientation quaternion, body angular velocity.
m dv/dt = lift + drag + weight; I_t w1' = M1 - (I_s - I_t) w2 w3; I_t w2' = M2 + (I_s - I_t) w3 w1; I_s w3' = M3;
q' = q (0, w) / 2, renormalised each step. RK4, 2 ms. Moments are written as in her program (discfltEOM.m), where
the spin-down moment is C_Nr w_spin in N m, unlike eq. 3.8 of the thesis text which multiplies it by q A d.
Coefficients: her short-flight fit with long-flight damping, or wind-tunnel tables with that fit's damping and spin-down and no rolling moment.
Checks (tests/completeFlight.test.ts): matches a transcription of her Euler-angle program; 25 m example with the tables; flight f2302 gives about 14 m, but final angle of attack 0.17 rad where the text quotes 0.11 (unexplained).

## Declared but not yet modelled
`types.ts` defines `Disc`, `FlightState`, `Quaternion` and `SimulationParameters` for later phases.
Full rigid-body dynamics (wobble coupled to flight, rolling and damping moments, spin decay) is not implemented. Every coefficient must be labelled measured (with source), estimated or illustrative.
