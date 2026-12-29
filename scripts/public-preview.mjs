import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { openDatabase, seedDemoData } from '../src/db.js';
import { createAppHandler } from '../src/server.js';

const port = Number(process.env.PORT || 3500);
const db = openDatabase();
seedDemoData(db);

const server = http.createServer(createAppHandler(db));
await new Promise((resolve) => server.listen(port, '0.0.0.0', resolve));
console.log(`Server lokal aktif: http://localhost:${port}`);

const candidates = [
  'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe',
  'C:\\Program Files\\cloudflared\\cloudflared.exe',
  'cloudflared'
];
const cloudflaredPath = candidates.find((p) => p === 'cloudflared' || fs.existsSync(p));

if (!cloudflaredPath) {
  console.error('cloudflared tidak ditemukan. Pasang cloudflared untuk akses publik, atau gunakan server lokal.');
  process.exit(1);
}

console.log('Membuka Cloudflare Quick Tunnel untuk akses publik…');
const tunnel = spawn(cloudflaredPath, ['tunnel', '--url', `http://localhost:${port}`, '--no-autoupdate'], {
  stdio: ['ignore', 'pipe', 'pipe']
});

let printedUrl = false;
const onData = (chunk) => {
  const text = chunk.toString('utf8');
  const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
  if (match && !printedUrl) {
    printedUrl = true;
    console.log('\n======================================================');
    console.log('WISE LIVING v2 — TAUTAN PUBLIK UJI COBA SIAP:');
    console.log(`  URL Publik : ${match[0]}`);
    console.log(`  URL Lokal  : http://localhost:${port}`);
    console.log('  Akun Demo  : peserta / peserta123 | konselor / konselor123');
    console.log('======================================================\n');
  }
};

tunnel.stdout.on('data', onData);
tunnel.stderr.on('data', onData);

const shutdown = () => {
  tunnel.kill();
  server.close(() => process.exit(0));
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
