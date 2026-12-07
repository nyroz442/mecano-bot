const config = require('../config');

/**
 * Vérifie si un membre a un rôle RH ou direction
 */
function estRH(member) {
  return (
    member.roles.cache.has(config.roles.rh) ||
    member.roles.cache.has(config.roles.direction) ||
    member.roles.cache.has(config.roles.pdg) ||
    member.permissions.has('Administrator')
  );
}

/**
 * Vérifie si un membre est dans la direction
 */
function estDirection(member) {
  return (
    member.roles.cache.has(config.roles.direction) ||
    member.roles.cache.has(config.roles.pdg) ||
    member.permissions.has('Administrator')
  );
}

/**
 * Vérifie si un membre est PDG
 */
function estPDG(member) {
  return (
    member.roles.cache.has(config.roles.pdg) ||
    member.permissions.has('Administrator')
  );
}

/**
 * Vérifie si un membre est employé
 */
function estEmploye(member) {
  return (
    member.roles.cache.has(config.roles.employe) ||
    estRH(member)
  );
}

module.exports = { estRH, estDirection, estPDG, estEmploye };
