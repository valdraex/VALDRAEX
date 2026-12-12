import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

const source = name => readFile(new URL('../public/os/' + name, import.meta.url), 'utf8');
const [shell, css, core, ui, svg] = await Promise.all(
  ['index.html', 'style.css', 'core.mjs', 'ui.mjs', 'icon.svg'].map(source)
);
const icon = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
const crystal = 'data:image/webp;base64,' + (await readFile(new URL('../public/os/discipline-crystal.webp', import.meta.url))).toString('base64');
const code = core.replace(/^export /gm, '') + '\n' + ui.replace(/^import [^\n]+\n/, '');
const html = shell
  .replace('<link rel="manifest" href="./manifest.webmanifest">', '')
  .replace('./icon.svg', icon)
  .replace('<link rel="stylesheet" href="./style.css">', () => '<style>' + css.replace('/os/discipline-crystal.webp', crystal) + '</style>')
  .replace('<script type="module" src="./ui.mjs"></script>', () =>
    '<script type="module">' + code.replaceAll('/os/icon.svg', icon).replace(/<\/script/gi, '<\\/script') + '</script>'
  );
const destination = path.resolve(process.argv[2] || 'VALDRAEX.html');
await writeFile(destination, html, 'utf8');
console.log(destination);
