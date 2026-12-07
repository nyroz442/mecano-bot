const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('reglement-citoyen')
    .setDescription('Afficher le règlement citoyen de Mécano'),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(config.couleurs.info)
      .setAuthor({ name: `${config.emoji.custom} Mécano` })
      .setTitle(`${config.emoji.regles} Règlement Citoyen — Mécano`)
      .setDescription('Toute personne interagissant avec **Mécano** est tenue de respecter les règles suivantes.')
      .addFields(
        {
          name: '📌 Article 1 — Respect du personnel',
          value: 'Tout client ou citoyen doit faire preuve de respect envers les employés de Mécano. Tout comportement irrespectueux, insultant ou menaçant entraînera un refus de service.',
        },
        {
          name: '📌 Article 2 — Comportement dans les locaux',
          value: 'Il est interdit de provoquer des altercations, d\'utiliser des armes ou de causer des dégâts dans les locaux de Mécano. Tout contrevenant sera banni de nos services.',
        },
        {
          name: '📌 Article 3 — Honnêteté',
          value: 'Les clients sont tenus de fournir des informations exactes lors de la commande d\'un service. Toute tentative de fraude ou d\'arnaque sera signalée aux autorités compétentes.',
        },
        {
          name: '📌 Article 4 — Paiement',
          value: 'Tout service rendu doit être payé au tarif convenu. Mécano se réserve le droit de refuser tout service en cas d\'impayé ou de litige non résolu.',
        },
        {
          name: '📌 Article 5 — Véhicules',
          value: 'Les véhicules confiés à Mécano pour réparation ou custom sont sous notre responsabilité durant la durée des travaux uniquement. Mécano ne peut être tenu responsable de dommages antérieurs à la prise en charge.',
        },
        {
          name: '📌 Article 6 — Rendez-vous',
          value: 'Tout rendez-vous non annulé 30 minutes avant l\'heure prévue pourra être facturé. Les retards répétés peuvent entraîner un refus de prise en charge.',
        },
        {
          name: '📌 Article 7 — Litiges',
          value: 'En cas de litige, le client doit contacter la direction de Mécano via les canaux officiels. Aucune réclamation ne sera traitée en dehors de ce cadre.',
        },
        {
          name: '✍️ Engagement',
          value: 'En faisant appel aux services de **Mécano**, vous acceptez l\'intégralité de ce règlement.',
        },
      )
      .setTimestamp()
      .setFooter({ text: 'Mécano | À votre service' });

    await interaction.reply({ embeds: [embed] });
  },
};
