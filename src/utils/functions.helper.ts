import { CacheType, ChatInputCommandInteraction, Interaction } from 'discord.js';
import { checkCommand } from '../chore/commands.js';

export function isValidInteraction(
  interaction: Interaction<CacheType>,
): interaction is ChatInputCommandInteraction<CacheType> {
  return (
    interaction.isChatInputCommand() && checkCommand(interaction.commandName)
  );
}

export function isDirectMessage(interaction: Interaction<CacheType>): boolean {
  return interaction.guildId === null;
}
