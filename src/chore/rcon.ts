import net from 'net';
import { RconConfig } from '../types/types.js';

const TYPE_AUTH = 3;
const TYPE_COMMAND = 2;

function buildPacket(id: number, type: number, payload: string): Buffer {
  const body = Buffer.from(payload, 'utf8');
  const buf = Buffer.alloc(4 + 4 + 4 + body.length + 2);
  let offset = 0;
  buf.writeInt32LE(4 + 4 + body.length + 2, offset); offset += 4;
  buf.writeInt32LE(id, offset); offset += 4;
  buf.writeInt32LE(type, offset); offset += 4;
  body.copy(buf, offset); offset += body.length;
  buf.writeUInt8(0, offset); offset += 1;
  buf.writeUInt8(0, offset);
  return buf;
}

function readPacket(buf: Buffer): { id: number; payload: string; size: number } | null {
  if (buf.length < 4) return null;
  const length = buf.readInt32LE(0);
  if (buf.length < 4 + length) return null;
  const id = buf.readInt32LE(4);
  const payload = buf.slice(12, 4 + length - 2).toString('utf8');
  return { id, payload, size: 4 + length };
}

export async function rconExec(command: string, config: RconConfig): Promise<string> {
  const { host, port, password } = config;

  console.log(`[RCON] conectando em ${host}:${port} | comando: "${command}"`);

  return new Promise((resolve, reject) => {
    const socket = net.createConnection(port, host);

    let buf = Buffer.alloc(0);
    let authenticated = false;
    let settled = false;

    const settle = (err: Error | null, value?: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      if (err) {
        console.error(`[RCON] erro: ${err.message}`);
        reject(err);
      } else {
        console.log(`[RCON] resposta recebida: "${value}"`);
        resolve(value!);
      }
    };

    // socket.setTimeout() não dispara durante a fase CONNECTING do TCP;
    // setTimeout global garante o reject mesmo se o socket travar antes de conectar
    const timer = setTimeout(() => settle(new Error('RCON: timeout')), 5000);

    socket.on('connect', () => {
      console.log(`[RCON] TCP conectado, enviando autenticação`);
      socket.write(buildPacket(1, TYPE_AUTH, password));
    });

    socket.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      while (true) {
        const packet = readPacket(buf);
        if (!packet) break;
        buf = buf.subarray(packet.size);

        if (!authenticated) {
          if (packet.id === -1) {
            settle(new Error('RCON: autenticação falhou'));
            return;
          }
          console.log(`[RCON] autenticado, enviando comando`);
          authenticated = true;
          socket.write(buildPacket(2, TYPE_COMMAND, command));
        } else {
          settle(null, packet.payload);
        }
      }
    });

    socket.on('error', (err) => settle(err));
  });
}

export function stripMinecraftColors(text: string): string {
  return text.replace(/§[0-9a-fk-or]/gi, '');
}
