export type RconConfig = {
  host: string;
  port: number;
  password: string;
};

export type McServer = {
  address?: string;
  rcon?: RconConfig;
  cmd_role_id?: string;
};

export type ServerOptions = {
  channel_id?: string;
  servers: Record<string, McServer>;
};

export type IndexedServerOptions = Map<string, ServerOptions>;

export enum STATUS {
  ONLINE = 'ONLINE',
  OFFLINE = 'OFFLINE',
}

export type ServerStatus = {
  host: string;
  status: STATUS;
  players?: { online: number; max: number };
  version?: string;
  motd?: string;
  responseTime: number;
};
