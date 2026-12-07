const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estRH } = require('../../utils/permissions');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('licencier')
    .setDescription('Licencier un employé de l\'entreprise Mécano')
    .addUserOption(opt =>
      opt.setName('membre').setDescription('L\'employé à licencier').setRequired(true))
    .addStringOption(opt =>
      opt.setName('raison').setDescription('Motif du licenciement').setRequired(true))
    .addStringOption(opt =>
      opt.setName('type')
        .setDescription('Type de licenciement')
        .setRequired(true)
        .addChoices(
          { name: 'Licenciement économique', value: 'economique' },
          { name: 'Faute simple', value: 'faute_simple' },
          { name: 'Faute grave', value: 'faute_grave' },
          { name: 'Démission acceptée', value: 'demission' },
          { name: 'Période d\'essai non concluante', value: 'essai' },
        )),

  async execute(interaction) {
    if (!estRH(interaction.member)) {
      return interaction.reply({ embeds: [erreur('Accès refusé', 'Vous n\'avez pas les permissions RH nécessaires.')], ephemeral: true });
    }

    const membre = interaction.options.getMember('membre');
    const raison = interaction.options.getString('raison');
    const type = interaction.options.getString('type');

    const typesLabels = {
      economique: 'Licenciement économique',
      faute_simple: 'Faute simple',
      faute_grave: 'Faute grave',
      demission: 'Démission acceptée',
      essai: 'Période d\'essai non concluante',
    };

    const embed = new EmbedBuilder()
      .setColor(config.couleurs.erreur)
      .setAuthor({ name: `${config.emoji.custom} Mécano — RH` })
      .setTitle(`${config.emoji.erreur} Licenciement`)
      .setThumbnail(membre.user.displayAvatarURL())
      .addFields(
        { name: '👤 Employé', value: `${membre}`, inline: true },
        { name: '📋 Type', value: typesLabels[type], inline: true },
        { name: '📅 Date', value: `<t:${Math.floor(Date.now() / 1000)}:D>`, inline: true },
        { name: '📝 Motif', value: raison },
        { name: '👮 RH responsable', value: `${interaction.member}`, inline: true },
      )
      .setTimestamp()
      .setFooter({ text: 'Mécano | Ressources Humaines' });

    await interaction.reply({ embeds: [embed] });

    // ── Gestion des rôles ──
    try {
      // Enlever tous les rôles de grade
      for (const grade of config.grades) {
        if (grade.roleId && membre.roles.cache.has(grade.roleId)) {
          const role = interaction.guild.roles.cache.get(grade.roleId);
          if (role) await membre.roles.remove(role).catch(() => {});
        }
      }

      // Enlever rôles section (mécanicien / dépanneur / employé / entreprise)
      for (const roleId of [config.roles.mecanicien, config.roles.depanneur, config.roles.employe, config.roles.entreprise]) {
        if (roleId && membre.roles.cache.has(roleId)) {
          const role = interaction.guild.roles.cache.get(roleId);
          if (role) await membre.roles.remove(role).catch(() => {});
        }
      }

      // Ajouter rôle Mise à pied
      if (config.roles.miseAPied) {
        const roleMiseAPied = interaction.guild.roles.cache.get(config.roles.miseAPied);
        if (roleMiseAPied) await membre.roles.add(roleMiseAPied).catch(() => {});
      }

      // Ajouter rôle Citoyen
      if (config.roles.citoyen) {
        const roleCitoyen = interaction.guild.roles.cache.get(config.roles.citoyen);
        if (roleCitoyen) await membre.roles.add(roleCitoyen).catch(() => {});
      }
    } catch (err) {
      console.error('⚠️ Erreur gestion rôles licenciement :', err);
    }

    // ── Envoyer dans le salon personnel de l'employé ──
    try {
      const nomSalon = `📋・${membre.user.username.toLowerCase().replace(/\s+/g, '-')}`;
      const salonEmploye = interaction.guild.channels.cache.find(c => c.name === nomSalon);
      if (salonEmploye) {
        await salonEmploye.send({
          content: `${membre}`,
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
      console.error('⚠️ Impossible d\'envoyer le log licenciement :', logErr);
    }
  },
};
