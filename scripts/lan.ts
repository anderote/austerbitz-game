import { createServer, type ServerResponse } from 'node:http';
import { randomBytes } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { extname } from 'node:path';
import { command, createArmy, improve, muster, settle, type Action, type Army } from '../src/coop/army';

const port = Number(process.env.PORT || 1812);
const dir = process.env.LAN_SAVE_DIR || '.lan';
mkdirSync(dir, { recursive: true, mode: 0o700 });
const save = dir + '/campaign.json';
const token = () => randomBytes(16).toString('hex');
const data: { army: Army; keys: string[] } = existsSync(save)
  ? JSON.parse(readFileSync(save, 'utf8'))
  : { army: createArmy(), keys: [token(), token()] };
function persist() {
  writeFileSync(save + '.tmp', JSON.stringify(data), { mode: 0o600 });
  renameSync(save + '.tmp', save);
}
persist();
let speed = 1,
  credit = 0;
const clients = new Map<number, ServerResponse>();
const seen = [0, 0];
const catchingUp = new Set<number>();
const connection = ['', ''];
let battle: ReturnType<typeof muster> | undefined;
let epoch = token(),
  tick = 0;
let ready = [false, false],
  paused = [false, false];
type RecordEntry = { tick: number; seat: number; action: Action };
let log: RecordEntry[] = [];
function state() {
  return {
    epoch,
    speed,
    syncing: catchingUp.size > 0,
    online: data.keys.map((_, i) => clients.has(i)),
    ready,
    paused,
    phase: battle?.state || 'camp',
  };
}
function send(res: ServerResponse, msg: object) {
  res.write('data: ' + JSON.stringify(msg) + '\n\n');
}
function broadcast(msg: object) {
  for (const res of clients.values()) send(res, msg);
}
function sync() {
  return { ...state(), army: data.army, tick, log };
}
function transition() {
  epoch = token();
  ready = [false, false];
  paused = [false, false];
}
function finish() {
  if (battle?.state !== 'over') return;
  settle(data.army, battle);
  persist();
  battle = undefined;
  tick = 0;
  log = [];
  transition();
  broadcast(sync());
}
function act(seat: number, a: Action) {
  seen[seat] = Date.now();
  if (a.kind === 'heartbeat') return true;
  if (a.kind === 'caughtUp') {
    catchingUp.delete(seat);
    broadcast(state());
    return true;
  }
  if (a.kind === 'ready' && battle?.state !== 'fight' && data.army.c.status === 'camp') {
    ready[seat] = !ready[seat];
    if (ready.every(Boolean) && clients.size === 2) {
      if (!battle) {
        speed = 1;
        credit = 0;
        battle = muster(data.army.c);
        seen.fill(Date.now());
        transition();
        broadcast(sync());
        return true;
      }
      if (!battle.begin()) return false;
      log.push({ tick, seat, action: a });
      transition();
      broadcast({ ...state(), start: true });
    } else broadcast(state());
    return true;
  }
  if (!battle) {
    if (ready[seat] || !improve(data.army, seat, a)) return false;
    persist();
    broadcast(sync());
    return true;
  }
  if (a.kind === 'ping' && Number.isFinite(a.x) && Number.isFinite(a.z)) {
    broadcast({ ping: { seat, x: a.x, z: a.z } });
    return true;
  }
  if (a.kind === 'speed' && battle.state === 'fight' && (a.key === 'up' || a.key === 'down')) {
    speed = a.key === 'up' ? Math.min(2, speed * 2) : Math.max(0.5, speed / 2);
    broadcast(state());
    return true;
  }
  if (a.kind === 'pause' && battle.state === 'fight') {
    paused[seat] = !paused[seat];
    broadcast(state());
    return true;
  }
  if (a.kind === 'conclude' && battle.canConclude) {
    battle.conclude();
    finish();
    return true;
  }
  if (ready[seat] || !command(battle, seat, a)) return false;
  const entry = { tick, seat, action: a };
  log.push(entry);
  broadcast({ entry });
  return true;
}
setInterval(() => {
  if (!battle || battle.state !== 'fight' || clients.size !== 2 || catchingUp.size || paused.some(Boolean))
    return;
  credit += speed;
  while (credit >= 1) {
    credit--;
    battle.step();
    battle.effects.length = 0;
    tick++;
    if (battle.report) return finish();
    if (tick % 2 === 0) broadcast({ tick });
  }
}, 1000 / 24);
setInterval(() => {
  for (const [i, client] of clients) {
    // Building the battlefield and compiling the shaders block the client
    // thread on cold starts. A closed stream still removes its seat immediately.
    const loading = battle?.state === 'deploy' || catchingUp.has(i);
    if (Date.now() - seen[i] > (loading ? 120000 : 15000)) client.destroy();
    else client.write(': alive\n\n');
  }
}, 3000);
const mime: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};
createServer(async (req, res) => {
  const path = req.url || '/';
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  function fail(status: number) {
    res.writeHead(status);
    res.end();
  }
  if (
    req.method === 'GET' &&
    (/^\/assets\/[\w.-]+$/.test(path) || path === '/' || path === '/regiment.svg')
  ) {
    const file = 'dist/lan' + (path === '/' ? '/index.html' : path);
    if (!existsSync(file)) return fail(404);
    res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream');
    res.end(readFileSync(file));
    return;
  }
  const seat = data.keys.findIndex((k) => path === '/seat/' + k);
  if (seat < 0) return fail(403);
  if (req.method === 'GET') {
    const old = clients.get(seat);
    clients.set(seat, res);
    connection[seat] = token();
    if (battle?.state === 'fight') catchingUp.add(seat);
    seen[seat] = Date.now();
    if (old) {
      send(old, { replaced: true });
      old.end();
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', Connection: 'keep-alive' });
    send(res, { ...sync(), seat, connection: connection[seat] });
    broadcast(state());
    res.on('close', () => {
      if (clients.get(seat) !== res) return;
      clients.delete(seat);
      catchingUp.delete(seat);
      ready[seat] = false;
      broadcast(state());
    });
    return;
  }
  if (req.method !== 'POST' || !clients.has(seat) || req.headers['content-type'] !== 'application/json')
    return fail(403);
  let body = '';
  try {
    for await (const part of req) {
      body += part;
      if (body.length > 2048) return fail(413);
    }
    const a = JSON.parse(body);
    if (
      !a ||
      typeof a.kind !== 'string' ||
      a.connection !== connection[seat] ||
      a.epoch !== epoch ||
      !clients.has(seat)
    )
      return fail(409);
    if (!act(seat, a)) return fail(422);
    res.writeHead(204);
    res.end();
  } catch (error) {
    console.error(error);
    fail(400);
  }
}).listen(port, process.env.LAN_BIND || '0.0.0.0', () => {
  console.log('Regiment I    http://localhost:' + port + '/#' + data.keys[0]);
  for (const nic of Object.values(networkInterfaces()).flat()) {
    if (nic?.family === 'IPv4' && !nic.internal)
      console.log('Regiment II   http://' + nic.address + ':' + port + '/#' + data.keys[1]);
  }
});
