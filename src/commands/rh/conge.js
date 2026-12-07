const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('conge')
    .setDescription('Faire une demande de congé ou valider une demande')
    .addSubcommand(sub =>
      sub.setName('demande')
        .setDescription('Faire une demande de congé')
        .addStringOption(opt =>
          opt.setName('debut').setDescription('Date de début (ex: 10/06/2025)').setRequired(true))
        .addStringOption(opt =>
          opt.setName('fin').setDescription('Date de fin (ex: 15/06/2025)').setRequired(true))
        .addStringOption(opt =>
          opt.setName('motif').setDescription('Motif du congé').setRequired(false)))
    .addSubcommand(sub =>
      sub.setName('valider')
        .setDescription('Valider ou refuser une demande de congé (RH)')
        .addUserOption(opt =>
          opt.setName('membre').setDescription('Membre dont la demande est à traiter').setRequired(true))
        .addStringOption(opt =>
          opt.setName('decision')
            .setDescription('Décision')
            .setRequired(true)
            .addChoices(
              { name: '✅ Accepté', value: 'accepte' },
              { name: '❌ Refusé', value: 'refuse' },
            ))
        .addStringOption(opt =>
          opt.setName('commentaire').setDescription('Commentaire RH').setRequired(false))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'demande') {
      const debut = interaction.options.getString('debut');
      const fin = interaction.options.getString('fin');
      const motif = interaction.options.getString('motif') || 'Non précisé';

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.info)
        .setAuthor({ name: `${config.emoji.custom} Mécano — RH` })
        .setTitle(`${config.emoji.conge} Demande de congé`)
        .setThumbnail(interaction.user.displayAvatarURL())
        .addFields(
          { name: '👤 Employé', value: `${interaction.member}`, inline: true },
          { name: '📅 Début', value: debut, inline: true },
          { name: '📅 Fin', value: fin, inline: true },
          { name: '📝 Motif', value: motif },
          { name: '🕒 Envoyée le', value: `<t:${Math.floor(Date.now() / 1000)}:f>`, inline: true },
          { name: '📋 Statut', value: '⏳ En attente de validation', inline: true },
        )
        .setTimestamp()
        .setFooter({ text: 'Mécano | En attente RH' });

      await interaction.reply({ embeds: [embed] });

      const rhSalon = interaction.guild.channels.cache.get(config.salons.rh);
      if (rhSalon) await rhSalon.send({ content: `📬 Nouvelle demande de congé de ${interaction.member}`, embeds: [embed] });

    } else if (sub === 'valider') {
      const { estRH } = require('../../utils/permissions');
      if (!estRH(interaction.member)) {
        return interaction.reply({ embeds: [erreur('Accès refusé', 'Vous n\'avez pas les permissions RH nécessaires.')], ephemeral: true });
      }

      const membre = interaction.options.getMember('membre');
      const decision = interaction.options.getString('decision');
      const commentaire = interaction.options.getString('commentaire') || 'Aucun commentaire';

      const couleur = decision === 'accepte' ? config.couleurs.succes : config.couleurs.erreur;
      const decisionLabel = decision === 'accepte' ? '✅ Accepté' : '❌ Refusé';

      const embed = new EmbedBuilder()
        .setColor(couleur)
        .setAuthor({ name: `${config.emoji.custom} Mécano — RH` })
        .setTitle(`${config.emoji.conge} Demande de congé — ${decisionLabel}`)
        .setThumbnail(membre.user.displayAvatarURL())
        .addFields(
          { name: '👤 Employé', value: `${membre}`, inline: true },
          { name: '📋 Décision', value: decisionLabel, inline: true },
          { name: '💬 Commentaire', value: commentaire },
          { name: '👮 Traité par', value: `${interaction.member}`, inline: true },
          { name: '📅 Date', value: `<t:${Math.floor(Date.now() / 1000)}:D>`, inline: true },
        )
        .setTimestamp()
        .setFooter({ text: 'Mécano | Ressources Humaines' });

      await interaction.reply({ embeds: [embed] });

      // Si accepté → envoyer dans le salon congés
      if (decision === 'accepte') {
        const congeSalon = interaction.guild.channels.cache.get(config.salons.conges);
        if (congeSalon) await congeSalon.send({ embeds: [embed] });
      }

      // Log dans tous les cas
      const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
      if (logSalon) await logSalon.send({ embeds: [embed] });
    }
  },
};
