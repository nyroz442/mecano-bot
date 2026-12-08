const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estEmploye, estRH } = require('../../utils/permissions');
const { ajouterTemps, formatDuree } = require('../../utils/heures');
const config = require('../../config');

// Stockage en mémoire des sessions actives
// Structure : Map<userId, { debutAt, pauseAt, totalPause, enPause, grade, poste }>
const sessions = new Map();

module.exports = {
  sessions,
  data: new SlashCommandBuilder()
    .setName('service')
    .setDescription('Gérer votre service chez M�cano')
    .addSubcommand(sub =>
      sub.setName('prise')
        .setDescription('🟢 Prendre son service')
        .addStringOption(opt =>
          opt.setName('poste')
            .setDescription('Poste occupé ce service (ex: Livreur, Mécanicien…)')
            .setRequired(false)))
    .addSubcommand(sub =>
      sub.setName('pause')
        .setDescription('🟡 Prendre une pause'))
    .addSubcommand(sub =>
      sub.setName('reprise')
        .setDescription('🔵 Reprendre le service après une pause'))
    .addSubcommand(sub =>
      sub.setName('fin')
        .setDescription('🔴 Terminer son service')
        .addStringOption(opt =>
          opt.setName('bilan')
            .setDescription('Bilan rapide du service (optionnel)')
            .setRequired(false)))
    .addSubcommand(sub =>
      sub.setName('stop')
        .setDescription('🛑 Forcer la fin de service d\'un employé (Haut gradé)')
        .addUserOption(opt =>
          opt.setName('employe')
            .setDescription('L\'employé dont vous voulez stopper le service')
            .setRequired(true))
        .addStringOption(opt =>
          opt.setName('raison')
            .setDescription('Raison du stop forcé')
            .setRequired(false))),

  async execute(interaction) {
    if (!estEmploye(interaction.member)) {
      return interaction.reply({
        embeds: [erreur('Accès refusé', 'Vous devez être employé M�cano pour utiliser cette commande.')],
        ephemeral: true,
      });
    }

    const sub = interaction.options.getSubcommand();
    const userId = interaction.user.id;
    const now = Date.now();
    const nowTs = Math.floor(now / 1000);

    // ──────────────────────────────────────────────
    // 🟢 PRISE DE SERVICE
    // ──────────────────────────────────────────────
    if (sub === 'prise') {
      if (sessions.has(userId)) {
        return interaction.reply({
          embeds: [erreur('Déjà en service', 'Vous avez déjà une prise de service active. Faites `/service fin` avant d\'en commencer une nouvelle.')],
          ephemeral: true,
        });
      }

      const poste = interaction.options.getString('poste') || 'Non précisé';

      // Détection automatique du grade depuis les rôles Discord
      let grade = 'Non défini';
      for (const g of [...config.grades].reverse()) {
        if (g.roleId && interaction.member.roles.cache.has(g.roleId)) {
          grade = g.nom;
          break;
        }
      }

      sessions.set(userId, {
        debutAt: now,
        pauseAt: null,
        totalPause: 0,
        enPause: false,
        grade,
        poste,
      });

      // Message d'ouverture si c'est le premier employé en service
      const etaitVide = sessions.size === 1;
      if (etaitVide) {
        const salonOuverture = interaction.guild.channels.cache.get('1579795714421166132');
        if (salonOuverture) {
          const embedOuverture = new EmbedBuilder()
            .setColor(config.couleurs.succes)
            .setTitle('🟢 M�cano est maintenant ouvert !')
            .setDescription('Un employé est en service. Nous sommes disponibles pour vous aider.')
            .setTimestamp()
            .setFooter({ text: 'M�cano' });
          await salonOuverture.send({ embeds: [embedOuverture] });
        }
      }

      // Rôle en service / hors service
      try {
        const roleEnService = interaction.guild.roles.cache.get('1579797649899524217');
        const roleHorsService = interaction.guild.roles.cache.get('1579797774780866602');
        if (roleEnService) await interaction.member.roles.add(roleEnService);
        if (roleHorsService) await interaction.member.roles.remove(roleHorsService);
      } catch (e) { console.error('Erreur rôle service:', e); }

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.succes)
        .setAuthor({ name: `${config.emoji.custom} M�cano — Service` })
        .setTitle('🟢 Prise de service')
        .setThumbnail(interaction.user.displayAvatarURL())
        .addFields(
          { name: '👤 Employé',       value: `${interaction.member}`,   inline: true },
          { name: '🏅 Grade',          value: grade,                     inline: true },
          { name: '💼 Poste',          value: poste,                     inline: true },
          { name: '🕒 Heure de début', value: `<t:${nowTs}:t>`,          inline: true },
          { name: '📋 Statut',         value: '🟢 En service',            inline: true },
        )
        .setTimestamp()
        .setFooter({ text: 'M�cano | Bon courage !' });

      await interaction.reply({ embeds: [embed] });

      const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
      if (logSalon) await logSalon.send({ embeds: [embed] });

      // Envoi dans le salon services
      const servicesSalon = interaction.guild.channels.cache.get(config.salons.services);
      if (servicesSalon) await servicesSalon.send({ embeds: [embed] });
    }

    // ──────────────────────────────────────────────
    // 🟡 PAUSE
    // ──────────────────────────────────────────────
    else if (sub === 'pause') {
      const session = sessions.get(userId);

      if (!session) {
        return interaction.reply({
          embeds: [erreur('Pas en service', 'Vous n\'avez pas de prise de service active. Faites `/service prise` d\'abord.')],
          ephemeral: true,
        });
      }
      if (session.enPause) {
        return interaction.reply({
          embeds: [erreur('Déjà en pause', 'Vous êtes déjà en pause. Faites `/service reprise` pour reprendre.')],
          ephemeral: true,
        });
      }

      session.pauseAt = now;
      session.enPause = true;

      const dureeService = formatDuree(now - session.debutAt - session.totalPause);

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.alerte)
        .setAuthor({ name: `${config.emoji.custom} M�cano — Service` })
        .setTitle('🟡 Pause en cours')
        .setThumbnail(interaction.user.displayAvatarURL())
        .addFields(
          { name: '👤 Employé',            value: `${interaction.member}`,  inline: true },
          { name: '🏅 Grade',               value: session.grade,            inline: true },
          { name: '💼 Poste',               value: session.poste,            inline: true },
          { name: '🕒 Début de service',    value: `<t:${Math.floor(session.debutAt / 1000)}:t>`, inline: true },
          { name: '⏸️ Début de pause',      value: `<t:${nowTs}:t>`,          inline: true },
          { name: '⏱️ Temps en service',    value: dureeService,              inline: true },
          { name: '📋 Statut',              value: '🟡 En pause',              inline: true },
        )
        .setTimestamp()
        .setFooter({ text: 'M�cano | Bonne pause !' });

      await interaction.reply({ embeds: [embed] });

      const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
      if (logSalon) await logSalon.send({ embeds: [embed] });
    }

    // ──────────────────────────────────────────────
    // 🔵 REPRISE
    // ──────────────────────────────────────────────
    else if (sub === 'reprise') {
      const session = sessions.get(userId);

      if (!session) {
        return interaction.reply({
          embeds: [erreur('Pas en service', 'Vous n\'avez pas de prise de service active.')],
          ephemeral: true,
        });
      }
      if (!session.enPause) {
        return interaction.reply({
          embeds: [erreur('Pas en pause', 'Vous n\'êtes pas en pause actuellement.')],
          ephemeral: true,
        });
      }

      const dureePause = now - session.pauseAt;
      session.totalPause += dureePause;
      session.enPause = false;
      session.pauseAt = null;

      const dureeService = formatDuree(now - session.debutAt - session.totalPause);
      const dureePauseFormatee = formatDuree(dureePause);

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.info)
        .setAuthor({ name: `${config.emoji.custom} M�cano — Service` })
        .setTitle('🔵 Reprise de service')
        .setThumbnail(interaction.user.displayAvatarURL())
        .addFields(
          { name: '👤 Employé',            value: `${interaction.member}`,  inline: true },
          { name: '🏅 Grade',               value: session.grade,            inline: true },
          { name: '💼 Poste',               value: session.poste,            inline: true },
          { name: '🕒 Début de service',    value: `<t:${Math.floor(session.debutAt / 1000)}:t>`, inline: true },
          { name: '▶️ Reprise à',           value: `<t:${nowTs}:t>`,          inline: true },
          { name: '☕ Durée de la pause',   value: dureePauseFormatee,        inline: true },
          { name: '⏱️ Temps actif',         value: dureeService,              inline: true },
          { name: '📋 Statut',              value: '🟢 En service',            inline: true },
        )
        .setTimestamp()
        .setFooter({ text: 'M�cano | Bon retour !' });

      await interaction.reply({ embeds: [embed] });

      const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
      if (logSalon) await logSalon.send({ embeds: [embed] });
    }

    // ──────────────────────────────────────────────
    // 🔴 FIN DE SERVICE
    // ──────────────────────────────────────────────
    else if (sub === 'fin') {
      const session = sessions.get(userId);

      if (!session) {
        return interaction.reply({
          embeds: [erreur('Pas en service', 'Vous n\'avez pas de prise de service active.')],
          ephemeral: true,
        });
      }

      // Si encore en pause au moment de fin, on clôture la pause
      if (session.enPause) {
        session.totalPause += now - session.pauseAt;
      }

      const bilan = interaction.options.getString('bilan') || 'Aucun bilan renseigné';
      const dureeTotal = now - session.debutAt;
      const dureePauseTotal = session.totalPause;
      const dureeActive = dureeTotal - dureePauseTotal;

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.erreur)
        .setAuthor({ name: `${config.emoji.custom} M�cano — Service` })
        .setTitle('🔴 Fin de service')
        .setThumbnail(interaction.user.displayAvatarURL())
        .addFields(
          { name: '👤 Employé',             value: `${interaction.member}`,                          inline: true },
          { name: '🏅 Grade',                value: session.grade,                                    inline: true },
          { name: '💼 Poste',                value: session.poste,                                    inline: true },
          { name: '🕒 Début de service',     value: `<t:${Math.floor(session.debutAt / 1000)}:t>`,   inline: true },
          { name: '🏁 Fin de service',       value: `<t:${nowTs}:t>`,                                 inline: true },
          { name: '⏱️ Durée totale',         value: formatDuree(dureeTotal),                          inline: true },
          { name: '💪 Temps actif',          value: formatDuree(dureeActive),                         inline: true },
          { name: '☕ Temps de pause',       value: formatDuree(dureePauseTotal),                     inline: true },
          { name: '📋 Bilan',                value: bilan },
        )
        .setTimestamp()
        .setFooter({ text: 'M�cano | Merci pour votre travail !' });

      // ── Sauvegarde automatique des heures dans le fichier JSON
      ajouterTemps(userId, interaction.user.username, session.grade, dureeActive);

      sessions.delete(userId);

      // Message de fermeture si plus personne en service
      if (sessions.size === 0) {
        const salonOuverture = interaction.guild.channels.cache.get('1579795714421166132');
        if (salonOuverture) {
          const embedFermeture = new EmbedBuilder()
            .setColor(config.couleurs.erreur)
            .setTitle('🔴 M�cano est maintenant fermé.')
            .setDescription('Plus aucun employé en service. Nous reviendrons bientôt !')
            .setTimestamp()
            .setFooter({ text: 'M�cano' });
          await salonOuverture.send({ embeds: [embedFermeture] });
        }
      }

      // Rôle en service / hors service
      try {
        const roleEnService = interaction.guild.roles.cache.get('1579797649899524217');
        const roleHorsService = interaction.guild.roles.cache.get('1579797774780866602');
        const membre = interaction.guild.members.cache.get(userId);
        if (membre) {
          if (roleEnService) await membre.roles.remove(roleEnService);
          if (roleHorsService) await membre.roles.add(roleHorsService);
        }
      } catch (e) { console.error('Erreur rôle service:', e); }

      await interaction.reply({ embeds: [embed] });

      const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
      if (logSalon) await logSalon.send({ embeds: [embed] });
    }

    // ──────────────────────────────────────────────
    // 🛑 STOP FORCÉ (haut gradé)
    // ──────────────────────────────────────────────
    else if (sub === 'stop') {
      if (!estRH(interaction.member)) {
        return interaction.reply({
          embeds: [erreur('Accès refusé', 'Seuls les RH/Direction peuvent forcer la fin de service d\'un employé.')],
          ephemeral: true,
        });
      }

      const cible = interaction.options.getMember('employe');
      const raison = interaction.options.getString('raison') || 'Arrêt forcé par la direction';
      const cibleId = cible.id;
      const session = sessions.get(cibleId);

      if (!session) {
        return interaction.reply({
          embeds: [erreur('Pas en service', `${cible} n'a pas de service actif en ce moment.`)],
          ephemeral: true,
        });
      }

      // Clôture de la pause si en cours
      if (session.enPause) {
        session.totalPause += now - session.pauseAt;
      }

      const dureeTotal = now - session.debutAt;
      const dureeActive = dureeTotal - session.totalPause;

      ajouterTemps(cibleId, cible.user.username, session.grade, dureeActive);
      sessions.delete(cibleId);

      // Message de fermeture si plus personne en service
      if (sessions.size === 0) {
        const salonOuverture = interaction.guild.channels.cache.get('1579795714421166132');
        if (salonOuverture) {
          const embedFermeture = new EmbedBuilder()
            .setColor(config.couleurs.erreur)
            .setTitle('🔴 M�cano est maintenant fermé.')
            .setDescription('Plus aucun employé en service. Nous reviendrons bientôt !')
            .setTimestamp()
            .setFooter({ text: 'M�cano' });
          await salonOuverture.send({ embeds: [embedFermeture] });
        }
      }

      // Rôle en service / hors service pour la cible
      try {
        const roleEnService = interaction.guild.roles.cache.get('1579797649899524217');
        const roleHorsService = interaction.guild.roles.cache.get('1579797774780866602');
        if (roleEnService) await cible.roles.remove(roleEnService);
        if (roleHorsService) await cible.roles.add(roleHorsService);
      } catch (e) { console.error('Erreur rôle service stop:', e); }

      const embed = new EmbedBuilder()
        .setColor(config.couleurs.erreur)
        .setAuthor({ name: `${config.emoji.custom} M�cano — Service` })
        .setTitle('🛑 Service terminé par la direction')
        .setThumbnail(cible.user.displayAvatarURL())
        .addFields(
          { name: '👤 Employé',           value: `${cible}`,                                           inline: true },
          { name: '🏅 Grade',              value: session.grade,                                        inline: true },
          { name: '💼 Poste',              value: session.poste,                                        inline: true },
          { name: '🕒 Début de service',   value: `<t:${Math.floor(session.debutAt / 1000)}:t>`,        inline: true },
          { name: '🏁 Fin forcée',         value: `<t:${nowTs}:t>`,                                     inline: true },
          { name: '⏱️ Durée totale',       value: formatDuree(dureeTotal),                              inline: true },
          { name: '💪 Temps actif',        value: formatDuree(dureeActive),                             inline: true },
          { name: '👮 Stoppé par',         value: `${interaction.member}`,                              inline: true },
          { name: '📝 Raison',             value: raison },
        )
        .setTimestamp()
        .setFooter({ text: 'M�cano | Direction' });

      await interaction.reply({ embeds: [embed] });

      const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
      if (logSalon) await logSalon.send({ embeds: [embed] });
    }
  },
};
