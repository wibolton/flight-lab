export interface ExperimentInfo {
  id: string;
  number: string;
  nav: string;
  title: string;
  question: string;
  /** What this stage adds to the model, as TeX. */
  tex: string;
  path?: string; // present once the experiment is built
}

export const EXPERIMENTS: ExperimentInfo[] = [
  { id: 'trajectory', number: '01', nav: 'The trajectory', title: 'The trajectory', path: '/trajectory',
    question: 'Start with a ball, not a disc: what path does it trace when only gravity acts?', tex: 'm\\mathbf{a}=m\\mathbf{g}' },
  { id: 'air', number: '02', nav: 'The air', title: 'The air', path: '/air',
    question: 'How do lift, drag and wind bend the parabola?', tex: 'm\\mathbf{a}=m\\mathbf{g}+\\mathbf{F}_L+\\mathbf{F}_D' },
  { id: 'spin', number: '03', nav: 'The spin', title: 'The spin', path: '/spin',
    question: 'Why does spin stabilise a flying disc?', tex: '\\mathbf{L}=I\\boldsymbol{\\omega}' },
  { id: 'wobble', number: '04', nav: 'The wobble', title: 'The wobble',
    question: 'How does torque make a disc precess and turn?', path: '/wobble', tex: '\\boldsymbol{\\tau}=\\dfrac{d\\mathbf{L}}{dt}' },
  { id: 'numerics', number: '05', nav: 'Numerical methods', title: 'Numerical methods', path: '/numerics',
    question: 'How do we solve equations that have no formula for an answer?', tex: '\\mathbf{y}_{n+1}=\\mathbf{y}_n+h\\,\\boldsymbol{\\Phi}(\\mathbf{y}_n)' },
  { id: 'complete', number: '06', nav: 'Complete model', title: 'The complete model', path: '/complete',
    question: 'What happens when every piece acts at once?', tex: '\\dot{\\mathbf{Q}}=\\tfrac12\\,\\mathbf{Q}\\otimes\\boldsymbol{\\omega}' },
];
