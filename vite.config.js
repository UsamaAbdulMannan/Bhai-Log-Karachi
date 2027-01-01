import { defineConfig } from 'vite'; import fs from 'node:fs'; import { createHash } from 'node:crypto';

// Dev server only: lets the asset tools in tools/ write encoded files into public/assets.
const saver = { name: 'asset-saver', apply: 'serve', configureServer(s) { s.middlewares.use('/__save/', (q, r) => { const n = (q.url || '').replace(/^\//, '').split('?')[0]; if (q.method !== 'POST' || !/^[\w-]+\.(webp|jpg|wav|mp3|bin|json)$/.test(n)) { r.statusCode = 400; return r.end('bad name'); } const b = []; q.on('data', (d) => b.push(d)); q.on('end', () => { fs.mkdirSync('public/assets', { recursive: true }); const f = n === 'cover.jpg' ? 'public/cover.jpg' : n.endsWith('.json') ? 'src/data/' + n : 'public/assets/' + n; fs.writeFileSync(f, Buffer.concat(b)); r.end(String(Buffer.concat(b).length)); }); }); } };

// Every data file is asked for by its contents, so a browser never pairs a new game with an old file it has saved.
const prints = Object.fromEntries(fs.readdirSync('public/assets').map((f) => [f, createHash('sha1').update(fs.readFileSync('public/assets/' + f)).digest('hex').slice(0, 8)]));

// The opening pictures and their sound too: a changed one gets a changed address, so an ordinary refresh shows it.
const stamp = { name: 'stamp-title', transformIndexHtml: (h) => h.replace(/\.\/title\/([\w-]+\.(?:webp|svg|mp3))/g, (m, f) => (fs.existsSync('public/title/' + f) ? `${m}?v=${createHash('sha1').update(fs.readFileSync('public/title/' + f)).digest('hex').slice(0, 8)}` : m)).replace(/\.\/assets\/(song-\d\.mp3)/g, (m, f) => `${m}?v=${prints[f] ?? 0}`) };

// Relative base so the build works from any GitHub Pages path.
export default defineConfig({ base: './', server: { headers: { 'Document-Policy': 'js-profiling' } },  plugins: [saver, stamp], define: { __PRINTS__: JSON.stringify(prints) }, build: { outDir: 'docs', emptyOutDir: true, chunkSizeWarningLimit: 1500, target: 'es2022' } });
