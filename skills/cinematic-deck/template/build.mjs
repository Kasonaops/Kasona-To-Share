// Build the talk into ONE self-contained HTML file (JS, fonts, everything inlined).
//   node build.mjs                 -> dist/index.html
//   node build.mjs --watch         -> rebuild on every change
//   node build.mjs --out talk.html
//
// Fonts: drop files into assets/fonts named  Family_Name-700.woff2  (or -400-italic).
// Underscores become spaces in the family name. Reference the family in
// src/deck.config.js -> fonts.
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const watch = args.includes('--watch');
const outIdx = args.indexOf('--out');
const outFile = outIdx >= 0 ? args[outIdx + 1] : 'dist/index.html';
const root = path.dirname(new URL(import.meta.url).pathname);

function fontFaces() {
  const dir = path.join(root, 'assets/fonts');
  if (!fs.existsSync(dir)) return '';
  const mime = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf' };
  return fs.readdirSync(dir)
    .filter((f) => mime[path.extname(f)])
    .map((f) => {
      const stem = path.basename(f, path.extname(f));
      const [fam, weight = '400', style = 'normal'] = stem.split('-');
      const data = fs.readFileSync(path.join(dir, f)).toString('base64');
      return `@font-face{font-family:"${fam.replace(/_/g, ' ')}";font-weight:${weight};font-style:${style};font-display:block;` +
        `src:url(data:${mime[path.extname(f)]};base64,${data}) format("${path.extname(f).slice(1).replace('ttf', 'truetype').replace('otf', 'opentype')}")}`;
    })
    .join('\n');
}

function titleFromConfig() {
  const src = fs.readFileSync(path.join(root, 'src/deck.config.js'), 'utf8');
  const m = src.match(/title:\s*['"`]([^'"`]+)['"`]/);
  return m ? m[1] : 'Talk';
}

function write(js) {
  const tpl = fs.readFileSync(path.join(root, 'src/index.html'), 'utf8');
  const html = tpl
    .replace('%TITLE%', () => titleFromConfig().replace(/</g, '&lt;'))
    .replace('%FONTS%', () => fontFaces())
    .replace('%SCRIPT%', () => `<script>${js.replace(/<\/script/gi, '<\\/script')}</script>`);
  fs.mkdirSync(path.dirname(path.resolve(root, outFile)), { recursive: true });
  fs.writeFileSync(path.resolve(root, outFile), html);
  const kb = (Buffer.byteLength(html) / 1024).toFixed(0);
  console.log(`[build] ${outFile}  ${kb} KB  ${new Date().toLocaleTimeString()}`);
}

const options = {
  entryPoints: [path.join(root, 'src/main.js')],
  bundle: true,
  minify: !watch,
  format: 'iife',
  target: 'es2020',
  write: false,
  legalComments: 'none',
  loader: { '.glsl': 'text', '.frag': 'text', '.vert': 'text' },
  logLevel: 'warning',
  plugins: [{
    name: 'inline-html',
    setup(b) {
      b.onEnd((r) => {
        if (r.errors.length) return;
        write(r.outputFiles[0].text);
      });
    },
  }],
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  console.log('[build] watching src/ … open dist/index.html and reload after changes');
} else {
  await esbuild.build(options);
}
