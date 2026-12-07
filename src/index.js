const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env'), override: true });
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs');

// ── Vérification des variables d'environnement obligatoires ──
const REQUIRED_ENV = [
  'TOKEN', 'CLIENT_ID', 'GUILD_ID',
  'ROLE_RH', 'ROLE_DIRECTION', 'ROLE_PDG', 'ROLE_EMPLOYE',
  'SALON_LOGS', 'SALON_RH', 'SALON_ANNONCES_PUBLIC', 'SALON_ANNONCES_INTERNE',
  'SALON_SANCTIONS', 'SALON_BIENVENUE',
];
const manquantes = REQUIRED_ENV.filter(k => !process.env[k] || process.env[k].startsWith('123456789'));
if (manquantes.length > 0) {
  console.warn(`⚠️  Variables .env non configurées : ${manquantes.join(', ')}`);
  console.warn('   → Copie .env.example en .env et remplis les vraies valeurs.');
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.commands = new Collection();

// Chargement des commandes
const commandsPath = path.join(__dirname, 'commands');
const commandFolders = fs.readdirSync(commandsPath);

for (const folder of commandFolders) {
  const folderPath = path.join(commandsPath, folder);
  const commandFiles = fs.readdirSync(folderPath).filter(f => f.endsWith('.js'));
  for (const file of commandFiles) {
    const command = require(path.join(folderPath, file));
    if ('data' in command && 'execute' in command) {
      client.commands.set(command.data.name, command);
    }
  }
}

// Chargement des events
const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(f => f.endsWith('.js'));

for (const file of eventFiles) {
  const event = require(path.join(eventsPath, file));
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args));
  } else {
    client.on(event.name, (...args) => event.execute(...args));
  }
}

client.login(process.env.TOKEN);
