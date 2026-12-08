const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env'), override: true });

module.exports = {
  // Nom de l'entreprise
  entreprise: 'Mécano',

  // Couleurs embed
  couleurs: {
    principal: 0x2C2F33,   // Gris foncé
    succes: 0x57F287,      // Vert
    erreur: 0xED4245,      // Rouge
    info: 0x5865F2,        // Bleu indigo
    alerte: 0xFEE75C,      // Jaune
    neutre: 0x99AAB5,      // Gris clair
  },

  // Emoji utilisés dans les embeds
  emoji: {
    custom: '🔧',
    employe: '👔',
    salaire: '💵',
    contrat: '📄',
    reunion: '📋',
    sanction: '⚠️',
    promo: '⬆️',
    conge: '🌴',
    stock: '📦',
    livraison: '🚚',
    client: '🤝',
    securite: '🔒',
    stats: '📊',
    regles: '📜',
    info: 'ℹ️',
    succes: '✅',
    erreur: '❌',
    temps: '⏰',
  },

  // Grades de l'entreprise Mécano (roleId = ID du rôle Discord correspondant)
  grades: [
    { nom: 'STAGIAIRE',              niveau: 1,  roleId: process.env.GRADE_STAGIAIRE },
    { nom: 'Apprenti Dépanneur',     niveau: 2,  roleId: process.env.GRADE_APPRENTI_DEPANNEUR },
    { nom: 'Dépanneur',              niveau: 3,  roleId: process.env.GRADE_DEPANNEUR },
    { nom: 'Expérimenté Dépanneur',  niveau: 4,  roleId: process.env.GRADE_EXPERIMENTE_DEPANNEUR },
    { nom: 'Mécanicien',             niveau: 5,  roleId: process.env.GRADE_MECANICIEN },
    { nom: 'Mécanicien Confirmé',    niveau: 6,  roleId: process.env.GRADE_MECANICIEN_CONFIRME },
    { nom: 'Mécanicien Expérimenté', niveau: 7,  roleId: process.env.GRADE_MECANICIEN_EXPERIMENTE },
    { nom: 'Mécanicien Elite',       niveau: 8,  roleId: process.env.GRADE_MECANICIEN_ELITE },
    { nom: 'Chef D\'équipe',         niveau: 9,  roleId: process.env.GRADE_CHEF_EQUIPE },
    { nom: 'Responsable',            niveau: 10, roleId: process.env.GRADE_RESPONSABLE },
    { nom: 'RH',                     niveau: 11, roleId: process.env.GRADE_RH },
    { nom: 'DRH',                    niveau: 12, roleId: process.env.GRADE_DRH },
    { nom: 'Co Patron',              niveau: 13, roleId: process.env.GRADE_CO_PATRON },
    { nom: 'Patron',                 niveau: 14, roleId: process.env.GRADE_PATRON },
  ],

  // Salaires par grade ($/h en RP)
  salaires: {
    'STAGIAIRE':              250000,
    'Apprenti Dépanneur':     350000,
    'Dépanneur':              450000,
    'Expérimenté Dépanneur':  550000,
    'Mécanicien':             650000,
    'Mécanicien Confirmé':    750000,
    'Mécanicien Expérimenté': 850000,
    'Mécanicien Elite':       950000,
    'Haut gradé':             1000000,
    'Chef D\'équipe':         1250000,
    'Responsable':            1500000,
    'RH':                     1750000,
    'DRH':                    2000000,
    'Co Patron':              2500000,
    'Patron':                 3000000,
  },

  // Rôles Discord — lus depuis le fichier .env
  roles: {
    rh:               process.env.ROLE_RH,
    direction:        process.env.ROLE_DIRECTION,
    pdg:              process.env.ROLE_PDG,
    employe:          process.env.ROLE_EMPLOYE,
    citoyen:          process.env.ROLE_CITOYEN,
    entreprise:       process.env.ROLE_ENTREPRISE,
    mecanicien:       process.env.ROLE_MECANICIEN,
    depanneur:        process.env.ROLE_DEPANNEUR,
    miseAPied:        process.env.ROLE_MISE_A_PIED,
    horsService:      process.env.ROLE_HORS_SERVICE,
  },

  // Rôles ayant accès aux salons personnels des employés
  accesSalonsEmployes: [
    '1512883149682774168', // Co Patron
    '1512883151981252822', // DRH
    '1512883153952444477', // RH
    '1512883155831361626', // Responsable
    '1512883183224492162',
    '1512883185128706190',
  ],

  // Catégories Discord
  categorieEmployes: process.env.CATEGORIE_EMPLOYES,
  categorieEmployesTickets: process.env.CATEGORIE_EMPLOYES_TICKETS,
  categorieTickets: {
    recrutement: process.env.CATEGORIE_TICKETS_RECRUTEMENT,
    partenariat:  process.env.CATEGORIE_TICKETS_PARTENARIAT,
    signalement:  process.env.CATEGORIE_TICKETS_SIGNALEMENT,
    question:     process.env.CATEGORIE_TICKETS_QUESTION,
  },

  // Salons Discord — lus depuis le fichier .env
  salons: {
    logs:             process.env.SALON_LOGS,
    rh:               process.env.SALON_RH,
    annoncesPublic:   process.env.SALON_ANNONCES_PUBLIC,
    annoncesInterne:  process.env.SALON_ANNONCES_INTERNE,
    sanctions:        process.env.SALON_SANCTIONS,
    bienvenue:        process.env.SALON_BIENVENUE,
    ticketLogs:       process.env.SALON_TICKET_LOGS,
    conges:           process.env.SALON_CONGES,
    services:         process.env.SALON_SERVICES,
  },

  // Nom affiché sur la carte de bienvenue
  serveurNom: 'Bot Mécano | ArvexiaFa',
};
