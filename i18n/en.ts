export const en = {
  units: { h: 'h', m: 'm', s: 's' },
  quickStart: 'Quick start',
  customTime: 'Custom time...',
  go: 'Go',
  quickLabel: (duration: string) => `Quick · ${duration}`,

  start: 'Start',
  pause: 'Pause',
  resume: 'Resume',
  reset: 'Reset',
  restart: 'Restart',

  bubbleOpacity: 'Bubble opacity',
  showStartCount: 'Show set count',
  vibrateOnFinish: 'Vibrate when finished',
  floatOverApps: 'Float over other apps',
  overlayPromptTitle: 'Keep your timers in sight',
  overlayPromptMessage:
    'OverTimer can show your timers as floating bubbles over other apps. On the next screen, find OverTimer and allow it to display over other apps. You can change this later in the options.',
  overlayPromptEnable: 'Enable',
  overlayPromptLater: 'Not now',
  notificationActive: (n: number) => (n === 1 ? '1 active timer' : `${n} active timers`),

  savedTimers: 'Saved Timers',
  addNew: '+ New',
  noSavedTimers: 'No saved timers yet',
  noSavedTimersHint: 'Create a timer and save it for quick access',

  scrollPrevious: 'Show previous timers',
  scrollNext: 'Show more timers',

  limitTitle: 'Timer limit reached',
  limitMessage: (max: number) =>
    `You can run up to ${max} timers at the same time. Close one to open another.`,
  limitInline: (max: number) => `${max} timers running — close one to add another`,

  deleteTitle: 'Delete Timer',
  deleteConfirm: (title: string) => `Are you sure you want to delete "${title}"?`,
  deleteConfirmShort: (title: string) => `Delete "${title}"?`,
  delete: 'Delete',
  cancel: 'Cancel',

  newTimer: 'New Timer',
  titleOptional: 'Title (optional)',
  titlePlaceholder: 'e.g. Rest between sets',
  duration: 'Duration',
  saveTimer: 'Save Timer',

  menuReset: 'Reset',
  menuResetCounter: 'Reset ×',
  menuClose: 'Close',

  adPlaceholder: 'Ad Banner (native only)',
};

export type Translations = typeof en;
