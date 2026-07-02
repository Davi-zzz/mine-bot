import { AutocompleteInteraction } from 'discord.js';
import { FsHelper } from './fs.helper.js';

export const autocomplete = async (interaction: AutocompleteInteraction) => {
  const guildId = interaction.guildId;
  if (!guildId) return await interaction.respond([]);

  const focused = interaction.options.getFocused().toLowerCase();
  const servers = FsHelper.load().get(guildId)?.servers ?? {};

  const choices = Object.keys(servers)
    .filter((name) => name.toLowerCase().includes(focused))
    .slice(0, 25)
    .map((name) => ({ name, value: name }));

  await interaction.respond(choices);
};
