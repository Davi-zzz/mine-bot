import { ChannelType, REST, Routes, SlashCommandBuilder } from 'discord.js';

export enum COMMANDS_LIST {
  SET_CHANNEL = 'setchannel',
  ADD_SERVER = 'addserver',
  REMOVE_SERVER = 'removeserver',
  SET_RCON = 'setrcon',
  UNSET_RCON = 'unsetrcon',
  SET_CMD_ROLE = 'setcmdrole',
  UNSET_CMD_ROLE = 'unsetcmdrole',
  CHECK_STATUS = 'checkstatus',
  STATUS = 'status',
  ONLINE = 'online',
  RESTART = 'restart',
  CMD = 'cmd',
}

const serverOption = (op: any) =>
  op.setName('server').setDescription('Nome do servidor').setRequired(true).setAutocomplete(true);

export const commands = [
  new SlashCommandBuilder()
    .setName(COMMANDS_LIST.SET_CHANNEL)
    .setDescription('Define o canal de notificações do bot')
    .addChannelOption((op) =>
      op
        .setName('channel')
        .addChannelTypes(ChannelType.GuildText)
        .setDescription('Canal escolhido')
        .setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName(COMMANDS_LIST.ADD_SERVER)
    .setDescription('Adiciona um servidor Minecraft')
    .addStringOption((op) =>
      op.setName('name').setDescription('Nome do servidor').setRequired(true),
    )
    .addStringOption((op) =>
      op
        .setName('address')
        .setDescription('Endereço para ping (ex: play.example.com:25565)')
        .setRequired(false),
    ),

  new SlashCommandBuilder()
    .setName(COMMANDS_LIST.REMOVE_SERVER)
    .setDescription('Remove um servidor')
    .addStringOption((op) =>
      op.setName('name').setDescription('Nome do servidor').setRequired(true).setAutocomplete(true),
    ),

  new SlashCommandBuilder()
    .setName(COMMANDS_LIST.SET_RCON)
    .setDescription('Configura o RCON de um servidor')
    .addStringOption(serverOption)
    .addStringOption((op) =>
      op.setName('password').setDescription('Senha do RCON (deixe vazio se não tiver senha)').setRequired(false),
    )
    .addStringOption((op) =>
      op.setName('host').setDescription('Host do RCON (padrão: endereço do servidor)').setRequired(false),
    )
    .addIntegerOption((op) =>
      op.setName('port').setDescription('Porta do RCON (padrão: 25575)').setRequired(false),
    ),

  new SlashCommandBuilder()
    .setName(COMMANDS_LIST.UNSET_RCON)
    .setDescription('Remove o RCON de um servidor')
    .addStringOption(serverOption),

  new SlashCommandBuilder()
    .setName(COMMANDS_LIST.SET_CMD_ROLE)
    .setDescription('Define o cargo que pode usar /cmd em um servidor')
    .addStringOption(serverOption)
    .addRoleOption((op) =>
      op.setName('role').setDescription('Cargo exigido').setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName(COMMANDS_LIST.UNSET_CMD_ROLE)
    .setDescription('Remove a restrição de cargo do /cmd em um servidor')
    .addStringOption(serverOption),

  new SlashCommandBuilder()
    .setName(COMMANDS_LIST.CHECK_STATUS)
    .setDescription('Verifica o ping de todos os servidores configurados'),

  new SlashCommandBuilder()
    .setName(COMMANDS_LIST.STATUS)
    .setDescription('Mostra TPS, RAM e CPU via Spark')
    .addStringOption(serverOption),

  new SlashCommandBuilder()
    .setName(COMMANDS_LIST.ONLINE)
    .setDescription('Lista os jogadores online')
    .addStringOption(serverOption),

  new SlashCommandBuilder()
    .setName(COMMANDS_LIST.RESTART)
    .setDescription('Reinicia o servidor')
    .addStringOption(serverOption),

  new SlashCommandBuilder()
    .setName(COMMANDS_LIST.CMD)
    .setDescription('Executa um comando no servidor (requer cargo)')
    .addStringOption(serverOption)
    .addStringOption((op) =>
      op.setName('command').setDescription('Comando a executar (sem a /)').setRequired(true),
    ),
].map((cmd) => cmd.toJSON());

export function checkCommand(command: string) {
  return (Object.values(COMMANDS_LIST) as string[]).includes(command);
}

export async function registerCommands() {
  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN!);
  await rest.put(
    Routes.applicationGuildCommands(process.env.APP_ID!, process.env.GUILD_ID!),
    { body: commands },
  );
}
