const fs = require('fs');
const path = require('path');

const DATA_PATH = path.join(__dirname, '../../data/heures.json');

/**
 * Charge les données depuis le fichier JSON
 */
function charger() {
  if (!fs.existsSync(DATA_PATH)) {
    fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
    fs.writeFileSync(DATA_PATH, JSON.stringify({}), 'utf8');
  }
  return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
}

/**
 * Sauvegarde les données dans le fichier JSON
 */
function sauvegarder(data) {
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * Retourne la clé de semaine actuelle (ex: "2025-W23")
 */
function semaineCourante() {
  const now = new Date();
  const debut = new Date(Date.UTC(now.getFullYear(), 0, 1));
  const semaine = Math.ceil((((now - debut) / 86400000) + debut.getUTCDay() + 1) / 7);
  return `${now.getFullYear()}-W${String(semaine).padStart(2, '0')}`;
}

/**
 * Ajoute des millisecondes de service pour un utilisateur
 */
function ajouterTemps(userId, username, grade, ms) {
  const data = charger();
  const semaine = semaineCourante();

  if (!data[semaine]) data[semaine] = {};
  if (!data[semaine][userId]) {
    data[semaine][userId] = {
      username,
      grade,
      totalMs: 0,
      sessions: 0,
    };
  }

  data[semaine][userId].totalMs += ms;
  data[semaine][userId].sessions += 1;
  data[semaine][userId].grade = grade; // mise à jour du grade
  data[semaine][userId].username = username;

  sauvegarder(data);
}

/**
 * Récupère les heures d'un membre pour une semaine donnée
 */
function getHeures(userId, semaine = null) {
  const data = charger();
  const s = semaine || semaineCourante();
  if (!data[s] || !data[s][userId]) return null;
  return data[s][userId];
}

/**
 * Récupère tous les membres d'une semaine
 */
function getTousSemaine(semaine = null) {
  const data = charger();
  const s = semaine || semaineCourante();
  return data[s] || {};
}

/**
 * Remet à zéro les heures d'un membre pour la semaine courante
 */
function resetHeures(userId) {
  const data = charger();
  const semaine = semaineCourante();
  if (data[semaine] && data[semaine][userId]) {
    delete data[semaine][userId];
    sauvegarder(data);
    return true;
  }
  return false;
}

/**
 * Convertit des millisecondes en heures (arrondi à 2 décimales)
 */
function msEnHeures(ms) {
  return Math.round((ms / 3600000) * 100) / 100;
}

/**
 * Formate une durée ms → "Xh Xm"
 */
function formatDuree(ms) {
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

module.exports = { ajouterTemps, getHeures, getTousSemaine, resetHeures, msEnHeures, formatDuree, semaineCourante };
