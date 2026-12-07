const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estRH } = require('../../utils/permissions');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('salaire')
    .setDescription('Consulter ou enregistrer un versement de salaire')
    .addSubcommand(sub =>
      sub.setName('voir')
        .setDescription('Voir les salaires par grade'))
    .addSubcommand(sub =>
      sub.setName('verser')
        .setDescription('Enregistrer un versement de salaire (RH)')
        .addUserOption(opt =>
          opt.setName('membre').setDescription('Employé qui reçoit le salaire').setRequired(true))
        .addIntegerOption(opt =>
          opt.setName('montant').setDescription('Montant versé en $').setRequired(true).setMinValue(1))
        .addStringOption(opt =>
          opt.setName('periode').setDescription('Période concernée (ex: Semaine 1 - Juin 2025)').setRequired(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'voir') {
      const lignes = config.grades.map(g => {
        const salaire = config.salaires[g.nom] || 0;
        return `**${g.nom}** — $${salaire.toLocaleString()}/h`;
      });

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.principal)
        .setAuthor({ name: `${config.emoji.custom} Mécano` })
        .setTitle(`${config.emoji.salaire} Grille des salaires`)
        .setDescription(lignes.join('\n'))
        .setTimestamp()
        .setFooter({ text: 'Mécano | Ressources Humaines' });

      return interaction.reply({ embeds: [embed] });
    }

    if (sub === 'verser') {
      if (!estRH(interaction.member)) {
        return interaction.reply({ embeds: [erreur('Accès refusé', 'Seul le RH peut enregistrer un versement.')], ephemeral: true });
      }

      const membre = interaction.options.getMember('membre');
      const montant = interaction.options.getInteger('montant');
      const periode = interaction.options.getString('periode');

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.succes)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Paie` })
        .setTitle(`${config.emoji.salaire} Versement de salaire`)
        .setThumbnail(membre.user.displayAvatarURL())
        .addFields(
          { name: '👤 Employé', value: `${membre}`, inline: true },
          { name: '💵 Montant', value: `$${montant.toLocaleString()}`, inline: true },
          { name: '📅 Période', value: periode, inline: true },
          { name: '🕒 Date de versement', value: `<t:${Math.floor(Date.now() / 1000)}:f>`, inline: true },
          { name: '👮 Versé par', value: `${interaction.member}`, inline: true },
        )
        .setTimestamp()
        .setFooter({ text: 'Mécano | Comptabilité' });

      await interaction.reply({ embeds: [embed] });

      const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
      if (logSalon) await logSalon.send({ embeds: [embed] });
    }
  },
};
