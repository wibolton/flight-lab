import { useLocation } from 'react-router-dom';
import { PAGE_REFERENCES, REFERENCES } from '../data/references';

/** The end of every page. Pages without their own list (the homepage) show every source the site uses. */
export function References() {
  const { pathname } = useLocation();
  const own = PAGE_REFERENCES[pathname];
  const items = REFERENCES.flatMap((r) => {
    if (!own) return [{ ...r, note: '' }];
    const entry = own.find(([id]) => id === r.id);
    return entry ? [{ ...r, note: entry[1] }] : [];
  });
  return (
    <section aria-labelledby="h-refs" className="border-t border-white/10 px-5 py-12">
      <div className="mx-auto max-w-3xl">
        <h2 id="h-refs" className="display mb-4 text-3xl">References</h2>
        <ol className="list-decimal space-y-3 pl-5">
          {items.map((r) => (
            <li key={r.id} className="break-words">
              {r.citation}
              {r.url && <> <a href={r.url} target="_blank" rel="noreferrer" className="break-all border-b border-aqua text-aqua">{r.url}</a></>}
              {r.note && <span className="block text-sm text-mist">{r.note}</span>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
