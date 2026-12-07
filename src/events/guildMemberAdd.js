const { EmbedBuilder } = require('discord.js');
const config = require('../config');

module.exports = {
  name: 'guildMemberAdd',
  async execute(member) {
    // ── 1. Donner le rôle Citoyen automatiquement
    try {
      if (config.roles.citoyen) {
        const roleCitoyen = member.guild.roles.cache.get(config.roles.citoyen);
        if (roleCitoyen) {
          await member.roles.add(roleCitoyen);
          console.log(`✅ Rôle Citoyen donné à ${member.user.tag}`);
        } else {
          console.warn(`⚠️ Rôle Citoyen introuvable (ID: ${config.roles.citoyen})`);
        }
      }
    } catch (err) {
      console.error('❌ Erreur attribution rôle Citoyen :', err);
    }

    // ── 2. Message de bienvenue embed
    const salon = member.guild.channels.cache.get(config.salons.bienvenue);
    if (!salon) return;

    try {
      const embed = new EmbedBuilder()
        .setColor(0xe05c2a)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Bienvenue` })
        .setTitle(`🎉 Ho ! Un nouveau membre !`)
        .setDescription(`Bienvenue **${member.user.username}** sur **${config.serveurNom}** !\nTu es le **${member.guild.memberCount}e** membre du serveur.`)
        .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
        .addFields(
          { name: '👤 Membre', value: `${member}`, inline: true },
          { name: '📅 Rejoint le', value: `<t:${Math.floor(Date.now() / 1000)}:D>`, inline: true },
        )
        .setTimestamp()
        .setFooter({ text: 'Mécano | GTA RP' });

      await salon.send({ content: `${member}`, embeds: [embed] });
    } catch (err) {
      console.error('❌ Erreur message bienvenue :', err);
    }
  },
};
