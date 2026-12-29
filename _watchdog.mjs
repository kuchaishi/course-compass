import { spawn } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const runtimeRoot = resolve(root, '../course-compass-full/course-compass-main');
const envFile = resolve(runtimeRoot, '.env.local');
const previewDir = resolve(runtimeRoot, '.design-audit/visual-product');
const publicUrlFile = resolve(root, '.public-preview-url.txt');
const children = new Map();
let tunnelUrl = '';
let tunnelReadyAt = 0;
let tunnelCheckedAt = 0;
let tunnelFailures = 0;
let checking = false;
let tunnelChecking = false;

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
  const child = spawn('ssh', [
    '-T',
    '-o', 'StrictHostKeyChecking=no',
    '-o', 'UserKnownHostsFile=NUL',
    '-o', 'ConnectTimeout=15',
    '-o', 'ServerAliveInterval=30',
    '-o', 'ServerAliveCountMax=3',
    '-o', 'ExitOnForwardFailure=yes',
    '-R', '80:127.0.0.1:8092',
    'nokey@localhost.run',
  ], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  children.set('tunnel', child);
  tunnelUrl = '';
  tunnelReadyAt = 0;
  tunnelCheckedAt = 0;
  tunnelFailures = 0;
  let lastUrl = '';
  const readPublicUrl = (chunk) => {
    const text = chunk.toString().replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, '');
    const match = text.match(/https:\/\/[a-z0-9-]+\.(?:app\.lhr\.life|lhr\.life)/i);
    if (match && match[0] !== lastUrl) {
      lastUrl = match[0];
      tunnelUrl = lastUrl;
      tunnelReadyAt = Date.now() + 8000;
      tunnelCheckedAt = 0;
      tunnelFailures = 0;
      writeFileSync(publicUrlFile, `${lastUrl}\n`, 'utf8');
    }
  };
  child.stdout.on('data', readPublicUrl);
  child.stderr.on('data', readPublicUrl);
  child.once('exit', () => {
    children.delete('tunnel');
    tunnelUrl = '';
    tunnelReadyAt = 0;
    tunnelCheckedAt = 0;
    tunnelFailures = 0;
  });
  child.once('error', () => children.delete('tunnel'));
};

const checkTunnel = async () => {
  const tunnel = children.get('tunnel');
  if (!tunnel || tunnelChecking || !tunnelUrl || Date.now() < tunnelReadyAt ||
      Date.now() - tunnelCheckedAt < 20_000) return;
  tunnelChecking = true;
  tunnelCheckedAt = Date.now();
  try {
    if (await isUp(tunnelUrl, 30_000)) {
      tunnelFailures = 0;
      return;
    }
    if (children.get('tunnel') !== tunnel) return;
    tunnelFailures += 1;
    if (tunnelFailures >= 2) {
      children.delete('tunnel');
      tunnel.kill();
    }
  } finally {
    tunnelChecking = false;
  }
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
      return;
    }
    void checkTunnel();
  } finally {
    checking = false;
  }
};

await ensureServices();
setInterval(() => void ensureServices(), 4000);
