const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estRH } = require('../../utils/permissions');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('fiche')
    .setDescription('Consulter la fiche employé d\'un membre Mécano')
    .addUserOption(opt =>
      opt.setName('membre').setDescription('Le membre à consulter (vous par défaut)').setRequired(false))
    .addStringOption(opt =>
      opt.setName('grade').setDescription('Grade de l\'employé').setRequired(false)
        .addChoices(...config.grades.map(g => ({ name: g.nom, value: g.nom }))))
    .addStringOption(opt =>
      opt.setName('poste').setDescription('Poste occupé').setRequired(false))
    .addStringOption(opt =>
      opt.setName('date_embauche').setDescription('Date d\'embauche (ex: 01/01/2025)').setRequired(false)),

  async execute(interaction) {
    const cible = interaction.options.getMember('membre') || interaction.member;

    // Seul le RH peut consulter la fiche d'un autre membre
    if (cible.id !== interaction.member.id && !estRH(interaction.member)) {
      return interaction.reply({ embeds: [erreur('Accès refusé', 'Vous pouvez uniquement consulter votre propre fiche.')], ephemeral: true });
    }

    const grade = interaction.options.getString('grade') || 'Non défini';
    const poste = interaction.options.getString('poste') || 'Non défini';
    const dateEmbauche = interaction.options.getString('date_embauche') || 'Non renseignée';
    const salaire = config.salaires[grade] ? `$${config.salaires[grade].toLocaleString()}/h` : 'Non défini';

    const embed = new EmbedBuilder()
      .setColor(config.couleurs.principal)
      .setAuthor({ name: `${config.emoji.custom} Mécano — Fiche Employé` })
      .setTitle(`${config.emoji.employe} Fiche de ${cible.displayName}`)
      .setThumbnail(cible.user.displayAvatarURL())
      .addFields(
        { name: '👤 Nom', value: `${cible}`, inline: true },
        { name: '🏅 Grade', value: grade, inline: true },
        { name: '💼 Poste', value: poste, inline: true },
        { name: '💵 Salaire', value: salaire, inline: true },
        { name: '📅 Date d\'embauche', value: dateEmbauche, inline: true },
        { name: '🔖 ID Discord', value: `\`${cible.id}\``, inline: true },
      )
      .setTimestamp()
      .setFooter({ text: 'Mécano | Ressources Humaines' });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
