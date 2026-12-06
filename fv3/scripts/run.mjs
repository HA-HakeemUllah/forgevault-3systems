// Starts one or all of the three apps with the shared root .env file.
//   node scripts/run.mjs <shop|seller|admin|all> <dev|build|start>
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try {
  process.loadEnvFile(path.join(root, '.env'));
} catch {
  console.warn('! No .env file found in the project root. Copy .env.example to .env first.');
}

const PORTS = { shop: 3000, seller: 3001, admin: 3002 };
const [target, command = 'dev'] = process.argv.slice(2);
const names = target === 'all' ? Object.keys(PORTS) : [target];
if (!names.every((n) => PORTS[n]) || !['dev', 'build', 'start'].includes(command)) {
  console.error('Usage: node scripts/run.mjs <shop|seller|admin|all> <dev|build|start>');
  process.exit(1);
}

const prefixLines = (name, stream, out) => {
  let buf = '';
  stream.on('data', (d) => {
    buf += d.toString();
    const lines = buf.split(/\r?\n/);
    buf = lines.pop();
    for (const l of lines) out.write(`[${name}] ${l}\n`);
  });
};

const children = names.map((name) => {
  const cwd = path.join(root, 'apps', name);
  const nextBin = createRequire(path.join(cwd, 'package.json')).resolve('next/dist/bin/next');
  const args = [nextBin, command, ...(command === 'build' ? [] : ['-p', String(PORTS[name])])];
  const child = spawn(process.execPath, args, { cwd, env: process.env, stdio: ['inherit', 'pipe', 'pipe'] });
  prefixLines(name, child.stdout, process.stdout);
  prefixLines(name, child.stderr, process.stderr);
  child.on('exit', (code) => { if (code) process.exitCode = code; });
  return child;
});
process.on('SIGINT', () => { children.forEach((c) => c.kill('SIGINT')); });
