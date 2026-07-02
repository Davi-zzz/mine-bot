import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { IndexedServerOptions, ServerOptions } from '../types/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configPath = path.resolve(__dirname, '../../', 'config.json');
const backupConfigPath = path.resolve(__dirname, '../../', 'config-backup.json');

export class FsHelper {
  private static parseAndConvertToMap(rawPayload: any): IndexedServerOptions {
    let rawData: { [key: string]: ServerOptions } = {};
    if (
      rawPayload &&
      typeof rawPayload === 'object' &&
      !Array.isArray(rawPayload) &&
      rawPayload.data
    ) {
      rawData = rawPayload.data;
    }
    const map = new Map<string, ServerOptions>();
    for (const [guildId, opts] of Object.entries(rawData)) {
      const guild = opts as any;
      map.set(guildId, {
        channel_id: guild.channel_id,
        servers: guild.servers ?? {},
      });
    }
    return map;
  }

  static load(): IndexedServerOptions {
    try {
      const rawPayload = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      console.log('main save loaded');
      return FsHelper.parseAndConvertToMap(rawPayload);
    } catch {
      try {
        const rawPayload = JSON.parse(fs.readFileSync(backupConfigPath, 'utf-8'));
        console.log('backup save loaded');
        return FsHelper.parseAndConvertToMap(rawPayload);
      } catch {
        console.warn('Not possible to load save or backup');
        return new Map() as IndexedServerOptions;
      }
    }
  }

  static save(data: IndexedServerOptions) {
    const now = Date.now();
    const payload = { lastModification: now, data: Object.fromEntries(data) };
    try {
      fs.writeFileSync(configPath, JSON.stringify(payload, null, 2));

      const backupRaw = fs.existsSync(backupConfigPath)
        ? fs.readFileSync(backupConfigPath, 'utf-8')
        : null;
      const backup = backupRaw ? JSON.parse(backupRaw) : null;
      const fiveMinutes = 5 * 60 * 1000;
      const outdated =
        !backup || !backup.lastModification || now - backup.lastModification > fiveMinutes;
      if (outdated) {
        fs.writeFileSync(backupConfigPath, JSON.stringify(payload, null, 2));
        console.log('Backup updated.');
      }
    } catch (error) {
      console.error('Error saving data:', error);
    }
  }
}
