import {defineConfig} from 'vite';
import {viteSingleFile} from 'vite-plugin-singlefile';

// `npm run build` writes one self-contained dist/index.html (scripts and styles inlined) that can be
// published as a single page. Three.js still loads from its CDN script tag in index.html.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: {target: 'es2020'}
});
