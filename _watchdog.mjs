import { spawn } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const runtimeRoot = resolve(root, '../course-compass-full/course-compass-main');
const envFile = resolve(runtimeRoot, '.env.local');
const previewDir = resolve(runtimeRoot, '.design-audit/visual-product');
const publicUrlFile = resolve(root, '.public-preview-url.txt');
const children = new Map();
let checking = false;

const findTunnelmole = () => {
  const cacheRoot = resolve(process.env.LOCALAPPDATA || '', 'pnpm-cache', 'dlx');
  if (!existsSync(cacheRoot)) return '';
  for (const cacheId of readdirSync(cacheRoot)) {
    const idDir = join(cacheRoot, cacheId);
    if (!existsSync(idDir)) continue;
    for (const installId of readdirSync(idDir)) {
      const entry = join(idDir, installId, 'node_modules', 'tunnelmole', 'dist', 'bin', 'tunnelmole.js');
      if (existsSync(entry)) return entry;
    }
  }
  return '';
};

const services = [
  {
    name: 'backend',
    url: 'http://127.0.0.1:8090/',
    cwd: root,
    args: [...(existsSync(envFile) ? [`--env-file=${envFile}`] : []), resolve(root, '_serve.mjs')],
  },
  ...(existsSync(resolve(previewDir, 'server.mjs'))
    ? [{
        name: 'preview',
        url: 'http://127.0.0.1:8091/',
        cwd: previewDir,
        args: [resolve(previewDir, 'server.mjs')],
      }]
    : []),
  {
    name: 'public',
    url: 'http://127.0.0.1:8092/',
    cwd: root,
    args: [resolve(root, '_public-preview.mjs')],
  },
];

const isUp = async (url, timeout = 1500) => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeout) });
    return response.ok;
  } catch {
    return false;
  }
};

const start = (service) => {
  if (children.has(service.name)) return;
  const child = spawn(process.execPath, service.args, {
    cwd: service.cwd,
    stdio: 'ignore',
    windowsHide: true,
  });
  children.set(service.name, child);
  child.once('exit', () => children.delete(service.name));
  child.once('error', () => children.delete(service.name));
};

const startTunnel = () => {
  if (children.has('tunnel')) return;
  const tunnelmole = findTunnelmole();
  const command = tunnelmole ? process.execPath : 'ssh';
  const args = tunnelmole ? [tunnelmole, '8092'] : [
    '-T',
    '-o', 'StrictHostKeyChecking=no',
    '-o', 'UserKnownHostsFile=NUL',
    '-o', 'ConnectTimeout=15',
    '-o', 'ServerAliveInterval=30',
    '-o', 'ServerAliveCountMax=3',
    '-o', 'ExitOnForwardFailure=yes',
    '-R', '80:127.0.0.1:8092',
    'nokey@localhost.run',
  ];
  const child = spawn(command, args, {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  children.set('tunnel', child);
  let lastUrl = '';
  const readPublicUrl = (chunk) => {
    const text = chunk.toString().replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, '');
    const match = text.match(/https:\/\/[a-z0-9-]+\.(?:app\.lhr\.life|lhr\.life|tunnelmole\.net)/i);
    if (match && match[0] !== lastUrl) {
      lastUrl = match[0];
      writeFileSync(publicUrlFile, `${lastUrl}\n`, 'utf8');
    }
  };
  child.stdout.on('data', readPublicUrl);
  child.stderr.on('data', readPublicUrl);
  child.once('exit', () => children.delete('tunnel'));
  child.once('error', () => children.delete('tunnel'));
};

const ensureServices = async () => {
  if (checking) return;
  checking = true;
  try {
    await Promise.all(services.map(async (service) => {
      if (!(await isUp(service.url))) start(service);
    }));
    if (!(await isUp('http://127.0.0.1:8092/'))) return;

    const tunnel = children.get('tunnel');
    if (!tunnel) {
      startTunnel();
    }
  } finally {
    checking = false;
  }
};

await ensureServices();
setInterval(() => void ensureServices(), 4000);
