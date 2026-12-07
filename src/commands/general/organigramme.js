const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('organigramme')
    .setDescription('Afficher l\'organigramme de Mécano'),

  async execute(interaction) {
    const lignes = config.grades
      .slice()
      .reverse()
      .map((g, i) => {
        const emoji = i === 0 ? '👑' : i === 1 ? '🔱' : i <= 3 ? '⭐' : '•';
        const salaire = config.salaires[g.nom] ? ` — $${config.salaires[g.nom].toLocaleString()}/h` : '';
        return `${emoji} **${g.nom}**${salaire}`;
      });

    const embed = new EmbedBuilder()
      .setColor(config.couleurs.principal)
      .setAuthor({ name: `${config.emoji.custom} Mécano` })
      .setTitle('🏛️ Organigramme Mécano')
      .setDescription(
        '**Hiérarchie interne de l\'entreprise Mécano**\n\n' + lignes.join('\n')
      )
      .addFields({
        name: '📝 Avancement',
        value: 'Les promotions sont décidées par la direction RH en fonction des performances et de l\'ancienneté.',
      })
      .setTimestamp()
      .setFooter({ text: 'Mécano | Structure Organisationnelle' });

    await interaction.reply({ embeds: [embed] });
  },
};
