import net from 'net';
import { STATUS, ServerStatus } from '../types/types.js';
import { getClient } from './client.js';

type RawStatus = {
  version?: { name: string };
  players?: { online: number; max: number };
  description?: unknown;
};

function writeVarInt(value: number): Buffer {
  const bytes: number[] = [];
  do {
    let byte = value & 0x7f;
    value >>>= 7;
    if (value !== 0) byte |= 0x80;
    bytes.push(byte);
  } while (value !== 0);
  return Buffer.from(bytes);
}

function readVarInt(buf: Buffer, offset: number): { value: number; size: number } {
  let value = 0;
  let size = 0;
  let byte: number;
  do {
    byte = buf[offset + size];
    value |= (byte & 0x7f) << (7 * size);
    size++;
  } while (byte & 0x80);
  return { value, size };
}

function writeString(str: string): Buffer {
  const encoded = Buffer.from(str, 'utf8');
  return Buffer.concat([writeVarInt(encoded.length), encoded]);
}

function buildHandshake(host: string, port: number): Buffer {
  const body = Buffer.concat([
    writeVarInt(0x00),
    writeVarInt(0),
    writeString(host),
    Buffer.from([(port >> 8) & 0xff, port & 0xff]),
    writeVarInt(1),
  ]);
  return Buffer.concat([writeVarInt(body.length), body]);
}

function buildStatusRequest(): Buffer {
  const body = writeVarInt(0x00);
  return Buffer.concat([writeVarInt(body.length), body]);
}

function cleanMotd(description: unknown): string {
  if (typeof description === 'string') return description;
  if (typeof description === 'object' && description !== null) {
    const desc = description as { text?: string; extra?: { text?: string }[] };
    const base = desc.text ?? '';
    const extra = (desc.extra ?? []).map((e) => e.text ?? '').join('');
    return base + extra;
  }
  return '';
}

function pingRaw(host: string, port: number, timeout: number): Promise<RawStatus | null> {
  return new Promise((resolve) => {
    const socket = net.createConnection(port, host);
    socket.setTimeout(timeout);
    let buf = Buffer.alloc(0);

    socket.on('connect', () => {
      socket.write(buildHandshake(host, port));
      socket.write(buildStatusRequest());
    });

    socket.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      try {
        const lenResult = readVarInt(buf, 0);
        if (buf.length < lenResult.size + lenResult.value) return;
        const idResult = readVarInt(buf, lenResult.size);
        if (idResult.value !== 0x00) return;
        const jsonOffset = lenResult.size + idResult.size;
        const strLenResult = readVarInt(buf, jsonOffset);
        const jsonStart = jsonOffset + strLenResult.size;
        const jsonBuf = buf.slice(jsonStart, jsonStart + strLenResult.value);
        const parsed: RawStatus = JSON.parse(jsonBuf.toString('utf8'));
        socket.destroy();
        resolve(parsed);
      } catch {
        // buffer incompleto, aguarda mais dados
      }
    });

    socket.on('timeout', () => { socket.destroy(); resolve(null); });
    socket.on('error', () => { socket.destroy(); resolve(null); });
  });
}

export function parseAddress(address: string): { host: string; port: number } {
  const colonIndex = address.lastIndexOf(':');
  if (colonIndex === -1) return { host: address, port: 25565 };
  const port = parseInt(address.slice(colonIndex + 1), 10);
  if (isNaN(port)) return { host: address, port: 25565 };
  return { host: address.slice(0, colonIndex), port };
}

export async function checkServer(host: string, port = 25565): Promise<ServerStatus> {
  const start = Date.now();
  const raw = await pingRaw(host, port, 5000);
  const responseTime = Date.now() - start;

  if (!raw) {
    return { host: `${host}:${port}`, status: STATUS.OFFLINE, responseTime };
  }

  return {
    host: `${host}:${port}`,
    status: STATUS.ONLINE,
    players: raw.players ?? { online: 0, max: 0 },
    version: raw.version?.name,
    motd: cleanMotd(raw.description),
    responseTime,
  };
}

export async function notifyOffline(channel_id: string, serverStatus: ServerStatus) {
  const client = getClient();
  const channel =
    client.channels.cache.get(channel_id) ||
    (await client.channels.fetch(channel_id));
  if (channel && channel.isTextBased() && channel.isSendable()) {
    await channel.send(
      `🔴 **SERVIDOR OFFLINE** 🔴\n` +
        `**${serverStatus.host}** está fora do ar!\n` +
        `Timeout em ${serverStatus.responseTime}ms`,
    );
  }
}
