import {readFile, writeFile, mkdir} from 'node:fs/promises';
import path from 'node:path';

const source = name => readFile(new URL('../public/os/' + name, import.meta.url), 'utf8');
const [shell, css, core, ui, svg, icons, controls, journalMath,planner,reports,life] = await Promise.all(
  ['index.html', 'style.css', 'core.mjs', 'ui.mjs', 'icon.svg', 'icons.mjs', 'controls.mjs','journal.mjs','planner.mjs','reports.mjs','life.mjs'].map(source)
);
const icon = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
let styles = css+'\n'+await source('life.css');
for (const [,file] of styles.matchAll(/\/os\/([\w-]+\.(?:webp|woff2))/g)){
  const bytes = await readFile(new URL('../public/os/'+file, import.meta.url));
  styles = styles.replaceAll('/os/'+file, 'data:'+(file.endsWith('.woff2')?'font/woff2':'image/webp')+';base64,'+bytes.toString('base64'));
}
const zoro='data:video/mp4;base64,'+(await readFile(new URL('../public/os/zoro.mp4',import.meta.url))).toString('base64');
const code = [core,icons,controls,journalMath,planner,reports,life.replace(/^import .*$/gm,''),ui.replace(/^import .* from '\.\/(?:icons|core|controls|journal|life)\.mjs';\r?\n/gm, '')]
  .join('\n').replace(/^export /gm, '');
if (/^import /m.test(code))throw Error('Unbundled module in portable release');
const html = shell
  .replace('<link rel="manifest" href="./manifest.webmanifest">', '')
  .replace('<link rel="stylesheet" href="./life.css">','')
  .replace('./icon.svg', icon)
  .replace('<link rel="stylesheet" href="./style.css">', () => '<style>' + styles + '</style>')
  .replace('<script type="module" src="./ui.mjs"></script>', () =>
    '<script type="module">' + code.replaceAll('/os/icon.svg', icon).replaceAll('/os/zoro.mp4',zoro).replace(/<\/script/gi, '<\\/script') + '</script>'
  );
const destination = path.resolve(process.argv[2] || 'VALDRAEX.html');
await mkdir(path.dirname(destination),{recursive:true});
await writeFile(destination, html, 'utf8');
console.log(destination);

