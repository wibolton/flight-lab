import katex from 'katex';
import { memo } from 'react';

const render = (tex: string, displayMode: boolean) =>
  katex.renderToString(tex, { displayMode, throwOnError: true, strict: 'ignore' });

/** Display equation. */
export const Eq = memo(({ tex }: { tex: string }) => (
  <div className="eq" dangerouslySetInnerHTML={{ __html: render(tex, true) }} />
));

/** Inline mathematics. */
export const M = memo(({ children }: { children: string }) => (
  <span dangerouslySetInnerHTML={{ __html: render(children, false) }} />
));
