const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estEmploye } = require('../../utils/permissions');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rapport')
    .setDescription('Soumettre un rapport d\'activité journalier ou hebdomadaire')
    .addStringOption(opt =>
      opt.setName('type')
        .setDescription('Type de rapport')
        .setRequired(true)
        .addChoices(
          { name: '📅 Rapport journalier', value: 'journalier' },
          { name: '📆 Rapport hebdomadaire', value: 'hebdomadaire' },
          { name: '🚨 Rapport d\'incident', value: 'incident' },
        ))
    .addStringOption(opt =>
      opt.setName('activites').setDescription('Activités réalisées').setRequired(true))
    .addStringOption(opt =>
      opt.setName('objectifs').setDescription('Objectifs atteints / non atteints').setRequired(true))
    .addStringOption(opt =>
      opt.setName('problemes').setDescription('Problèmes rencontrés').setRequired(false))
    .addStringOption(opt =>
      opt.setName('remarques').setDescription('Remarques complémentaires').setRequired(false)),

  async execute(interaction) {
    if (!estEmploye(interaction.member)) {
      return interaction.reply({ embeds: [erreur('Accès refusé', 'Vous devez être employé Mécano pour soumettre un rapport.')], ephemeral: true });
    }

    const type = interaction.options.getString('type');
    const activites = interaction.options.getString('activites');
    const objectifs = interaction.options.getString('objectifs');
    const problemes = interaction.options.getString('problemes') || 'Aucun';
    const remarques = interaction.options.getString('remarques') || 'Aucune';

    const typesLabels = {
      journalier: '📅 Rapport journalier',
      hebdomadaire: '📆 Rapport hebdomadaire',
      incident: '🚨 Rapport d\'incident',
    };

    const couleurs = {
      journalier: config.couleurs.principal,
      hebdomadaire: config.couleurs.info,
      incident: config.couleurs.erreur,
    };

    const embed = new EmbedBuilder()
      .setColor(couleurs[type])
      .setAuthor({ name: `${config.emoji.custom} Mécano — Rapports` })
      .setTitle(`${config.emoji.stats} ${typesLabels[type]}`)
      .setThumbnail(interaction.user.displayAvatarURL())
      .addFields(
        { name: '👤 Employé', value: `${interaction.member}`, inline: true },
        { name: '📅 Date', value: `<t:${Math.floor(Date.now() / 1000)}:D>`, inline: true },
        { name: '⚙️ Activités réalisées', value: activites },
        { name: '🎯 Objectifs', value: objectifs },
        { name: '⚠️ Problèmes rencontrés', value: problemes },
        { name: '💬 Remarques', value: remarques },
      )
      .setTimestamp()
      .setFooter({ text: 'Mécano | Rapport d\'activité' });

    await interaction.reply({ embeds: [embed] });

    const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
    if (logSalon) await logSalon.send({ embeds: [embed] });
  },
};
