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
  scoreLabel: string;
  highestLabel: string;
  muteTitle: string;
  unmuteTitle: string;
  bgmLabel: string;
  bgmOnTitle: string;
  bgmOffTitle: string;
  touchControlsTitle: string;
  touchShort: string;
  debugTitle: string;
  debugShort: string;
  pauseTitle: string;
  retryLevelBtn: string;
  retryLevelShort: string;
  resetProgressBtn: string;
  bossPrefix: string;
  bossGolemName: string;
  bossArchmageName: string;
  bossWyvernName: string;
  bossColossusName: string;
  bossReaperName: string;
  bossDefeatedLabel: string;
  // Magic / Mana Levels & Bonus Sanctuary
  magicStatusPrefix: string;
  fireMagicShort: string;
  iceMagicShort: string;
  manaMagicShort: string;
  magicLevelSummaryTitle: string;
  bonusLevelBadge: string;
  bonusLevelHudHint: string;
  bonusClearedTitle: (region: number) => string;
  bonusClearedDesc: string;
  upgradePromptChoose: string;
  upgradeAppliedBadge: string;
  upgradeSelectFirstHint: string;
  fireUpgradeTitle: string;
  fireUpgradeDesc: string;
  iceUpgradeTitle: string;
  iceUpgradeDesc: string;
  manaUpgradeTitle: string;
  manaUpgradeDesc: string;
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
  // Cleared Levels Menu
  levelSelectBtn: string;
  levelSelectTitle: string;
  levelSelectCount: (count: number) => string;
  levelSelectEmpty: string;
  startRegionOne: string;
  levelClearedBadge: string;
  levelReplayBtn: string;
  levelCurrentBadge: string;
  levelCloseBtn: string;
  // Touch Controls
  moveLeftAria: string;
  moveRightAria: string;
  crouchLabel: string;
  jumpLabel: string;
  attackLabel: string;
  iceAttackBtn: string;
  iceAttackAria: string;
  iceReadyLabel: string;
  shieldBtn: string;
  shieldAria: string;
  shieldActiveBadge: string;
  finalAttackBtn: string;
  finalAttackAria: string;
  iceRainAttackBtn: string;
  iceRainAttackAria: string;
  // Training Arena
  trainingBtn: string;
  trainingBadge: string;
  trainingResetBtn: string;
  trainingCycleBossBtn: string;
  trainingExitBtn: string;
  trainingDummyPrefix: string;
  trainingDummyName: string;
  trainingHint: string;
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
    controlsHint: 'A/D Gerak · W/Space Lompat · S Jongkok · J/Z Api · K/Shift Pelindung · R/Q Es · Esc Jeda',
    createdBy: 'Dibuat oleh',
    regionWord: 'Wilayah',
    relicsLabel: 'Relik',
    distanceLabel: 'Jarak',
    timeLabel: 'Waktu',
    enemiesLabel: 'Musuh',
    scoreLabel: 'Skor',
    highestLabel: 'Tertinggi',
    muteTitle: 'Bisukan Suara',
    unmuteTitle: 'Aktifkan Suara',
    bgmLabel: 'Musik Latar (BGM)',
    bgmOnTitle: 'BGM: Aktif (Klik untuk Nonaktifkan)',
    bgmOffTitle: 'BGM: Nonaktif (Klik untuk Aktifkan)',
    touchControlsTitle: 'Tombol Sentuh di Layar',
    touchShort: 'Sentuh',
    debugTitle: 'Panel Uji Animasi & Pivot',
    debugShort: 'Uji Sprite',
    pauseTitle: 'Jeda (Esc)',
    retryLevelBtn: 'Ulangi Level Ini',
    retryLevelShort: 'Ulang Level',
    resetProgressBtn: 'Reset Progres',
    bossPrefix: 'BOS',
    bossGolemName: 'GOLEM BATU',
    bossArchmageName: 'ARCHMAGE KRISTAL',
    bossWyvernName: 'NAGA BARA',
    bossColossusName: 'KOLOSUS PETIR',
    bossReaperName: 'MALAIKAT BAYANGAN',
    bossDefeatedLabel: 'TUMBANG',
    magicStatusPrefix: 'Sihir',
    fireMagicShort: 'Api',
    iceMagicShort: 'Es',
    manaMagicShort: 'Mana',
    magicLevelSummaryTitle: 'Level Sihir & Mana',
    bonusLevelBadge: 'BONUS · KUIL MANA',
    bonusLevelHudHint: 'Zona Aman · Kumpulkan Kristal Menuju Altar',
    bonusClearedTitle: (region) => `KUIL MANA ${region} TERBUKA!`,
    bonusClearedDesc:
      'Energi suci kuil mengalir kepadamu. Pilih 1 kekuatan sihir atau mana untuk ditingkatkan:',
    upgradePromptChoose: 'Pilih Peningkatan Sihir / Mana:',
    upgradeAppliedBadge: 'MENINGKAT!',
    upgradeSelectFirstHint: 'Pilih salah satu peningkatan sihir di atas untuk melanjutkan.',
    fireUpgradeTitle: 'Sihir Api',
    fireUpgradeDesc: 'Damage Bola Api +5 & tembakan lebih cepat',
    iceUpgradeTitle: 'Sihir Es',
    iceUpgradeDesc: 'Damage Duri Es +4 & cooldown lebih singkat',
    manaUpgradeTitle: 'Kapasitas Mana',
    manaUpgradeDesc: 'Maks Energi +20 & pemulihan Mana Orb lebih besar',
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
    levelSelectBtn: 'PILIH LEVEL',
    levelSelectTitle: 'WILAYAH YANG DILEWATI',
    levelSelectCount: (count) => `${count} Wilayah Selesai`,
    levelSelectEmpty:
      'Belum ada level yang selesai. Selesaikan Wilayah 1 terlebih dahulu untuk membukanya di sini!',
    startRegionOne: 'Mulai Wilayah 1',
    levelClearedBadge: 'Selesai',
    levelReplayBtn: 'Ulangi',
    levelCurrentBadge: 'Aktif',
    levelCloseBtn: 'Tutup',
    moveLeftAria: 'Gerak Kiri',
    moveRightAria: 'Gerak Kanan',
    crouchLabel: 'Jongkok',
    jumpLabel: 'Lompat',
    attackLabel: 'Serang',
    iceAttackBtn: 'Serangan Es',
    iceAttackAria: 'Serangan Es (R atau Q)',
    iceReadyLabel: 'SIAP',
    shieldBtn: 'Pelindung',
    shieldAria: 'Pelindung / Shield (K atau Shift)',
    shieldActiveBadge: 'PELINDUNG',
    finalAttackBtn: 'Serangan Akhir (Api)',
    finalAttackAria: 'Serangan Akhir Api Merah (F)',
    iceRainAttackBtn: 'Serangan Akhir (Hujan Es)',
    iceRainAttackAria: 'Serangan Akhir Hujan Es (G)',
    trainingBtn: 'Latihan',
    trainingBadge: 'LATIHAN',
    trainingResetBtn: 'Reset Target',
    trainingCycleBossBtn: 'Ganti Bos',
    trainingExitBtn: 'Keluar',
    trainingDummyPrefix: 'TARGET',
    trainingDummyName: 'GOLEM LATIHAN',
    trainingHint: 'Uji semua jurus tanpa batas (F Api · G Hujan Es · R/Q Es · K Pelindung)',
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
    controlsHint: 'A/D Move · W/Space Jump · S Crouch · J/Z Fire · K/Shift Shield · R/Q Ice · Esc Pause',
    createdBy: 'Created by',
    regionWord: 'Region',
    relicsLabel: 'Relics',
    distanceLabel: 'Distance',
    timeLabel: 'Time',
    enemiesLabel: 'Enemies',
    scoreLabel: 'Score',
    highestLabel: 'Best',
    muteTitle: 'Mute Audio',
    unmuteTitle: 'Unmute Audio',
    bgmLabel: 'Background Music',
    bgmOnTitle: 'BGM: On (Click to Mute Music)',
    bgmOffTitle: 'BGM: Off (Click to Play Music)',
    touchControlsTitle: 'On-Screen Touch Controls',
    touchShort: 'Touch',
    debugTitle: 'Sprite & Pivot Inspector',
    debugShort: 'Sprite Lab',
    pauseTitle: 'Pause (Esc)',
    retryLevelBtn: 'Restart This Level',
    retryLevelShort: 'Retry Level',
    resetProgressBtn: 'Reset Progress',
    bossPrefix: 'BOSS',
    bossGolemName: 'STONE GOLEM',
    bossArchmageName: 'CRYSTAL ARCHMAGE',
    bossWyvernName: 'EMBER WYVERN',
    bossColossusName: 'STORM COLOSSUS',
    bossReaperName: 'SHADOW REAPER',
    bossDefeatedLabel: 'DEFEATED',
    magicStatusPrefix: 'Magic',
    fireMagicShort: 'Fire',
    iceMagicShort: 'Ice',
    manaMagicShort: 'Mana',
    magicLevelSummaryTitle: 'Magic & Mana Levels',
    bonusLevelBadge: 'BONUS · MANA SANCTUARY',
    bonusLevelHudHint: 'Safe Zone · Gather Crystals to the Altar',
    bonusClearedTitle: (region) => `MANA SANCTUARY ${region} CLEARED!`,
    bonusClearedDesc:
      'Sacred temple mana surges into you. Choose 1 magic or mana power to permanently upgrade:',
    upgradePromptChoose: 'Choose Magic / Mana Upgrade:',
    upgradeAppliedBadge: 'UPGRADED!',
    upgradeSelectFirstHint: 'Select one magic upgrade above to continue.',
    fireUpgradeTitle: 'Fire Magic',
    fireUpgradeDesc: 'Fireball damage +5 & faster projectile speed',
    iceUpgradeTitle: 'Ice Magic',
    iceUpgradeDesc: 'Ice Spike damage +4 & shorter cooldown',
    manaUpgradeTitle: 'Mana Capacity',
    manaUpgradeDesc: 'Max Energy +20 & stronger Mana Orb recovery',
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
    levelSelectBtn: 'SELECT LEVEL',
    levelSelectTitle: 'CLEARED REGIONS',
    levelSelectCount: (count) => `${count} Regions Cleared`,
    levelSelectEmpty:
      'No levels cleared yet. Complete Region 1 first to unlock it in this menu!',
    startRegionOne: 'Start Region 1',
    levelClearedBadge: 'Cleared',
    levelReplayBtn: 'Replay',
    levelCurrentBadge: 'Active',
    levelCloseBtn: 'Close',
    moveLeftAria: 'Move Left',
    moveRightAria: 'Move Right',
    crouchLabel: 'Crouch',
    jumpLabel: 'Jump',
    attackLabel: 'Attack',
    iceAttackBtn: 'Ice Attack',
    iceAttackAria: 'Ice Attack (R or Q)',
    iceReadyLabel: 'READY',
    shieldBtn: 'Shield',
    shieldAria: 'Protective Shield (K or Shift)',
    shieldActiveBadge: 'SHIELD',
    finalAttackBtn: 'Final Attack (Fire)',
    finalAttackAria: 'Final Attack Fire (F)',
    iceRainAttackBtn: 'Final Attack (Ice Rain)',
    iceRainAttackAria: 'Final Attack Ice Rain (G)',
    trainingBtn: 'Practice',
    trainingBadge: 'PRACTICE',
    trainingResetBtn: 'Reset Target',
    trainingCycleBossBtn: 'Switch Boss',
    trainingExitBtn: 'Exit',
    trainingDummyPrefix: 'DUMMY',
    trainingDummyName: 'TRAINING GOLEM',
    trainingHint: 'Test all powers freely (F Fire · G Ice Rain · R/Q Ice · K Shield)',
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
