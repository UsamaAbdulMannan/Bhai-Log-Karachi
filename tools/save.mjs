// Receives pictures painted by the tools/*.html pages and writes them to a folder.  node tools/save.mjs public/title
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2]; fs.mkdirSync(dir, { recursive: true });
http.createServer((q, r) => { r.setHeader('Access-Control-Allow-Origin', '*'); r.setHeader('Access-Control-Allow-Headers', '*'); if (q.method !== 'POST') { r.end(); return; } const b = []; q.on('data', (d) => b.push(d)); q.on('end', () => { const n = path.basename(q.url); if (!/^[\w-]+\.(webp|png|jpg|mp3)$/.test(n)) { r.statusCode = 400; r.end(); return; } fs.writeFileSync(path.join(dir, n), Buffer.concat(b)); r.end('ok'); }); }).listen(5198, '127.0.0.1');
