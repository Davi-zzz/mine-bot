import { CacheType, Interaction } from 'discord.js';
import { CommandController } from '../chore/command.controller.js';
import { COMMANDS_LIST } from '../chore/commands.js';
import { isDirectMessage, isValidInteraction } from './functions.helper.js';

export const dispatcher = async (interaction: Interaction<CacheType>) => {
  if (isDirectMessage(interaction) && interaction.isChatInputCommand()) {
    return await interaction.reply({
      content: '❌ Comandos não disponíveis em Mensagens Diretas.',
    });
  }
  if (!isValidInteraction(interaction)) return;

  const { commandName } = interaction;

  switch (commandName) {
    case COMMANDS_LIST.SET_CHANNEL:
      await CommandController.setChannel(interaction);
      break;
    case COMMANDS_LIST.ADD_SERVER:
      await CommandController.addServer(interaction);
      break;
    case COMMANDS_LIST.REMOVE_SERVER:
      await CommandController.removeServer(interaction);
      break;
    case COMMANDS_LIST.SET_RCON:
      await CommandController.setRcon(interaction);
      break;
    case COMMANDS_LIST.UNSET_RCON:
      await CommandController.unsetRcon(interaction);
      break;
    case COMMANDS_LIST.SET_CMD_ROLE:
      await CommandController.setCmdRole(interaction);
      break;
    case COMMANDS_LIST.UNSET_CMD_ROLE:
      await CommandController.unsetCmdRole(interaction);
      break;
    case COMMANDS_LIST.CHECK_STATUS:
      await CommandController.checkStatus(interaction);
      break;
    case COMMANDS_LIST.STATUS:
      await CommandController.serverStatus(interaction);
      break;
    case COMMANDS_LIST.ONLINE:
      await CommandController.online(interaction);
      break;
    case COMMANDS_LIST.RESTART:
      await CommandController.restart(interaction);
      break;
    case COMMANDS_LIST.CMD:
      await CommandController.cmd(interaction);
      break;
    default:
      break;
  }
};
