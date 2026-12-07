const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estEmploye } = require('../../utils/permissions');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('livraison')
    .setDescription('Gérer les livraisons de Mécano')
    .addSubcommand(sub =>
      sub.setName('debut')
        .setDescription('Démarrer une livraison')
        .addStringOption(opt =>
          opt.setName('destination').setDescription('Adresse ou lieu de livraison').setRequired(true))
        .addStringOption(opt =>
          opt.setName('marchandise').setDescription('Type de marchandise').setRequired(true))
        .addIntegerOption(opt =>
          opt.setName('quantite').setDescription('Quantité').setRequired(true).setMinValue(1))
        .addStringOption(opt =>
          opt.setName('vehicule').setDescription('Véhicule utilisé').setRequired(false)))
    .addSubcommand(sub =>
      sub.setName('fin')
        .setDescription('Terminer une livraison')
        .addStringOption(opt =>
          opt.setName('statut')
            .setDescription('Statut de la livraison')
            .setRequired(true)
            .addChoices(
              { name: '✅ Livrée avec succès', value: 'succes' },
              { name: '⚠️ Livrée partiellement', value: 'partielle' },
              { name: '❌ Échec / Problème', value: 'echec' },
            ))
        .addStringOption(opt =>
          opt.setName('commentaire').setDescription('Commentaire sur la livraison').setRequired(false))),

  async execute(interaction) {
    if (!estEmploye(interaction.member)) {
      return interaction.reply({ embeds: [erreur('Accès refusé', 'Vous devez être employé Mécano pour utiliser cette commande.')], ephemeral: true });
    }

    const sub = interaction.options.getSubcommand();

    if (sub === 'debut') {
      const destination = interaction.options.getString('destination');
      const marchandise = interaction.options.getString('marchandise');
      const quantite = interaction.options.getInteger('quantite');
      const vehicule = interaction.options.getString('vehicule') || 'Non précisé';

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.alerte)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Logistique` })
        .setTitle(`${config.emoji.livraison} Livraison en cours`)
        .addFields(
          { name: '👤 Livreur', value: `${interaction.member}`, inline: true },
          { name: '📍 Destination', value: destination, inline: true },
          { name: '📦 Marchandise', value: marchandise, inline: true },
          { name: '🔢 Quantité', value: `${quantite}`, inline: true },
          { name: '🚗 Véhicule', value: vehicule, inline: true },
          { name: '🕒 Départ', value: `<t:${Math.floor(Date.now() / 1000)}:t>`, inline: true },
          { name: '📋 Statut', value: '🟡 En transit', inline: true },
        )
        .setTimestamp()
        .setFooter({ text: 'Mécano | Logistique' });

      await interaction.reply({ embeds: [embed] });

    } else if (sub === 'fin') {
      const statut = interaction.options.getString('statut');
      const commentaire = interaction.options.getString('commentaire') || 'Aucun commentaire';

      const statutLabels = {
        succes: '✅ Livrée avec succès',
        partielle: '⚠️ Livrée partiellement',
        echec: '❌ Échec / Problème',
      };
      const couleurs = { succes: config.couleurs.succes, partielle: config.couleurs.alerte, echec: config.couleurs.erreur };

      const embed = new EmbedBuilder()
        .setColor(couleurs[statut])
        .setAuthor({ name: `${config.emoji.custom} Mécano — Logistique` })
        .setTitle(`${config.emoji.livraison} Livraison terminée`)
        .addFields(
          { name: '👤 Livreur', value: `${interaction.member}`, inline: true },
          { name: '📋 Statut final', value: statutLabels[statut], inline: true },
          { name: '🕒 Heure de fin', value: `<t:${Math.floor(Date.now() / 1000)}:t>`, inline: true },
          { name: '💬 Commentaire', value: commentaire },
        )
        .setTimestamp()
        .setFooter({ text: 'Mécano | Logistique' });

      await interaction.reply({ embeds: [embed] });

      const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
      if (logSalon) await logSalon.send({ embeds: [embed] });
    }
  },
};
