const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estEmploye, estRH } = require('../../utils/permissions');
const { ajouterCustom, getCustoms, getTousSemaine, resetCustoms, semaineCourante } = require('../../utils/customs');
const config = require('../../config');

// Sessions actives (doit être en service pour soumettre une custom)
// On importe la map depuis service.js — mais pour éviter la dépendance circulaire
// on laisse la vérification optionnelle (avertissement si pas en service)

module.exports = {
  data: new SlashCommandBuilder()
    .setName('custom')
    .setDescription('Système de suivi des customs Mécano')
    .addSubcommand(sub =>
      sub.setName('ajouter')
        .setDescription('📸 Soumettre une custom réalisée (avec screenshot)')
        .addAttachmentOption(opt =>
          opt.setName('screenshot').setDescription('Screenshot de la custom sur GTA RP').setRequired(true))
        .addStringOption(opt =>
          opt.setName('type')
            .setDescription('Type de prestation')
            .setRequired(true)
            .addChoices(
              { name: '🔧 Réparation', value: 'Réparation' },
              { name: '🎨 Custom complète', value: 'Custom complète' },
              { name: '🔩 Amélioration', value: 'Amélioration' },
              { name: '🚗 Dépannage', value: 'Dépannage' },
              { name: '🔍 Diagnostic', value: 'Diagnostic' },
              { name: '🛞 Pneus / Jantes', value: 'Pneus / Jantes' },
              { name: '🎭 Wrap / Peinture', value: 'Wrap / Peinture' },
              { name: '⚙️ Mécanique lourde', value: 'Mécanique lourde' },
            ))
        .addIntegerOption(opt =>
          opt.setName('montant').setDescription('Montant encaissé en $ (optionnel)').setRequired(false).setMinValue(0))
        .addStringOption(opt =>
          opt.setName('commentaire').setDescription('Commentaire sur la prestation').setRequired(false)))

    .addSubcommand(sub =>
      sub.setName('mes-stats')
        .setDescription('📊 Voir mes customs de la semaine'))

    .addSubcommand(sub =>
      sub.setName('stats')
        .setDescription('📊 Voir les customs d\'un employé (RH)')
        .addUserOption(opt =>
          opt.setName('membre').setDescription('L\'employé à consulter').setRequired(true)))

    .addSubcommand(sub =>
      sub.setName('classement')
        .setDescription('🏆 Classement des customs de la semaine'))

    .addSubcommand(sub =>
      sub.setName('reset')
        .setDescription('🔄 Remettre à zéro les customs d\'un employé (RH)')
        .addUserOption(opt =>
          opt.setName('membre').setDescription('L\'employé').setRequired(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    // ──────────────────────────────────────────────
    // 📸 AJOUTER UNE CUSTOM
    // ──────────────────────────────────────────────
    if (sub === 'ajouter') {
      if (!estEmploye(interaction.member)) {
        return interaction.reply({
          embeds: [erreur('Accès refusé', 'Vous devez être employé Mécano pour soumettre une custom.')],
          ephemeral: true,
        });
      }

      const screenshot = interaction.options.getAttachment('screenshot');
      const type = interaction.options.getString('type');
      const montant = interaction.options.getInteger('montant') || 0;
      const commentaire = interaction.options.getString('commentaire') || 'Aucun commentaire';

      // Vérification que la pièce jointe est bien une image
      if (!screenshot.contentType?.startsWith('image/')) {
        return interaction.reply({
          embeds: [erreur('Fichier invalide', 'Veuillez envoyer une image (PNG, JPG…) comme screenshot.')],
          ephemeral: true,
        });
      }

      // Récupère le grade depuis les données de service si dispo
      const grade = interaction.member.roles.cache
        .map(r => r.name)
        .find(n => config.grades.some(g => g.nom === n)) || 'Non défini';

      const total = ajouterCustom(
        interaction.user.id,
        interaction.user.username,
        grade,
        type,
        montant,
        screenshot.url,
      );

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.succes)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Customs` })
        .setTitle(`🔧 Custom enregistrée — #${total} cette semaine`)
        .setImage(screenshot.url)
        .addFields(
          { name: '👤 Employé',       value: `${interaction.member}`,                  inline: true },
          { name: '🏅 Grade',          value: grade,                                    inline: true },
          { name: '🔧 Type',           value: type,                                     inline: true },
          { name: '💵 Montant',        value: montant > 0 ? `$${montant.toLocaleString()}` : 'Non renseigné', inline: true },
          { name: '📊 Total semaine',  value: `**${total} custom(s)**`,                 inline: true },
          { name: '🕒 Heure',          value: `<t:${Math.floor(Date.now() / 1000)}:t>`, inline: true },
          { name: '💬 Commentaire',    value: commentaire },
        )
        .setTimestamp()
        .setFooter({ text: `Mécano | Semaine ${semaineCourante()}` });

      await interaction.reply({ embeds: [embed] });

      // Log dans le salon logs
      try {
        const logSalon = config.salons.logs
          ? interaction.guild.channels.cache.get(config.salons.logs)
          : null;
        if (logSalon) await logSalon.send({ embeds: [embed] });
      } catch (logErr) {
        console.error('⚠️ Impossible d\'envoyer le log custom :', logErr);
      }
    }

    // ──────────────────────────────────────────────
    // 📊 MES STATS
    // ──────────────────────────────────────────────
    else if (sub === 'mes-stats') {
      const data = getCustoms(interaction.user.id);

      if (!data || data.customs.length === 0) {
        return interaction.reply({
          embeds: [new EmbedBuilder()
            .setColor(config.couleurs.neutre)
            .setTitle('📊 Mes customs cette semaine')
            .setDescription('Vous n\'avez encore enregistré aucune custom cette semaine.')
            .setFooter({ text: `Semaine ${semaineCourante()}` })],
          ephemeral: true,
        });
      }

      const totalMontant = data.customs.reduce((acc, c) => acc + c.montant, 0);
      const typesCount = {};
      data.customs.forEach(c => {
        typesCount[c.type] = (typesCount[c.type] || 0) + 1;
      });

      const detailTypes = Object.entries(typesCount)
        .map(([type, count]) => `• **${type}** × ${count}`)
        .join('\n');

      const derniereCustom = data.customs[data.customs.length - 1];

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.info)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Customs` })
        .setTitle(`📊 Mes customs — Semaine en cours`)
        .setThumbnail(interaction.user.displayAvatarURL())
        .addFields(
          { name: '👤 Employé',          value: `${interaction.member}`,                   inline: true },
          { name: '📊 Total customs',     value: `**${data.customs.length}**`,               inline: true },
          { name: '💵 Montant total',     value: `$${totalMontant.toLocaleString()}`,         inline: true },
          { name: '🔧 Détail par type',   value: detailTypes },
          { name: '🕒 Dernière custom',   value: `<t:${Math.floor(derniereCustom.timestamp / 1000)}:R>`, inline: true },
        )
        .setThumbnail(derniereCustom.imageUrl)
        .setTimestamp()
        .setFooter({ text: `Mécano | Semaine ${semaineCourante()}` });

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    // ──────────────────────────────────────────────
    // 📊 STATS D'UN MEMBRE (RH)
    // ──────────────────────────────────────────────
    else if (sub === 'stats') {
      if (!estRH(interaction.member)) {
        return interaction.reply({
          embeds: [erreur('Accès refusé', 'Seul le RH peut consulter les stats des autres.')],
          ephemeral: true,
        });
      }

      const membre = interaction.options.getMember('membre');
      const data = getCustoms(membre.id);

      if (!data || data.customs.length === 0) {
        return interaction.reply({
          embeds: [new EmbedBuilder()
            .setColor(config.couleurs.neutre)
            .setTitle(`📊 Customs de ${membre.displayName}`)
            .setDescription('Aucune custom enregistrée cette semaine.')
            .setFooter({ text: `Semaine ${semaineCourante()}` })],
        });
      }

      const totalMontant = data.customs.reduce((acc, c) => acc + c.montant, 0);
      const typesCount = {};
      data.customs.forEach(c => {
        typesCount[c.type] = (typesCount[c.type] || 0) + 1;
      });

      const detailTypes = Object.entries(typesCount)
        .map(([type, count]) => `• **${type}** × ${count}`)
        .join('\n');

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.info)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Customs` })
        .setTitle(`📊 Customs de ${membre.displayName}`)
        .setThumbnail(membre.user.displayAvatarURL())
        .addFields(
          { name: '👤 Employé',        value: `${membre}`,                     inline: true },
          { name: '🏅 Grade',           value: data.grade,                      inline: true },
          { name: '📊 Total customs',   value: `**${data.customs.length}**`,    inline: true },
          { name: '💵 Montant total',   value: `$${totalMontant.toLocaleString()}`, inline: true },
          { name: '🔧 Détail par type', value: detailTypes },
        )
        .setTimestamp()
        .setFooter({ text: `Mécano | Semaine ${semaineCourante()}` });

      return interaction.reply({ embeds: [embed] });
    }

    // ──────────────────────────────────────────────
    // 🏆 CLASSEMENT
    // ──────────────────────────────────────────────
    else if (sub === 'classement') {
      const tous = getTousSemaine();
      const entries = Object.entries(tous);

      if (entries.length === 0) {
        return interaction.reply({
          embeds: [new EmbedBuilder()
            .setColor(config.couleurs.neutre)
            .setTitle('🏆 Classement customs')
            .setDescription('Aucune custom enregistrée cette semaine.')
            .setFooter({ text: `Semaine ${semaineCourante()}` })],
        });
      }

      // Tri par nombre de customs décroissant
      const classe = entries
        .sort((a, b) => b[1].customs.length - a[1].customs.length)
        .slice(0, 10);

      const medailles = ['🥇', '🥈', '🥉'];
      const lignes = classe.map(([userId, data], i) => {
        const medaille = medailles[i] || `**${i + 1}.**`;
        const montantTotal = data.customs.reduce((acc, c) => acc + c.montant, 0);
        return `${medaille} <@${userId}> — **${data.customs.length}** custom(s) | $${montantTotal.toLocaleString()}`;
      });

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.alerte)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Customs` })
        .setTitle('🏆 Classement des customs — Semaine en cours')
        .setDescription(lignes.join('\n'))
        .setTimestamp()
        .setFooter({ text: `Mécano | Semaine ${semaineCourante()} — Top ${classe.length}` });

      return interaction.reply({ embeds: [embed] });
    }

    // ──────────────────────────────────────────────
    // 🔄 RESET (RH)
    // ──────────────────────────────────────────────
    else if (sub === 'reset') {
      if (!estRH(interaction.member)) {
        return interaction.reply({
          embeds: [erreur('Accès refusé', 'Seul le RH peut remettre à zéro les customs.')],
          ephemeral: true,
        });
      }

      const membre = interaction.options.getMember('membre');
      const ok = resetCustoms(membre.id);

      const embed = new EmbedBuilder()
        .setColor(ok ? config.couleurs.succes : config.couleurs.neutre)
        .setTitle(ok ? '🔄 Customs remises à zéro' : 'ℹ️ Aucune donnée trouvée')
        .setDescription(ok
          ? `Les customs de ${membre} ont été remises à zéro pour cette semaine.`
          : `${membre} n'a aucune custom enregistrée cette semaine.`)
        .setTimestamp()
        .setFooter({ text: 'Mécano' });

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }
  },
};
