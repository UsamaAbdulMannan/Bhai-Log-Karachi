import { defineConfig } from 'vite';

// Relative base so the build works from any GitHub Pages path.
// Output goes to docs/ so Pages can serve it straight from the main branch.
export default defineConfig({
  base: './',
  build: { outDir: 'docs', emptyOutDir: true, chunkSizeWarningLimit: 1500, target: 'es2022' },
});
