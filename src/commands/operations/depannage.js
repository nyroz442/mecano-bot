const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estEmploye, estRH } = require('../../utils/permissions');
const { ajouterDepannage, getDepannages, getTousSemaine, resetDepannages, semaineCourante } = require('../../utils/depannages');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('depannage')
    .setDescription('Système de suivi des dépannages Mécano')

    .addSubcommand(sub =>
      sub.setName('ajouter')
        .setDescription('📸 Soumettre un dépannage réalisé (avec screenshot)')
        .addAttachmentOption(opt =>
          opt.setName('screenshot').setDescription('Screenshot du dépannage sur GTA RP').setRequired(true))
        .addStringOption(opt =>
          opt.setName('type')
            .setDescription('Type d\'intervention')
            .setRequired(true)
            .addChoices(
              { name: '🚗 Dépannage route',      value: 'Dépannage route'      },
              { name: '🔧 Réparation sur place',  value: 'Réparation sur place' },
              { name: '🚛 Remorquage',            value: 'Remorquage'           },
              { name: '🔋 Batterie / Panne élec', value: 'Batterie / Panne élec'},
              { name: '🛞 Crevaison',             value: 'Crevaison'            },
              { name: '⛽ Panne carburant',       value: 'Panne carburant'      },
              { name: '🔩 Panne mécanique',       value: 'Panne mécanique'      },
              { name: '🚨 Assistance urgence',    value: 'Assistance urgence'   },
            ))
        .addIntegerOption(opt =>
          opt.setName('montant').setDescription('Montant encaissé en $ (optionnel)').setRequired(false).setMinValue(0))
        .addStringOption(opt =>
          opt.setName('commentaire').setDescription('Commentaire sur l\'intervention').setRequired(false)))

    .addSubcommand(sub =>
      sub.setName('mes-stats')
        .setDescription('📊 Voir mes dépannages de la semaine'))

    .addSubcommand(sub =>
      sub.setName('stats')
        .setDescription('📊 Voir les dépannages d\'un employé (RH)')
        .addUserOption(opt =>
          opt.setName('membre').setDescription('L\'employé à consulter').setRequired(true)))

    .addSubcommand(sub =>
      sub.setName('classement')
        .setDescription('🏆 Classement des dépannages de la semaine'))

    .addSubcommand(sub =>
      sub.setName('reset')
        .setDescription('🔄 Remettre à zéro les dépannages d\'un employé (RH)')
        .addUserOption(opt =>
          opt.setName('membre').setDescription('L\'employé').setRequired(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    // ──────────────────────────────────────────────
    // 📸 AJOUTER UN DÉPANNAGE
    // ──────────────────────────────────────────────
    if (sub === 'ajouter') {
      if (!estEmploye(interaction.member)) {
        return interaction.reply({
          embeds: [erreur('Accès refusé', 'Vous devez être employé Mécano pour soumettre un dépannage.')],
          ephemeral: true,
        });
      }

      const screenshot  = interaction.options.getAttachment('screenshot');
      const type        = interaction.options.getString('type');
      const montant     = interaction.options.getInteger('montant') || 0;
      const commentaire = interaction.options.getString('commentaire') || 'Aucun commentaire';

      if (!screenshot.contentType?.startsWith('image/')) {
        return interaction.reply({
          embeds: [erreur('Fichier invalide', 'Veuillez envoyer une image (PNG, JPG…) comme screenshot.')],
          ephemeral: true,
        });
      }

      const grade = interaction.member.roles.cache
        .map(r => r.name)
        .find(n => config.grades.some(g => g.nom === n)) || 'Non défini';

      const total = ajouterDepannage(
        interaction.user.id,
        interaction.user.username,
        grade,
        type,
        montant,
        screenshot.url,
      );

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.succes)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Dépannages` })
        .setTitle(`🚗 Dépannage enregistré — #${total} cette semaine`)
        .setImage(screenshot.url)
        .addFields(
          { name: '👤 Employé',      value: `${interaction.member}`,                                inline: true },
          { name: '🏅 Grade',         value: grade,                                                  inline: true },
          { name: '🚗 Type',          value: type,                                                   inline: true },
          { name: '💵 Montant',       value: montant > 0 ? `$${montant.toLocaleString()}` : 'Non renseigné', inline: true },
          { name: '📊 Total semaine', value: `**${total} dépannage(s)**`,                            inline: true },
          { name: '🕒 Heure',         value: `<t:${Math.floor(Date.now() / 1000)}:t>`,               inline: true },
          { name: '💬 Commentaire',   value: commentaire },
        )
        .setTimestamp()
        .setFooter({ text: `Mécano | Semaine ${semaineCourante()}` });

      await interaction.reply({ embeds: [embed] });

      try {
        const logSalon = config.salons.logs
          ? interaction.guild.channels.cache.get(config.salons.logs)
          : null;
        if (logSalon) await logSalon.send({ embeds: [embed] });
      } catch (logErr) {
        console.error('⚠️ Impossible d\'envoyer le log dépannage :', logErr);
      }
    }

    // ──────────────────────────────────────────────
    // 📊 MES STATS
    // ──────────────────────────────────────────────
    else if (sub === 'mes-stats') {
      const data = getDepannages(interaction.user.id);

      if (!data || data.depannages.length === 0) {
        return interaction.reply({
          embeds: [new EmbedBuilder()
            .setColor(config.couleurs.neutre)
            .setTitle('📊 Mes dépannages cette semaine')
            .setDescription('Vous n\'avez encore enregistré aucun dépannage cette semaine.')
            .setFooter({ text: `Semaine ${semaineCourante()}` })],
          ephemeral: true,
        });
      }

      const totalMontant = data.depannages.reduce((acc, d) => acc + d.montant, 0);
      const typesCount = {};
      data.depannages.forEach(d => {
        typesCount[d.type] = (typesCount[d.type] || 0) + 1;
      });

      const detailTypes = Object.entries(typesCount)
        .map(([type, count]) => `• **${type}** × ${count}`)
        .join('\n');

      const dernierDep = data.depannages[data.depannages.length - 1];

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.info)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Dépannages` })
        .setTitle('📊 Mes dépannages — Semaine en cours')
        .setThumbnail(interaction.user.displayAvatarURL())
        .addFields(
          { name: '👤 Employé',           value: `${interaction.member}`,                                   inline: true },
          { name: '📊 Total dépannages',  value: `**${data.depannages.length}**`,                           inline: true },
          { name: '💵 Montant total',      value: `$${totalMontant.toLocaleString()}`,                      inline: true },
          { name: '🚗 Détail par type',    value: detailTypes },
          { name: '🕒 Dernier dépannage',  value: `<t:${Math.floor(dernierDep.timestamp / 1000)}:R>`,       inline: true },
        )
        .setImage(dernierDep.imageUrl)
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
      const data   = getDepannages(membre.id);

      if (!data || data.depannages.length === 0) {
        return interaction.reply({
          embeds: [new EmbedBuilder()
            .setColor(config.couleurs.neutre)
            .setTitle(`📊 Dépannages de ${membre.displayName}`)
            .setDescription('Aucun dépannage enregistré cette semaine.')
            .setFooter({ text: `Semaine ${semaineCourante()}` })],
        });
      }

      const totalMontant = data.depannages.reduce((acc, d) => acc + d.montant, 0);
      const typesCount = {};
      data.depannages.forEach(d => {
        typesCount[d.type] = (typesCount[d.type] || 0) + 1;
      });

      const detailTypes = Object.entries(typesCount)
        .map(([type, count]) => `• **${type}** × ${count}`)
        .join('\n');

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.info)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Dépannages` })
        .setTitle(`📊 Dépannages de ${membre.displayName}`)
        .setThumbnail(membre.user.displayAvatarURL())
        .addFields(
          { name: '👤 Employé',          value: `${membre}`,                          inline: true },
          { name: '🏅 Grade',             value: data.grade,                           inline: true },
          { name: '📊 Total dépannages', value: `**${data.depannages.length}**`,       inline: true },
          { name: '💵 Montant total',     value: `$${totalMontant.toLocaleString()}`,  inline: true },
          { name: '🚗 Détail par type',   value: detailTypes },
        )
        .setTimestamp()
        .setFooter({ text: `Mécano | Semaine ${semaineCourante()}` });

      return interaction.reply({ embeds: [embed] });
    }

    // ──────────────────────────────────────────────
    // 🏆 CLASSEMENT
    // ──────────────────────────────────────────────
    else if (sub === 'classement') {
      const tous    = getTousSemaine();
      const entries = Object.entries(tous);

      if (entries.length === 0) {
        return interaction.reply({
          embeds: [new EmbedBuilder()
            .setColor(config.couleurs.neutre)
            .setTitle('🏆 Classement dépannages')
            .setDescription('Aucun dépannage enregistré cette semaine.')
            .setFooter({ text: `Semaine ${semaineCourante()}` })],
        });
      }

      const classe = entries
        .sort((a, b) => b[1].depannages.length - a[1].depannages.length)
        .slice(0, 10);

      const medailles = ['🥇', '🥈', '🥉'];
      const lignes = classe.map(([userId, data], i) => {
        const medaille     = medailles[i] || `**${i + 1}.**`;
        const montantTotal = data.depannages.reduce((acc, d) => acc + d.montant, 0);
        return `${medaille} <@${userId}> — **${data.depannages.length}** dépannage(s) | $${montantTotal.toLocaleString()}`;
      });

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.alerte)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Dépannages` })
        .setTitle('🏆 Classement des dépannages — Semaine en cours')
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
          embeds: [erreur('Accès refusé', 'Seul le RH peut remettre à zéro les dépannages.')],
          ephemeral: true,
        });
      }

      const membre = interaction.options.getMember('membre');
      const ok     = resetDepannages(membre.id);

      const embed = new EmbedBuilder()
        .setColor(ok ? config.couleurs.succes : config.couleurs.neutre)
        .setTitle(ok ? '🔄 Dépannages remis à zéro' : 'ℹ️ Aucune donnée trouvée')
        .setDescription(ok
          ? `Les dépannages de ${membre} ont été remis à zéro pour cette semaine.`
          : `${membre} n'a aucun dépannage enregistré cette semaine.`)
        .setTimestamp()
        .setFooter({ text: 'Mécano' });

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }
  },
};
