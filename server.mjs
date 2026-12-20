import { createServer } from "node:http";
import { createHash, randomBytes } from "node:crypto";
import next from "next";

const dev = false;
const hostname = process.env.HOST || "0.0.0.0";
const port = Number(process.env.PORT || 3000);
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();
const rooms = new Map();
const peers = new Map();
const MAX_ROOM = 16;
const allowedOrigins = new Set([
  "capacitor://localhost",
  "http://localhost",
  "https://localhost",
  ...(process.env.GAME_ALLOWED_ORIGINS || "").split(",").map((origin) => origin.trim()).filter(Boolean),
]);

function frame(text) {
  const data = Buffer.from(text);
  if (data.length < 126) return Buffer.concat([Buffer.from([0x81, data.length]), data]);
  if (data.length < 65536) {
    const h = Buffer.alloc(4); h[0] = 0x81; h[1] = 126; h.writeUInt16BE(data.length, 2); return Buffer.concat([h, data]);
  }
  const h = Buffer.alloc(10); h[0] = 0x81; h[1] = 127; h.writeBigUInt64BE(BigInt(data.length), 2); return Buffer.concat([h, data]);
}
function controlFrame(opcode, payload = Buffer.alloc(0)) {
  if (payload.length > 125) return Buffer.alloc(0);
  return Buffer.concat([Buffer.from([0x80 | opcode, payload.length]), payload]);
}
function send(socket, value) {
  if (socket.destroyed) return;
  try { socket.write(frame(JSON.stringify(value))); } catch { socket.destroy(); }
}
function broadcast(room, value, except) {
  for (const peer of room.players.values()) if (peer.socket !== except) send(peer.socket, value);
}
function cleanName(value) {
  const name = String(value || "Hostelite").replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 14);
  return name || "Hostelite";
}
function leave(socket) {
  const peer = peers.get(socket);
  if (!peer) return;
  peers.delete(socket);
  const room = rooms.get(peer.room);
  if (!room) return;
  room.players.delete(peer.id);
  broadcast(room, { type: "left", id: peer.id });
  if (!room.players.size) rooms.delete(peer.room);
  else if (room.host === peer.id) room.host = room.players.keys().next().value;
}
function parseFrames(socket, chunk) {
  socket.buffer = Buffer.concat([socket.buffer || Buffer.alloc(0), chunk]);
  while (socket.buffer.length >= 2) {
    const b0 = socket.buffer[0], b1 = socket.buffer[1];
    const opcode = b0 & 0x0f;
    if (opcode === 8) { socket.end(controlFrame(8)); return; }
    let length = b1 & 0x7f, offset = 2;
    if (length === 126) { if (socket.buffer.length < 4) return; length = socket.buffer.readUInt16BE(2); offset = 4; }
    else if (length === 127) { if (socket.buffer.length < 10) return; const n = socket.buffer.readBigUInt64BE(2); if (n > 4096n) { socket.destroy(); return; } length = Number(n); offset = 10; }
    const masked = (b1 & 0x80) !== 0;
    if (length > 4096) { socket.destroy(); return; }
    const maskSize = masked ? 4 : 0;
    if (socket.buffer.length < offset + maskSize + length) return;
    const mask = masked ? socket.buffer.subarray(offset, offset + 4) : null;
    const start = offset + maskSize;
    const data = Buffer.from(socket.buffer.subarray(start, start + length));
    if (mask) for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
    socket.buffer = socket.buffer.subarray(start + length);
    if (opcode === 9) { socket.write(controlFrame(10, data)); continue; }
    if (opcode !== 1) continue;
    try { onMessage(socket, JSON.parse(data.toString("utf8"))); } catch { send(socket, { type: "error", message: "Invalid message." }); }
  }
}
function onMessage(socket, message) {
  const peer = peers.get(socket);
  if (message?.type === "create" || message?.type === "join") {
    if (peer) return;
    let code = String(message.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (message.type === "create") {
      do { code = randomBytes(3).toString("hex").toUpperCase(); } while (rooms.has(code));
      rooms.set(code, { host: "", players: new Map(), started: false });
    }
    const room = rooms.get(code);
    if (!room) return send(socket, { type: "error", message: "Room not found. Check the code or create a new room." });
    if (room.started) return send(socket, { type: "error", message: "This match has already started." });
    if (room.players.size >= MAX_ROOM) return send(socket, { type: "error", message: "This room is full (maximum 16 players)." });
    const id = randomBytes(8).toString("hex");
    const player = { id, room: code, name: cleanName(message.name), socket, x: 0, y: 0, z: 0, yaw: 0, hp: 100, state: "lobby" };
    peers.set(socket, player);
    room.players.set(id, player);
    if (!room.host) room.host = id;
    send(socket, { type: "joined", code, id, host: room.host === id, players: [...room.players.values()].map(({ id, name, x, y, z, yaw, hp, state }) => ({ id, name, x, y, z, yaw, hp, state })) });
    broadcast(room, { type: "entered", player: { id, name: player.name, x: 0, y: 0, z: 0, yaw: 0, hp: 100, state: "lobby" } }, socket);
    return;
  }
  if (message?.type === "state" && peer) {
    const room = rooms.get(peer.room);
    if (!room) return;
    const s = message.state || {};
    peer.x = Number.isFinite(s.x) ? Math.max(-300, Math.min(300, s.x)) : peer.x;
    peer.y = Number.isFinite(s.y) ? Math.max(0, Math.min(140, s.y)) : peer.y;
    peer.z = Number.isFinite(s.z) ? Math.max(-300, Math.min(300, s.z)) : peer.z;
    peer.yaw = Number.isFinite(s.yaw) ? s.yaw : peer.yaw;
    peer.hp = Number.isFinite(s.hp) ? Math.max(0, Math.min(100, s.hp)) : peer.hp;
    peer.state = ["fall", "chute", "ground", "down", "dead"].includes(s.state) ? s.state : peer.state;
    broadcast(room, { type: "state", player: { id: peer.id, name: peer.name, x: peer.x, y: peer.y, z: peer.z, yaw: peer.yaw, hp: peer.hp, state: peer.state } }, socket);
  }
  if (message?.type === "start" && peer) {
    const room = rooms.get(peer.room);
    if (!room || room.host !== peer.id) return send(socket, { type: "error", message: "Only the room creator can start the match." });
    if (room.players.size < 2) return send(socket, { type: "error", message: "Invite at least one friend before starting." });
    room.started = true;
    broadcast(room, { type: "start", players: [...room.players.values()].map(({ id, name, x, y, z, yaw, hp, state }) => ({ id, name, x, y, z, yaw, hp, state })) });
  }
  if (message?.type === "damage" && peer) {
    const room = rooms.get(peer.room);
    const target = room?.players.get(String(message.target || ""));
    const amount = Number(message.amount);
    const now = Date.now();
    peer.damageTimes = (peer.damageTimes || []).filter((time) => now - time < 1000);
    if (!room?.started || !target || target === peer || !Number.isFinite(amount) || amount <= 0 || amount > 45 || peer.state !== "ground" || target.state !== "ground" || peer.damageTimes.length >= 14) return;
    peer.damageTimes.push(now);
    send(target.socket, { type: "damage", attacker: peer.id, name: peer.name, amount });
  }
}

await app.prepare();
const server = createServer((req, res) => {
    if (req.url === "/api/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true }));
  }
  const origin = req.headers.origin;
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
  if (req.method === "OPTIONS") {
    res.writeHead(origin && !allowedOrigins.has(origin) ? 403 : 204);
    return res.end();
  }
  handle(req, res);
});
server.on("upgrade", (req, socket, head) => {
  if (req.url !== "/multiplayer") return socket.destroy();
  const origin = req.headers.origin;
  if (origin && !allowedOrigins.has(origin)) return socket.destroy();
  const key = req.headers["sec-websocket-key"];
  if (!key || req.headers.upgrade?.toLowerCase() !== "websocket") return socket.destroy();
  const accept = createHash("sha1").update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  socket.on("data", (chunk) => parseFrames(socket, chunk));
  socket.on("close", () => leave(socket));
  socket.on("error", () => leave(socket));
  if (head.length) parseFrames(socket, head);
});
server.listen(port, hostname, () => console.log(`Last Bunk Standing ready on http://${hostname}:${port}`));
