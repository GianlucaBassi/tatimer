/** Italian strings (default language). This object defines the keys every language must provide. */
export const it = {
  languageName: 'Italiano',
  duration: {
    seconds: '{{s}} s',
    minutes: '{{m}} min',
    minutesSeconds: '{{m}} min {{s}} s'
  },
  preset: {
    stopwatch: 'conta in avanti, senza limite',
    singleGolden: '{{work}}, poi golden score',
    single: '1 round da {{work}}',
    rounds: '{{count}} round da {{work}}',
    unlimited: 'round da {{work}}',
    rest: 'riposo {{rest}}',
    noRest: 'senza riposo',
    goldenAtEnd: 'golden score a fine round',
    endless: 'senza fine'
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
    title: 'Preset',
    openMat: 'Open mat',
    save: 'Salva configurazione',
    saved: 'Preset «{{name}}» salvato',
    exists: 'Queste impostazioni sono già nel preset «{{name}}»',
    delete: 'Elimina il preset «{{name}}»',
    deleteTitle: 'Eliminare il preset?',
    deleteConfirm: 'Elimina',
    deleted: 'Preset «{{name}}» eliminato',
    cancel: 'Annulla'
  },
  clock: {
    title: "L'orario è corretto?",
    hint: 'Correggilo con le frecce, poi premi OK. Se è giusto, premi subito OK.',
    increase: 'Aumenta',
    decrease: 'Diminuisci',
    legend: { change: 'Cambia', field: 'Ore / minuti', confirm: 'Conferma' }
  },
  setup: {
    modeRounds: 'Round',
    modeStopwatch: 'Cronometro',
    work: 'Durata del round',
    rest: 'Riposo',
    rounds: 'Round',
    prep: 'Preparazione',
    unlimited: 'Round a oltranza',
    start: 'Avvia',
    soundOff: 'Suoni disattivati',
    legend: {
      move: 'Naviga',
      select: 'Seleziona',
      start: 'Avvia',
      settings: 'Impostazioni'
    }
  },
  timer: {
    round: 'ROUND {{round}}',
    roundOf: 'ROUND {{round}} / {{total}}',
    phase: {
      prep: 'PREPARATI',
      work: 'LOTTA',
      rest: 'RIPOSO',
      golden: 'GOLDEN SCORE',
      stopwatch: 'CRONOMETRO',
      timeUp: 'TEMPO SCADUTO',
      done: 'FINE'
    },
    paused: 'PAUSA',
    next: {
      round: 'poi round {{round}}',
      rest: 'poi {{time}} di riposo',
      golden: 'poi golden score',
      lastRound: 'ultimo round'
    },
    legend: {
      pause: 'Pausa',
      seek: '−/+ 10 s',
      skip: '−/+ 1 min',
      nextRest: 'Prossimo riposo ±30 s',
      menu: 'Menu',
      exit: 'Esci (premi due volte)',
      toSetup: 'Torna alla configurazione'
    },
    completed: 'round completati',
    adjusted: {
      prep: '{{delta}} alla preparazione',
      work: '{{delta}} al round',
      rest: '{{delta}} al riposo',
      nextRest: 'Prossimo riposo: {{time}}'
    },
    exitHint: 'Premi di nuovo Indietro per terminare'
  },
  menu: {
    title: 'Menu',
    close: 'Chiudi',
    pause: 'Pausa',
    resume: 'Riprendi',
    skip: {
      prep: 'Salta la preparazione',
      work: 'Termina il round',
      rest: 'Salta il riposo',
      countUp: 'Termina'
    },
    restart: {
      prep: 'Ricomincia la preparazione',
      work: 'Ricomincia il round',
      rest: 'Ricomincia il riposo',
      countUp: 'Riparti da zero'
    },
    nextRest: 'Riposo dei prossimi round',
    golden: 'Passa al golden score',
    unlimitedOn: 'Continua a oltranza',
    unlimitedOff: 'Torna a {{count}} round',
    end: 'Termina allenamento'
  },
  timeUp: { title: 'Tempo scaduto', golden: 'Golden score', next: 'Continua', finish: 'Fine' },
  done: {
    title: 'Allenamento terminato',
    summary: '{{count}} round · {{total}} in totale',
    summary_one: '{{count}} round · {{total}} in totale',
    stopwatch: 'Cronometro · {{total}}',
    restart: 'Ricomincia',
    continueUnlimited: 'Continua a oltranza',
    setup: 'Configurazione'
  },
  settings: {
    title: 'Impostazioni',
    sound: 'Suoni',
    on: 'Attivi',
    off: 'Disattivati',
    textSize: 'Dimensione testo',
    percent: '{{value}}%',
    textSmaller: '−10%',
    textLarger: '+10%',
    theme: 'Tema',
    dark: 'Scuro',
    light: 'Chiaro',
    language: 'Lingua',
    time: 'Orario',
    adjustTime: 'Regola',
    close: 'Chiudi'
  }
}

export type Messages = typeof it
