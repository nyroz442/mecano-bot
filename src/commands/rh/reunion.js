const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estRH } = require('../../utils/permissions');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('reunion')
    .setDescription('Planifier une réunion d\'entreprise Mécano')
    .addStringOption(opt =>
      opt.setName('sujet').setDescription('Sujet de la réunion').setRequired(true))
    .addStringOption(opt =>
      opt.setName('date').setDescription('Date et heure (ex: Samedi 10/06 à 20h00)').setRequired(true))
    .addStringOption(opt =>
      opt.setName('lieu').setDescription('Lieu RP ou vocal Discord').setRequired(true))
    .addStringOption(opt =>
      opt.setName('obligatoire')
        .setDescription('Présence obligatoire ?')
        .setRequired(true)
        .addChoices(
          { name: '✅ Oui, obligatoire', value: 'oui' },
          { name: '📋 Recommandée', value: 'recommandee' },
          { name: '🔓 Facultative', value: 'facultative' },
        ))
    .addStringOption(opt =>
      opt.setName('ordre_du_jour').setDescription('Ordre du jour détaillé').setRequired(false)),

  async execute(interaction) {
    if (!estRH(interaction.member)) {
      return interaction.reply({ embeds: [erreur('Accès refusé', 'Seul le personnel RH ou la direction peut planifier une réunion.')], ephemeral: true });
    }

    const sujet = interaction.options.getString('sujet');
    const date = interaction.options.getString('date');
    const lieu = interaction.options.getString('lieu');
    const obligatoire = interaction.options.getString('obligatoire');
    const ordre = interaction.options.getString('ordre_du_jour') || 'À définir lors de la réunion';

    const presenceLabels = {
      oui: '🔴 Obligatoire',
      recommandee: '🟡 Recommandée',
      facultative: '🟢 Facultative',
    };

    const embed = new EmbedBuilder()
      .setColor(config.couleurs.info)
      .setAuthor({ name: `${config.emoji.custom} Mécano — Direction` })
      .setTitle(`${config.emoji.reunion} Réunion d'entreprise`)
      .addFields(
        { name: '📌 Sujet', value: sujet },
        { name: '📅 Date & Heure', value: date, inline: true },
        { name: '📍 Lieu', value: lieu, inline: true },
        { name: '👥 Présence', value: presenceLabels[obligatoire], inline: true },
        { name: '📋 Ordre du jour', value: ordre },
        { name: '📢 Organisé par', value: `${interaction.member}`, inline: true },
      )
      .setTimestamp()
      .setFooter({ text: 'Mécano | N\'oubliez pas de confirmer votre présence !' });

    await interaction.reply({ embeds: [embed] });

    const annonceSalon = interaction.guild.channels.cache.get(config.salons.annoncesInterne);
    if (annonceSalon) await annonceSalon.send({ content: `@everyone 📢 **Réunion planifiée !**`, embeds: [embed] });
  },
};
