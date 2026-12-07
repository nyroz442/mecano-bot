const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('info')
    .setDescription('Afficher les informations sur l\'entreprise Mécano'),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(config.couleurs.principal)
      .setAuthor({ name: `${config.emoji.custom} Mécano` })
      .setTitle('🔧 Présentation de Mécano')
      .setDescription(
        '**Mécano** est un atelier de custom et de mécanique opérant sur le territoire de Los Santos.\n' +
        'Nous préparons, réparons et améliorons les véhicules des particuliers et des entreprises.'
      )
      .addFields(
        { name: '🔧 Siège social', value: 'Los Santos, San Andreas', inline: true },
        { name: '📊 Secteur', value: 'Custom automobile / Mécanique', inline: true },
        { name: '👥 Effectif', value: 'En cours de recrutement', inline: true },
        {
          name: '💼 Nos services',
          value:
            '• 🔧 Customs et préparations\n' +
            '• 🛠 Mécanique et entretien\n' +
            '• 🚗 Dépannage et assistance\n' +
            '• 🚚 Livraison de pièces\n' +
            '• 🤝 Partenariats commerciaux',
        },
        {
          name: '📜 Nos valeurs',
          value: '• Professionnalisme\n• Fiabilité\n• Discrétion\n• Excellence',
        },
        {
          name: '📬 Contact',
          value: 'Pour toute demande de prestation ou de partenariat, contactez la direction via les canaux officiels.',
        },
      )
      .setTimestamp()
      .setFooter({ text: 'Mécano | L\'excellence à votre service.' });

    await interaction.reply({ embeds: [embed] });
  },
};
