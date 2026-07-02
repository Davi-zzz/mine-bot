import { CacheType, ChatInputCommandInteraction, GuildMember } from 'discord.js';
import { McServer, RconConfig } from '../types/types.js';
import { FsHelper } from '../utils/index.js';
import { checkServer, parseAddress } from './minecraft.js';
import { rconExec, stripMinecraftColors } from './rcon.js';
import { statusEmbed, sparkEmbed, onlineEmbed } from '../utils/embed.js';

function getGuildServers(guildId: string) {
  return FsHelper.load().get(guildId)?.servers ?? {};
}

function resolveServer(guildId: string, name: string): McServer {
  const server = getGuildServers(guildId)[name];
  if (!server) throw new Error(`Servidor \`${name}\` não encontrado. Use \`/addserver\` primeiro.`);
  return server;
}

function getRcon(server: McServer, name: string): RconConfig {
  if (!server.rcon) throw new Error(`RCON não configurado para \`${name}\`. Use \`/setrcon\`.`);
  return server.rcon;
}

function updateServer(guildId: string, name: string, patch: Partial<McServer>) {
  const data = FsHelper.load();
  const guild = data.get(guildId) ?? { servers: {} };
  guild.servers[name] = { ...guild.servers[name], ...patch };
  data.set(guildId, guild);
  FsHelper.save(data);
}

export class CommandController {
  static async setChannel(interaction: ChatInputCommandInteraction<CacheType>) {
    const channel = interaction.options.getChannel('channel', true);
    const guildId = interaction.guildId!;
    await interaction.deferReply();
    const data = FsHelper.load();
    const existing = data.get(guildId) ?? { servers: {} };
    existing.channel_id = channel.id;
    data.set(guildId, existing);
    FsHelper.save(data);
    await interaction.followUp({
      content: `✅ Canal de notificações definido para: ${channel}.`,
      flags: 'Ephemeral',
    });
  }

  static async addServer(interaction: ChatInputCommandInteraction<CacheType>) {
    const name = interaction.options.getString('name', true);
    const address = interaction.options.getString('address') ?? undefined;
    const guildId = interaction.guildId!;
    await interaction.deferReply();
    const data = FsHelper.load();
    const guild = data.get(guildId) ?? { servers: {} };
    guild.servers[name] = { ...guild.servers[name], address };
    data.set(guildId, guild);
    FsHelper.save(data);
    await interaction.followUp({
      content: `✅ Servidor \`${name}\` adicionado${address ? ` (${address})` : ''}.`,
      flags: 'Ephemeral',
    });
  }

  static async removeServer(interaction: ChatInputCommandInteraction<CacheType>) {
    const name = interaction.options.getString('name', true);
    const guildId = interaction.guildId!;
    await interaction.deferReply();
    const data = FsHelper.load();
    const guild = data.get(guildId);
    if (guild?.servers[name]) {
      delete guild.servers[name];
      FsHelper.save(data);
    }
    await interaction.followUp({
      content: `✅ Servidor \`${name}\` removido.`,
      flags: 'Ephemeral',
    });
  }

  static async setRcon(interaction: ChatInputCommandInteraction<CacheType>) {
    const name = interaction.options.getString('server', true);
    const password = interaction.options.getString('password') ?? '';
    const port = interaction.options.getInteger('port') ?? 25575;
    const guildId = interaction.guildId!;
    await interaction.deferReply();
    const server = resolveServer(guildId, name);
    const fallbackHost = server.address ? parseAddress(server.address).host : null;
    const host = interaction.options.getString('host') ?? fallbackHost;
    if (!host) {
      return await interaction.followUp({
        content: `❌ Forneça o \`host\` ou configure um endereço com \`/addserver\` primeiro.`,
        flags: 'Ephemeral',
      });
    }
    updateServer(guildId, name, { rcon: { host, port, password } });
    await interaction.followUp({
      content: `✅ RCON de \`${name}\` configurado: \`${host}:${port}\``,
      flags: 'Ephemeral',
    });
  }

  static async unsetRcon(interaction: ChatInputCommandInteraction<CacheType>) {
    const name = interaction.options.getString('server', true);
    const guildId = interaction.guildId!;
    await interaction.deferReply();
    const data = FsHelper.load();
    const server = data.get(guildId)?.servers[name];
    if (server) {
      delete server.rcon;
      FsHelper.save(data);
    }
    await interaction.followUp({
      content: `✅ RCON de \`${name}\` removido.`,
      flags: 'Ephemeral',
    });
  }

  static async setCmdRole(interaction: ChatInputCommandInteraction<CacheType>) {
    const name = interaction.options.getString('server', true);
    const role = interaction.options.getRole('role', true);
    const guildId = interaction.guildId!;
    await interaction.deferReply();
    resolveServer(guildId, name);
    updateServer(guildId, name, { cmd_role_id: role.id });
    await interaction.followUp({
      content: `✅ Cargo de \`${name}\` definido para ${role}.`,
      flags: 'Ephemeral',
    });
  }

  static async unsetCmdRole(interaction: ChatInputCommandInteraction<CacheType>) {
    const name = interaction.options.getString('server', true);
    const guildId = interaction.guildId!;
    await interaction.deferReply();
    const data = FsHelper.load();
    const server = data.get(guildId)?.servers[name];
    if (server) {
      delete server.cmd_role_id;
      FsHelper.save(data);
    }
    await interaction.followUp({
      content: `✅ Restrição de cargo de \`${name}\` removida.`,
      flags: 'Ephemeral',
    });
  }

  static async checkStatus(interaction: ChatInputCommandInteraction<CacheType>) {
    const guildId = interaction.guildId;
    if (!guildId) {
      return await interaction.reply({ content: '❌ Este comando só funciona em servidores.' });
    }
    await interaction.deferReply();
    const servers = getGuildServers(guildId);
    const entries = Object.entries(servers).filter(([, s]) => s.address);
    if (entries.length === 0) {
      return await interaction.editReply({
        content: '❌ Nenhum servidor com endereço configurado. Use `/addserver name: address:`.',
      });
    }
    const results = await Promise.all(
      entries.map(([, s]) => {
        const { host, port } = parseAddress(s.address!);
        return checkServer(host, port);
      }),
    );
    await interaction.editReply({ embeds: [statusEmbed(results)] });
  }

  static async serverStatus(interaction: ChatInputCommandInteraction<CacheType>) {
    const name = interaction.options.getString('server', true);
    const guildId = interaction.guildId!;
    await interaction.deferReply();
    try {
      const server = resolveServer(guildId, name);
      const rcon = getRcon(server, name);
      const [tps, health] = await Promise.all([
        rconExec('spark tps', rcon).then(stripMinecraftColors),
        rconExec('spark health', rcon).then(stripMinecraftColors),
      ]);
      await interaction.editReply({ embeds: [sparkEmbed(name, tps, health)] });
    } catch (err: any) {
      await interaction.editReply({ content: `❌ ${err.message}` });
    }
  }

  static async online(interaction: ChatInputCommandInteraction<CacheType>) {
    const name = interaction.options.getString('server', true);
    const guildId = interaction.guildId!;
    await interaction.deferReply();
    try {
      const server = resolveServer(guildId, name);
      const rcon = getRcon(server, name);
      const raw = stripMinecraftColors(await rconExec('list', rcon));
      await interaction.editReply({ embeds: [onlineEmbed(name, raw)] });
    } catch (err: any) {
      await interaction.editReply({ content: `❌ ${err.message}` });
    }
  }

  static async restart(interaction: ChatInputCommandInteraction<CacheType>) {
    const name = interaction.options.getString('server', true);
    const guildId = interaction.guildId!;
    await interaction.deferReply();
    try {
      const server = resolveServer(guildId, name);
      const rcon = getRcon(server, name);
      await rconExec('restart', rcon);
      await interaction.editReply({ content: `🔄 Reinício de \`${name}\` enviado.` });
    } catch (err: any) {
      await interaction.editReply({ content: `❌ ${err.message}` });
    }
  }

  static async cmd(interaction: ChatInputCommandInteraction<CacheType>) {
    const name = interaction.options.getString('server', true);
    const command = interaction.options.getString('command', true);
    const guildId = interaction.guildId!;

    try {
      const server = resolveServer(guildId, name);

      if (server.cmd_role_id) {
        const member = interaction.member as GuildMember | null;
        if (!member?.roles.cache.has(server.cmd_role_id)) {
          return await interaction.reply({
            content: '❌ Você não tem permissão para usar este comando neste servidor.',
            flags: 'Ephemeral',
          });
        }
      }

      await interaction.deferReply();
      const rcon = getRcon(server, name);
      const raw = stripMinecraftColors(await rconExec(command, rcon));
      const output = raw.trim() || '*(sem resposta)*';
      await interaction.editReply({
        content: `\`[${name}]\` \`/${command}\`\n\`\`\`\n${output}\n\`\`\``,
      });
    } catch (err: any) {
      if (interaction.deferred) {
        await interaction.editReply({ content: `❌ ${err.message}` });
      } else {
        await interaction.reply({ content: `❌ ${err.message}`, flags: 'Ephemeral' });
      }
    }
  }
}
