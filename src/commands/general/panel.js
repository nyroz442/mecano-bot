const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
} = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estRH } = require('../../utils/permissions');
const config = require('../../config');

// Stockage des configs de panels : customId → categorieId
const panelConfigs = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Envoyer un panel de ticket Mécano (RH/Direction)')
    .addSubcommand(sub =>
      sub.setName('bouton')
        .setDescription('Panel avec un bouton unique "Créer un ticket"')
        .addStringOption(opt =>
          opt.setName('categorie_id')
            .setDescription('ID de la catégorie Discord où créer les tickets')
            .setRequired(true))
        .addStringOption(opt =>
          opt.setName('titre')
            .setDescription('Titre du panel (ex: Support Mécano)')
            .setRequired(false))
        .addStringOption(opt =>
          opt.setName('description')
            .setDescription('Texte du panel (ex: Clique sur le bouton pour ouvrir un ticket)')
            .setRequired(false))
        .addStringOption(opt =>
          opt.setName('label_bouton')
            .setDescription('Texte du bouton (ex: Créer un ticket)')
            .setRequired(false)))
    .addSubcommand(sub =>
      sub.setName('menu')
        .setDescription('Panel avec menu déroulant multi-catégories')
        .addStringOption(opt =>
          opt.setName('message')
            .setDescription('Message affiché au-dessus du menu')
            .setRequired(false))),

  async execute(interaction) {
    if (!estRH(interaction.member)) {
      return interaction.reply({
        embeds: [erreur('Accès refusé', 'Seul le RH ou la direction peut envoyer un panel.')],
        ephemeral: true,
      });
    }

    const sub = interaction.options.getSubcommand();

    // ──────────────────────────────────────────────
    // 🔘 PANEL BOUTON UNIQUE
    // ──────────────────────────────────────────────
    if (sub === 'bouton') {
      const categorieId   = interaction.options.getString('categorie_id');
      const titre         = interaction.options.getString('titre') || 'Support Mécano';
      const description   = interaction.options.getString('description') || 'Clique sur le bouton ci-dessous pour ouvrir un ticket.\nUn membre de l\'équipe Mécano vous répondra rapidement.';
      const labelBouton   = interaction.options.getString('label_bouton') || '🎫 Créer un ticket';

      // Génère un customId unique pour ce panel
      const customId = `panel_btn_${categorieId}`;

      // Sauvegarde la config du panel
      panelConfigs.set(customId, { categorieId, label: titre });

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.principal)
        .setAuthor({ name: `${config.emoji.custom} Mécano` })
        .setTitle(titre)
        .setDescription(description)
        .setTimestamp()
        .setFooter({ text: 'Mécano | Support' });

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId)
          .setLabel(labelBouton)
          .setStyle(ButtonStyle.Primary)
          .setEmoji('📩'),
      );

      await interaction.reply({ embeds: [embed], components: [row] });
    }

    // ──────────────────────────────────────────────
    // 📋 PANEL MENU DÉROULANT
    // ──────────────────────────────────────────────
    else if (sub === 'menu') {
      const message = interaction.options.getString('message') || 'Comment on peut t\'aider ?';

      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('panel_ticket_select')
        .setPlaceholder('Sélectionne une catégorie...')
        .addOptions([
          { label: 'Recrutement',       description: 'Postuler pour rejoindre Mécano',      value: 'recrutement', emoji: '💼' },
          { label: 'Partenariat',       description: 'Proposer un partenariat avec Mécano', value: 'partenariat', emoji: '🤝' },
          { label: 'Signalement',       description: 'Signaler un problème ou un incident',value: 'signalement', emoji: '⚠️' },
          { label: 'Question générale', description: 'Une question sur nos services',       value: 'question',    emoji: '💬' },
        ]);

      const row = new ActionRowBuilder().addComponents(selectMenu);

      await interaction.reply({ content: message, components: [row] });
    }
  },

  // Exporté pour être utilisé dans interactionCreate
  panelConfigs,
};
