const { erreur } = require('../utils/embeds');
const config = require('../config');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction) {

    // ── Bouton panel ticket (bouton unique avec categorieId dans le customId)
    if (interaction.isButton() && interaction.customId.startsWith('panel_btn_')) {
      const { panelConfigs } = require('../commands/general/panel');
      const panelConfig = panelConfigs.get(interaction.customId);
      const categorieId = interaction.customId.replace('panel_btn_', '');

      await interaction.deferReply({ ephemeral: true });

      try {
        const { creerSalonTicket } = require('../commands/general/ticket');

        // Crée le salon dans la catégorie spécifiée par le panel
        const sujetsLabels = { general: panelConfig?.label || 'Support' };

        // On override la catégorie directement
        const originalCategorieTickets = config.categorieTickets;
        config.categorieTickets = { general: categorieId };

        const salonTicket = await creerSalonTicket(
          interaction.guild,
          interaction.member,
          'general',
          sujetsLabels,
          'Ouvert via le panel.',
        );

        config.categorieTickets = originalCategorieTickets;

        await interaction.editReply({
          embeds: [new EmbedBuilder()
            .setColor(config.couleurs.succes)
            .setDescription(`✅ Ton ticket a été créé : ${salonTicket}`)],
        });
      } catch (err) {
        console.error('❌ Erreur ticket bouton :', err);
        await interaction.editReply({
          embeds: [new EmbedBuilder()
            .setColor(config.couleurs.erreur)
            .setDescription('❌ Impossible de créer le ticket.')],
        });
      }
      return;
    }

    if (interaction.isButton() && interaction.customId === 'ticket_fermer') {
      if (!interaction.channel.name.startsWith('🎫')) return;

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.erreur)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Support` })
        .setTitle('🔒 Ticket fermé')
        .addFields(
          { name: '👤 Fermé par', value: `${interaction.member}`,                  inline: true },
          { name: '🕒 Fermé le',  value: `<t:${Math.floor(Date.now() / 1000)}:f>`, inline: true },
        )
        .setTimestamp()
        .setFooter({ text: 'Mécano | Le salon sera supprimé dans 5 secondes' });

      await interaction.reply({ embeds: [embed] });

      const logSalon = interaction.guild.channels.cache.get(config.salons.ticketLogs || config.salons.logs);
      if (logSalon) {
        await logSalon.send({
          embeds: [new EmbedBuilder()
            .setColor(config.couleurs.erreur)
            .setTitle('🔒 Ticket fermé via bouton')
            .addFields(
              { name: '📍 Salon',    value: interaction.channel.name, inline: true },
              { name: '👤 Fermé par',value: `${interaction.member}`,  inline: true },
            )
            .setTimestamp()],
        });
      }

      setTimeout(() => {
        interaction.channel.delete().catch(console.error);
      }, 5000);

      return;
    }

    // ── Select menu panel ticket
    if (interaction.isStringSelectMenu() && interaction.customId === 'panel_ticket_select') {
      const sujet = interaction.values[0];
      const sujetsLabels = {
        prestation:  '🔧 Demande de prestation',
        recrutement: '💼 Candidature / Recrutement',
        partenariat: '🤝 Partenariat',
        signalement: '⚠️ Signalement / Problème',
        question:    '💬 Question générale',
        litige:      '💵 Litige / Remboursement',
      };

      await interaction.deferReply({ ephemeral: true });

      try {
        const { creerSalonTicket } = require('../commands/general/ticket');
        const salonTicket = await creerSalonTicket(
          interaction.guild,
          interaction.member,
          sujet,
          sujetsLabels,
          'Ouvert via le panel de support.',
        );

        await interaction.editReply({
          embeds: [new EmbedBuilder()
            .setColor(config.couleurs.succes)
            .setDescription(`✅ Ton ticket a été créé : ${salonTicket}`)],
        });
      } catch (err) {
        console.error('❌ Erreur ticket panel :', err);
        await interaction.editReply({
          embeds: [new EmbedBuilder()
            .setColor(config.couleurs.erreur)
            .setDescription('❌ Impossible de créer le ticket. Vérifie la config.')],
        });
      }
      return;
    }

    if (!interaction.isChatInputCommand()) return;

    const command = interaction.client.commands.get(interaction.commandName);

    if (!command) {
      console.error(`❌ Commande inconnue : ${interaction.commandName}`);
      return;
    }

    try {
      await command.execute(interaction);
    } catch (error) {
      console.error(`❌ Erreur lors de l'exécution de /${interaction.commandName}:`, error);

      const embed = erreur(
        'Erreur interne',
        'Une erreur s\'est produite lors de l\'exécution de cette commande. Contactez la direction.'
      );

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ embeds: [embed], ephemeral: true });
      } else {
        await interaction.reply({ embeds: [embed], ephemeral: true });
      }
    }
  },
};
