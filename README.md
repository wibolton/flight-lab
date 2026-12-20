# Flight Lab

An interactive exploration of the mathematics of flight. Static React + TypeScript site.

```
npm install
npm run dev      # http://localhost:5173
npm test
npm run build    # output in dist/
npm run preview
```

Requires Node 22.12 or newer.

## Contents
Six experiments: projectile motion, lift and drag, spin, wobble, numerical methods and the complete model.
Live at https://wibolton.github.io/flight-lab/

## Deploying to GitHub Pages
Push to `main`, then set Settings → Pages → Source to "GitHub Actions". The workflow in
`.github/workflows/deploy.yml` tests, builds and publishes. Routing uses URL hashes and assets use
relative paths, so any repository name works.

See `PHYSICS.md` for models and assumptions.
