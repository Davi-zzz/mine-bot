import { EmbedBuilder } from 'discord.js';
import { ServerStatus, STATUS } from '../types/types.js';

export const statusEmbed = (servers: ServerStatus[]) => {
  const allOnline = servers.every((s) => s.status === STATUS.ONLINE);
  const embed = new EmbedBuilder()
    .setTitle('⛏️ Mine Status')
    .setColor(allOnline ? 0x1abc9c : 0xe74c3c)
    .setFooter({ text: 'Mine Status Bot' })
    .setTimestamp();

  for (const s of servers) {
    const icon = s.status === STATUS.ONLINE ? '🟢' : '🔴';
    const value =
      s.status === STATUS.ONLINE
        ? `👥 **${s.players?.online}/${s.players?.max}** jogadores\n🏷️ ${s.version}\n📝 ${s.motd}\n⏱️ ${s.responseTime}ms`
        : `❌ Offline — timeout em ${s.responseTime}ms`;
    embed.addFields({ name: `${icon} ${s.host}`, value, inline: false });
  }
  return embed;
};

export const sparkEmbed = (serverName: string, tps: string, health: string) => {
  return new EmbedBuilder()
    .setTitle(`📊 Status — ${serverName}`)
    .setColor(0x3498db)
    .addFields(
      { name: '⚡ TPS', value: `\`\`\`\n${tps.trim()}\n\`\`\``, inline: false },
      { name: '🖥️ Health', value: `\`\`\`\n${health.trim()}\n\`\`\``, inline: false },
    )
    .setFooter({ text: 'Mine Status Bot • Spark' })
    .setTimestamp();
};

export const onlineEmbed = (serverName: string, raw: string) => {
  return new EmbedBuilder()
    .setTitle(`👥 Online — ${serverName}`)
    .setColor(0x2ecc71)
    .setDescription(`\`\`\`\n${raw.trim()}\n\`\`\``)
    .setFooter({ text: 'Mine Status Bot' })
    .setTimestamp();
};
