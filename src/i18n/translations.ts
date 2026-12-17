export type Language = 'id' | 'en';

export const LANGUAGE_STORAGE_KEY = 'reruntuhan_langit_lang';

export function getSavedLanguage(): Language {
  if (typeof window === 'undefined') return 'id';
  try {
    const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return raw === 'en' ? 'en' : 'id';
  } catch {
    return 'id';
  }
}

export function saveLanguage(lang: Language): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

export interface TranslationStrings {
  pageTitle: string;
  loadingAssets: string;
  loadErrorTitle: string;
  langLabel: string;
  // Title Screen
  gameTitle: string;
  gameSubtitle: string;
  startGame: string;
  controlsHint: string;
  createdBy: string;
  // HUD
  regionWord: string;
  relicsLabel: string;
  distanceLabel: string;
  timeLabel: string;
  enemiesLabel: string;
  muteTitle: string;
  unmuteTitle: string;
  touchControlsTitle: string;
  touchShort: string;
  debugTitle: string;
  debugShort: string;
  pauseTitle: string;
  // Pause Overlay
  pausedTitle: string;
  pausedDesc: (region: number) => string;
  resumeGame: string;
  restartFromStart: string;
  // Level Complete Overlay
  regionClearedTitle: (region: number) => string;
  regionClearedDesc: string;
  nextLevel: string;
  // Game Over Overlay
  gameOverTitle: string;
  gameOverDesc: (region: number) => string;
  tryAgain: string;
  // Touch Controls
  moveLeftAria: string;
  moveRightAria: string;
  crouchLabel: string;
  jumpLabel: string;
  attackLabel: string;
  // Debug Panel
  debugPanelTitle: string;
  closeDebugAria: string;
  modeAuto: string;
  modeManual: string;
  fireFireball: string;
  finishPanelBtn: string;
  nextRegionBtn: string;
  prevFrameAria: string;
  nextFrameAria: string;
  playFrame: string;
  pauseFrame: string;
  replayAnim: string;
  showPivotLabel: string;
  showHitboxLabel: string;
  facingLabel: string;
  facingRight: string;
  facingLeft: string;
  sizeLabel: string;
  attackScaleLabel: string;
  fireballsLabel: string;
}

export const TRANSLATIONS: Record<Language, TranslationStrings> = {
  id: {
    pageTitle: 'Reruntuhan Langit — 2D Pixel Art Platformer',
    loadingAssets: 'Memuat Aset Pixel...',
    loadErrorTitle: 'Gagal Memuat Aset',
    langLabel: 'Bahasa',
    gameTitle: 'RERUNTUHAN LANGIT',
    gameSubtitle:
      'Jelajahi padang reruntuhan kuno, lompati pulau melayang, dan kumpulkan relik langit menuju altar suci.',
    startGame: 'MULAI BERMAIN',
    controlsHint: 'A/D Gerak · W/Space Lompat · S Jongkok · J/Z Attack · Esc Jeda',
    createdBy: 'Dibuat oleh',
    regionWord: 'Wilayah',
    relicsLabel: 'Relik',
    distanceLabel: 'Jarak',
    timeLabel: 'Waktu',
    enemiesLabel: 'Musuh',
    muteTitle: 'Bisukan Suara',
    unmuteTitle: 'Aktifkan Suara',
    touchControlsTitle: 'Tombol Sentuh di Layar',
    touchShort: 'Sentuh',
    debugTitle: 'Panel Uji Animasi & Pivot',
    debugShort: 'Uji Sprite',
    pauseTitle: 'Jeda (Esc)',
    pausedTitle: 'Permainan Dijeda',
    pausedDesc: (region) =>
      `Wilayah ${region} — Tekan Esc untuk melanjutkan atau mulai ulang dari awal.`,
    resumeGame: 'Lanjutkan',
    restartFromStart: 'MULAI ULANG DARI AWAL',
    regionClearedTitle: (region) => `WILAYAH ${region} TERLEWATI!`,
    regionClearedDesc:
      'Altar kuno telah aktif. Perjalanan berlanjut ke zona reruntuhan berikutnya dengan ancaman yang menanti.',
    nextLevel: 'LEVEL SELANJUTNYA',
    gameOverTitle: 'Energi Habis',
    gameOverDesc: (region) =>
      `Tumbang di Wilayah ${region}. Bangkit kembali dari awal untuk menaklukkan reruntuhan!`,
    tryAgain: 'Coba Lagi',
    moveLeftAria: 'Gerak Kiri',
    moveRightAria: 'Gerak Kanan',
    crouchLabel: 'Jongkok',
    jumpLabel: 'Lompat',
    attackLabel: 'Attack',
    debugPanelTitle: 'Uji Animasi & Wilayah',
    closeDebugAria: 'Tutup Panel Uji',
    modeAuto: 'Otomatis',
    modeManual: 'Uji Manual',
    fireFireball: 'Tembak Bola Api',
    finishPanelBtn: 'Panel Finish',
    nextRegionBtn: 'Wilayah +1',
    prevFrameAria: 'Frame Sebelumnya',
    nextFrameAria: 'Frame Berikutnya',
    playFrame: 'Putar',
    pauseFrame: 'Jeda Frame',
    replayAnim: 'Ulangi Animasi',
    showPivotLabel: 'Tampilkan Pivot',
    showHitboxLabel: 'Tampilkan Hitbox Fisika',
    facingLabel: 'Arah',
    facingRight: 'Kanan (1)',
    facingLeft: 'Kiri (-1)',
    sizeLabel: 'Ukuran',
    attackScaleLabel: 'Skala Serang',
    fireballsLabel: 'Bola Api',
  },
  en: {
    pageTitle: 'Sky Ruins — 2D Pixel Art Platformer',
    loadingAssets: 'Loading Pixel Assets...',
    loadErrorTitle: 'Failed to Load Assets',
    langLabel: 'Language',
    gameTitle: 'SKY RUINS',
    gameSubtitle:
      'Explore ancient sky-swept ruins, leap across floating islands, and gather sky relics toward the sacred altar.',
    startGame: 'START GAME',
    controlsHint: 'A/D Move · W/Space Jump · S Crouch · J/Z Attack · Esc Pause',
    createdBy: 'Created by',
    regionWord: 'Region',
    relicsLabel: 'Relics',
    distanceLabel: 'Distance',
    timeLabel: 'Time',
    enemiesLabel: 'Enemies',
    muteTitle: 'Mute Audio',
    unmuteTitle: 'Unmute Audio',
    touchControlsTitle: 'On-Screen Touch Controls',
    touchShort: 'Touch',
    debugTitle: 'Sprite & Pivot Inspector',
    debugShort: 'Sprite Lab',
    pauseTitle: 'Pause (Esc)',
    pausedTitle: 'Game Paused',
    pausedDesc: (region) =>
      `Region ${region} — Press Esc to resume or restart from the beginning.`,
    resumeGame: 'Resume',
    restartFromStart: 'RESTART FROM START',
    regionClearedTitle: (region) => `REGION ${region} CLEARED!`,
    regionClearedDesc:
      'The ancient altar is active. Journey onward into the next ruin zone ahead.',
    nextLevel: 'NEXT LEVEL',
    gameOverTitle: 'Out of Energy',
    gameOverDesc: (region) =>
      `Fallen in Region ${region}. Rise again from the start to conquer the ruins!`,
    tryAgain: 'Try Again',
    moveLeftAria: 'Move Left',
    moveRightAria: 'Move Right',
    crouchLabel: 'Crouch',
    jumpLabel: 'Jump',
    attackLabel: 'Attack',
    debugPanelTitle: 'Sprite & Region Lab',
    closeDebugAria: 'Close Inspector Panel',
    modeAuto: 'Auto',
    modeManual: 'Manual',
    fireFireball: 'Fire Fireball',
    finishPanelBtn: 'Finish Panel',
    nextRegionBtn: 'Region +1',
    prevFrameAria: 'Previous Frame',
    nextFrameAria: 'Next Frame',
    playFrame: 'Play',
    pauseFrame: 'Pause Frame',
    replayAnim: 'Replay Animation',
    showPivotLabel: 'Show Pivot',
    showHitboxLabel: 'Show Physics Hitbox',
    facingLabel: 'Facing',
    facingRight: 'Right (1)',
    facingLeft: 'Left (-1)',
    sizeLabel: 'Size',
    attackScaleLabel: 'Attack Scale',
    fireballsLabel: 'Fireballs',
  },
};
