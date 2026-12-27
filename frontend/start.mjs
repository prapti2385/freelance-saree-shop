// Starts the production website server.
// Local default: http://127.0.0.1:3000. On a cloud host set HOST=0.0.0.0, then the
// platform gives PORT. Vercel does not use this file; it runs Next.js directly.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const nextBin = path.join(dir, 'node_modules', 'next', 'dist', 'bin', 'next');
const explicitHost = process.env.HOST?.trim();
const host = explicitHost || '127.0.0.1';
// Only read PORT for a cloud host (when HOST is set). Some computers set PORT
// for other software, and local runs must stay on port 3000.
const port = explicitHost ? process.env.PORT?.trim() || '3000' : '3000';

const child = spawn(process.execPath, [nextBin, 'start', '-H', host, '-p', port], {
  stdio: 'inherit',
  cwd: dir,
});

child.on('exit', (code) => process.exit(code ?? 0));
