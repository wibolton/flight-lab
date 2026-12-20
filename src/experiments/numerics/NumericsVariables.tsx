import { useState } from 'react';
import { MeetVariables, type Variable } from '../../components/MeetVariables';
import { Slider } from '../../components/Slider';
import { discError, solveDisc } from '../../physics/models/numerics';
import { fmt } from '../../utils/format';
import { C } from '../../visualisations/kit';
import { errText, SCENE_REF, SCENE_T, SCENE_THROW, sideFrame } from './shared';

export function NumericsVariables() {
  const [h, setH] = useState(0.5);
  const states = solveDisc('euler', SCENE_THROW, h, SCENE_T);
  const steps = states.length - 1;
  const actual = SCENE_T / steps;
  const error = discError('euler', SCENE_THROW, h, SCENE_T, SCENE_REF[SCENE_REF.length - 1]);
  const variables: Variable[] = [
    { key: 'h', tex: 'h', meaning: 'step size: how long we go before looking again', value: fmt(actual, 2), unit: 's', source: 'you set it' },
    { key: 'n', tex: 'n', meaning: 'step number, counting from 0', value: '2', unit: 'here', source: 'calculated' },
    { key: 't', tex: 't_n', meaning: 'time after n steps, n × h', value: fmt(2 * actual, 2), unit: 's', source: 'calculated' },
    { key: 'y', tex: '\\mathbf y_n', meaning: 'the state after n steps: position and velocity together', value: fmt(states[2].position.x, 1), unit: 'm along', source: 'calculated' },
    { key: 'f', tex: '\\mathbf f', meaning: 'the rule giving how the state is changing: velocity, and acceleration from Experiment 02', value: fmt(Math.hypot(states[2].velocity.x, states[2].velocity.z), 1), unit: 'm/s', source: 'calculated' },
    { key: 'N', tex: 'N', meaning: 'number of steps in the whole flight', value: String(steps), unit: '', source: 'calculated' },
    { key: 'e', tex: 'e', meaning: 'error: the gap between where the stepping ends and the reference', value: errText(error), unit: '', source: 'calculated' },
  ];

  return (
    <MeetVariables
      intro="Solving by steps brings its own quantities. Here Euler’s method, in amber, follows the dashed reference."
      variables={variables}
      height={260}
      label={`Euler’s method in ${steps} steps, ending ${errText(error)} from the reference.`}
      controls={<Slider label="Step size" symbol="h" unit="s" value={h} min={0.2} max={0.7} step={0.05} digits={2} color={C.amber} onChange={setH} />}
      draw={(width, o) => {
        const f = sideFrame(width, 260, [states, SCENE_REF]);
        const at = states.map((s) => [f.px(s.position.x), f.py(s.position.z)]);
        const last = SCENE_REF[SCENE_REF.length - 1].position;
        const stop = at[at.length - 1];
        const text = { fontSize: 15, fontStyle: 'italic' as const };
        return (
          <>
            <path d={f.d(SCENE_REF)} fill="none" stroke={C.paper} strokeOpacity="0.6" strokeDasharray="3 4" />
            <path d={f.d(states)} fill="none" stroke={C.amber} strokeWidth="2.5" />
            <g opacity={o('N', 'n')}>{at.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" fill={C.amber} />)}</g>
            <g opacity={o('y', 'n', 't')}>
              <circle cx={at[2][0]} cy={at[2][1]} r="7" fill="none" stroke={C.paper} strokeWidth="2" />
              <text x={at[2][0]} y={at[2][1] - 14} textAnchor="middle" fill={C.paper} {...text}>yₙ</text>
            </g>
            <g opacity={o('h', 't')}>
              <line x1={at[0][0]} y1={at[0][1]} x2={at[1][0]} y2={at[1][1]} stroke={C.paper} strokeWidth="4" />
              <text x={(at[0][0] + at[1][0]) / 2} y={(at[0][1] + at[1][1]) / 2 + 22} textAnchor="middle" fill={C.paper} {...text}>h</text>
            </g>
            <g opacity={o('f')}>
              <line x1={at[2][0]} y1={at[2][1]} x2={at[3][0]} y2={at[3][1]} stroke={C.peri} strokeWidth="4" />
              <text x={at[3][0]} y={at[3][1] + 20} fill={C.peri} {...text}>f</text>
            </g>
            <g opacity={o('e')}>
              <line x1={stop[0]} y1={stop[1]} x2={f.px(last.x)} y2={f.py(last.z)} stroke={C.aqua} strokeWidth="3" />
              <text x={stop[0] - 4} y={stop[1] - 10} textAnchor="end" fill={C.aqua} {...text}>e</text>
            </g>
          </>
        );
      }}
    />
  );
}
