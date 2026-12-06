// Builds the site into dist/ for Cloudflare Pages.
// Cloudflare Pages settings: build command `npm run build`, output directory `dist`.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from 'node:fs';
import { render } from './site/render.js';

const content = JSON.parse(readFileSync('content/site.json', 'utf8'));
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
writeFileSync('dist/index.html', render(content));
for (const f of ['styles.css', 'main.js', '_headers']) cpSync(f, `dist/${f}`);
cpSync('images', 'dist/images', { recursive: true });
cpSync('admin', 'dist/admin', { recursive: true });
// The admin page polls this to tell the owner when their changes are live.
writeFileSync('dist/version.txt', process.env.CF_PAGES_COMMIT_SHA || 'local');
console.log('Built dist/');
