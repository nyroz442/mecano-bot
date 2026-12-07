const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('reglement')
    .setDescription('Afficher le règlement intérieur de l\'entreprise Mécano'),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(config.couleurs.principal)
      .setAuthor({ name: `${config.emoji.custom} Mécano` })
      .setTitle(`${config.emoji.regles} Règlement Intérieur — Mécano`)
      .setDescription('Tout employé Mécano est tenu de respecter le règlement suivant.')
      .addFields(
        {
          name: '📌 Article 1 — Respect',
          value: 'Tout employé doit faire preuve de respect envers ses collègues, la direction et les clients. Tout comportement irrespectueux sera sanctionné.',
        },
        {
          name: '📌 Article 2 — Ponctualité',
          value: 'La présence aux réunions obligatoires est exigée. Tout retard ou absence doit être justifié auprès des RH en avance.',
        },
        {
          name: '📌 Article 3 — Confidentialité',
          value: 'Les informations internes à l\'entreprise (contrats, clients, finances) sont strictement confidentielles. Toute divulgation entraîne un licenciement immédiat.',
        },
        {
          name: '📌 Article 4 — Comportement en service',
          value: 'En service, l\'employé représente Mécano. Il est interdit de commettre des actes illégaux, de participer à des conflits armés non autorisés ou d\'utiliser le matériel de l\'entreprise à des fins personnelles.',
        },
        {
          name: '📌 Article 5 — Hiérarchie',
          value: 'L\'autorité de la direction et des responsables doit être respectée. Tout ordre légal et raisonnable doit être exécuté. En cas de désaccord, passer par la voie officielle (RH).',
        },
        {
          name: '📌 Article 6 — Tenue vestimentaire',
          value: 'En service, l\'employé doit porter la tenue officielle Mécano. Toute déviation doit être autorisée par un responsable.',
        },
        {
          name: '📌 Article 7 — Sanctions',
          value: 'Tout manquement au règlement peut entraîner : avertissement, mise à pied, rétrogradation ou licenciement selon la gravité.',
        },
        {
          name: '✍️ Signature',
          value: 'En rejoignant Mécano, vous acceptez l\'intégralité de ce règlement intérieur.',
        },
      )
      .setTimestamp()
      .setFooter({ text: 'Mécano | Direction des Ressources Humaines' });

    await interaction.reply({ embeds: [embed] });
  },
};
