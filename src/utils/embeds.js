const { EmbedBuilder } = require('discord.js');
const config = require('../config');

/**
 * Crée un embed standard Mécano
 */
function customEmbed(titre, description, couleur = config.couleurs.principal) {
  return new EmbedBuilder()
    .setColor(couleur)
    .setAuthor({ name: `${config.emoji.custom} Mécano` })
    .setTitle(titre)
    .setDescription(description)
    .setTimestamp()
    .setFooter({ text: 'Mécano | GTA RP' });
}

/**
 * Embed de succès
 */
function succes(titre, description) {
  return customEmbed(`${config.emoji.succes} ${titre}`, description, config.couleurs.succes);
}

/**
 * Embed d'erreur
 */
function erreur(titre, description) {
  return customEmbed(`${config.emoji.erreur} ${titre}`, description, config.couleurs.erreur);
}

/**
 * Embed d'information
 */
function info(titre, description) {
  return customEmbed(`${config.emoji.info} ${titre}`, description, config.couleurs.info);
}

/**
 * Embed d'alerte
 */
function alerte(titre, description) {
  return customEmbed(`${config.emoji.sanction} ${titre}`, description, config.couleurs.alerte);
}

module.exports = { customEmbed, succes, erreur, info, alerte };
