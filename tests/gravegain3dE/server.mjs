import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { createMoonrockServer } from '../../servers/moonrock.mjs';

function request(server, url, input, token) {
  const req = Object.assign(Readable.from(input ? [JSON.stringify(input)] : []), {
    url, method: input ? 'POST' : 'GET', headers: token ? { authorization: 'Bearer ' + token } : {}
  });
  return new Promise(resolve => {
    server.emit('request', req, {
      writeHead(status, headers) {
        this.status = status;
        this.headers = headers;
        this.headersSent = true;
        return this;
      },
      end(content) {
        const text = String(content ?? '');
        resolve({
          status: this.status, headers: this.headers,
          data: this.headers['Content-Type'] === 'application/json' ? JSON.parse(text) : text
        });
      }
    });
  });
}

const folder = await mkdtemp(join(tmpdir(), 'moonrock-test-'));
const saveFile = join(folder, 'realm.json');
let server;
try {
  server = createMoonrockServer({ saveFile });
  const page = await request(server, '/games/gravegain3dE/index.html');
  assert.equal(page.status, 200);
  assert.match(page.data, /moonrock-edition/);
  assert.equal((await request(server, '/moonrock/input', { x: 1 })).status, 401);
  assert.equal((await request(server, '/moonrock/join', { race: 'human' })).status, 400);
  const orc = (await request(server, '/moonrock/join', { race: 'orc', chapter: 4 })).data;
  const elf = (await request(server, '/moonrock/join', { race: 'elf' })).data;
  assert.equal(orc.world.chapter, 0);
  assert.equal(elf.world.peers[0].id, orc.id);
  assert.equal((await request(server, '/moonrock/input', { x: 45, hp: 1 }, orc.token)).data.player.hp, 120);
  const saved = JSON.parse(await readFile(saveFile, 'utf8'));
  server.emit('close');
  await server.saveMoonrock();

  server = createMoonrockServer({ saved, saveFile });
  const returning = (await request(server, '/moonrock/join', {}, orc.token)).data;
  assert.equal(returning.token, orc.token);
  assert.equal(returning.world.race, 'orc');
  console.log('Realm API, server-owned character state, and restart recovery passed.');
} finally {
  server?.emit('close');
  await server?.saveMoonrock();
  await rm(folder, { recursive: true, force: true });
}
