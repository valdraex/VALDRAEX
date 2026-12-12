import {spawn} from 'node:child_process';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
const base = path.resolve('public');
http.createServer(async(req, res) => {
  try{
    let p = new URL(req.url, 'http://localhost').pathname;
    if (p === '/'){
      res.writeHead(302, {Location: '/os/index.html'}).end();
      return
    }
    ;
    const file = path.resolve(base, '.'+decodeURIComponent(p));
    if (!file.startsWith(base+path.sep))throw Error();
    const body = await readFile(file);
    res.setHeader('Content-Type', ({
      '.html': 'text/html; charset=utf-8',
      '.mjs': 'text/javascript',
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.woff2':'font/woff2', '.mp4':'video/mp4',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.webmanifest': 'application/manifest+json'
    })[path.extname(file)] || 'application/octet-stream');
    res.end(body)
  }catch{
    res.writeHead(404).end()
  }
}).listen(Number(process.env.PORT || 4173), '127.0.0.1', () => {
  const url = 'http://127.0.0.1:'+(process.env.PORT || 4173);
  console.log('VALDRÆX at '+url);
  if (process.argv.includes('--open') && process.platform === 'win32')spawn('explorer.exe', [url], {windowsHide: true, detached: true, stdio: 'ignore'}).unref()
})

