import { M } from '../../components/Eq';
import { DISCS, DRAG_FACTOR } from '../../physics/forces/discData';

const ROWS = [
  { name: 'Lift', tex: 'C_L', key: 'cl' },
  { name: 'Drag', tex: 'C_D', key: 'cd' },
  { name: 'Twist (pitching moment)', tex: 'C_M', key: 'cm' },
] as const;

/** Values stated in the text of Kamaruddin, Potts and Crowther (2018). */
const GOLF = [
  { name: 'Frisbee (as tested)', slope: 0.001, level: '1.3', best: 'not stated', trim: 'not stated' },
  { name: 'Disc golf putter (Aviar)', slope: 0.002, level: '1.8', best: '2.8', trim: '7–8°' },
  { name: 'Disc golf mid-range (Roc)', slope: 0.003, level: '0.8', best: '3.3', trim: '7–8°' },
  { name: 'Disc golf driver (Wraith)', slope: 0.007, level: '2.6', best: '4.0', trim: '4°' },
];

/** The measured numbers the flight runs on, printed from the same tables the engine reads. */
export function Coefficients() {
  return (
    <div className="mt-14 border-t border-white/10 pt-8">
      <h3 className="display text-2xl">Where the coefficients come from</h3>
      <p className="mt-2 max-w-3xl text-mist">
        Three numbers describe how a disc’s shape meets the air. All were measured in wind tunnels, and between the points we
        draw straight lines. The ultimate frisbee’s are from Potts and Crowther (2002), as listed in Hummel’s thesis. The disc golf driver’s
        are from Kamaruddin, Potts and Crowther (2018), read from the chart as reproduced by Giljarhus and colleagues (2022).
      </p>
      <p className="mt-2 max-w-3xl text-mist">
        The putter and mid-range are part measurement, part estimate. The same study charts their twist and their lift divided
        by drag, which we read by eye. It does not give drag on its own, so <strong className="text-paper">their drag is our
        estimate</strong>: the driver’s curve times {DRAG_FACTOR.putter} for the putter and {DRAG_FACTOR.mid} for the mid-range,
        chosen so the study’s own simulated throw lands where the study says. Lift is then the measured ratio times that drag.
      </p>
      <p className="mt-2 max-w-3xl text-mist">
        <strong className="text-paper">They do not change when you change the mass or diameter.</strong> They belong to the
        shape that was tested, so a bigger, smaller, heavier or lighter disc here is an estimate, not a measurement of that disc.
      </p>
      {Object.values(DISCS).map((disc) => (
        <div key={disc.name}>
          <h4 className="mt-7">{disc.name}</h4>
          {ROWS.map(({ name, tex, key }) => (
            <div key={key} className="mt-3 overflow-x-auto">
              <table className="num text-right text-sm">
                <caption className="mb-1 text-left text-mist">{name} <M>{tex}</M></caption>
                <tbody>
                  <tr className="text-mist"><th scope="row" className="pr-3 text-left font-normal">α (°)</th>{disc[key].map(([a]) => <td key={a} className="min-w-14 px-1">{a}</td>)}</tr>
                  <tr className="border-t border-white/10"><th scope="row" className="pr-3 text-left font-normal">value</th>{disc[key].map(([a, v]) => <td key={a} className="px-1">{v}</td>)}</tr>
                </tbody>
              </table>
            </div>
          ))}
        </div>
      ))}

      <h3 className="display mt-12 text-2xl">How disc golf discs differ</h3>
      <p className="mt-2 max-w-3xl text-mist">
        The longer the bar, the faster the twist changes as the nose rises. These are the figures stated by the wind tunnel
        study itself.
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-xl text-left text-sm">
          <thead className="text-mist">
            <tr>
              <th className="py-2 font-normal">Disc</th><th className="py-2 font-normal">Twist change per degree</th>
              <th className="py-2 pl-3 text-right font-normal">Lift ÷ drag, level</th><th className="py-2 pl-3 text-right font-normal">Best lift ÷ drag</th>
              <th className="py-2 pl-3 text-right font-normal">No-twist angle</th>
            </tr>
          </thead>
          <tbody>
            {GOLF.map((g) => (
              <tr key={g.name} className="border-t border-white/10">
                <th scope="row" className="py-2 pr-3 font-normal">{g.name}</th>
                <td className="py-2">
                  <span className="flex items-center gap-2">
                    <span aria-hidden className="h-2 bg-aqua" style={{ width: `${g.slope * 20000}px` }} />
                    <span className="num">{g.slope}</span>
                  </span>
                </td>
                <td className="num py-2 pl-3 text-right">{g.level}</td>
                <td className="num py-2 pl-3 text-right">{g.best}</td>
                <td className="num py-2 pl-3 text-right">{g.trim}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
