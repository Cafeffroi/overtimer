import type { Translations } from "./en";

export const fr: Translations = {
  units: { h: "h", m: "min", s: "s" },
  quickStart: "Lancement rapide",
  customTime: "Durée personnalisée...",
  go: "Go",
  quickLabel: (duration) => `Rapide · ${duration}`,

  start: "Démarrer",
  pause: "Pause",
  resume: "Reprendre",
  reset: "Réinit.",
  restart: "Relancer",

  bubbleOpacity: "Opacité des bulles",
  showStartCount: "Afficher le nombre de séries",
  vibrateOnFinish: "Vibrer à la fin",
  floatOverApps: "Bulles par-dessus les autres applis",
  overlayPromptTitle: "Gardez vos minuteurs sous les yeux",
  overlayPromptMessage:
    "OverTimer peut afficher vos minuteurs dans des bulles flottantes par-dessus les autres applis. Sur l'écran suivant, trouvez OverTimer et autorisez la superposition. Vous pourrez changer d'avis dans les options.",
  overlayPromptEnable: "Activer",
  overlayPromptLater: "Plus tard",
  notificationActive: (n) => (n === 1 ? "1 minuteur actif" : `${n} minuteurs actifs`),

  savedTimers: "Minuteurs enregistrés",
  addNew: "+ Nouveau",
  noSavedTimers: "Aucun minuteur enregistré",
  noSavedTimersHint:
    "Créez un minuteur et enregistrez-le pour y accéder rapidement",

  scrollPrevious: "Voir les minuteurs précédents",
  scrollNext: "Voir plus de minuteurs",

  limitTitle: "Limite de minuteurs atteinte",
  limitMessage: (max) =>
    `Vous pouvez lancer jusqu'à ${max} minuteurs en même temps. Fermez-en un pour en ouvrir un autre.`,
  limitInline: (max) =>
    `${max} minuteurs en cours — fermez-en un pour en ajouter`,

  deleteTitle: "Supprimer le minuteur",
  deleteConfirm: (title) => `Voulez-vous vraiment supprimer « ${title} » ?`,
  deleteConfirmShort: (title) => `Supprimer « ${title} » ?`,
  delete: "Supprimer",
  cancel: "Annuler",

  newTimer: "Nouveau minuteur",
  titleOptional: "Titre (facultatif)",
  titlePlaceholder: "ex. Repos entre les séries",
  duration: "Durée",
  saveTimer: "Enregistrer",

  menuReset: "Réinit.",
  menuResetCounter: "Réinit. ×",
  menuClose: "Fermer",

  adPlaceholder: "Bannière pub (natif uniquement)",
};
