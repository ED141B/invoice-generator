# Invoice Generator

![Aperçu de l'application](public/screenshot.png)

Application web pour créer, éditer et imprimer des factures professionnelles, des reçus et des notes de frais — sans inscription. Les documents sont enregistrés dans votre navigateur ; seul l'assistant vocal, optionnel, utilise un service externe (Google Gemini).

Conçue pour les freelances et les petites entreprises françaises et suisses.

---

## Fonctionnalités

### Documents
- **Factures (France, EUR)** — numérotation automatique, TVA par ligne, remise, franchise en base ou autoliquidation, mentions légales françaises
- **Devis (France et Suisse)** — validité, gratuit ou payant, zone de signature, transformation en facture
- **Avoirs (France et Suisse)** — créés depuis une facture sauvegardée, avec la référence de la facture d'origine
- **Factures (Suisse, CHF)** — TVA suisse et QR-facture (récépissé et section paiement)
- **Reçus** — génération rapide depuis les informations expéditeur existantes
- **Notes de frais (Suisse, CHF)** — saisie HT ou TTC, taux de TVA suisses, date d'archivage
- **Reçus d'association (Suisse, CHF)** — remboursement de frais pour associations à but non lucratif

> Les mentions légales sont une aide à la rédaction : faites valider vos modèles par un comptable. L'application n'envoie pas de factures électroniques via une plateforme agréée.

### Chatbot vocal (IA)
- Dictez votre facture à voix haute : l'IA (Google Gemini) remplit les champs automatiquement
- Le texte dicté ou saisi dans le chatbot est envoyé à Google Gemini avec votre clé API. Selon le navigateur, la reconnaissance vocale peut aussi envoyer l'audio à un service externe
- La clé API est enregistrée uniquement dans votre navigateur

### Gestion des documents
- Sauvegarde locale dans le navigateur (localStorage)
- Chargement, duplication et renommage des documents sauvegardés
- Aperçu en temps réel côte à côte avec le formulaire
- Impression directe depuis le navigateur

### Interface
- Transitions animées entre les pages
- Mode saisie manuelle ou mode chatbot au choix
- Thème clair / cohérent avec les variables CSS du système

---

## Stack technique

| Outil | Rôle |
|---|---|
| React 19 + TypeScript | Interface et logique |
| Vite | Build et dev server |
| Tailwind CSS v4 | Styles |
| Shadcn/UI | Composants UI |
| AI SDK (Vercel) + Google Gemini | Chatbot vocal |
| Lucide React | Icônes |
| SwissQRBill | QR-facture suisse |

---

## Installation

> Réservée à l'auteur et aux personnes ayant son autorisation (voir [Licence](#licence)).

```bash
git clone https://github.com/ED141B/invoice-generator.git
cd invoice-generator
npm install
npm run dev
```

Ouvrez [http://localhost:5173](http://localhost:5173) dans votre navigateur.

---

## Utilisation du chatbot vocal

1. Cliquez sur **Créer une facture** depuis l'accueil
2. Cliquez sur l'icône micro dans le chatbot
3. Dictez par exemple : *"Client Dupont SARL, 3 jours de développement à 600 euros, TVA 20%"*
4. La facture se remplit automatiquement

> La première fois, l'application vous demande votre clé API Google Gemini. Elle est enregistrée uniquement dans votre navigateur et n'est transmise qu'à Google, pour utiliser Gemini.

---

## Lancer les vérifications avant de pousser

```bash
npm run build   # TypeScript + build de production
npm run lint    # ESLint
```

---

## Licence

Propriétaire — tous droits réservés. Copie, réutilisation et redistribution interdites. Voir [LICENSE](LICENSE).

Les bibliothèques utilisées restent soumises à leur propre licence.
