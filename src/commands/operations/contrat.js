const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estRH } = require('../../utils/permissions');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('contrat')
    .setDescription('Créer ou afficher un contrat client Mécano')
    .addSubcommand(sub =>
      sub.setName('creer')
        .setDescription('Créer un nouveau contrat client')
        .addStringOption(opt =>
          opt.setName('client').setDescription('Nom du client ou entreprise').setRequired(true))
        .addStringOption(opt =>
          opt.setName('service').setDescription('Service ou prestation proposée').setRequired(true))
        .addStringOption(opt =>
          opt.setName('duree').setDescription('Durée du contrat (ex: 1 semaine, 1 mois)').setRequired(true))
        .addIntegerOption(opt =>
          opt.setName('montant').setDescription('Montant total en $').setRequired(true).setMinValue(1))
        .addStringOption(opt =>
          opt.setName('conditions').setDescription('Conditions particulières').setRequired(false)))
    .addSubcommand(sub =>
      sub.setName('annuler')
        .setDescription('Annuler un contrat en cours')
        .addStringOption(opt =>
          opt.setName('client').setDescription('Nom du client').setRequired(true))
        .addStringOption(opt =>
          opt.setName('raison').setDescription('Raison de l\'annulation').setRequired(true))),

  async execute(interaction) {
    if (!estRH(interaction.member)) {
      return interaction.reply({ embeds: [erreur('Accès refusé', 'Seul le RH ou la direction peut gérer les contrats.')], ephemeral: true });
    }

    const sub = interaction.options.getSubcommand();

    if (sub === 'creer') {
      const client = interaction.options.getString('client');
      const service = interaction.options.getString('service');
      const duree = interaction.options.getString('duree');
      const montant = interaction.options.getInteger('montant');
      const conditions = interaction.options.getString('conditions') || 'Aucune condition particulière';
      const refContrat = `HAY-${Date.now().toString().slice(-6)}`;

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.info)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Contrats` })
        .setTitle(`${config.emoji.contrat} Nouveau Contrat`)
        .addFields(
          { name: '🔖 Référence', value: `\`${refContrat}\``, inline: true },
          { name: '🤝 Client', value: client, inline: true },
          { name: '💼 Service', value: service, inline: true },
          { name: '⏳ Durée', value: duree, inline: true },
          { name: '💵 Montant', value: `$${montant.toLocaleString()}`, inline: true },
          { name: '📋 Conditions', value: conditions },
          { name: '📅 Date signature', value: `<t:${Math.floor(Date.now() / 1000)}:D>`, inline: true },
          { name: '✍️ Signataire Mécano', value: `${interaction.member}`, inline: true },
          { name: '📋 Statut', value: '🟢 Actif', inline: true },
        )
        .setTimestamp()
        .setFooter({ text: 'Mécano | Département Commercial' });

      await interaction.reply({ embeds: [embed] });

      const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
      if (logSalon) await logSalon.send({ embeds: [embed] });

    } else if (sub === 'annuler') {
      const client = interaction.options.getString('client');
      const raison = interaction.options.getString('raison');

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.erreur)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Contrats` })
        .setTitle(`${config.emoji.contrat} Contrat Annulé`)
        .addFields(
          { name: '🤝 Client', value: client, inline: true },
          { name: '📝 Raison', value: raison },
          { name: '📅 Date annulation', value: `<t:${Math.floor(Date.now() / 1000)}:D>`, inline: true },
          { name: '👤 Annulé par', value: `${interaction.member}`, inline: true },
        )
        .setTimestamp()
        .setFooter({ text: 'Mécano | Département Commercial' });

      await interaction.reply({ embeds: [embed] });

      const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
      if (logSalon) await logSalon.send({ embeds: [embed] });
    }
  },
};
