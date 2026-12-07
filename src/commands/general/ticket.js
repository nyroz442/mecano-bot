const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  PermissionsBitField,
} = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estRH } = require('../../utils/permissions');
const config = require('../../config');

let compteur = 1;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Système de tickets Mécano')
    .addSubcommand(sub =>
      sub.setName('ouvrir')
        .setDescription('🎫 Ouvrir un ticket')
        .addStringOption(opt =>
          opt.setName('sujet')
            .setDescription('Sujet de votre demande')
            .setRequired(true)
            .addChoices(
              { name: '💼 Candidature / Recrutement', value: 'recrutement' },
              { name: '🤝 Partenariat',               value: 'partenariat' },
              { name: '⚠️ Signalement / Problème',    value: 'signalement' },
              { name: '💬 Question générale',          value: 'question'   },
            ))
        .addStringOption(opt =>
          opt.setName('description')
            .setDescription('Décrivez brièvement votre demande')
            .setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('fermer')
        .setDescription('🔒 Fermer un ticket')
        .addStringOption(opt =>
          opt.setName('raison')
            .setDescription('Raison de la fermeture')
            .setRequired(false)))
    .addSubcommand(sub =>
      sub.setName('ajouter')
        .setDescription('➕ Ajouter un membre au ticket (RH)')
        .addUserOption(opt =>
          opt.setName('membre').setDescription('Membre à ajouter').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('retirer')
        .setDescription('➖ Retirer un membre du ticket (RH)')
        .addUserOption(opt =>
          opt.setName('membre').setDescription('Membre à retirer').setRequired(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    const sujetsLabels = {
      prestation:  '🔧 Demande de prestation',
      recrutement: '💼 Candidature / Recrutement',
      partenariat: '🤝 Partenariat',
      signalement: '⚠️ Signalement / Problème',
      question:    '💬 Question générale',
      litige:      '💵 Litige / Remboursement',
    };

    if (sub === 'ouvrir') {
      const sujet = interaction.options.getString('sujet');
      const description = interaction.options.getString('description');
      await interaction.deferReply({ ephemeral: true });

      try {
        const salonTicket = await creerSalonTicket(interaction.guild, interaction.member, sujet, sujetsLabels, description);
        await interaction.editReply({
          embeds: [new EmbedBuilder()
            .setColor(config.couleurs.succes)
            .setDescription(`✅ Ton ticket a été créé : ${salonTicket}`)],
        });
      } catch (err) {
        console.error('❌ Erreur création ticket :', err);
        await interaction.editReply({ embeds: [erreur('Erreur', 'Impossible de créer le ticket.')] });
      }
    }

    else if (sub === 'fermer') {
      if (!interaction.channel.name.startsWith('🎫')) {
        return interaction.reply({ embeds: [erreur('Erreur', 'Utilisez cette commande dans un salon de ticket.')], ephemeral: true });
      }
      const raison = interaction.options.getString('raison') || 'Demande résolue';
      await fermerTicket(interaction, raison);
    }

    else if (sub === 'ajouter') {
      if (!estRH(interaction.member)) {
        return interaction.reply({ embeds: [erreur('Accès refusé', 'Seul le RH peut ajouter des membres.')], ephemeral: true });
      }
      const membre = interaction.options.getMember('membre');
      await interaction.channel.permissionOverwrites.create(membre, {
        ViewChannel: true, SendMessages: true, ReadMessageHistory: true,
      });
      await interaction.reply({ embeds: [new EmbedBuilder().setColor(config.couleurs.succes).setDescription(`✅ ${membre} ajouté au ticket.`)] });
    }

    else if (sub === 'retirer') {
      if (!estRH(interaction.member)) {
        return interaction.reply({ embeds: [erreur('Accès refusé', 'Seul le RH peut retirer des membres.')], ephemeral: true });
      }
      const membre = interaction.options.getMember('membre');
      await interaction.channel.permissionOverwrites.delete(membre);
      await interaction.reply({ embeds: [new EmbedBuilder().setColor(config.couleurs.alerte).setDescription(`✅ ${membre} retiré du ticket.`)] });
    }
  },
};

/**
 * Crée le salon ticket avec les bonnes permissions
 */
async function creerSalonTicket(guild, member, sujet, sujetsLabels, description) {
  const categorieId = config.categorieTickets[sujet] || config.categorieTickets.question;
  const categorie = guild.channels.cache.get(categorieId);
  const nomSalon  = `🎫・ticket-${String(compteur).padStart(4, '0')}-${member.user.username.toLowerCase().replace(/\s+/g, '-')}`;
  compteur++;

  const perms = [
    { id: guild.roles.everyone.id, deny: [PermissionsBitField.Flags.ViewChannel] },
    { id: member.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.AttachFiles, PermissionsBitField.Flags.ReadMessageHistory] },
    ...(config.roles.rh       ? [{ id: config.roles.rh,       allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory] }] : []),
    ...(config.roles.direction ? [{ id: config.roles.direction, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory] }] : []),
  ];

  const salonTicket = await guild.channels.create({
    name: nomSalon,
    type: ChannelType.GuildText,
    topic: `Ticket de ${member.user.username} — ${sujetsLabels[sujet]}`,
    parent: categorie?.id,
    permissionOverwrites: perms,
  });

  const embed = new EmbedBuilder()
    .setColor(config.couleurs.info)
    .setAuthor({ name: `${config.emoji.custom} Mécano — Support` })
    .setTitle(`🎫 ${sujetsLabels[sujet]}`)
    .addFields(
      { name: '👤 Ouvert par', value: `${member}`,                                  inline: true },
      { name: '🕒 Ouvert le',  value: `<t:${Math.floor(Date.now() / 1000)}:f>`,     inline: true },
      { name: '📝 Description', value: description },
      { name: '📌 Info', value: 'Un membre de l\'équipe Mécano va vous répondre.\nPour fermer : `/ticket fermer`' },
    )
    .setTimestamp()
    .setFooter({ text: 'Mécano | Support' });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ticket_fermer').setLabel('🔒 Fermer le ticket').setStyle(ButtonStyle.Danger),
  );

  await salonTicket.send({ content: `${member} — <@&${config.roles.rh}>`, embeds: [embed], components: [row] });

  const logSalon = guild.channels.cache.get(config.salons.ticketLogs || config.salons.logs);
  if (logSalon) {
    await logSalon.send({ embeds: [new EmbedBuilder().setColor(config.couleurs.info).setTitle('🎫 Nouveau ticket').addFields({ name: '👤 Auteur', value: `${member}`, inline: true }, { name: '📋 Sujet', value: sujetsLabels[sujet], inline: true }, { name: '📍 Salon', value: `${salonTicket}`, inline: true }).setTimestamp()] });
  }

  return salonTicket;
}

/**
 * Ferme et supprime un ticket
 */
async function fermerTicket(interaction, raison) {
  const embed = new EmbedBuilder()
    .setColor(config.couleurs.erreur)
    .setTitle('🔒 Ticket fermé')
    .addFields(
      { name: '👤 Fermé par', value: `${interaction.member}`, inline: true },
      { name: '📝 Raison',    value: raison,                  inline: true },
    )
    .setTimestamp()
    .setFooter({ text: 'Mécano | Suppression dans 5 secondes' });

  await interaction.reply({ embeds: [embed] });

  const logSalon = interaction.guild.channels.cache.get(config.salons.ticketLogs || config.salons.logs);
  if (logSalon) {
    await logSalon.send({ embeds: [new EmbedBuilder().setColor(config.couleurs.erreur).setTitle('🔒 Ticket fermé').addFields({ name: '📍 Salon', value: interaction.channel.name, inline: true }, { name: '👤 Fermé par', value: `${interaction.member}`, inline: true }, { name: '📝 Raison', value: raison, inline: true }).setTimestamp()] });
  }

  setTimeout(() => interaction.channel.delete().catch(console.error), 5000);
}

module.exports.creerSalonTicket = creerSalonTicket;
module.exports.fermerTicket = fermerTicket;
