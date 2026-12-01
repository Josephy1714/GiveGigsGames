import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRealm } from '../games/gravegain3dE/realm.js';

const root = fileURLToPath(new URL('../games/', import.meta.url));
const allowed = new Set(['gravegain3dE', '_shared', 'gravegain3dC', 'gravegain2dA']);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const entry = '/games/gravegain3dE/index.html';

async function body(request) {
  let input = '';
  for await (const chunk of request) {
    input += chunk;
    if (input.length > 2048) throw new Error('Input too large');
  }
  return JSON.parse(input);
}

export function createMoonrockServer({ saved = {}, saveFile } = {}) {
  const realm = createRealm(saved.piles);
  const accounts = new Map(saved.accounts);
  const sessions = new Map();
  const timer = setInterval(() => {
    const now = Date.now();
    const inputs = new Map();
    for (const [token, session] of sessions) {
      if (now - session.seen > 120_000) {
        accounts.set(token, realm.leave(session.id));
        sessions.delete(token);
      } else if (now - session.seen < 400) {
        inputs.set(session.id, { ...session.held, ...session.pressed });
        session.pressed = {};
      }
    }
    realm.step(inputs);
  }, 1000 / 60);
  timer.unref();

  let lastSave;
  let writing = Promise.resolve();
  function save() {
    if (!saveFile) return writing;
    for (const [token, session] of sessions) accounts.set(token, realm.progress(session.id));
    const data = JSON.stringify({ accounts: [...accounts], piles: realm.groundLoot() });
    writing = writing.then(async () => {
      if (data === lastSave) return;
      await writeFile(saveFile + '.tmp', data, { mode: 0o600 });
      await rename(saveFile + '.tmp', saveFile);
      lastSave = data;
    }).catch(error => console.error('MoonRock save failed:', error.message));
    return writing;
  }
  const saveTimer = setInterval(save, 3000);
  saveTimer.unref();

  const server = createServer(async (request, response) => {
    const json = (status, data) => response.writeHead(status, {
      'Content-Type': 'application/json', 'Cache-Control': 'no-store'
    }).end(JSON.stringify(data));
    try {
      const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      if (request.method === 'POST' && path === '/moonrock/join') {
        const data = await body(request);
        const suppliedToken = request.headers.authorization?.slice(7);
        const existing = sessions.get(suppliedToken);
        if (existing) {
          existing.seen = Date.now();
          return json(200, { id: existing.id, world: realm.snapshot(existing.id) });
        }
        if (sessions.size >= 32) return json(503, { error: 'The MoonRock realm is full.' });
        const id = randomUUID();
        const account = accounts.get(suppliedToken);
        if (!realm.join(id, account?.race ?? data?.race, account)) return json(400, { error: 'Choose an Orc, Dwarf, or Elf.' });
        const token = account ? suppliedToken : randomUUID();
        sessions.set(token, { id, seen: Date.now(), held: {}, pressed: {} });
        await save();
        return json(200, { token, id, world: realm.snapshot(id) });
      }
      if (request.method === 'POST' && path === '/moonrock/input') {
        const session = sessions.get(request.headers.authorization?.slice(7));
        if (!session) return json(401, { error: 'Your realm session expired. Rejoin from the title screen.' });
        const data = await body(request);
        if (!data || typeof data !== 'object') return json(400, { error: 'Invalid input.' });
        session.seen = Date.now();
        session.held = { x: data.x, z: data.z, attack: data.attack, target: data.target,
          enemyIndex: data.enemyIndex, enemyEncounter: data.enemyEncounter };
        for (const action of ['special', 'interact', 'bank', 'withdraw', 'craft', 'dodge']) {
          if (data[action] === true) session.pressed[action] = true;
        }
        if (data.bank === true || data.withdraw === true) session.pressed.bankItem = data.bankItem;
        return json(200, realm.snapshot(session.id));
      }
      if (request.method !== 'GET') return json(405, { error: 'Method unsupported.' });
      if (path === '/') return response.writeHead(302, { Location: entry }).end();
      const parts = path.split('/');
      if (parts[1] !== 'games' || !allowed.has(parts[2])) return json(404, { error: 'Page missing.' });
      const file = resolve(root, parts.slice(2).join('/'));
      const folder = resolve(root, parts[2]);
      if (!file.startsWith(folder + sep) || !types[extname(file)]) return json(404, { error: 'Page missing.' });
      let content = await readFile(file).catch(() => null);
      if (!content) return json(404, { error: 'Page missing.' });
      if (path === entry) content = content.toString().replace('<head>', '<head><meta name="moonrock-edition" content="multiplayer">');
      response.writeHead(200, { 'Content-Type': types[extname(file)], 'X-Content-Type-Options': 'nosniff' }).end(content);
    } catch {
      if (!response.headersSent) json(400, { error: 'Could not read the request.' });
    }
  });
  server.once('close', () => {
    clearInterval(timer);
    clearInterval(saveTimer);
    void save();
  });
  server.saveMoonrock = save;
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.MOONROCK_PORT ?? 4183);
  const saveFile = process.env.MOONROCK_SAVE_FILE ?? resolve(homedir(), '.moonrock', 'realm.json');
  await mkdir(dirname(resolve(saveFile)), { recursive: true });
  const saved = await readFile(saveFile, 'utf8').then(JSON.parse).catch(error => {
    if (error.code === 'ENOENT') return {};
    throw error;
  });
  const server = createMoonrockServer({ saved, saveFile });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
    server.close();
  });
  server.listen(port, process.env.MOONROCK_HOST ?? '127.0.0.1', () => {
    console.log('MoonRock multiplayer listening on port ' + port);
  });
}


