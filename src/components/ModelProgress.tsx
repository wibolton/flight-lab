import { EXPERIMENTS } from '../data/experiments';

/** Shows how far the mathematical model has developed at the current experiment. */
export function ModelProgress({ current }: { current: string }) {
  const stages = EXPERIMENTS;
  const at = stages.findIndex((e) => e.id === current);
  return (
    <ol className="grid grid-cols-6 gap-1" aria-label={`Model development: stage ${at + 1} of ${stages.length}`}>
      {stages.map((s, i) => (
        <li key={s.id} aria-current={i === at ? 'step' : undefined}>
          <div className={`h-0.5 ${i <= at ? 'bg-aqua' : 'bg-white/15'}`} />
          <span className={`eyebrow mt-2 hidden sm:block ${i <= at ? 'text-paper' : 'text-mist/60'}`}>
            {s.number} {s.nav.replace('The ', '')}
          </span>
        </li>
      ))}
    </ol>
  );
}
