const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estRH } = require('../../utils/permissions');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('sanction')
    .setDescription('Sanctionner un employé de Mécano')
    .addUserOption(opt =>
      opt.setName('membre').setDescription('L\'employé à sanctionner').setRequired(true))
    .addStringOption(opt =>
      opt.setName('type')
        .setDescription('Type de sanction')
        .setRequired(true)
        .addChoices(
          { name: '⚠️ Avertissement verbal', value: 'avert_verbal' },
          { name: '📝 Avertissement écrit', value: 'avert_ecrit' },
          { name: '💸 Mise à pied (sans solde)', value: 'mise_a_pied' },
          { name: '📉 Rétrogradation', value: 'retrogradation' },
          { name: '🚫 Blâme officiel', value: 'blame' },
        ))
    .addStringOption(opt =>
      opt.setName('raison').setDescription('Motif de la sanction').setRequired(true))
    .addIntegerOption(opt =>
      opt.setName('duree').setDescription('Durée en jours (pour mise à pied)').setRequired(false).setMinValue(1).setMaxValue(30)),

  async execute(interaction) {
    if (!estRH(interaction.member)) {
      return interaction.reply({ embeds: [erreur('Accès refusé', 'Vous n\'avez pas les permissions RH nécessaires.')], ephemeral: true });
    }

    const membre = interaction.options.getMember('membre');
    const type = interaction.options.getString('type');
    const raison = interaction.options.getString('raison');
    const duree = interaction.options.getInteger('duree');

    const typesLabels = {
      avert_verbal: '⚠️ Avertissement verbal',
      avert_ecrit: '📝 Avertissement écrit',
      mise_a_pied: '💸 Mise à pied (sans solde)',
      retrogradation: '📉 Rétrogradation',
      blame: '🚫 Blâme officiel',
    };

    const embed = new EmbedBuilder()
      .setColor(config.couleurs.alerte)
      .setAuthor({ name: `${config.emoji.custom} Mécano — Sanctions` })
      .setTitle(`${config.emoji.sanction} Sanction disciplinaire`)
      .setThumbnail(membre.user.displayAvatarURL())
      .addFields(
        { name: '👤 Employé', value: `${membre}`, inline: true },
        { name: '📋 Type de sanction', value: typesLabels[type], inline: true },
        { name: '📝 Motif', value: raison },
        ...(duree ? [{ name: '⏳ Durée', value: `${duree} jour(s)`, inline: true }] : []),
        { name: '📅 Date', value: `<t:${Math.floor(Date.now() / 1000)}:D>`, inline: true },
        { name: '👮 Responsable', value: `${interaction.member}`, inline: true },
      )
      .setTimestamp()
      .setFooter({ text: 'Mécano | Département Disciplinaire' });

    await interaction.reply({ embeds: [embed] });

    const sanctionSalon = interaction.guild.channels.cache.get(config.salons.sanctions);
    if (sanctionSalon) await sanctionSalon.send({ embeds: [embed] });

    const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
    if (logSalon) await logSalon.send({ embeds: [embed] });
  },
};
