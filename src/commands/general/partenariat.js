const {
  SlashCommandBuilder,
  EmbedBuilder,
} = require('discord.js');
const { erreur, succes } = require('../../utils/embeds');
const { estRH } = require('../../utils/permissions');
const { ajouter, getAll, supprimer } = require('../../utils/partenariats');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('partenariat')
    .setDescription('Gestion des partenariats Mécano')

    // ── valider ──────────────────────────────────────────────
    .addSubcommand(sub =>
      sub.setName('valider')
        .setDescription('Enregistrer un partenariat validé (RH)')
        .addStringOption(opt =>
          opt.setName('entreprise')
            .setDescription('Nom de l\'entreprise partenaire')
            .setRequired(true))
        .addStringOption(opt =>
          opt.setName('deal_eux')
            .setDescription('Ce qu\'ils nous offrent')
            .setRequired(true))
        .addStringOption(opt =>
          opt.setName('deal_nous')
            .setDescription('Ce que nous leur offrons')
            .setRequired(true))
        .addStringOption(opt =>
          opt.setName('duree')
            .setDescription('Durée du partenariat (ex: 1 mois, indéfini)')
            .setRequired(true))
        .addStringOption(opt =>
          opt.setName('salon_id')
            .setDescription('ID du salon où publier l\'annonce (laisse vide = salon partenariat par défaut)')
            .setRequired(false)))

    // ── liste ────────────────────────────────────────────────
    .addSubcommand(sub =>
      sub.setName('liste')
        .setDescription('Voir tous les partenariats actifs'))

    // ── supprimer ────────────────────────────────────────────
    .addSubcommand(sub =>
      sub.setName('supprimer')
        .setDescription('Supprimer un partenariat (RH)')
        .addStringOption(opt =>
          opt.setName('id')
            .setDescription('ID du partenariat (visible dans /partenariat liste)')
            .setRequired(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    // ── VALIDER ──────────────────────────────────────────────
    if (sub === 'valider') {
      if (!estRH(interaction.member)) {
        return interaction.reply({ embeds: [erreur('Accès refusé', 'Seuls les RH/Direction peuvent valider un partenariat.')], ephemeral: true });
      }

      const entreprise = interaction.options.getString('entreprise');
      const dealEux    = interaction.options.getString('deal_eux');
      const dealNous   = interaction.options.getString('deal_nous');
      const duree      = interaction.options.getString('duree');
      const salonIdOpt = interaction.options.getString('salon_id');

      const id = ajouter({ entreprise, dealEux, dealNous, duree, validePar: interaction.user.tag });

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.info)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Partenariats` })
        .setTitle(`🤝 Partenariat — ${entreprise}`)
        .addFields(
          { name: '🏢 Entreprise',     value: entreprise,                               inline: true },
          { name: '⏱️ Durée',          value: duree,                                    inline: true },
          { name: '📅 Date',           value: `<t:${Math.floor(Date.now() / 1000)}:D>`, inline: true },
          { name: '🎁 Leur deal',      value: dealEux },
          { name: '🎁 Notre deal',     value: dealNous },
          { name: '✅ Validé par',     value: interaction.user.tag,                     inline: true },
          { name: '🆔 ID partenariat', value: `\`${id}\``,                              inline: true },
        )
        .setTimestamp()
        .setFooter({ text: 'Mécano | Partenariats' });

      const salonCibleId = salonIdOpt || '1512883374014857329';
      const salonCible = interaction.guild.channels.cache.get(salonCibleId);

      if (salonCible) await salonCible.send({ embeds: [embed] });

      await interaction.reply({
        embeds: [succes('Partenariat enregistré', `Partenariat avec **${entreprise}** publié${salonCible ? ` dans ${salonCible}` : ''}.`)],
        ephemeral: true,
      });
    }

    // ── LISTE ────────────────────────────────────────────────
    else if (sub === 'liste') {
      const partenariats = getAll();

      if (partenariats.length === 0) {
        return interaction.reply({
          embeds: [new EmbedBuilder()
            .setColor(config.couleurs.neutre)
            .setTitle('🤝 Partenariats actifs')
            .setDescription('Aucun partenariat actif pour le moment.')],
          ephemeral: true,
        });
      }

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.info)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Partenariats` })
        .setTitle('🤝 Partenariats actifs')
        .setTimestamp()
        .setFooter({ text: 'Mécano | Partenariats' });

      for (const p of partenariats) {
        embed.addFields({
          name: `🏢 ${p.entreprise} — ${p.duree}`,
          value:
            `**Leur deal :** ${p.dealEux}\n` +
            `**Notre deal :** ${p.dealNous}\n` +
            `**Validé le :** <t:${Math.floor(p.createdAt / 1000)}:D> par ${p.validePar}\n` +
            `**ID :** \`${p.id}\``,
        });
      }

      await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    // ── SUPPRIMER ────────────────────────────────────────────
    else if (sub === 'supprimer') {
      if (!estRH(interaction.member)) {
        return interaction.reply({ embeds: [erreur('Accès refusé', 'Seuls les RH/Direction peuvent supprimer un partenariat.')], ephemeral: true });
      }

      const id = parseInt(interaction.options.getString('id'));
      const ok = supprimer(id);

      if (!ok) {
        return interaction.reply({ embeds: [erreur('Introuvable', 'Aucun partenariat avec cet ID.')], ephemeral: true });
      }

      await interaction.reply({
        embeds: [succes('Partenariat supprimé', `Le partenariat \`${id}\` a été désactivé.`)],
        ephemeral: true,
      });
    }
  },
};
