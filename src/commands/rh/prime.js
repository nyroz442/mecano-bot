const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { erreur } = require('../../utils/embeds');
const { estRH } = require('../../utils/permissions');
const config = require('../../config');

// Prime fixe par tranche de 10h au-delà de 20h
const HEURES_BASE = 20;
const PRIME_PAR_TRANCHE = 10000000; // 10M par tranche de 10h
const TRANCHE_HEURES = 10;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('prime')
    .setDescription('Calculer et verser la prime de présence hebdomadaire')
    .addSubcommand(sub =>
      sub.setName('calculer')
        .setDescription('Calculer la prime d\'un employé selon ses heures')
        .addUserOption(opt =>
          opt.setName('membre').setDescription('L\'employé').setRequired(true))
        .addNumberOption(opt =>
          opt.setName('heures').setDescription('Heures effectuées cette semaine').setRequired(true).setMinValue(0))
        .addStringOption(opt =>
          opt.setName('grade').setDescription('Grade de l\'employé').setRequired(true)
            .addChoices(...config.grades.map(g => ({ name: g.nom, value: g.nom })))))
    .addSubcommand(sub =>
      sub.setName('verser')
        .setDescription('Verser la prime à un employé (RH)')
        .addUserOption(opt =>
          opt.setName('membre').setDescription('L\'employé').setRequired(true))
        .addNumberOption(opt =>
          opt.setName('heures').setDescription('Heures effectuées cette semaine').setRequired(true).setMinValue(0))
        .addStringOption(opt =>
          opt.setName('grade').setDescription('Grade de l\'employé').setRequired(true)
            .addChoices(...config.grades.map(g => ({ name: g.nom, value: g.nom }))))
        .addStringOption(opt =>
          opt.setName('periode').setDescription('Période (ex: Semaine 1 - Juin 2025)').setRequired(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const membre = interaction.options.getMember('membre');
    const heures = interaction.options.getNumber('heures');
    const grade = interaction.options.getString('grade');

    // ── Calcul salaire + prime
    const salaireHoraire = config.salaires[grade] || 0;
    const salaireSemaine = salaireHoraire * heures;

    // Prime : 10M par tranche de 10h au-delà de 20h
    let prime = 0;
    let tranches = 0;
    if (heures > HEURES_BASE) {
      tranches = Math.floor((heures - HEURES_BASE) / TRANCHE_HEURES);
      prime = tranches * PRIME_PAR_TRANCHE;
    }

    const totalBrut = salaireSemaine + prime;

    // Statut des heures
    let statutHeures;
    if (heures < HEURES_BASE) {
      statutHeures = `🔴 Insuffisant (minimum ${HEURES_BASE}h)`;
    } else if (heures === HEURES_BASE) {
      statutHeures = '🟡 Minimum atteint';
    } else if (heures < 30) {
      statutHeures = '🟢 Bonne présence';
    } else if (heures < 40) {
      statutHeures = '⭐ Très bonne présence (+1 prime)';
    } else {
      statutHeures = '🏆 Excellente présence (+2 primes ou plus)';
    }

    // Détail des primes
    let detailPrime = 'Aucune prime (moins de 30h)';
    if (tranches === 1) detailPrime = '🎁 +10M (30h atteintes)';
    if (tranches === 2) detailPrime = '🎁🎁 +20M (40h atteintes)';
    if (tranches >= 3) detailPrime = `🎁×${tranches} +${tranches * 10}M (${20 + tranches * 10}h atteintes)`;

    if (sub === 'calculer') {
      const embed = new EmbedBuilder()
        .setColor(prime > 0 ? config.couleurs.succes : config.couleurs.principal)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Primes` })
        .setTitle(`${config.emoji.salaire} Calcul de paie hebdomadaire`)
        .setThumbnail(membre.user.displayAvatarURL())
        .addFields(
          { name: '👤 Employé',         value: `${membre}`,                               inline: true },
          { name: '🏅 Grade',            value: grade,                                     inline: true },
          { name: '⏱️ Heures effectuées',value: `${heures}h`,                              inline: true },
          { name: '📋 Statut',           value: statutHeures,                              inline: true },
          { name: '💵 Salaire horaire',  value: `$${salaireHoraire.toLocaleString()}/h`,   inline: true },
          { name: '💰 Salaire semaine',  value: `$${salaireSemaine.toLocaleString()}`,      inline: true },
          { name: '🎁 Prime présence',   value: detailPrime,                               inline: false },
          { name: '💎 TOTAL À VERSER',   value: `**$${totalBrut.toLocaleString()}**`,       inline: false },
        )
        .addFields({
          name: '📊 Barème des primes',
          value:
            `• 20h → Salaire de base\n` +
            `• 30h → Salaire + **10M**\n` +
            `• 40h → Salaire + **20M**\n` +
            `• 50h → Salaire + **30M**\n` +
            `*(+10M par tranche de 10h après 20h)*`,
        })
        .setTimestamp()
        .setFooter({ text: 'Mécano | Calcul automatique' });

      return interaction.reply({ embeds: [embed] });
    }

    if (sub === 'verser') {
      if (!estRH(interaction.member)) {
        return interaction.reply({
          embeds: [erreur('Accès refusé', 'Seul le RH ou la direction peut verser les primes.')],
          ephemeral: true,
        });
      }

      const periode = interaction.options.getString('periode');

      const embed = new EmbedBuilder()
        .setColor(prime > 0 ? config.couleurs.succes : config.couleurs.info)
        .setAuthor({ name: `${config.emoji.custom} Mécano — Paie` })
        .setTitle(`${config.emoji.salaire} Versement hebdomadaire`)
        .setThumbnail(membre.user.displayAvatarURL())
        .addFields(
          { name: '👤 Employé',          value: `${membre}`,                               inline: true },
          { name: '🏅 Grade',             value: grade,                                     inline: true },
          { name: '📅 Période',           value: periode,                                   inline: true },
          { name: '⏱️ Heures effectuées', value: `${heures}h`,                              inline: true },
          { name: '📋 Statut',            value: statutHeures,                              inline: true },
          { name: '💰 Salaire semaine',   value: `$${salaireSemaine.toLocaleString()}`,      inline: true },
          { name: '🎁 Prime présence',    value: detailPrime,                               inline: true },
          { name: '💎 TOTAL VERSÉ',       value: `**$${totalBrut.toLocaleString()}**`,       inline: false },
          { name: '👮 Versé par',         value: `${interaction.member}`,                   inline: true },
          { name: '🕒 Date',              value: `<t:${Math.floor(Date.now() / 1000)}:f>`,  inline: true },
        )
        .setTimestamp()
        .setFooter({ text: 'Mécano | Comptabilité' });

      await interaction.reply({ embeds: [embed] });

      const logSalon = interaction.guild.channels.cache.get(config.salons.logs);
      if (logSalon) await logSalon.send({ embeds: [embed] });
    }
  },
};
