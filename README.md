# imema-website

## HemoClear 3D model
Source: `src/hemoclear-3d/` (three.js 0.180, dimensions in millimetres). Built file: `assets/hemoclear-3d.js`.
Rebuild after a change: `npm i three@0.180 esbuild` then
`npx esbuild src/hemoclear-3d/main.js --bundle --minify --format=iife --target=es2020 --outfile=assets/hemoclear-3d.js`, and raise the `?v=` number in `hemoclear.html` and `el/hemoclear.html`.
