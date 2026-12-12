/**
 * Game Configuration - All tunable numbers in one place
 * Modify these values to balance the game without touching logic
 */

export const CONFIG = {
  // Canvas & Rendering
  canvas: {
    designWidth: 800,
    designHeight: 600,
    backgroundColor: '#1a1a2e',
  },

  // Player
  player: {
    radius: 20,
    maxSpeed: 280,
    acceleration: 1200,
    deceleration: 1800,
    dashSpeed: 600,
    dashDuration: 0.15,
    dashCooldown: 2.5,
    dashInvulnerability: 0.5,
    hitInvulnerability: 1.0,
    maxHealth: 5,
    healthRegenDelay: 3.0,
    healthRegenRate: 1.0,
  },

  // Links (collectibles)
  links: {
    radius: 12,
    requiredPerLevel: [3, 4, 5, 6, 7],
    spawnMargin: 60,
    glowSpeed: 3,
    glowIntensity: 0.5,
  },

  // Exit door
  exit: {
    width: 60,
    height: 80,
    glowSpeed: 2,
    particleCount: 8,
  },

  // Enemies
  enemies: {
    cookie: {
      radius: 18,
      speed: 80,
      chaseSpeed: 140,
      chaseRange: 200,
      health: 1,
      damage: 1,
      score: 10,
      wanderInterval: 2.0,
      wanderDistance: 100,
      crumbDropChance: 0.3,
      crumbLifetime: 5.0,
    },

    captcha: {
      radius: 22,
      speed: 60,
      health: 2,
      damage: 1,
      score: 25,
      puzzleTime: 8.0,
      puzzleTypes: ['click', 'drag', 'type', 'select'],
      solveReward: 50,
      failDamage: 1,
    },

    popup: {
      radius: 24,
      speed: 40,
      health: 1,
      damage: 1,
      score: 15,
      spawnInterval: 3.0,
      maxPopups: 5,
      closeButtonSize: 16,
      closeButtonOffset: 8,
      lifetime: 10.0,
    },

    loadingBar: {
      width: 120,
      height: 16,
      speed: 50,
      health: 3,
      damage: 1,
      score: 30,
      fillSpeed: 0.15,
      completeDamage: 2,
      completeStun: 1.5,
      telegraphTime: 1.0,
    },

    notResponding: {
      radius: 30,
      speed: 30,
      health: 5,
      damage: 2,
      score: 100,
      freezeDuration: 2.0,
      freezeCooldown: 15.0,
      telegraphTime: 2.0,
      screenShakeIntensity: 8,
    },

    admin: {
      radius: 35,
      speed: 70,
      health: 20,
      damage: 2,
      score: 500,
      phases: 3,
      phase1Attacks: ['stamp', 'banhammer'],
      phase2Attacks: ['stamp', 'banhammer', 'script'],
      phase3Attacks: ['stamp', 'banhammer', 'script', '404'],
      attackCooldown: 3.0,
      telegraphTime: 1.5,
      stampDamage: 2,
      banhammerDamage: 2,
      scriptDamage: 1,
      error404Damage: 3,
    },
  },

  // Levels
  levels: {
    1: {
      name: 'الصفحة الرئيسية',
      enemies: { cookie: 3 },
      linksRequired: 3,
      background: 'home',
      floorVanish: false,
    },
    2: {
      name: 'نموذج التسجيل',
      enemies: { cookie: 2, captcha: 2 },
      linksRequired: 4,
      background: 'form',
      floorVanish: false,
    },
    3: {
      name: 'معرض الصور',
      enemies: { cookie: 2, popup: 3, loadingBar: 1 },
      linksRequired: 5,
      background: 'gallery',
      floorVanish: true,
      vanishInterval: 8.0,
      vanishDuration: 3.0,
      vanishWarning: 1.5,
    },
    4: {
      name: 'لوحة التحكم',
      enemies: { cookie: 1, captcha: 1, popup: 2, loadingBar: 1, notResponding: 1 },
      linksRequired: 6,
      background: 'admin',
      floorVanish: false,
      fakeFreeze: true,
      fakeFreezeTrigger: 0.5, // health percentage
    },
    5: {
      name: 'صفحة الخطأ 404',
      enemies: { admin: 1 },
      linksRequired: 7,
      background: 'error404',
      floorVanish: false,
      bossLevel: true,
    },
    endless: {
      name: 'الوضع اللانهائي',
      enemies: { cookie: 5, captcha: 3, popup: 4, loadingBar: 2, notResponding: 1 },
      linksRequired: 10,
      background: 'endless',
      floorVanish: true,
      vanishInterval: 6.0,
      vanishDuration: 2.5,
      vanishWarning: 1.0,
      difficultyRamp: 1.15, // per wave
    },
  },

  // Scoring
  scoring: {
    linkCollected: 100,
    enemyDefeated: {
      cookie: 10,
      captcha: 25,
      popup: 15,
      loadingbar: 30,
      notresponding: 100,
      admin: 500,
    },
    levelComplete: 1000,
    timeBonusBase: 5000,
    timeBonusPerSecond: 50,
    noDamageBonus: 500,
    fewDashesThreshold: 3,
    fewDashesBonus: 200,
    waveComplete: 500,
    endlessWaveMultiplier: 0.1,
  },

  // Camera
  camera: {
    lerp: 0.1,
    shakeDecay: 0.9,
    maxShake: 15,
  },

  // Particles
  particles: {
    maxCount: 200,
    defaultLifetime: 1.0,
    gravity: 200,
  },

  // Audio
  audio: {
    masterVolume: 0.5,
    sfxVolume: 0.6,
    musicVolume: 0.3,
    sampleRate: 44100,
  },

  // Achievements
  achievements: {
    firstBlood: { id: 'firstBlood', name: 'أول دم', desc: 'اهزم أول عدو', icon: '⚔️' },
    speedRunner: {
      id: 'speedRunner',
      name: 'عداء السرعة',
      desc: 'أكمل مستوى في أقل من 30 ثانية',
      icon: '⚡',
    },
    pacifist: { id: 'pacifist', name: 'مسالم', desc: 'أكمل مستوى دون قتل أي عدو', icon: '🕊️' },
    collector: { id: 'collector', name: 'جامع الروابط', desc: 'اجمع 50 رابطاً إجمالاً', icon: '🔗' },
    survivor: { id: 'survivor', name: 'ناجٍ', desc: 'أكمل المستوى بصحة كاملة', icon: '❤️' },
    dashMaster: {
      id: 'dashMaster',
      name: 'سيد الانطلاق',
      desc: 'استخدم الانطلاق 100 مرة',
      icon: '💨',
    },
    tabSwitcher: {
      id: 'tabSwitcher',
      name: 'مبدل التبويبات',
      desc: 'بدّل التبويب 5 مرات في لعبة واحدة',
      icon: '🔄',
    },
    resizeMaster: {
      id: 'resizeMaster',
      name: 'مغير الأحجام',
      desc: 'غيّر حجم النافذة 10 مرات',
      icon: '📐',
    },
    endlessWave10: {
      id: 'endlessWave10',
      name: 'موجة العاشرة',
      desc: 'صل للموجة 10 في الوضع اللانهائي',
      icon: '🌊',
    },
    trueEnding: {
      id: 'trueEnding',
      name: 'النهاية الحقيقية',
      desc: 'شاهد النهاية الحقيقية',
      icon: '🎭',
    },
  },

  // Fourth-wall
  fourthWall: {
    titleUpdateInterval: 1000,
    faviconUpdateInterval: 1000,
    tabSwitchMessages: [
      'أين ذهبت؟ الصفحة تشعر بالوحدة...',
      'عادت! هل أحضرت وجبات خفيفة؟',
      'التبويب مهجور. الكوكيز تبكي.',
      'مرحباً بعودتك! الزرّ افتقدك.',
      'هل ذهبت لتفقد الإشعارات؟ لا توجد إشعارات.',
      'الصفحة كانت تتحدث مع نفسها في غيابك.',
      'زرّ واحد، صفحة واحدة، لاعب واحد... أين كنت؟',
      'الكون توقف مؤقتاً. شكراً للعودة.',
    ],
    resizeMessages: [
      'هل تحاول الهروب بتغيير الحجم؟',
      'الحجم لا يهم، المهم المحتوى... أم لا؟',
      'تم تغيير الحجم. الزرّ يتكيف.',
      'مثير للاهتمام... تغيير آخر في الأبعاد.',
    ],
    narratorLines: {
      levelStart: [
        'مرحباً بك في {levelName}. أنا الصفحة، وأنت... زرّ.',
        'مستوى جديد، آمال جديدة. اضغط ابدأ.',
        'الصفحة تراقب. لا تخيب ظنها.',
        '{levelName}... اسم جميل لمصيدة.',
      ],
      hit: [
        'ألم! هذا سيترك ندبة في الكود.',
        'أوه! الزرّ يتألم بصمت.',
        'ضرر مسجل. الصحة تنقص.',
        'خطأ 404: الصحة غير موجودة.',
      ],
      nearDeath: [
        'نبضة واحدة تفصلك عن إعادة التحميل.',
        'الصفحة تستعد لجنازتك الرقمية.',
        'صحة حرجة. هل تود حفظ التقدم؟ مزاح، لا يوجد حفظ.',
        'آخر قلب ينبض. اجعله يحسب.',
      ],
      tabSwitch: [
        'ذهبت وعدت. الصفحة لم تتحرك... أم تحركت؟',
        'التبويب غير النشط مكان وحيد للزرّ.',
        'أهلاً بعودتك. الكوكيز حفظت مكانك.',
        'الواقع توقف. والآن يستأنف.',
      ],
      resize: [
        'تغيير الأبعاد... الواقع يتمدد.',
        'النافذة تتغير. الزرّ ثابت.',
        'هندسة الصفحة تتكيف مع رغباتك.',
      ],
      achievement: [
        'إنجاز مفتوح: {name}. الصفحة تعترف بجدارتك.',
        'شارة جديدة: {name}. حتى الكود يصفق.',
        'تم توثيق الإنجاز في سجلات الصفحة.',
      ],
      ending: [
        'إذن... وجدت المخرج. مبروك للزرّ.',
        'الصفحة ترسل نموذج الإرسال. تم الإرسال.',
        'زرّ واحد، رحلة واحدة، نهاية واحدة.',
        'الآن... ماذا يحدث بعد النقر الأخير؟',
      ],
    },
  },

  // Mobile
  mobile: {
    joystickRadius: 70,
    stickRadius: 30,
    dashButtonSize: 80,
    deadZone: 0.15,
  },

  // Debug
  debug: {
    showHitboxes: false,
    showFPS: false,
    invincible: false,
    skipLevels: false,
  },
};

// Helper to get level config
export function getLevelConfig(levelId) {
  return CONFIG.levels[levelId] || CONFIG.levels[1];
}

// Helper to get enemy config
export function getEnemyConfig(type) {
  return CONFIG[type] || {};
}
