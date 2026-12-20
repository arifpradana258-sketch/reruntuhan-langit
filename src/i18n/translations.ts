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
  rivalPrefix: string;
  bossGolemName: string;
  bossArchmageName: string;
  bossWyvernName: string;
  bossColossusName: string;
  bossReaperName: string;
  bossBoltName: string;
  bossFinalName: string;
  bossDefeatedLabel: string;
  bossPhaseLabel: (phase: 1 | 2) => string;
  sealProgressLabel: (collected: number, total: number) => string;
  finalLevelBadge: string;
  homeCrystalHint: string;
  boltCompanionActive: string;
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
  levelUnlockedBadge: string;
  levelReplayBtn: string;
  levelPlayBtn: string;
  levelCurrentBadge: string;
  levelCloseBtn: string;
  finalBossBadge: string;
  manaShrineBadge: string;
  cheatUnlockedAllTitle: string;
  cheatUnlockedAllDesc: string;
  tabLevels: string;
  tabLeaderboard: string;
  // Victory / Ending & Leaderboard
  victoryTitle: string;
  victoryDesc: string;
  rankLabel: string;
  newRecordBadge: string;
  leaderboardTitle: string;
  leaderboardEmpty: string;
  leaderboardNamePlaceholder: string;
  leaderboardSaveBtn: string;
  leaderboardSavedBadge: string;
  colRank: string;
  colName: string;
  colScore: string;
  colTime: string;
  colRelics: string;
  continueEndlessBtn: string;
  replayFinalBtn: string;
  mainMenuBtn: string;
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
  boltAssistBtn: string;
  boltAssistAria: string;
  // Training Arena
  trainingBtn: string;
  trainingBadge: string;
  trainingResetBtn: string;
  trainingCycleBossBtn: string;
  trainingExitBtn: string;
  trainingDummyPrefix: string;
  trainingDummyName: string;
  trainingHint: string;
  // Story Intro
  storyBtn: string;
  storySkipBtn: string;
  storyNextBtn: string;
  storyPrevBtn: string;
  storyStartBtn: string;
  storyScenes: { title: string; speaker?: string; text: string }[];
  endingFinishBtn: string;
  endingScenes: { title: string; speaker?: string; text: string }[];
  // In-game JRPG Dialogue
  dialogueSkipBtn: string;
  dialogueHeroName: string;
  dialogueBoltName: string;
  dialogueBookName: string;
  dialogueMomName: string;
  dialogueNarratorName: string;
  dialogueLockedHint: (region: number) => string;
  inGameDialogues: Record<
    string,
    {
      speakerKey: 'hero' | 'bolt' | 'book' | 'mom' | 'narrator' | 'golem' | 'archmage' | 'wyvern' | 'colossus' | 'reaper' | 'final_boss';
      text: string;
    }[]
  >;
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
    rivalPrefix: 'RIVAL',
    bossGolemName: 'GOLEM BATU',
    bossArchmageName: 'ARCHMAGE KRISTAL',
    bossWyvernName: 'NAGA BARA',
    bossColossusName: 'KOLOSUS PETIR',
    bossReaperName: 'MALAIKAT BAYANGAN',
    bossBoltName: 'BOLT',
    bossFinalName: 'PENYIHIR HITAM RAKSASA',
    bossDefeatedLabel: 'TUMBANG',
    bossPhaseLabel: (phase) => `FASE ${phase}`,
    sealProgressLabel: (collected, total) => `Segel: ${collected}/${total} · Final Lv. 26`,
    finalLevelBadge: 'FINAL · LV. 26',
    homeCrystalHint: 'Ambil Kristal Pulang!',
    boltCompanionActive: 'SIAGA',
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
    levelUnlockedBadge: 'Terbuka',
    levelReplayBtn: 'Ulangi',
    levelPlayBtn: 'Mainkan',
    levelCurrentBadge: 'Aktif',
    levelCloseBtn: 'Tutup',
    finalBossBadge: 'Bos Terakhir',
    manaShrineBadge: 'Kuil Mana',
    cheatUnlockedAllTitle: 'KODE CHEAT AKTIF!',
    cheatUnlockedAllDesc: 'Semua 26 level & skill pendamping terbuka!',
    tabLevels: 'Level',
    tabLeaderboard: 'Papan Skor',
    victoryTitle: 'SELAMAT! KALIAN PULANG!',
    victoryDesc:
      'Kristal Pulang membawa Arif terbangun di kamarnya. Saat menatap cermin, rambut abu-abu dan pupil matanya yang merah membuktikan petualangan bersama Bolt bukan sekadar mimpi!',
    rankLabel: 'Peringkat',
    newRecordBadge: 'REKOR BARU!',
    leaderboardTitle: 'PAPAN SKOR LOKAL (TOP 10)',
    leaderboardEmpty: 'Belum ada catatan tamat. Kalahkan Penyihir Hitam Raksasa di Wilayah 26!',
    leaderboardNamePlaceholder: 'Nama pemain (maks 12)',
    leaderboardSaveBtn: 'Simpan',
    leaderboardSavedBadge: 'Tersimpan',
    colRank: '#',
    colName: 'Nama',
    colScore: 'Skor',
    colTime: 'Waktu',
    colRelics: 'Relik',
    continueEndlessBtn: 'Lanjut Lv. 27+',
    replayFinalBtn: 'Ulang Final',
    mainMenuBtn: 'Menu Utama',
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
    boltAssistBtn: 'Bolt',
    boltAssistAria: 'Panggil Bantuan Bolt (B)',
    trainingBtn: 'Latihan',
    trainingBadge: 'LATIHAN',
    trainingResetBtn: 'Reset Target',
    trainingCycleBossBtn: 'Ganti Bos',
    trainingExitBtn: 'Keluar',
    trainingDummyPrefix: 'TARGET',
    trainingDummyName: 'GOLEM LATIHAN',
    trainingHint: 'Uji semua jurus tanpa batas (F Api · G Hujan Es · R/Q Es · K Pelindung)',
    storyBtn: 'Cerita',
    storySkipBtn: 'Lewati',
    storyNextBtn: 'Lanjut',
    storyPrevBtn: 'Kembali',
    storyStartBtn: 'Mulai Petualangan!',
    storyScenes: [
      {
        title: 'Anak yang Percaya Sihir',
        text: 'Di sebuah sekolah menengah, ada seorang remaja biasa yang sangat percaya bahwa sihir itu nyata. Sayangnya, teman-temannya sering menertawakan dan mengejeknya hingga ia sering merasa sedih dan sendirian.',
      },
      {
        title: 'Pasar Barang Bekas',
        text: 'Suatu sore sepulang sekolah, ia berjalan melewati pasar barang bekas. Matanya terpaku pada sebuah buku tua misterius—ukiran di sampulnya persis seperti buku sihir yang pernah ia lihat di perpustakaan sekolah.',
      },
      {
        title: 'Hadiah dari Penjual',
        speaker: 'Penjual Tua',
        text: 'Ketika ia hendak membayarnya, penjual tua itu tersenyum lembut dan berkata, "Ambil saja, gratis." Dengan hati terharu dan penuh rasa terima kasih, ia pun membawa pulang buku itu.',
      },
      {
        title: 'Tanda Telapak Tangan',
        text: 'Malam harinya di kamar, ia membuka halaman buku tersebut dan menemukan gambar telapak tangan yang berpendar cahaya biru. Begitu ia menempelkan telapak tangannya, rasa kantuk yang begitu berat tiba-tiba menyelimutinya...',
      },
      {
        title: 'Terbangun di Reruntuhan Langit',
        text: 'Saat ia membuka mata, kamarnya telah menghilang. Di hadapannya terbentang pulau-pulau melayang di bawah langit biru—dunia sihir yang selama ini ia yakini benar-benar nyata. Petualangannya dimulai sekarang!',
      },
    ],
    endingFinishBtn: 'Lihat Hasil!',
    endingScenes: [
      {
        title: 'Kekalahan Penyihir Hitam',
        text: 'Setelah mengalahkan Penyihir Hitam Raksasa, langit di Reruntuhan Langit kembali tenang. Portal Kristal Pulang pun bersinar di hadapan Arif dan Bolt.',
      },
      {
        title: 'Kembali ke Dunia Nyata',
        text: 'Arif dan Bolt melangkah masuk ke dalam portal untuk kembali ke dunia nyata. Seketika cahaya biru menyilaukan menyelimuti pandangan mereka...',
      },
      {
        title: 'Terbangun di Kamar',
        speaker: 'Arif',
        text: 'Tiba-tiba saja Arif terbangun dari tidurnya. "Hah... itu hanya mimpi, ya? Aku kira nyata. Sepertinya aku kebanyakan mengkhayal sampai-sampai mimpi seaneh itu."',
      },
      {
        title: 'Panggilan Ibu',
        speaker: 'Ibu Arif',
        text: '"Arif, bangun! Nanti telat ke sekolah, lho!"',
      },
      {
        title: 'Bayangan di Cermin',
        speaker: 'Arif',
        text: 'Arif pun berjalan ke kamar mandi untuk membersihkan diri. Saat melihat ke cermin, rambut Arif berubah menjadi abu-abu dan pupil matanya menjadi merah seperti di mimpi. "Ternyata... itu bukan mimpi!"',
      },
    ],
    dialogueSkipBtn: 'Lewati',
    dialogueHeroName: 'Arif',
    dialogueBoltName: 'Bolt',
    dialogueBookName: 'Buku Sihir',
    dialogueMomName: 'Ibu Arif',
    dialogueNarratorName: 'Epilog',
    dialogueLockedHint: (region) => `Wilayah ${region}`,
    inGameDialogues: {
      level1_start: [
        { speakerKey: 'hero', text: 'Di... di mana ini? Pulau melayang di langit?! Jadi sihir itu benar-benar nyata...' },
        { speakerKey: 'book', text: 'Segel pertama telah terbuka. Gunakan Sihir Api (J/Z) untuk melindungimu dari bahaya di depan!' },
        { speakerKey: 'hero', text: 'Aku bisa merasakan api di tanganku! Baiklah—ayo jelajahi tempat ini!' },
      ],
      level2_shield: [
        { speakerKey: 'book', text: 'Tekadmu menguat. Segel kedua terbuka—Pelindung Mana (K/Shift) kini melindungimu!' },
        { speakerKey: 'hero', text: 'Perisai cahaya ini keren sekali! Sekarang aku lebih siap menghadapi apa pun.' },
      ],
      level3_ice: [
        { speakerKey: 'book', text: 'Selamat datang di Kuil Mana. Segel ketiga bangkit—Sihir Es (R/Q) siap kamu gunakan!' },
        { speakerKey: 'hero', text: 'Dingin tapi kuat! Dengan Api, Es, dan Pelindung, tak ada yang bisa menghentikanku.' },
      ],
      bolt_intro: [
        { speakerKey: 'bolt', text: 'Hei, berhenti di situ! Anak baru dengan buku kuno... siapa kau sebenarnya?' },
        { speakerKey: 'hero', text: 'Tunggu—kau juga manusia?! Namaku Arif! Aku baru saja terlempar ke dunia ini.' },
        { speakerKey: 'bolt', text: 'Heh, semua pencuri reruntuhan selalu bilang begitu. Buktikan dulu lewat pertarungan kalau kau layak!' },
      ],
      bolt_defeated: [
        { speakerKey: 'bolt', text: 'Akh... cepat juga ya kau. Gila, sihir api dan esmu benar-benar bukan main!' },
        { speakerKey: 'hero', text: 'Kamu baik-baik saja? Aku tidak berniat menyakitimu—aku cuma ingin mencari jalan pulang.' },
        { speakerKey: 'bolt', text: 'Haha... maaf sudah salah sangka. Aku Bolt. Sepertinya aku terdampar ke sini jauh lebih dulu darimu.' },
        { speakerKey: 'bolt', text: 'Mulai sekarang aku di pihakmu! Kapan pun butuh sambaran petir tambahan, panggil saja aku (B)!' },
      ],
      bolt_ally_intro: [
        { speakerKey: 'bolt', text: 'Tenang, Arif—aku siap di belakangmu! Tekan tombol Bolt (B) kapan pun kau butuh serangan petir!' },
        { speakerKey: 'hero', text: 'Mantap, Bolt! Rasanya jauh lebih tenang berjuang bersama teman!' },
      ],
      boss_stone_golem: [
        { speakerKey: 'golem', text: 'Pembawa buku kuno... buktikan kau layak melewati reruntuhan ini!' },
        { speakerKey: 'hero', text: 'Golem batu raksasa?! Aku tidak akan mundur!' },
      ],
      final_awakening: [
        { speakerKey: 'book', text: 'Pertahanan lawan mulai retak! Dua halaman terakhir buku ini akhirnya bergetar dan terbuka...' },
        { speakerKey: 'book', text: 'Bara Kepercayaan melahirkan Api Merah (F), dan ketenangan hatimu memanggil Hujan Es—Langit Membeku (G)!' },
        { speakerKey: 'hero', text: 'Semua yang dulu diejek ternyata jadi kekuatanku... saatnya mengakhiri pertarungan ini!' },
      ],
      boss_crystal_archmage: [
        { speakerKey: 'archmage', text: 'Menarik sekali... seorang manusia bisa menyalakan kembali buku sang penjaga.' },
        { speakerKey: 'hero', text: 'Kau mengenal buku ini? Tunjukkan kekuatan sihirmu!' },
      ],
      boss_ember_wyvern: [
        { speakerKey: 'wyvern', text: 'Langit ini membara di bawah sayapku! Jangan harap bisa lewat dengan mudah!' },
        { speakerKey: 'hero', text: 'Naga sungguhan?! Aku harus membaca gerakannya dengan cermat.' },
      ],
      boss_storm_colossus: [
        { speakerKey: 'colossus', text: 'Guntur menguji setiap langkah pembawa segel. Bersiaplah!' },
        { speakerKey: 'hero', text: 'Petir di mana-mana—saatnya mengandalkan Pelindung Mana!' },
      ],
      boss_shadow_reaper: [
        { speakerKey: 'reaper', text: 'Penjual tua itu memang selalu memilih orang yang keras kepala sepertimu...' },
        { speakerKey: 'hero', text: 'Tunggu—kau mengenal kakek penjual buku itu?! Siapa kalian sebenarnya?!' },
        { speakerKey: 'book', text: 'Kelima segel akhirnya lengkap. Gerbang menuju Wilayah 26 telah terbuka!' },
      ],
      final_boss_intro: [
        { speakerKey: 'final_boss', text: 'Berani sekali dua manusia fana melangkah masuk ke takhta malamku!' },
        { speakerKey: 'bolt', text: 'Jangan takut, Arif! Kali ini aku bakal terus bertarung di sisimu dari awal sampai akhir!' },
        { speakerKey: 'hero', text: 'Ayo, Bolt! Kita rebut Kristal Pulang dari penyihir hitam itu dan pulang bersama!' },
      ],
      final_boss_phase2: [
        { speakerKey: 'final_boss', text: 'Mustahil... kalian sanggup melukaiku?! Saksikan kekuatan penuh bayangan abadi!' },
        { speakerKey: 'bolt', text: 'Hati-hati, auranya makin cepat! Manfaatkan platform di atas untuk menghindar!' },
      ],
      final_boss_ending: [
        { speakerKey: 'bolt', text: 'Kita berhasil, Arif! Penyihir hitam itu tumbang dan Kristal Pulang bersinar di depan kita! Ayo melangkah masuk ke portalnya!' },
        { speakerKey: 'narrator', text: 'Setelah melangkah ke dalam portal bersama Bolt untuk kembali ke dunia nyata, cahaya putih menyilaukan mata—dan tiba-tiba Arif terbangun dari tidurnya di kamar.' },
        { speakerKey: 'hero', text: 'Hah... itu hanya mimpi, ya? Aku kira nyata. Sepertinya aku kebanyakan mengkhayal sampai-sampai mimpi seaneh itu...' },
        { speakerKey: 'mom', text: 'Arif, bangun! Nanti telat ke sekolah, lho!' },
        { speakerKey: 'hero', text: 'Iya, Bu!' },
        { speakerKey: 'narrator', text: 'Arif pun berjalan ke kamar mandi untuk membersihkan diri. Namun saat menatap cermin, ia terdiam—rambutnya berubah menjadi abu-abu dan pupil matanya menyala merah, persis seperti di dalam mimpi.' },
        { speakerKey: 'hero', text: 'Ternyata... itu bukan mimpi!' },
      ],
    },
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
    rivalPrefix: 'RIVAL',
    bossGolemName: 'STONE GOLEM',
    bossArchmageName: 'CRYSTAL ARCHMAGE',
    bossWyvernName: 'EMBER WYVERN',
    bossColossusName: 'STORM COLOSSUS',
    bossReaperName: 'SHADOW REAPER',
    bossBoltName: 'BOLT',
    bossFinalName: 'GIANT DARK MAGE',
    bossDefeatedLabel: 'DEFEATED',
    bossPhaseLabel: (phase) => `PHASE ${phase}`,
    sealProgressLabel: (collected, total) => `Seals: ${collected}/${total} · Final Lv. 26`,
    finalLevelBadge: 'FINAL · LV. 26',
    homeCrystalHint: 'Claim the Home Crystal!',
    boltCompanionActive: 'ALLY',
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
    levelUnlockedBadge: 'Unlocked',
    levelReplayBtn: 'Replay',
    levelPlayBtn: 'Play',
    levelCurrentBadge: 'Active',
    levelCloseBtn: 'Close',
    finalBossBadge: 'Final Boss',
    manaShrineBadge: 'Mana Shrine',
    cheatUnlockedAllTitle: 'CHEAT ACTIVATED!',
    cheatUnlockedAllDesc: 'All 26 regions & ally skills unlocked!',
    tabLevels: 'Levels',
    tabLeaderboard: 'Leaderboard',
    victoryTitle: 'HOME AT LAST!',
    victoryDesc:
      'The Home Crystal awakens Arif back in his bedroom—yet his silver-gray hair and crimson eyes in the mirror prove his adventure with Bolt was never a dream!',
    rankLabel: 'Rank',
    newRecordBadge: 'NEW RECORD!',
    leaderboardTitle: 'LOCAL LEADERBOARD (TOP 10)',
    leaderboardEmpty: 'No clears yet. Defeat the Giant Dark Mage in Region 26!',
    leaderboardNamePlaceholder: 'Player name (max 12)',
    leaderboardSaveBtn: 'Save',
    leaderboardSavedBadge: 'Saved',
    colRank: '#',
    colName: 'Name',
    colScore: 'Score',
    colTime: 'Time',
    colRelics: 'Relics',
    continueEndlessBtn: 'Continue Lv. 27+',
    replayFinalBtn: 'Replay Final',
    mainMenuBtn: 'Main Menu',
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
    boltAssistBtn: 'Bolt',
    boltAssistAria: 'Call Bolt Assist (B)',
    trainingBtn: 'Practice',
    trainingBadge: 'PRACTICE',
    trainingResetBtn: 'Reset Target',
    trainingCycleBossBtn: 'Switch Boss',
    trainingExitBtn: 'Exit',
    trainingDummyPrefix: 'DUMMY',
    trainingDummyName: 'TRAINING GOLEM',
    trainingHint: 'Test all powers freely (F Fire · G Ice Rain · R/Q Ice · K Shield)',
    storyBtn: 'Story',
    storySkipBtn: 'Skip',
    storyNextBtn: 'Next',
    storyPrevBtn: 'Back',
    storyStartBtn: 'Begin Adventure!',
    storyScenes: [
      {
        title: 'The Boy Who Believed',
        text: 'An ordinary high school student deeply believed that magic was real. Because of that, his classmates constantly mocked and laughed at him, leaving him lonely and heartbroken.',
      },
      {
        title: 'The Flea Market',
        text: 'One late afternoon, he wandered past a secondhand flea market and froze in awe. Among dusty old books sat a mysterious grimoire that looked just like the spellbook illustration from his school library.',
      },
      {
        title: 'A Gift from the Seller',
        speaker: 'Old Shopkeeper',
        text: 'When he offered to buy it, the kind elderly seller simply smiled and said, "Take it, it is free." Surprised and deeply grateful, the boy thanked him and hurried straight home.',
      },
      {
        title: 'The Glowing Handprint',
        text: 'That night in his bedroom, he opened the ancient book to find a softly glowing handprint inside. The moment he pressed his palm against it, a sudden, heavy drowsiness washed over him...',
      },
      {
        title: 'Awakening in Sky Ruins',
        text: 'When he finally woke up, his bedroom was gone. Floating stone islands stretched across a vast sunlit sky—the magical world he always dreamed of was real. His journey begins now!',
      },
    ],
    endingFinishBtn: 'View Results!',
    endingScenes: [
      {
        title: 'Defeat of the Dark Mage',
        text: 'After defeating the Giant Dark Mage, the sky above Sky Ruins grew calm once more. The glowing Home Crystal portal opened before Arif and Bolt.',
      },
      {
        title: 'Returning to Reality',
        text: 'Arif and Bolt stepped into the portal to return to the real world. In a flash, blinding blue light enveloped them both...',
      },
      {
        title: 'Waking Up at Home',
        speaker: 'Arif',
        text: 'Suddenly, Arif woke up in his bed. "Huh... was that just a dream? I thought it was real. I guess I daydreamed so much that I had a weird dream like that."',
      },
      {
        title: 'Morning Call',
        speaker: "Arif's Mom",
        text: `"Arif, wake up! You'll be late for school!"`,
      },
      {
        title: 'Reflection in the Mirror',
        speaker: 'Arif',
        text: 'Arif walked into the bathroom to wash up. When he looked in the mirror, his hair had turned gray and his pupils glowed crimson just like in his dream. "So... it wasn\'t a dream after all!"',
      },
    ],
    dialogueSkipBtn: 'Skip',
    dialogueHeroName: 'Arif',
    dialogueBoltName: 'Bolt',
    dialogueBookName: 'Grimoire',
    dialogueMomName: "Arif's Mom",
    dialogueNarratorName: 'Epilogue',
    dialogueLockedHint: (region) => `Region ${region}`,
    inGameDialogues: {
      level1_start: [
        { speakerKey: 'hero', text: 'Wh-where am I? Floating islands in the sky?! Magic really is real...' },
        { speakerKey: 'book', text: 'The first seal is broken. Use Fire Magic (J/Z) to defend yourself ahead!' },
        { speakerKey: 'hero', text: 'I can feel flames in my hands! Alright—let us explore this place!' },
      ],
      level2_shield: [
        { speakerKey: 'book', text: 'Your resolve grows stronger. The second seal awakens—Mana Shield (K/Shift) is yours!' },
        { speakerKey: 'hero', text: 'A shield of light! Now I feel ready for whatever comes next.' },
      ],
      level3_ice: [
        { speakerKey: 'book', text: 'Welcome to the Mana Sanctuary. The third seal unlocks—Ice Magic (R/Q) is ready!' },
        { speakerKey: 'hero', text: 'Crisp and powerful! With Fire, Ice, and Shield, nothing can stop me.' },
      ],
      bolt_intro: [
        { speakerKey: 'bolt', text: 'Hold it right there! New kid with an ancient book... who are you?' },
        { speakerKey: 'hero', text: 'Wait—you are human too?! I am Arif! I just got pulled into this world.' },
        { speakerKey: 'bolt', text: 'Heh, every ruin thief says that. Prove yourself in a duel if you want to pass!' },
      ],
      bolt_defeated: [
        { speakerKey: 'bolt', text: 'Gah... you are fast. Those fire and ice spells are no joke!' },
        { speakerKey: 'hero', text: 'Are you okay? I never wanted to hurt you—I am just trying to find a way home.' },
        { speakerKey: 'bolt', text: 'Haha... sorry for jumping to conclusions. Name is Bolt. I ended up here long before you.' },
        { speakerKey: 'bolt', text: 'Count me in as your ally! Anytime you need extra lightning, call me in (B)!' },
      ],
      bolt_ally_intro: [
        { speakerKey: 'bolt', text: 'Relax, Arif—I have your back! Hit Bolt Assist (B) whenever you want a lightning strike!' },
        { speakerKey: 'hero', text: 'Awesome, Bolt! Fighting beside a friend feels way better!' },
      ],
      boss_stone_golem: [
        { speakerKey: 'golem', text: 'Bearer of the ancient book... prove you are worthy to cross these ruins!' },
        { speakerKey: 'hero', text: 'A giant stone golem?! I will not back down!' },
      ],
      final_awakening: [
        { speakerKey: 'book', text: 'The guardian’s defense is cracking! The final two pages of this grimoire finally tremble open...' },
        { speakerKey: 'book', text: 'Your unyielding faith ignites Final Fire (F), and your calm resolve summons Ice Rain—Frozen Sky (G)!' },
        { speakerKey: 'hero', text: 'Everything they laughed at became my strength... it is time to finish this!' },
      ],
      boss_crystal_archmage: [
        { speakerKey: 'archmage', text: 'How fascinating... an outsider has rekindled the guardian’s grimoire.' },
        { speakerKey: 'hero', text: 'You know this book? Then show me your magic!' },
      ],
      boss_ember_wyvern: [
        { speakerKey: 'wyvern', text: 'These skies burn beneath my wings! Do not expect easy passage!' },
        { speakerKey: 'hero', text: 'A real dragon?! I have to read its attacks carefully.' },
      ],
      boss_storm_colossus: [
        { speakerKey: 'colossus', text: 'Thunder tests every step of the seal bearer. Brace yourself!' },
        { speakerKey: 'hero', text: 'Lightning everywhere—time to rely on my Mana Shield!' },
      ],
      boss_shadow_reaper: [
        { speakerKey: 'reaper', text: 'That old shopkeeper always picks the most stubborn believers...' },
        { speakerKey: 'hero', text: 'Wait—you know the old bookseller?! Who are you all, really?!' },
        { speakerKey: 'book', text: 'All five seals are complete. The gate to Region 26 is now open!' },
      ],
      final_boss_intro: [
        { speakerKey: 'final_boss', text: 'How dare two mortal children trespass into my throne of eternal night!' },
        { speakerKey: 'bolt', text: 'Stay sharp, Arif! I am fighting right beside you from start to finish!' },
        { speakerKey: 'hero', text: 'Let us do this, Bolt! Claim the Home Crystal and head home together!' },
      ],
      final_boss_phase2: [
        { speakerKey: 'final_boss', text: 'Impossible... you wounded me?! Witness the true wrath of endless shadow!' },
        { speakerKey: 'bolt', text: 'Watch out—he just got way faster! Use the upper platforms to dodge!' },
      ],
      final_boss_ending: [
        { speakerKey: 'bolt', text: 'We did it, Arif! The dark mage is defeated and the Home Crystal is glowing! Let us step through the portal!' },
        { speakerKey: 'narrator', text: 'As Arif and Bolt stepped into the portal to return to the real world, a blinding light flashed—and suddenly Arif woke up in his own bed.' },
        { speakerKey: 'hero', text: 'Huh... was that all just a dream? It felt so real. Guess I have been daydreaming too much lately...' },
        { speakerKey: 'mom', text: 'Arif, wake up! You are going to be late for school!' },
        { speakerKey: 'hero', text: 'Yes, Mom!' },
        { speakerKey: 'narrator', text: 'Arif walked into the bathroom to wash up. When he looked into the mirror, he froze—his hair had turned silver-gray and his pupils glowed crimson red, just like in the dream.' },
        { speakerKey: 'hero', text: 'So... it really was not a dream!' },
      ],
    },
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
