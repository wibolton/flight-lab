const KINDS = {
  formula: ['Formula', 'border-peri text-peri'],
  measured: ['Measured', 'border-aqua text-aqua'],
  estimate: ['Estimate', 'border-amber text-amber'],
} as const;

export type Basis = readonly [kind: keyof typeof KINDS, what: string];

/** Says, above each lab, which numbers come from an equation, which from experiment and which from our own judgement. */
export function DataBasis({ items }: { items: readonly Basis[] }) {
  return (
    <dl className="mb-8 max-w-3xl space-y-2 text-sm" aria-label="Where this experiment’s numbers come from">
      {items.map(([kind, what]) => (
        <div key={what} className="flex items-baseline gap-3">
          <dt className={`eyebrow w-24 shrink-0 border-l-2 pl-2 ${KINDS[kind][1]}`}>{KINDS[kind][0]}</dt>
          <dd className="text-mist">{what}</dd>
        </div>
      ))}
    </dl>
  );
}
