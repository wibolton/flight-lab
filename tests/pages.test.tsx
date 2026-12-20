import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { run } from '../src/experiments/numerics/Lab';
import { NUMERICS_PRESETS } from '../src/experiments/numerics/presets';
import { DEFAULT_THROW } from '../src/physics/models/discFlight';
import { COMPLETE_PRESETS } from '../src/experiments/complete/presets';
import { simulate } from '../src/physics/models/completeFlight';
import { App } from '../src/App';
import { analyse } from '../src/experiments/spin/Lab';
import { SPIN_PRESETS } from '../src/experiments/spin/presets';
import { WOBBLE_PRESETS } from '../src/experiments/wobble/presets';
import { simulateSpin } from '../src/physics/models/spinFlight';
import { LongestThrow } from '../src/experiments/trajectory/LongestThrow';
import { PRESETS } from '../src/experiments/trajectory/presets';
import { Theory } from '../src/experiments/trajectory/Theory';

// Server-render each route: catches runtime errors and invalid TeX (KaTeX is set to throw).
vi.stubGlobal('window', { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) });

const render = (path: string) => renderToString(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);

describe('pages', () => {
  it('renders the homepage', () => {
    expect(render('/')).toContain('The mathematics of flight.');
  });

  it('ends every page with its references', () => {
    for (const path of ['/', '/trajectory', '/air', '/spin', '/wobble', '/numerics', '/complete']) expect(render(path)).toContain('References</h2>');
    expect(render('/air')).toContain('frisbee_physics.pdf');
    expect(render('/trajectory')).not.toContain('frisbee_physics.pdf');
  });

  it('renders the trajectory experiment with no NaN values', () => {
    const html = render('/trajectory');
    expect(html).toContain('Flight statistics');
    expect(html).not.toContain('NaN');
  });

  it('renders the air experiment with no NaN values', () => {
    const html = render('/air');
    expect(html).toContain('Meet the new variables');
    expect(html).toContain('Flight statistics');
    expect(html).not.toContain('NaN');
  });

  it('typesets the best-angle working, including edge cases', () => {
    for (const params of [PRESETS[1].a, { ...PRESETS[1].a, height: 0 }, { ...PRESETS[1].a, speed: 0.5 }, { ...PRESETS[1].a, speed: 0 }]) {
      expect(renderToString(<LongestThrow params={params} />)).not.toMatch(/NaN|Infinity/);
    }
  });

  it('renders the spin experiment with no NaN values, including no spin', () => {
    const html = render('/spin');
    expect(html).toContain('Spin a disc');
    expect(html).toContain('Meet the new variables');
    expect(html).not.toMatch(/NaN|Infinity/);
    for (const preset of SPIN_PRESETS) {
      for (const state of [preset.a, preset.b]) expect(Object.values(analyse(state, 0.05)).every(Number.isFinite)).toBe(true);
    }
  });

  it('renders the wobble experiment with no NaN values', () => {
    const html = render('/wobble');
    expect(html).toContain('Meet the new variables');
    expect(html).toContain('Throw a curve');
    expect(html).not.toMatch(/NaN|Infinity/);
    for (const preset of WOBBLE_PRESETS) {
      for (const p of [preset.a, preset.b]) expect(simulateSpin(p).landed).toBe(true);
    }
  });

  it('renders the numerics experiment with no NaN values, and every preset runs', () => {
    const html = render('/numerics');
    expect(html).toContain('Meet the new variables');
    expect(html).toContain('Race the methods');
    expect(html).not.toMatch(/NaN|Infinity/);
    for (const preset of NUMERICS_PRESETS) {
      for (const s of [preset.a, preset.b]) expect(Number.isFinite(run(DEFAULT_THROW, s).final)).toBe(true);
    }
  });

  it('renders the complete model with no NaN values, and every preset flies', () => {
    const html = render('/complete');
    expect(html).toContain('Meet the new variables');
    expect(html).toContain('The flight laboratory');
    expect(html).not.toMatch(/NaN|Infinity/);
    for (const preset of COMPLETE_PRESETS) {
      for (const t of [preset.a, preset.b]) expect(simulate(t).landed).toBe(true);
    }
  });

  it('typesets the live equations for edge-case throws', () => {
    const extremes = [
      { speed: 0, angleDeg: 0, height: 0, gravity: 9.80665 },
      { speed: 40, angleDeg: -20, height: 20, gravity: 1 },
      { speed: 40, angleDeg: 90, height: 0, gravity: 26 },
      ...PRESETS.flatMap((p) => [p.a, p.b]),
    ];
    for (const params of extremes) expect(renderToString(<Theory params={params} onChange={() => {}} />)).not.toMatch(/NaN|Infinity/);
  });
});
