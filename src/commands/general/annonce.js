const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estRH } = require('../../utils/permissions');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('annonce')
    .setDescription('Publier une annonce officielle de Mécano (RH/Direction)')
    .addStringOption(opt =>
      opt.setName('titre').setDescription('Titre de l\'annonce').setRequired(true))
    .addStringOption(opt =>
      opt.setName('message').setDescription('Contenu de l\'annonce').setRequired(true))
    .addStringOption(opt =>
      opt.setName('type')
        .setDescription('Type d\'annonce')
        .setRequired(true)
        .addChoices(
          { name: '📢 Annonce générale', value: 'generale' },
          { name: '🔴 Urgent', value: 'urgent' },
          { name: '🟢 Bonne nouvelle', value: 'bonne_nouvelle' },
          { name: '🔧 Maintenance', value: 'maintenance' },
          { name: '🎉 Événement', value: 'evenement' },
        ))
    .addStringOption(opt =>
      opt.setName('audience')
        .setDescription('À qui s\'adresse cette annonce ?')
        .setRequired(true)
        .addChoices(
          { name: '🌍 Public — tout le monde (citoyens inclus)', value: 'public' },
          { name: '🔒 Interne — employés Mécano uniquement',      value: 'interne' },
        ))
    .addBooleanOption(opt =>
      opt.setName('mention_everyone').setDescription('Mentionner @everyone ?').setRequired(false)),

  async execute(interaction) {
    if (!estRH(interaction.member)) {
      return interaction.reply({
        embeds: [erreur('Accès refusé', 'Seul le RH ou la direction peut publier des annonces.')],
        ephemeral: true,
      });
    }

    const titre    = interaction.options.getString('titre');
    const message  = interaction.options.getString('message');
    const type     = interaction.options.getString('type');
    const audience = interaction.options.getString('audience');
    const mentionEveryone = interaction.options.getBoolean('mention_everyone') ?? false;

    const typeConfig = {
      generale:       { emoji: '📢', couleur: config.couleurs.principal },
      urgent:         { emoji: '🔴', couleur: config.couleurs.erreur },
      bonne_nouvelle: { emoji: '🟢', couleur: config.couleurs.succes },
      maintenance:    { emoji: '🔧', couleur: config.couleurs.alerte },
      evenement:      { emoji: '🎉', couleur: config.couleurs.info },
    };

    const { emoji, couleur } = typeConfig[type];

    // Label et salon cible selon l'audience
    const estPublic = audience === 'public';
    const audienceLabel = estPublic ? '🌍 Public' : '🔒 Interne (employés)';
    const salonCibleId  = estPublic
      ? config.salons.annoncesPublic
      : config.salons.annoncesInterne;

    const footerText = estPublic
      ? 'Mécano | Annonce publique'
      : 'Mécano | Communication interne';

    const embed = new EmbedBuilder()
      .setColor(couleur)
      .setAuthor({ name: `${config.emoji.custom} Mécano — Annonce Officielle` })
      .setTitle(`${emoji} ${titre}`)
      .setDescription(message)
      .addFields(
        { name: '📢 Publié par', value: `${interaction.member}`, inline: true },
        { name: '👥 Audience',   value: audienceLabel,           inline: true },
      )
      .setTimestamp()
      .setFooter({ text: footerText });

    const content = mentionEveryone ? '@everyone' : undefined;

    // Confirmation discrète à l'utilisateur
    await interaction.reply({
      content: `✅ Annonce **${audienceLabel}** publiée !`,
      ephemeral: true,
    });

    // Envoi dans le bon salon
    const salonCible = interaction.guild.channels.cache.get(salonCibleId);
    if (salonCible) {
      await salonCible.send({ content, embeds: [embed] });
    } else {
      // Fallback : envoie dans le salon actuel si le salon cible est introuvable
      await interaction.channel.send({ content, embeds: [embed] });
      await interaction.followUp({
        content: `⚠️ Salon cible introuvable, annonce publiée ici. Vérifie \`SALON_ANNONCES_PUBLIC\` ou \`SALON_ANNONCES_INTERNE\` dans ton \`.env\`.`,
        ephemeral: true,
      });
    }

    // Log
    const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
    if (logSalon) await logSalon.send({ embeds: [embed] });
  },
};
