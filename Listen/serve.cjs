'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { pipeline } = require('node:stream');

const routes = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/lab', ['../Droidspeak/Droidspeak.html', 'text/html; charset=utf-8']],
  ['/spec.pdf', ['../Droidspeak/Droidspeak.pdf', 'application/pdf']],
  ['/Droidspeak.pdf', ['../Droidspeak/Droidspeak.pdf', 'application/pdf']]
]);
for (const name of ['voices.mp3', 'workshop.mp3', 'dialogue.mp3', 'moods.mp3']) {
  routes.set('/' + name, [name, 'audio/mpeg']);
}

// Single inclusive byte range, including Safari's initial bytes=0-1 probe.
function byteRange(value, size) {
  const m = /^bytes=(\d*)-(\d*)$/i.exec(value.trim());
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return start <= end ? { start, end } : null;
}

http.createServer((req, res) => {
  const empty = (status, headers = {}) =>
    res.writeHead(status, { 'Content-Length': 0, ...headers }).end();
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return empty(405, { Allow: 'GET, HEAD' });
  }
  const target = routes.get(req.url.split('?')[0]);
  if (!target) return empty(404);
  const [filename, type] = target;
  const file = path.join(__dirname, filename);
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) return empty(404);
    const { size } = stat;
    const headers = {
      'Accept-Ranges': 'bytes',
      'Content-Type': type,
      'Content-Disposition': (type === 'application/zip' ? 'attachment' : 'inline') +
        '; filename="' + path.basename(file) + '"'
    };
    let range;
    if (req.headers.range !== undefined) {
      range = byteRange(req.headers.range, size);
      if (!range) {
        return empty(416, { 'Accept-Ranges': 'bytes', 'Content-Range': 'bytes */' + size });
      }
      headers['Content-Range'] = `bytes ${range.start}-${range.end}/${size}`;
    }
    headers['Content-Length'] = range ? range.end - range.start + 1 : size;
    res.writeHead(range ? 206 : 200, headers);
    if (req.method === 'HEAD' || !size) return res.end();
    pipeline(fs.createReadStream(file, range), res, () => {});
  });
}).listen(Number(process.env.PORT || 3000), process.env.HOST || '0.0.0.0');
