const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { formatDuree } = require('../../utils/heures');
const config = require('../../config');

// Import de la map sessions depuis service.js
const { sessions } = require('./service');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('enservice')
    .setDescription('👀 Voir tous les employés actuellement en service'),

  async execute(interaction) {
    const now = Date.now();

    if (sessions.size === 0) {
      const embed = new EmbedBuilder()
        .setColor(config.couleurs.neutre)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Service` })
        .setTitle('👀 Employés en service')
        .setDescription('Aucun employé n\'est actuellement en service.')
        .setTimestamp()
        .setFooter({ text: 'Mécano' });

      return interaction.reply({ embeds: [embed] });
    }

    const lignes = [];
    for (const [userId, session] of sessions.entries()) {
      const dureeActive = now - session.debutAt - session.totalPause;
      const statut = session.enPause ? '🟡 En pause' : '🟢 En service';
      lignes.push(
        `${statut} <@${userId}>\n` +
        `┣ 🏅 **${session.grade}** — 💼 ${session.poste}\n` +
        `┗ ⏱️ Temps actif : **${formatDuree(dureeActive)}** | Début : <t:${Math.floor(session.debutAt / 1000)}:t>`
      );
    }

    const embed = new EmbedBuilder()
      .setColor(config.couleurs.succes)
      .setAuthor({ name: `${config.emoji.custom} Mécano — Service` })
      .setTitle(`👀 Employés en service — ${sessions.size} actif(s)`)
      .setDescription(lignes.join('\n\n'))
      .setTimestamp()
      .setFooter({ text: 'Mécano | Mis à jour en temps réel' });

    await interaction.reply({ embeds: [embed] });
  },
};
