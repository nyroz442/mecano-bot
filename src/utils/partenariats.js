const fs = require('fs');
const path = require('path');

const DATA_PATH = path.join(__dirname, '../../data/partenariats.json');

function charger() {
  if (!fs.existsSync(DATA_PATH)) {
    fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
    fs.writeFileSync(DATA_PATH, JSON.stringify([]), 'utf8');
  }
  return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
}

function sauvegarder(data) {
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function ajouter(partenariat) {
  const data = charger();
  const id = Date.now();
  data.push({ id, ...partenariat, actif: true, createdAt: Date.now() });
  sauvegarder(data);
  return id;
}

function getAll() {
  return charger().filter(p => p.actif);
}

function supprimer(id) {
  const data = charger();
  const idx = data.findIndex(p => p.id === id);
  if (idx === -1) return false;
  data[idx].actif = false;
  sauvegarder(data);
  return true;
}

module.exports = { ajouter, getAll, supprimer };
