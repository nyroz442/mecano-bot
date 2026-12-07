const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estRH } = require('../../utils/permissions');
const config = require('../../config');

// Stock en mémoire (peut être remplacé par une BDD)
const stocks = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName('stock')
    .setDescription('Gérer le stock de marchandises Mécano')
    .addSubcommand(sub =>
      sub.setName('voir')
        .setDescription('Afficher l\'inventaire actuel'))
    .addSubcommand(sub =>
      sub.setName('ajouter')
        .setDescription('Ajouter un article au stock (RH/Direction)')
        .addStringOption(opt =>
          opt.setName('article').setDescription('Nom de l\'article').setRequired(true))
        .addIntegerOption(opt =>
          opt.setName('quantite').setDescription('Quantité à ajouter').setRequired(true).setMinValue(1)))
    .addSubcommand(sub =>
      sub.setName('retirer')
        .setDescription('Retirer un article du stock (RH/Direction)')
        .addStringOption(opt =>
          opt.setName('article').setDescription('Nom de l\'article').setRequired(true))
        .addIntegerOption(opt =>
          opt.setName('quantite').setDescription('Quantité à retirer').setRequired(true).setMinValue(1))
        .addStringOption(opt =>
          opt.setName('raison').setDescription('Raison du retrait').setRequired(false))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'voir') {
      if (stocks.size === 0) {
        const embed = new EmbedBuilder()
          .setColor(config.couleurs.neutre)
          .setAuthor({ name: `${config.emoji.custom} Mécano — Stock` })
          .setTitle(`${config.emoji.stock} Inventaire Mécano`)
          .setDescription('📭 Le stock est actuellement vide.')
          .setTimestamp()
          .setFooter({ text: 'Mécano | Gestion des stocks' });
        return interaction.reply({ embeds: [embed] });
      }

      const lignes = [];
      let total = 0;
      stocks.forEach((qte, article) => {
        const emoji = qte <= 5 ? '🔴' : qte <= 15 ? '🟡' : '🟢';
        lignes.push(`${emoji} **${article}** — ${qte} unité(s)`);
        total += qte;
      });

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.principal)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Stock` })
        .setTitle(`${config.emoji.stock} Inventaire Mécano`)
        .setDescription(lignes.join('\n'))
        .addFields({ name: '📊 Total articles', value: `${stocks.size} référence(s) | ${total} unité(s)`, inline: false })
        .setTimestamp()
        .setFooter({ text: '🟢 OK | 🟡 Stock faible | 🔴 Stock critique' });

      return interaction.reply({ embeds: [embed] });
    }

    if (!estRH(interaction.member)) {
      return interaction.reply({ embeds: [erreur('Accès refusé', 'Seul le RH ou la direction peut modifier le stock.')], ephemeral: true });
    }

    const article = interaction.options.getString('article');
    const quantite = interaction.options.getInteger('quantite');

    if (sub === 'ajouter') {
      const ancienne = stocks.get(article) || 0;
      stocks.set(article, ancienne + quantite);

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.succes)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Stock` })
        .setTitle(`${config.emoji.stock} Ajout au stock`)
        .addFields(
          { name: '📦 Article', value: article, inline: true },
          { name: '➕ Quantité ajoutée', value: `${quantite}`, inline: true },
          { name: '📊 Nouveau total', value: `${stocks.get(article)}`, inline: true },
          { name: '👤 Ajouté par', value: `${interaction.member}`, inline: true },
        )
        .setTimestamp()
        .setFooter({ text: 'Mécano | Gestion des stocks' });

      await interaction.reply({ embeds: [embed] });

    } else if (sub === 'retirer') {
      const raison = interaction.options.getString('raison') || 'Non précisée';
      const ancienne = stocks.get(article) || 0;

      if (ancienne < quantite) {
        return interaction.reply({ embeds: [erreur('Stock insuffisant', `Il ne reste que **${ancienne}** unité(s) de **${article}**.`)], ephemeral: true });
      }

      const nouveau = ancienne - quantite;
      if (nouveau === 0) {
        stocks.delete(article);
      } else {
        stocks.set(article, nouveau);
      }

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.alerte)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Stock` })
        .setTitle(`${config.emoji.stock} Retrait du stock`)
        .addFields(
          { name: '📦 Article', value: article, inline: true },
          { name: '➖ Quantité retirée', value: `${quantite}`, inline: true },
          { name: '📊 Stock restant', value: `${nouveau}`, inline: true },
          { name: '📝 Raison', value: raison },
          { name: '👤 Retiré par', value: `${interaction.member}`, inline: true },
        )
        .setTimestamp()
        .setFooter({ text: 'Mécano | Gestion des stocks' });

      await interaction.reply({ embeds: [embed] });
    }

    const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
    if (logSalon) {
      // Notification si stock critique
      const qteActuelle = stocks.get(article);
      if (qteActuelle !== undefined && qteActuelle <= 5) {
        await logSalon.send({ content: `⚠️ **Stock critique !** Il ne reste que **${qteActuelle}** unité(s) de **${article}**.` });
      }
    }
  },
};
