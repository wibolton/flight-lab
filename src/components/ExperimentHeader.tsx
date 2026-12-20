import type { ReactNode } from 'react';
import { Eq } from './Eq';
import { ModelProgress } from './ModelProgress';

const SECTIONS = [['mathematics', 'Mathematics'], ['lab', 'Experiment'], ['try', 'Try this'], ['limits', 'Limitations']] as const;

interface Props {
  id: string;
  number: string;
  title: string;
  /** One or two sentences on what this experiment is about. */
  lead: string;
  /** The one equation that stands for the experiment, and what it says. */
  tex: string;
  caption: string;
  before: ReactNode;
  adds: ReactNode;
  missing: ReactNode;
  /** A warning the reader must not miss. */
  notice?: ReactNode;
}

/** The top of every experiment page, laid out the same way each time. */
export function ExperimentHeader({ id, number, title, lead, tex, caption, before, adds, missing, notice }: Props) {
  const story: [string, ReactNode, string][] = [
    ['Where we were', before, 'border-white/20'],
    ['New here', adds, 'border-aqua'],
    ['Still missing', missing, 'border-amber'],
  ];
  return (
    <header className="mx-auto max-w-7xl px-5 pb-14 pt-10">
      <ModelProgress current={id} />
      <p className="eyebrow mt-12 text-aqua">Experiment {number}</p>
      <h1 className="display mt-3 text-5xl sm:text-8xl">{title}</h1>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <p className="max-w-2xl text-xl leading-relaxed">{lead}</p>
        <div className="self-center text-mist">
          <Eq tex={tex} />
          <p className="text-center">{caption}</p>
        </div>
      </div>
      {notice}
      <dl className="mt-10 grid gap-6 md:grid-cols-3">
        {story.map(([name, text, border]) => (
          <div key={name} className={`border-t-2 pt-3 ${border}`}>
            <dt className="eyebrow text-mist">{name}</dt>
            <dd className="m-0 mt-2">{text}</dd>
          </div>
        ))}
      </dl>
      <nav aria-label="On this page" className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-4">
        {SECTIONS.map(([section, label]) => (
          <button key={section} type="button" className="eyebrow text-mist hover:text-aqua"
            onClick={() => document.getElementById(section)?.scrollIntoView({ block: 'start' })}>{label}</button>
        ))}
      </nav>
    </header>
  );
}
