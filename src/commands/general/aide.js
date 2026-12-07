const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('aide')
    .setDescription('Afficher toutes les commandes disponibles du bot Mécano'),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(config.couleurs.principal)
      .setAuthor({ name: `${config.emoji.custom} Mécano — Bot` })
      .setTitle('📖 Commandes disponibles')
      .addFields(
        {
          name: '🌐 Commandes Générales',
          value:
            '`/info` — Présentation de Mécano\n' +
            '`/organigramme` — Structure hiérarchique\n' +
            '`/reglement` — Règlement intérieur *(employés)*\n' +
            '`/reglement-citoyen` — Règlement citoyen\n' +
            '`/aide` — Liste des commandes\n' +
            '`/annonce` — Publier une annonce *(RH)*\n' +
            '`/partenariat valider` — Valider un partenariat *(RH)*\n' +
            '`/partenariat liste` — Voir les partenariats actifs',
        },
        {
          name: '👔 Ressources Humaines *(RH)*',
          value:
            '`/embaucher` — Embaucher un employé\n' +
            '`/licencier` — Licencier un employé\n' +
            '`/promotion` — Promouvoir un employé\n' +
            '`/sanction` — Sanctionner un employé\n' +
            '`/fiche` — Voir la fiche d\'un employé\n' +
            '`/salaire voir` — Grille des salaires\n' +
            '`/salaire verser` — Enregistrer un versement\n' +
            '`/prime calculer` — Calculer salaire + prime semaine\n' +
            '`/prime verser` — Verser salaire + prime *(RH)*\n' +
            '`/conge demande` — Faire une demande de congé\n' +
            '`/conge valider` — Valider/Refuser un congé *(RH)*\n' +
            '`/reunion` — Planifier une réunion',
        },
        {
          name: '🕐 Service',
          value:
            '`/service prise` — 🟢 Prendre son service\n' +
            '`/service pause` — 🟡 Mettre en pause\n' +
            '`/service reprise` — 🔵 Reprendre après une pause\n' +
            '`/service fin` — 🔴 Terminer son service',
        },
        {
          name: '🔧 Customs',
          value:
            '`/custom ajouter` — 📸 Soumettre une custom avec screenshot\n' +
            '`/custom mes-stats` — 📊 Voir mes customs de la semaine\n' +
            '`/custom stats` — 📊 Voir les customs d\'un employé *(RH)*\n' +
            '`/custom classement` — 🏆 Classement de la semaine\n' +
            '`/custom reset` — 🔄 Remettre à zéro *(RH)*',
        },
        {
          name: '⚙️ Opérations',
          value:
            '`/livraison debut` — Démarrer une livraison\n' +
            '`/livraison fin` — Terminer une livraison\n' +
            '`/stock voir` — Consulter le stock\n' +
            '`/stock ajouter` — Ajouter au stock *(RH)*\n' +
            '`/stock retirer` — Retirer du stock *(RH)*\n' +
            '`/contrat creer` — Créer un contrat client *(RH)*\n' +
            '`/contrat annuler` — Annuler un contrat *(RH)*\n' +
            '`/rapport` — Soumettre un rapport d\'activité',
        },
        {
          name: '🔑 Légende des permissions',
          value:
            '🌐 Accessible à tous\n' +
            '👔 Employé Mécano requis\n' +
            '*(RH)* — Réservé aux RH & Direction',
        },
      )
      .setTimestamp()
      .setFooter({ text: 'Mécano | Tapez /commande pour l\'utiliser' });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
