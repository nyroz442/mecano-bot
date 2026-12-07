const fs = require('fs');
const path = require('path');

const DATA_PATH = path.join(__dirname, '../../data/customs.json');

function charger() {
  if (!fs.existsSync(DATA_PATH)) {
    fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
    fs.writeFileSync(DATA_PATH, JSON.stringify({}), 'utf8');
  }
  return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
}

function sauvegarder(data) {
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function semaineCourante() {
  const now = new Date();
  const debut = new Date(Date.UTC(now.getFullYear(), 0, 1));
  const semaine = Math.ceil((((now - debut) / 86400000) + debut.getUTCDay() + 1) / 7);
  return `${now.getFullYear()}-W${String(semaine).padStart(2, '0')}`;
}

/**
 * Ajoute une custom pour un employé
 */
function ajouterCustom(userId, username, grade, type, montant, imageUrl) {
  const data = charger();
  const semaine = semaineCourante();

  if (!data[semaine]) data[semaine] = {};
  if (!data[semaine][userId]) {
    data[semaine][userId] = {
      username,
      grade,
      customs: [],
    };
  }

  data[semaine][userId].username = username;
  data[semaine][userId].grade = grade;
  data[semaine][userId].customs.push({
    type,
    montant: montant || 0,
    imageUrl,
    timestamp: Date.now(),
  });

  sauvegarder(data);
  return data[semaine][userId].customs.length;
}

/**
 * Récupère les customs d'un membre pour une semaine
 */
function getCustoms(userId, semaine = null) {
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
 * Remet à zéro les customs d'un membre
 */
function resetCustoms(userId) {
  const data = charger();
  const semaine = semaineCourante();
  if (data[semaine] && data[semaine][userId]) {
    delete data[semaine][userId];
    sauvegarder(data);
    return true;
  }
  return false;
}

module.exports = { ajouterCustom, getCustoms, getTousSemaine, resetCustoms, semaineCourante };
