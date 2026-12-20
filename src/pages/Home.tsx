import { Link } from 'react-router-dom';
import { Eq, M } from '../components/Eq';
import { EXPERIMENTS } from '../data/experiments';
import { HeroFlight } from '../visualisations/HeroFlight';

export function Home() {
  return (
    <>
      <section className="relative flex flex-col gap-6 lg:min-h-[calc(100svh-4rem)] justify-between overflow-hidden"
        style={{ backgroundImage: 'linear-gradient(rgb(139 156 240 / .07) 1px, transparent 1px), linear-gradient(90deg, rgb(139 156 240 / .07) 1px, transparent 1px)', backgroundSize: '56px 56px' }}>
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-5 pt-8 sm:pt-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <h1 className="display text-[clamp(4rem,min(13vw,17vh),10rem)] uppercase">Flight<br /><span className="text-aqua italic">Lab</span></h1>
            <p className="display mt-4 text-3xl sm:text-4xl">The mathematics of flight.</p>
          </div>
          <div className="max-w-sm lg:pb-2">
            <p className="text-lg leading-relaxed text-mist">An interactive exploration of motion, aerodynamics and rotational mechanics.</p>
            <Link to="/trajectory" className="mt-5 inline-block border-b border-aqua pb-1 text-lg hover:text-aqua">
              Begin with Experiment 01 →
            </Link>
          </div>
        </div>
        <HeroFlight />
      </section>

      <section className="paper px-5 py-20 sm:py-28">
        <div className="mx-auto max-w-5xl">
          <div className="prose-lab max-w-2xl">
            <p className="eyebrow text-aqua-deep">A single equation, growing</p>
            <h2 className="display mb-6 text-4xl sm:text-5xl">Why does a frisbee fly?</h2>
            <p>
              We answer it in stages. Start with a point moving under gravity, where everything can be solved exactly
              with pencil and paper. Then add one piece of physics at a time (air, spin, torque) until the equations
              outgrow algebra and we have to compute our way forward.
            </p>
            <p>
              At every stage you can change the numbers, run the throw and check the mathematics against what you see.
              Throughout, <M>{'\\mathbf{F}'}</M> is force, <M>m</M> mass and <M>{'\\mathbf{a}'}</M> acceleration.
            </p>
          </div>
          <Eq tex={'m\\,\\mathbf{a} \\;=\\; \\underbrace{m\\mathbf{g}}_{\\text{01: gravity}} \\;+\\; \\underbrace{\\mathbf{F}_L + \\mathbf{F}_D}_{\\text{02: the air}}'} />
          <Eq tex={'\\underbrace{\\boldsymbol{\\tau} = \\dfrac{d\\mathbf{L}}{dt}}_{\\text{03 and 04: spin and torque}}'} />

          <ol className="mt-16 border-t border-ink/20">
            {EXPERIMENTS.map((e) => {
              const row = (
                <div className="grid gap-x-8 gap-y-2 py-7 sm:grid-cols-[4rem_1fr_16rem] sm:items-center">
                  <span className="num text-sm text-ink-soft">{e.number}</span>
                  <div>
                    <h3 className="display text-3xl">{e.title}</h3>
                    <p className="mt-1 text-lg text-ink-soft">{e.question}</p>
                    {e.path && <p className="eyebrow mt-2 text-aqua-deep">Open experiment →</p>}
                  </div>
                  <div className="sm:text-right"><M>{e.tex}</M></div>
                </div>
              );
              return (
                <li key={e.id} className="border-b border-ink/20">
                  {e.path ? <Link to={e.path} className="block transition-colors hover:bg-ink/5">{row}</Link> : row}
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </>
  );
}
