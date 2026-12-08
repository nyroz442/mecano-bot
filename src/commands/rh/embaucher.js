const { SlashCommandBuilder, EmbedBuilder, PermissionsBitField, ChannelType } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estRH } = require('../../utils/permissions');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('embaucher')
    .setDescription('Embaucher un nouveau membre dans l\'entreprise M�cano')
    .addUserOption(opt =>
      opt.setName('membre').setDescription('Le membre à embaucher').setRequired(true))
    .addStringOption(opt =>
      opt.setName('section')
        .setDescription('Section de l\'employé')
        .setRequired(true)
        .addChoices(
          { name: '🔧 Mécanicien', value: 'mecanicien' },
          { name: '🚗 Dépanneur',  value: 'depanneur'  },
        ))
    .addStringOption(opt =>
      opt.setName('grade')
        .setDescription('Grade initial')
        .setRequired(true)
        .addChoices(
          { name: 'STAGIAIRE',          value: 'STAGIAIRE'          },
          { name: 'Apprenti Dépanneur', value: 'Apprenti Dépanneur' },
          { name: 'Dépanneur',          value: 'Dépanneur'          },
          { name: 'Mécanicien',         value: 'Mécanicien'         },
          { name: 'Mécanicien Confirmé',value: 'Mécanicien Confirmé'},
        ))
    .addStringOption(opt =>
      opt.setName('poste')
        .setDescription('Poste occupé')
        .setRequired(false)
        .addChoices(
          { name: '🔧 Mécanicien', value: 'Mécanicien' },
          { name: '🚗 Dépanneur',  value: 'Dépanneur'  },
        )),

  async execute(interaction) {
    if (!estRH(interaction.member)) {
      return interaction.reply({
        embeds: [erreur('Accès refusé', 'Vous n\'avez pas les permissions RH nécessaires.')],
        ephemeral: true,
      });
    }

    await interaction.deferReply(); // peut prendre du temps (création salon)

    const membre   = interaction.options.getMember('membre');
    const section  = interaction.options.getString('section');
    const grade    = interaction.options.getString('grade');
    const poste    = interaction.options.getString('poste') || (section === 'mecanicien' ? 'Mécanicien' : 'Dépanneur');
    const salaire  = config.salaires[grade] || 0;

    const sectionLabel = section === 'mecanicien' ? '🔧 Mécanicien' : '🚗 Dépanneur';
    const roleIdSection = section === 'mecanicien' ? config.roles.mecanicien : config.roles.depanneur;

    const erreurs = [];

    // ── 1. Donner le rôle M�cano (employé général)
    try {
      if (config.roles.entreprise) {
        const roleEntreprise = interaction.guild.roles.cache.get(config.roles.entreprise);
        if (roleEntreprise) await membre.roles.add(roleEntreprise);
        else erreurs.push('Rôle M�cano introuvable');
      }
    } catch { erreurs.push('Impossible d\'attribuer le rôle M�cano'); }

    // ── 1b. Donner le rôle Hors Service
    try {
      const roleHorsService = interaction.guild.roles.cache.get(config.roles.horsService);
      if (roleHorsService) await membre.roles.add(roleHorsService);
    } catch { erreurs.push('Impossible d\'attribuer le rôle Hors Service'); }

    // ── 2. Donner le rôle de section (Mécanicien ou Dépanneur)
    try {
      if (roleIdSection) {
        const roleSection = interaction.guild.roles.cache.get(roleIdSection);
        if (roleSection) await membre.roles.add(roleSection);
        else erreurs.push(`Rôle ${sectionLabel} introuvable`);
      }
    } catch { erreurs.push(`Impossible d\'attribuer le rôle ${sectionLabel}`); }

    // ── 3. Retirer le rôle Citoyen si présent
    try {
      if (config.roles.citoyen) {
        const roleCitoyen = interaction.guild.roles.cache.get(config.roles.citoyen);
        if (roleCitoyen && membre.roles.cache.has(config.roles.citoyen)) {
          await membre.roles.remove(roleCitoyen);
        }
      }
    } catch { erreurs.push('Impossible de retirer le rôle Citoyen'); }

    // ── 4. Créer le salon personnel de l'employé
    let salonCree = null;
    try {
      const categorie = interaction.guild.channels.cache.get(config.categorieEmployes);
      const nomSalon  = `📋・${membre.user.username.toLowerCase().replace(/\s+/g, '-')}`;

      const salonOptions = {
        name: nomSalon,
        type: ChannelType.GuildText,
        topic: `Salon personnel de ${membre.user.username} — M�cano Corp.`,
        permissionOverwrites: [
          // @everyone ne voit pas le salon
          {
            id: interaction.guild.roles.everyone.id,
            deny: [PermissionsBitField.Flags.ViewChannel],
          },
          // L'employé peut voir et écrire
          {
            id: membre.id,
            allow: [
              PermissionsBitField.Flags.ViewChannel,
              PermissionsBitField.Flags.SendMessages,
              PermissionsBitField.Flags.AttachFiles,
            ],
          },
          // Le RH peut voir et écrire
          ...(config.roles.rh ? [{
            id: config.roles.rh,
            allow: [
              PermissionsBitField.Flags.ViewChannel,
              PermissionsBitField.Flags.SendMessages,
            ],
          }] : []),
          // La direction peut voir et écrire
          ...(config.roles.direction ? [{
            id: config.roles.direction,
            allow: [
              PermissionsBitField.Flags.ViewChannel,
              PermissionsBitField.Flags.SendMessages,
            ],
          }] : []),
          // Rôles haut gradés avec accès aux tickets employés
          ...(config.accesSalonsEmployes || [])
            .filter(roleId => interaction.guild.roles.cache.has(roleId))
            .map(roleId => ({
            id: roleId,
            allow: [
              PermissionsBitField.Flags.ViewChannel,
              PermissionsBitField.Flags.SendMessages,
            ],
          })),
        ],
      };

      if (categorie) salonOptions.parent = categorie.id;

      // Ticket employé → catégorie dédiée si définie, sinon catégorie employés
      const categorieTicket = interaction.guild.channels.cache.get(config.categorieEmployesTickets) || categorie;
      if (categorieTicket) salonOptions.parent = categorieTicket.id;

      salonCree = await interaction.guild.channels.create(salonOptions);

      // Message de bienvenue dans le salon de l'employé
      const cmdSuivi = section === 'mecanicien'
        ? '`/custom ajouter`'
        : '`/depannage ajouter`';
      await salonCree.send({
        content: `Bienvenue ${membre} dans l'équipe **M�cano** ! 🎉\nCe salon est ton espace personnel. Tu peux y soumettre tes ${section === 'mecanicien' ? 'customs' : 'dépannages'} avec ${cmdSuivi} et suivre ton activité.`,
      });

    } catch (err) {
      console.error('❌ Erreur création salon :', err);
      erreurs.push('Impossible de créer le salon personnel');
    }

    // ── 5. Embed de confirmation
    const embed = new EmbedBuilder()
      .setColor(config.couleurs.succes)
      .setAuthor({ name: `${config.emoji.custom} M�cano — RH` })
      .setTitle(`${config.emoji.employe} Nouvelle Embauche`)
      .setThumbnail(membre.user.displayAvatarURL())
      .addFields(
        { name: '👤 Employé',          value: `${membre}`,                                            inline: true },
        { name: '🏷️ Section',          value: sectionLabel,                                           inline: true },
        { name: '🏅 Grade',             value: grade,                                                  inline: true },
        { name: '💼 Poste',             value: poste,                                                  inline: true },
        { name: '💵 Salaire',           value: `$${salaire.toLocaleString()}/h`,                       inline: true },
        { name: '📅 Date d\'embauche',  value: `<t:${Math.floor(Date.now() / 1000)}:D>`,               inline: true },
        { name: '📋 Salon créé',        value: salonCree ? `${salonCree}` : '❌ Échec création salon', inline: true },
        { name: '👮 RH responsable',    value: `${interaction.member}`,                               inline: true },
        ...(erreurs.length > 0 ? [{ name: '⚠️ Avertissements', value: erreurs.join('\n') }] : []),
      )
      .setTimestamp()
      .setFooter({ text: 'M�cano Corp. | Bienvenue dans l\'équipe !' });

    await interaction.editReply({ embeds: [embed] });

    // Log
    const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
    if (logSalon) await logSalon.send({ embeds: [embed] });
  },
};
