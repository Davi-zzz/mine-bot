import { Client, GatewayIntentBits } from 'discord.js';
import { config } from 'dotenv';
import cron from 'node-cron';
import {
  getClient,
  registerCommands,
  setClient,
  checkServer,
  notifyOffline,
  parseAddress,
} from './chore/index.js';
import { FsHelper, dispatcher, autocomplete } from './utils/index.js';

config();

setClient(
  new Client({
    intents: [GatewayIntentBits.Guilds],
  }),
);
const client = getClient();

client.once('ready', () => {
  console.log(`✅ Logged in as ${client.user?.tag}`);
  FsHelper.load();
});

client.on('interactionCreate', async (interaction) => {
  if (interaction.isAutocomplete()) return autocomplete(interaction);
  dispatcher(interaction);
});

client.login(process.env.DISCORD_TOKEN);

// cron.schedule('*/5 * * * *', async () => {
//   const allGuilds = FsHelper.load();
//   for (const [, { servers, channel_id }] of allGuilds.entries()) {
//     if (!channel_id) continue;
//     for (const [, server] of Object.entries(servers)) {
//       if (!server.address) continue;
//       const { host, port } = parseAddress(server.address);
//       const result = await checkServer(host, port);
//       if (result.status === 'OFFLINE') {
//         await notifyOffline(channel_id, result);
//       }
//     }
//   }
// });

await registerCommands();
