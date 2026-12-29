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
];

const isUp = async (url) => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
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
    '-o', 'ServerAliveInterval=30',
    '-o', 'ExitOnForwardFailure=yes',
    '-R', '80:127.0.0.1:8091',
    'nokey@localhost.run',
  ], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  children.set('tunnel', child);
  let lastUrl = '';
  const readPublicUrl = (chunk) => {
    const text = chunk.toString().replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, '');
    const match = text.match(/https:\/\/[a-z0-9-]+\.(?:app\.lhr\.life|lhr\.life)/i);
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
  await Promise.all(services.map(async (service) => {
    if (!(await isUp(service.url))) start(service);
  }));
  if (await isUp('http://127.0.0.1:8091/')) startTunnel();
};

await ensureServices();
setInterval(() => void ensureServices(), 4000);
