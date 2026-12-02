import type { Messages } from './it'

/** English strings. Plurals use i18next suffixes (`_one`, `_other`). */
export const en: Messages = {
  languageName: 'English',
  duration: {
    seconds: '{{s}} s',
    minutes: '{{m}} min',
    minutesSeconds: '{{m}} min {{s}} s'
  },
  preset: {
    stopwatch: 'counts up, no limit',
    singleGolden: '{{work}}, then golden score',
    single: '1 round of {{work}}',
    rounds: '{{count}} rounds of {{work}}',
    unlimited: 'rounds of {{work}}',
    rest: '{{rest}} rest',
    noRest: 'no rest',
    goldenAtEnd: 'golden score after each round',
    endless: 'endless'
  },
  keys: {
    ok: 'OK'
  },
  steps: {
    minus1m: '−1m',
    minus30s: '−30s',
    plus30s: '+30s',
    minus10s: '−10s',
    plus10s: '+10s',
    plus1m: '+1m',
    minus1: '−1',
    plus1: '+1',
    minus5s: '−5s',
    plus5s: '+5s'
  },
  delta: {
    seconds: '{{sign}}{{s}} s',
    minutes: '{{sign}}{{m}} min'
  },
  presets: {
    title: 'Presets',
    openMat: 'Open mat',
    save: 'Save settings',
    saved: 'Preset “{{name}}” saved',
    exists: 'These settings are already in preset “{{name}}”',
    delete: 'Delete preset “{{name}}”',
    deleteTitle: 'Delete this preset?',
    deleteConfirm: 'Delete',
    deleted: 'Preset “{{name}}” deleted',
    cancel: 'Cancel'
  },
  clock: {
    title: 'Is the time right?',
    hint: 'Fix it with the arrows, then press OK. If it is right, just press OK.',
    increase: 'Increase',
    decrease: 'Decrease',
    legend: { change: 'Change', field: 'Hours / minutes', confirm: 'Confirm' }
  },
  setup: {
    modeRounds: 'Rounds',
    modeStopwatch: 'Stopwatch',
    work: 'Round time',
    rest: 'Rest',
    rounds: 'Rounds',
    prep: 'Get ready',
    unlimited: 'Unlimited rounds',
    start: 'Start',
    soundOff: 'Sound off',
    legend: {
      move: 'Navigate',
      select: 'Select',
      start: 'Start',
      settings: 'Settings'
    }
  },
  timer: {
    round: 'ROUND {{round}}',
    roundOf: 'ROUND {{round}} / {{total}}',
    phase: {
      prep: 'GET READY',
      work: 'FIGHT',
      rest: 'REST',
      golden: 'GOLDEN SCORE',
      stopwatch: 'STOPWATCH',
      timeUp: "TIME'S UP",
      done: 'FINISHED'
    },
    paused: 'PAUSED',
    next: {
      round: 'then round {{round}}',
      rest: 'then {{time}} rest',
      golden: 'then golden score',
      lastRound: 'last round'
    },
    legend: {
      pause: 'Pause',
      seek: '−/+ 10 s',
      skip: '−/+ 1 min',
      nextRest: 'Next rest ±30 s',
      menu: 'Menu',
      exit: 'Exit (press twice)',
      toSetup: 'Back to setup'
    },
    completed: 'rounds completed',
    adjusted: {
      prep: 'Countdown {{delta}}',
      work: 'Round {{delta}}',
      rest: 'Rest {{delta}}',
      nextRest: 'Next rest: {{time}}'
    },
    exitHint: 'Press Back again to exit'
  },
  menu: {
    title: 'Menu',
    close: 'Close',
    pause: 'Pause',
    resume: 'Resume',
    skip: { prep: 'Skip countdown', work: 'End round', rest: 'Skip rest', countUp: 'Stop' },
    restart: {
      prep: 'Restart countdown',
      work: 'Restart round',
      rest: 'Restart rest',
      countUp: 'Reset to zero'
    },
    nextRest: 'Rest for the next rounds',
    golden: 'Go to golden score',
    unlimitedOn: 'Unlimited rounds',
    unlimitedOff: 'Back to {{count}} rounds',
    end: 'End session'
  },
  timeUp: { title: "Time's up", golden: 'Golden score', next: 'Continue', finish: 'Finish' },
  done: {
    title: 'Session complete',
    summary: '{{count}} rounds · {{total}} total',
    summary_one: '{{count}} round · {{total}} total',
    stopwatch: 'Stopwatch · {{total}}',
    restart: 'Start again',
    continueUnlimited: 'Continue with unlimited rounds',
    setup: 'Setup'
  },
  settings: {
    title: 'Settings',
    sound: 'Sound',
    on: 'On',
    off: 'Off',
    textSize: 'Text size',
    percent: '{{value}}%',
    textSmaller: '−10%',
    textLarger: '+10%',
    theme: 'Theme',
    dark: 'Dark',
    light: 'Light',
    language: 'Language',
    time: 'Time',
    adjustTime: 'Adjust',
    close: 'Close'
  }
}
