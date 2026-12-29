import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const runtimeRoot = resolve(root, '../course-compass-full/course-compass-main');
const envFile = resolve(runtimeRoot, '.env.local');
const previewDir = resolve(runtimeRoot, '.design-audit/visual-product');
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

const ensureServices = async () => {
  await Promise.all(services.map(async (service) => {
    if (!(await isUp(service.url))) start(service);
  }));
};

await ensureServices();
setInterval(() => void ensureServices(), 4000);
