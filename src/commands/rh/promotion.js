const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estRH } = require('../../utils/permissions');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('promotion')
    .setDescription('Promouvoir un employé à un grade supérieur')
    .addUserOption(opt =>
      opt.setName('membre').setDescription('L\'employé à promouvoir').setRequired(true))
    .addStringOption(opt =>
      opt.setName('ancien_grade').setDescription('Grade actuel').setRequired(true)
        .addChoices(...config.grades.map(g => ({ name: g.nom, value: g.nom }))))
    .addStringOption(opt =>
      opt.setName('nouveau_grade').setDescription('Nouveau grade').setRequired(true)
        .addChoices(...config.grades.map(g => ({ name: g.nom, value: g.nom }))))
    .addStringOption(opt =>
      opt.setName('raison').setDescription('Raison de la promotion').setRequired(false)),

  async execute(interaction) {
    if (!estRH(interaction.member)) {
      return interaction.reply({ embeds: [erreur('Accès refusé', 'Vous n\'avez pas les permissions RH nécessaires.')], ephemeral: true });
    }

    const membre = interaction.options.getMember('membre');
    const ancienGrade = interaction.options.getString('ancien_grade');
    const nouveauGrade = interaction.options.getString('nouveau_grade');
    const raison = interaction.options.getString('raison') || 'Excellentes performances';

    const ancienSalaire = config.salaires[ancienGrade] || 0;
    const nouveauSalaire = config.salaires[nouveauGrade] || 0;
    const augmentation = nouveauSalaire - ancienSalaire;

    // ── Gestion des rôles Discord ──
    const ancienGradeConfig  = config.grades.find(g => g.nom === ancienGrade);
    const nouveauGradeConfig = config.grades.find(g => g.nom === nouveauGrade);

    const erreurRoles = [];

    // Enlever l'ancien rôle
    if (ancienGradeConfig?.roleId) {
      const role = interaction.guild.roles.cache.get(ancienGradeConfig.roleId);
      if (role) {
        await membre.roles.remove(role).catch(() => {
          erreurRoles.push(`❌ Impossible de retirer le rôle **${ancienGrade}**`);
        });
      }
    }

    // Ajouter le nouveau rôle
    if (nouveauGradeConfig?.roleId) {
      const role = interaction.guild.roles.cache.get(nouveauGradeConfig.roleId);
      if (role) {
        await membre.roles.add(role).catch(() => {
          erreurRoles.push(`❌ Impossible d'ajouter le rôle **${nouveauGrade}**`);
        });
      } else {
        erreurRoles.push(`⚠️ Rôle **${nouveauGrade}** introuvable (vérifiez le .env)`);
      }
    } else {
      erreurRoles.push(`⚠️ Aucun rôle configuré pour **${nouveauGrade}** dans le .env`);
    }

    const embed = new EmbedBuilder()
      .setColor(config.couleurs.info)
      .setAuthor({ name: `${config.emoji.custom} Mécano — RH` })
      .setTitle(`${config.emoji.promo} Promotion`)
      .setThumbnail(membre.user.displayAvatarURL())
      .addFields(
        { name: '👤 Employé', value: `${membre}`, inline: true },
        { name: '⬇️ Ancien grade', value: ancienGrade, inline: true },
        { name: '⬆️ Nouveau grade', value: nouveauGrade, inline: true },
        { name: '💵 Ancien salaire', value: `$${ancienSalaire.toLocaleString()}/h`, inline: true },
        { name: '💰 Nouveau salaire', value: `$${nouveauSalaire.toLocaleString()}/h`, inline: true },
        { name: '📈 Augmentation', value: `+$${augmentation.toLocaleString()}/h`, inline: true },
        { name: '📝 Raison', value: raison },
        { name: '📅 Date', value: `<t:${Math.floor(Date.now() / 1000)}:D>`, inline: true },
        { name: '👮 Validé par', value: `${interaction.member}`, inline: true },
      )
      .setTimestamp()
      .setFooter({ text: 'Mécano | Félicitations !' });

    if (erreurRoles.length > 0) {
      embed.addFields({ name: '⚠️ Avertissements rôles', value: erreurRoles.join('\n') });
    }

    await interaction.reply({ embeds: [embed] });

    // Envoyer dans le salon personnel de l'employé
    try {
      const nomSalon = `📋・${membre.user.username.toLowerCase().replace(/\s+/g, '-')}`;
      const salonEmploye = interaction.guild.channels.cache.find(
        c => c.name === nomSalon
      );
      if (salonEmploye) {
        await salonEmploye.send({
          content: `${membre} 🎉 Félicitations pour ta promotion !`,
          embeds: [embed],
        });
      }
    } catch (err) {
      console.error('⚠️ Impossible d\'envoyer dans le salon employé :', err);
    }

    try {
      const logSalon = config.salons.logs
        ? interaction.guild.channels.cache.get(config.salons.logs)
        : null;
      if (logSalon) await logSalon.send({ embeds: [embed] });
    } catch (logErr) {
      console.error('⚠️ Impossible d\'envoyer le log promotion :', logErr);
    }
  },
};
