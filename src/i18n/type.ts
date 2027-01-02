export type Dictionary = {
  appName: string
  skip: string
  nav: { today: string; lookup: string; show: string; settings: string }
  cultureTitle: string
  pairTitle: string
  pairLead: string
  uncheckedBanner: string
  due: (count: number) => string
  practiceNow: string
  showEmergency: string
  situations: string
  depth: { core: string; sample: string; starter: string }
  search: string
  cultureForSituation: string
  showThis: string
  back: string
  context: string
  play: string
  speedTitle: string
  speedAuto: string
  speed70: string
  speed85: string
  speed100: string
  tempoSlow: string
  tempoNormal: string
  speedAutoHint: (percent: number) => string
  speedFixedHint: (percent: number) => string
  speedShown: (percent: number) => string
  unchecked: string
  audioVi: string
  audioViMale: string
  audioPt: string
  audioPtMale: string
  audioPtDaisy: string
  audioPtGracie: string
  audioPtTammie: string
  audioPtClaribel: string
  audioDe: string
  audioDeHigh: string
  audioDeFemale: string
  audioEn: string
  audioEnMale: string
  audioOffline: string
  regionSouth: string
  regionNorth: string
  addressTitle: string
  record: string
  stop: string
  playMine: string
  playModel: string
  micHint: string
  micDenied: string
  pitchTitle: string
  pitchModel: string
  pitchYou: string
  pitchEmpty: string
  pitchNoModel: string
  repeatFeedback: {
    melody: string
    rhythm: string
    /** Words bar label: local speech recognition. */
    words: string
    pass: string
    part: string
    off: string
    stars: (count: number) => string
    starsInfo: string
    starsTitle: string
    starsHint: string
    barsFit: string
    unclear: string
    noWordTimes: string
    tooShort: string
    quiet: string
    file: string
    otherSentence: string
    few: string
    modelGap: (word: string) => string
    again: string
    sequential: string
    backSentence: string
    back: string
    northern: string
    toneTap: string
    creak: string
    target: string
    you: { rising: string; falling: string; level: string; dipping: string }
    should: { rising: string; falling: string; level: string; dipping: string }
    expect: { rising: string; falling: string; level: string; dipping: string }
    tone: { ngang: string; huyen: string; sac: string; hoi: string; nga: string; nang: string }
    toneShape: { ngang: string; huyen: string; sac: string; hoi: string; nga: string; nang: string }
  }
  shape: {
    level: string
    rising: string
    falling: string
    dipping: string
    unknown: string
    similar: string
    apart: string
  }
  listen: string
  recall: string
  listenPrompt: string
  recallPrompt: string
  scratch: string
  reveal: string
  correct: string
  wrong: string
  next: string
  again: string
  hard: string
  good: string
  easy: string
  sessionEmpty: string
  needPair: string
  progress: (index: number, total: number) => string
  study: {
    info: string
    title: string
    learned: (sentences: number, words: number) => string
    reviewed: (count: number) => string
    kept: (percent: number) => string
    learnedLabel: string
    reviewedLabel: string
    keptLabel: string
    learnedHint: string
    reviewedHint: string
    keptHint: string
  }
  forOther: string
  showPurpose: string
  hideGloss: string
  showGloss: string
  showNote: string
  hideNote: string
  cultureLead: string
  sources: string
  accessed: string
  infoStale: string
  settingsTitle: string
  uiLanguage: string
  uiGerman: string
  uiSource: string
  viRegion: string
  retention: string
  personalNote: string
  personalNoteHelp: string
  exportLabel: string
  importLabel: string
  importOk: string
  importBad: string
  importNewer: string
  importFuture: string
  importSkipped: (count: number) => string
  importSummary: (cards: number, from: string | null, to: string | null, hasNote: boolean) => string
  importBackup: string
  importNoteKept: string
  importNoteReplaced: string
  exportNote: string
  exportNoteHint: string
  confirmImport: string
  confirmReset: string
  cancel: string
  resetAsk: string
  backupDownload: string
  voicesTitle: string
  voicesVi: string
  voicesCc: string
  voicesNc: string
  voicesChanged: string
  offlineLoad: string
  offlineReload: string
  highlightTitle: string
  highlightHint: string
  skipWords: string
  skipWordsRemember: string
  skipWordsInfo: string
  skipWordsTitle: string
  skipWordsHint: string
  skipWordsSetting: string
  wordDots: string
  glossUnchecked: string
  offlineReady: string
  offlineRetry: string
  offlineFull: string
  offlineKeep: string
  offlineMissing: (count: number) => string
  offlineProgress: (have: number, total: number) => string
  voicesSlow: string
  voicesNotice: string
  reset: string
  resetOk: string
  persist: string
  persistOk: string
  persistNo: string
  installHome: string
  installIos: string
  privacy: string
  loading: string
  speechProgress: (language: string, percent: number) => string
  speechFallback: string
  speechOffer: (language: string, megabytes: number) => string
  speechOfferSave: (language: string, megabytes: number) => string
  speechLoad: string
  speechCancel: string
  speechStoredTitle: string
  speechForget: (language: string, megabytes: number) => string
  storageError: string
  version: string
  exampleAudio: string
  aboutLine: string
  infoOpen: string
  infoClose: string
  readAloud: string
  readAloudStop: string
  pairNote: string
  noResults: string
  phrases: (count: number) => string
  learnToday: string
  wordsFirst: string
  wordPrompt: string
  wordIntro: string
  wordIntroStep: (index: number, total: number) => string
  wordGloss: string
  wordIpa: string
  wordReplay: string
  wordSpeedTitle: string
  wordSpeedHint: string
  wordRight: string
  wordWrong: (meaning: string) => string
  todayWords: (count: number) => string
  sentencesAfterWords: (count: number) => string
  missingWord: (word: string) => string
  reviewCard: (count: number) => string
  reviewNone: string
  learnNew: string
  learnNewHint: string
  lookupCard: string
  lookupHint: string
  showCard: string
  showHint: string
  sessionLength: string
  onboardingKicker: string
  onboardingTitle: string
  sameChoice: string
  sameChoiceLead: string
  appLangTitle: string
  appLangHint: string
  appLangContinue: string
  targetLangTitle: string
  targetLangHint: string
  targetLangBody: string
  addLanguage: string
  sameLangHint: string
  notSelected: string
  scriptTitle: string
  scriptHint: string
  voiceTitle: string
  voiceMann1: string
  voiceMann2: string
  voiceFrauNorth: string
  voiceMann: string
  voiceFrau: string
  voiceFrauDaisy: string
  voiceFrauGracie: string
  voiceFrauTammie: string
  voiceFrauClaribel: string
  voiceMannHigh: string
  voiceMannMid: string
  voicePreview: string
  deviceVoiceTitle: string
  deviceVoiceHint: string
  deviceVoiceLabel: string
  deviceVoiceBundled: string
  deviceVoicePreview: string
  voiceViNote: string
  voiceEnNote: string
  voiceDeNote: string
  voicePtNote: string
  voiceHint: string
  voiceHintClose: string
  cardsReset: (count: number) => string
  continueOn: string
  ifThen: string
  everyPair: string
  missingLine: string
  stepSlow: (index: number, total: number) => string
  stepNormal: (index: number, total: number) => string
  stepRepeat: (index: number, total: number) => string
  stepUnderstand: (index: number, total: number) => string
  stepRecall: (index: number, total: number) => string
  visibleTitle: string
  recallTitle: string
  newStays: string
  sessionKicker: string
  noReviewWasDue: string
  sessionNewCount: (count: number) => string
  playingSlow: string
  playingNormal: string
  replaySlow: string
  playNormal: string
  playSlow: string
  saidIt: string
  micSkipped: string
  meaningPrompt: string
  afterChoice: string
  rateAgain: string
  rateSoon: string
  rateLater: string
  rateMuchLater: string
  rateHint: string
  inMinutes: (count: number) => string
  inHours: (count: number) => string
  inDays: (count: number) => string
  tomorrow: string
  sessionDone: string
  sessionCount: (count: number) => string
  tomorrowReviews: string
  anotherSession: string
  done: string
  uncheckedCalm: string
  directionKept: string
  playing: string
  lookupTitle: string
  noReviews: string
  noNewToday: string
  reviewTitle: string
  startLead: (fresh: number, due: number, afterWords?: number) => string
  whoKicker: string
  whoTitle: string
  whoCount: (count: number) => string
  whoShared: string
  personAdd: string
  personNameAsk: string
  personNameHint: string
  personNameEmpty: string
  personGone: string
  personSave: string
  personRename: string
  personDelete: string
  personDeleteAsk: string
  personLimit: string
  personLevel: string
  personLearns: (language: string) => string
  personNoLang: string
  exportAll: string
  importReplace: string
  importAdd: string
  importAddName: string
  importReplaceAll: string
  importAllAsk: string
  importAllNotesCleared: string
  importAllNotesReplaced: string
  importAllConfirmTitle: string
  importAllConfirmBody: string
  importAllConfirm: string
  exportAllHint: string
  importPeople: (count: number) => string
  moreTarget: string
  moreTargetHint: string
  resetPerson: string
  resetPersonAsk: string
}
