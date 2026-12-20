import { useState } from 'react';
import { MeetVariables, type Variable } from '../../components/MeetVariables';
import { useSceneClock } from '../../hooks/useSceneClock';
import { positionAt, solveDisc } from '../../physics/models/numerics';
import { fmt } from '../../utils/format';
import { Arrow, C } from '../../visualisations/kit';
import { errText, SCENE_T, SCENE_THROW, SCENE_REF, sideFrame } from './shared';

export function NumericsVariables() {
  const [h, setH] = useState(0.5);
  const states = solveDisc('euler', SCENE_THROW, h, SCENE_T);
  const steps = states.length - 1;
  const actual = SCENE_T / steps;
  const clock = useSceneClock(2.2);
  // One step a second, then a short hold at the end before starting again.
  const played = Math.min(steps, clock.time % (steps + 2));
  const n = Math.min(steps, Math.floor(played));
  const part = played - n;
  const here = states[n];
  const next = states[Math.min(steps, n + 1)];
  const walker = { x: here.position.x + (next.position.x - here.position.x) * part, z: here.position.z + (next.position.z - here.position.z) * part };
  const truth = positionAt(SCENE_REF, played * actual);
  const error = Math.hypot(walker.x - truth.x, walker.z - truth.z);
  const setStep = (v: number) => setH(Math.min(0.7, Math.max(0.2, Math.round(v / 0.05) * 0.05)));
  const variables: Variable[] = [
    { key: 'h', name: 'step size', tex: 'h', meaning: 'step size: how long we go before looking again', value: fmt(actual, 2), unit: 's', source: 'you set it' },
    { key: 'n', name: 'step number', tex: 'n', meaning: 'step number, counting from 0', value: String(n), unit: '', source: 'calculated' },
    { key: 't', name: 'time', tex: 't_n', meaning: 'time after n steps, n × h', value: fmt(n * actual, 2), unit: 's', source: 'calculated' },
    { key: 'y', name: 'state', tex: '\\mathbf y_n', meaning: 'the state after n steps: position and velocity together', value: fmt(here.position.x, 1), unit: 'm along', source: 'calculated' },
    { key: 'f', name: 'rate of change', tex: '\\mathbf f', meaning: 'the rule giving how the state is changing: velocity, and acceleration from Experiment 02', value: fmt(Math.hypot(here.velocity.x, here.velocity.z), 1), unit: 'm/s', source: 'calculated' },
    { key: 'N', name: 'total steps', tex: 'N', meaning: 'number of steps in the whole flight', value: String(steps), unit: '', source: 'calculated' },
    { key: 'e', name: 'error', tex: 'e', meaning: 'error: the gap, right now, between the stepping and the true path', value: errText(error), unit: '', source: 'calculated' },
  ];

  return (
    <MeetVariables
      clock={clock}
      sliders={[
        { label: 'Time between steps (step size)', symbol: 'h', unit: 's', value: h, min: 0.2, max: 0.7, step: 0.05, digits: 2, onChange: setStep, lights: ['h', 'n', 'N', 'e'], explain: 'How long the computer flies blind before looking again. Nothing about the throw changes.',
          grab: (width) => {
            const f = sideFrame(width, 260, [states, SCENE_REF]);
            const perSecond = f.px(SCENE_REF[0].velocity.x) - f.px(0); // pixels the first step covers per second of h
            return { x: f.px(states[1].position.x), y: f.py(states[1].position.z), valueAt: (p) => (p.x - f.px(0)) / perSecond };
          } },
      ]}
      intro="Solving by steps brings its own quantities. Watch Euler’s method, in amber, take one step at a time while the white dot flies the true path."
      variables={variables}
      height={260}
      label={`Euler’s method taking ${steps} steps alongside the true path.`}
      draw={(width, o) => {
        const f = sideFrame(width, 260, [states, SCENE_REF]);
        const at = states.map((s) => [f.px(s.position.x), f.py(s.position.z)]);
        const w = [f.px(walker.x), f.py(walker.z)];
        const real = [f.px(truth.x), f.py(truth.z)];
        const from = at[n];
        const speed = Math.hypot(here.velocity.x, here.velocity.z) || 1;
        const text = { fontSize: 15, fontStyle: 'italic' as const };
        return (
          <>
            <path d={f.d(SCENE_REF)} fill="none" stroke={C.paper} strokeOpacity="0.45" strokeDasharray="3 4" />
            <path d={`M${at.slice(0, n + 1).join('L')}L${w.join(',')}`} fill="none" stroke={C.amber} strokeWidth="2.5" />
            <g opacity={o('N', 'n')}>
              {at.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" fill={C.amber} fillOpacity={i <= n ? 1 : 0.2} />)}
            </g>
            <g opacity={o('y', 'n', 't')}>
              <circle cx={from[0]} cy={from[1]} r="7" fill="none" stroke={C.paper} strokeWidth="2" />
              <text x={from[0]} y={from[1] - 14} textAnchor="middle" fill={C.paper} {...text}>y<tspan dy="4" fontSize="11">{n}</tspan></text>
            </g>
            <g opacity={o('h', 't')}>
              {n < steps && <line x1={from[0]} y1={from[1]} x2={w[0]} y2={w[1]} stroke={C.paper} strokeWidth="4" />}
              {n < steps && <text x={(from[0] + w[0]) / 2} y={(from[1] + w[1]) / 2 + 22} textAnchor="middle" fill={C.paper} {...text}>h</text>}
            </g>
            <g opacity={o('f')}>
              <Arrow x1={from[0]} y1={from[1]} x2={from[0] + (here.velocity.x / speed) * 56} y2={from[1] - (here.velocity.z / speed) * 56} color={C.peri} width={3} label="f" />
            </g>
            <circle cx={real[0]} cy={real[1]} r="6" fill={C.paper} />
            <circle cx={w[0]} cy={w[1]} r="6" fill={C.amber} />
            <g opacity={o('e')}>
              <line x1={w[0]} y1={w[1]} x2={real[0]} y2={real[1]} stroke={C.aqua} strokeWidth="3" />
              <text x={(w[0] + real[0]) / 2 + 10} y={(w[1] + real[1]) / 2 - 6} fill={C.aqua} {...text}>e</text>
            </g>
          </>
        );
      }}
    />
  );
}
