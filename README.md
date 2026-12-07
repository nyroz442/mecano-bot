# 🏢 Ls Custom Bot — GTA RP Discord

Bot Discord officiel pour l'entreprise **Ls Custom** sur GTA RP.

---

## 📋 Prérequis

- [Node.js](https://nodejs.org/) v16.9.0 ou supérieur
- Un bot Discord créé sur le [portail développeur](https://discord.com/developers/applications)

---

## ⚙️ Installation

```bash
# 1. Cloner / décompresser le projet
cd ls-custom-bot

# 2. Installer les dépendances
npm install

# 3. Configurer les variables d'environnement
# Copier .env.example en .env et remplir les valeurs
copy .env.example .env
```

### ⚠️ Activer les Intents sur le portail Discord
1. Va sur [discord.com/developers/applications](https://discord.com/developers/applications)
2. Sélectionne ton application → **Bot**
3. Active **SERVER MEMBERS INTENT** (obligatoire pour le système de bienvenue)
4. Active **MESSAGE CONTENT INTENT**
5. Sauvegarde

### Remplir le fichier `.env`

> 💡 **Activer le mode développeur Discord** : Paramètres → Avancé → Mode développeur → ON
> Ensuite, clic droit sur un rôle ou un salon → **Copier l'identifiant**

```
TOKEN=ton_token_bot_discord
CLIENT_ID=id_de_ton_application

# ID de ton serveur Discord (clic droit sur le serveur > Copier l'identifiant)
GUILD_ID=id_de_ton_serveur_discord

# IDs des rôles (clic droit sur le rôle > Copier l'identifiant)
ROLE_RH=id_du_role_rh
ROLE_DIRECTION=id_du_role_direction
ROLE_PDG=id_du_role_pdg
ROLE_EMPLOYE=id_du_role_employe

# IDs des salons (clic droit sur le salon > Copier l'identifiant)
SALON_LOGS=id_du_salon_logs
SALON_RH=id_du_salon_rh
SALON_ANNONCES=id_du_salon_annonces
SALON_SANCTIONS=id_du_salon_sanctions
```

---

## 🚀 Démarrage

```bash
# Déployer les commandes slash sur le serveur
npm run deploy

# Démarrer le bot
npm start
```

---

## 📖 Commandes disponibles

### 🌐 Générales
| Commande | Description | Permission |
|---|---|---|
| `/info` | Présentation de Ls Custom | Tous |
| `/organigramme` | Hiérarchie de l'entreprise | Tous |
| `/reglement` | Règlement intérieur | Tous |
| `/aide` | Liste des commandes | Tous |
| `/annonce` | Publier une annonce officielle | RH |

### 👔 Ressources Humaines
| Commande | Description | Permission |
|---|---|---|
| `/embaucher` | Embaucher un nouveau membre | RH |
| `/licencier` | Licencier un employé | RH |
| `/promotion` | Promouvoir un employé | RH |
| `/sanction` | Sanctionner un employé | RH |
| `/fiche` | Consulter la fiche d'un employé | RH / Soi-même |
| `/salaire voir` | Grille des salaires | Tous |
| `/salaire verser` | Enregistrer un versement | RH |
| `/conge demande` | Faire une demande de congé | Employé |
| `/conge valider` | Valider/Refuser un congé | RH |
| `/reunion` | Planifier une réunion | RH |

### ⚙️ Opérations
| Commande | Description | Permission |
|---|---|---|
| `/service prise` | 🟢 Prendre son service | Employé |
| `/service pause` | 🟡 Mettre le service en pause | Employé |
| `/service reprise` | 🔵 Reprendre après une pause | Employé |
| `/service fin` | 🔴 Terminer son service + bilan | Employé |
| `/livraison debut` | Démarrer une livraison | Employé |
| `/livraison fin` | Terminer une livraison | Employé |
| `/stock voir` | Consulter l'inventaire | Tous |
| `/stock ajouter` | Ajouter au stock | RH |
| `/stock retirer` | Retirer du stock | RH |
| `/contrat creer` | Créer un contrat client | RH |
| `/contrat annuler` | Annuler un contrat | RH |
| `/rapport` | Soumettre un rapport d'activité | Employé |

---

## 📁 Structure du projet

```
ls-custom-bot/
├── src/
│   ├── commands/
│   │   ├── general/       # Commandes accessibles à tous
│   │   ├── rh/            # Commandes RH / Direction
│   │   └── operations/    # Commandes opérationnelles
│   ├── events/            # Événements Discord
│   ├── utils/             # Outils (embeds, permissions)
│   ├── config.js          # Configuration centrale
│   ├── index.js           # Point d'entrée
│   └── deploy-commands.js # Script de déploiement
├── .env                   # Variables d'environnement (à créer)
├── .env.example           # Exemple de config
└── package.json
```

---

## 🎨 Personnalisation

Tout est centralisé dans `src/config.js` :
- Modifier les **grades** et **salaires**
- Changer les **couleurs** des embeds
- Mettre à jour les **IDs** des rôles et salons

---

*Ls Custom Corp. — GTA RP*
