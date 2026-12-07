const { ActivityType, REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');

module.exports = {
  name: 'clientReady',
  once: true,
  async execute(client) {
    console.log(`✅ Bot connecté en tant que ${client.user.tag}`);
    console.log(`📊 Présent sur ${client.guilds.cache.size} serveur(s)`);

    client.user.setPresence({
      activities: [{
        name: 'Bot Mécano | ArvexiaFa 🔧',
        type: ActivityType.Watching,
      }],
      status: 'online',
    });

    // Déploiement automatique des commandes slash au démarrage
    try {
      const commands = [];
      const commandsPath = path.join(__dirname, '../commands');
      for (const folder of fs.readdirSync(commandsPath)) {
        const folderPath = path.join(commandsPath, folder);
        for (const file of fs.readdirSync(folderPath).filter(f => f.endsWith('.js'))) {
          const cmd = require(path.join(folderPath, file));
          if ('data' in cmd) commands.push(cmd.data.toJSON());
        }
      }
      const rest = new REST().setToken(process.env.TOKEN);
      await rest.put(
        Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
        { body: commands }
      );
      console.log(`✅ ${commands.length} commandes slash déployées.`);
    } catch (err) {
      console.error('❌ Erreur déploiement commandes:', err);
    }
  },
};
