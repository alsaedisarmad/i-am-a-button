/**
 * All Arabic strings for the game
 * Single source of truth for all user-facing text
 * No Arabic strings should appear in logic files
 */

export const STRINGS = {
  // UI - General
  ui: {
    loading: 'جاري التحميل...',
    pressToStart: 'اضغط للبدء',
    tapToStart: 'لمس للبدء',
    clickToStart: 'انقر للبدء',
    back: 'رجوع',
    next: 'التالي',
    continue: 'متابعة',
    retry: 'إعادة المحاولة',
    quit: 'خروج',
    pause: 'إيقاف مؤقت',
    resume: 'استئناف',
    restart: 'إعادة البدء',
    settings: 'الإعدادات',
    close: 'إغلاق',
    confirm: 'تأكيد',
    cancel: 'إلغاء',
    yes: 'نعم',
    no: 'لا',
    ok: 'موافق',
    save: 'حفظ',
    load: 'تحميل',
    delete: 'حذف',
    reset: 'إعادة تعيين',
    apply: 'تطبيق',
    done: 'تم',
    skip: 'تخطي',
    howTo: 'كيف ألعب؟',
    howToNav: '← → للتنقل، Escape للعودة',
    mute: 'كتم الصوت',
    reducedMotion: 'تقليل الحركة',
    arabicDigits: 'أرقام عربية-هندية',
    vibration: 'الاهتزاز',
    gameTitle: 'أنا زرّ',
    subtitle: 'لعبة متصفح ميتا',
    version: 'الإصدار 1.0.0',
    paused: 'موقوف مؤقتاً',
    gameOver: 'انتهت اللعبة',
    finalScore: 'النتيجة النهائية',
    levelReached: 'المستوى المحقق',
    wave: 'موجة',
    playAgain: 'العب مرة أخرى',
    mainMenu: 'القائمة الرئيسية',
    endlessMode: 'الوضع اللانهائي',
    start: 'بدء اللعبة',
    howToPlay: 'كيف ألعب؟',
    credits: 'الشكر والتقدير',
  },

  // UI - Screens
  screens: {
    title: 'أنا زرّ',
    subtitle: 'لعبة متصفح ميتا',
    start: 'بدء اللعبة',
    howToPlay: 'كيف ألعب؟',
    settings: 'الإعدادات',
    credits: 'الشكر والتقدير',
    levelSelect: 'اختر المستوى',
    endlessMode: 'الوضع اللانهائي',
    locked: 'مقفل',
    complete: 'مكتمل',
    bestScore: 'أفضل نتيجة',
    currentScore: 'النتيجة الحالية',
    finalScore: 'النتيجة النهائية',
    levelComplete: 'تم إكمال المستوى!',
    gameOver: 'انتهت اللعبة',
    victory: 'انتصار!',
    newBestScore: 'رقم قياسي جديد!',
    wave: 'موجة',
    level: 'مستوى',
    health: 'صحة',
    score: 'نقاط',
    links: 'روابط',
    time: 'الوقت',
    enemies: 'أعداء',
  },

  // UI - How to Play
  howToPlay: {
    title: 'كيف ألعب؟',
    desktop: {
      title: 'سطح المكتب',
      move: 'الحركة: WASD أو الأسهم',
      dash: 'انطلاق: مسافة / Shift',
      pause: 'إيقاف: Escape / P',
      interact: 'تفاعل: Enter / Space',
    },
    mobile: {
      title: 'الجوال',
      move: 'الحركة: عصا التحكم الافتراضية (يمين)',
      dash: 'انطلاق: زر البرق (يسار)',
      pause: 'إيقاف: أيقونة الإيقاف',
    },
    objective: {
      title: 'الهدف',
      text: 'اجمع كل الروابط (🔗) لفتح باب المخرج (🚪) والانتقال للمستوى التالي. تجنب الأعداء والعقبات. لديك 5 قلوب صحة.',
    },
    enemies: {
      title: 'الأعداء',
      cookie: '🍪 كوكي - يتجول عشوائياً، سهل الهزيمة',
      captcha: '🤖 كابتشا - يحجب الطريق، حل اللغز للمرور',
      popup: '🪟 نافذة منبثقة - تظهر فجأة، أغلقها بزر ×',
      loadingBar: '📊 شريط تحميل - يمتلئ تدريجياً، تهرب قبل اكتماله',
      notResponding: '⚠️ لا يستجيب - يجمد اللعبة مؤقتاً',
      admin: '👑 المشرف - الزعيم النهائي، هجمات متعددة',
    },
    tips: {
      title: 'نصائح',
      dash: 'الانطلاق يمنح مناعة قصيرة - استخدمه للتهرب!',
      invulnerability: 'بعد الإصابة لديك ثانية مناعة - وميض الزرّ يدل عليها',
      telegraph: 'كل خطر له تحذير صوتي وبصري قبل الضرر',
      reducedMotion: 'فعّل "تقليل الحركة" في الإعدادات لإيقاف الاهتزاز والوميض',
    },
  },

  // UI - Settings
  settings: {
    title: 'الإعدادات',
    mute: 'كتم الصوت',
    reducedMotion: 'تقليل الحركة',
    digitsStyle: 'نمط الأرقام',
    digitsArabic: 'عربية-هندية (١٢٣)',
    digitsWestern: 'غربية (123)',
    language: 'اللغة',
    resetProgress: 'إعادة تعيين التقدم',
    resetConfirm: 'هل أنت متأكد؟ سيحذف هذا جميع الإنجازات وأفضل النتائج.',
    version: 'الإصدار',
  },

  // UI - Pause Menu
  pauseMenu: {
    title: 'موقوف مؤقتاً',
    resume: 'استئناف',
    restart: 'إعادة البدء',
    settings: 'الإعدادات',
    quit: 'خروج للقائمة الرئيسية',
    hint: 'اضغط Escape أو P للاستئناف',
  },

  // UI - Game Over
  gameOver: {
    title: 'انتهت اللعبة',
    finalScore: 'النتيجة النهائية',
    bestScore: 'أفضل نتيجة',
    linksCollected: 'روابط مجمعة',
    enemiesDefeated: 'أعداء مهزومين',
    timeSurvived: 'وقت البقاء',
    playAgain: 'العب مرة أخرى',
    mainMenu: 'القائمة الرئيسية',
    viewAchievements: 'عرض الإنجازات',
  },

  // UI - Level Complete
  levelComplete: {
    title: 'مستوى مكتمل!',
    levelName: 'المستوى: {name}',
    score: 'نقاط المستوى',
    timeBonus: 'مكافأة الوقت',
    noDamageBonus: 'مكافأة بدون ضرر',
    perfectBonus: 'مكافأة مثالية',
    totalScore: 'المجموع',
    nextLevel: 'المستوى التالي',
    mainMenu: 'القائمة الرئيسية',
    continueEndless: 'متابعة للوضع اللانهائي',
  },

  // UI - Ending
  ending: {
    whitePage: 'صفحة بيضاء...',
    fakeAddressBar: 'https://i-am-a-button.game/finish',
    giantCursor: 'مؤشر فأرة عملاق يقترب...',
    clickSound: '*نقرة*',
    blackScreen: 'شاشة سوداء',
    submitted: 'تم الإرسال',
    congrats: 'تهانينا! لقد هربت من الصفحة.',
    thankYou: 'شكراً للعب "أنا زرّ"',
    credits: 'صنع بـ ❤️ للويب الغريب',
    replay: 'إعادة اللعب',
    endlessUnlocked: 'تم فتح الوضع اللانهائي!',
  },

  // HUD
  hud: {
    health: 'صحة',
    score: 'نقاط',
    links: 'روابط',
    dashReady: 'انطلاق جاهز',
    dashCooldown: 'انطلاق: {time}ث',
    level: 'مستوى',
    wave: 'موجة',
  },

  // Enemies - Cookie
  cookie: {
    name: 'كوكي',
    description: 'ملف تعريف ارتباط صغير يتجول في الصفحة',
    death: 'تفتت الكوكي!',
    crumb: 'فتات',
  },

  // Enemies - Captcha
  captcha: {
    name: 'كابتشا',
    description: 'تحقق من أنك إنسان',
    challenge: {
      click: 'انقر على جميع الصور التي تحتوي على {target}',
      drag: 'اسحب القطعة لتكمل الصورة',
      type: 'اكتب النص الذي تراه: {text}',
      select: 'اختر الخيار الصحيح: {question}',
    },
    success: 'تم التحقق! أنت إنسان.',
    fail: 'فشل التحقق. حاول مرة أخرى.',
    solving: 'جاري التحقق...',
    verified: 'مُحقق ✓',
  },

  // Enemies - Popup
  popup: {
    name: 'نافذة منبثقة',
    description: 'إعلان أو إشعار مزعج',
    close: '×',
    types: [
      'تهانينا! أنت الزائر رقم 1,000,000!',
      'تحميل برنامج مكافحة فيروسات مجاني الآن!',
      'اشترك في نشرتنا البريدية!',
      'سماح بالإشعارات؟',
      'قبول ملفات تعريف الارتباط؟',
      'تحديث متاح! انقر للتثبيت.',
      'استطلاع رأي سريع: كم تقيّم تجربتك؟',
      'عروض حصرية لك فقط!',
    ],
  },

  // Enemies - Loading Bar
  loadingBar: {
    name: 'شريط تحميل',
    description: 'عملية تحميل قد تضررك عند اكتمالها',
    loading: 'جاري التحميل...',
    almost: ' почти هناك...',
    complete: 'اكتمل التحميل!',
    warning: '⚠ تحميل خطير!',
  },

  // Enemies - Not Responding
  notResponding: {
    name: 'لا يستجيب',
    description: 'الصفحة تجمدت مؤقتاً',
    dialogTitle: 'الصفحة لا تستجيب',
    dialogText: 'قد تفقد البيانات غير المحفوظة.',
    wait: 'انتظار',
    close: 'إغلاق الصفحة',
    freezing: 'تجميد...',
    fakeFreeze: 'تجميد وهمي مفعل!',
  },

  // Fourth-wall - Fake Freeze
  fakeFreeze: {
    title: 'الصفحة لا تستجيب',
    message: 'الصفحة لا تستجيب\nقد تفقد البيانات غير المحفوظة.',
    notResponding: '(لا يستجيب)',
  },

  // Enemies - Admin (Boss)
  admin: {
    name: 'المشرف',
    description: 'حارس البوابة الأخير',
    phase1: 'المرحلة 1: خاتم الحظر',
    phase2: 'المرحلة 2: مطرقة الحظر',
    phase3: 'المرحلة 3: نصوص خبيثة',
    phase4: 'المرحلة 4: خطأ 404',
    stamp: 'ختم!',
    banhammer: 'مطرقة الحظر!',
    script: 'تنفيذ نص...',
    error404: 'خطأ 404: اللاعب غير موجود',
    defeated: 'تم حظر المشرف!',
  },

  // Pickups - Links
  links: {
    name: 'رابط',
    description: 'اجمع لفتح المخرج',
    collected: 'رابط مُجمع!',
    required: 'مطلوب: {current}/{total}',
    allCollected: 'جميع الروابط مجمعة! المخرج مفتوح.',
    exitRevealed: 'باب المخرج ظهر!',
  },

  // Exit
  exit: {
    name: 'مخرج',
    description: 'الباب للصفحة التالية',
    locked: 'مغلق - اجمع الروابط',
    unlocked: 'مفتوح - ادخل للمتابعة',
    enter: 'دخول',
  },

  // Achievements
  achievements: {
    unlocked: 'إنجاز مفتوح!',
    firstBlood: {
      name: 'أول دم',
      desc: 'اهزم أول عدو',
    },
    speedRunner: {
      name: 'عداء السرعة',
      desc: 'أكمل مستوى في أقل من 30 ثانية',
    },
    pacifist: {
      name: 'مسالم',
      desc: 'أكمل مستوى دون قتل أي عدو',
    },
    collector: {
      name: 'جامع الروابط',
      desc: 'اجمع 50 رابطاً إجمالاً',
    },
    survivor: {
      name: 'ناجٍ',
      desc: 'أكمل المستوى بصحة كاملة',
    },
    dashMaster: {
      name: 'سيد الانطلاق',
      desc: 'استخدم الانطلاق 100 مرة',
    },
    tabSwitcher: {
      name: 'مبدل التبويبات',
      desc: 'بدّل التبويب 5 مرات في لعبة واحدة',
    },
    resizeMaster: {
      name: 'مغير الأحجام',
      desc: 'غيّر حجم النافذة 10 مرات',
    },
    endlessWave10: {
      name: 'موجة العاشرة',
      desc: 'صل للموجة 10 في الوضع اللانهائي',
    },
    trueEnding: {
      name: 'النهاية الحقيقية',
      desc: 'شاهد النهاية الحقيقية',
    },
  },

  // Fourth-wall - Title messages
  title: {
    default: 'أنا زرّ',
    playing: 'أنا زرّ | {level} | ❤️{health} | 💯{score}',
    paused: 'أنا زرّ | متوقف مؤقتاً',
    gameOver: 'أنا زرّ | انتهت اللعبة | النتيجة: {score}',
    victory: 'أنا زرّ | انتصار! | النتيجة: {score}',
    hidden: [
      'أين ذهبت؟ الصفحة تشعر بالوحدة...',
      'عادت! هل أحضرت وجبات خفيفة؟',
      'التبويب مهجور. الكوكيز تبكي.',
      'مرحباً بعودتك! الزرّ افتقدك.',
      'هل ذهبت لتفقد الإشعارات؟ لا توجد إشعارات.',
      'الصفحة كانت تتحدث مع نفسها في غيابك.',
      'زرّ واحد، صفحة واحدة، لاعب واحد... أين كنت؟',
      'الكون توقف مؤقتاً. شكراً للعودة.',
    ],
    lowHealth: 'أنا زرّ | ⚠ صحة منخفضة: {health}',
    nearDeath: ['أنا زرّ | 💀 نبضة واحدة...', 'أنا زرّ | ☠️ الصحة حرجة!', 'أنا زرّ | 💔 آخر قلب...'],
    achievement: 'أنا زرّ | 🏆 إنجاز: {name}',
    fakeFreeze: 'أنا زرّ | ⚠ الصفحة لا تستجيب...',
    ending: 'أنا زرّ | تم الإرسال',
  },

  // Fourth-wall - Narrator lines
  narrator: {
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
    idle: [
      'الزرّ ينتظر. الصفحة تنتظر. الجميع ينتظر.',
      'لا تضغط على شيء؟ الصفحة تشعر بالملل.',
      'الوقت يمر. الكوكيز تتعفن.',
      'مازلت هنا؟ مثير للإعجاب.',
    ],
    dash: ['انطلاق! السرعة تتحدى الفيزياء.', 'وووش! الزرّ يطير.', 'الانطلاق: فن الهروب الأنيق.'],
    linkCollect: [
      'رابط مُجمع! المخرج يقترب.',
      'نقرة، رابط، حرية.',
      'الصفحة تفقد سيطرتها رابطاً تلو آخر.',
    ],
    enemyKill: ['عدو مهزوم. الصفحة تضعف.', 'تم الحذف. سلة المحو تمتلئ.', 'مقاومة عديمة الفائدة.'],
  },

  // Fourth-wall - Resize messages
  resize: [
    'هل تحاول الهروب بتغيير الحجم؟',
    'الحجم لا يهم، المهم المحتوى... أم لا؟',
    'تم تغيير الحجم. الزرّ يتكيف.',
    'مثير للاهتمام... تغيير آخر في الأبعاد.',
  ],

  // Fourth-wall - Cookie banner
  cookieBanner: {
    text: 'نستخدم ملفات تعريف الارتباط لتحسين تجربتك كلاعب زرّ. بالمتابعة، أنت توافق على سياسة الكوكيز الخاصة بالصفحة.',
    accept: 'قبول',
    reject: 'رفض',
    manage: 'إدارة',
  },

  // Fourth-wall - Captcha
  captchaDialog: {
    title: 'تحقق من أنك إنسان',
    instruction: 'أكمل التحدي أدناه للمتابعة',
    verify: 'تحقق',
    refreshing: 'تحديث التحدي...',
  },

  // Numbers - Arabic-Indic digits
  numbers: {
    arabic: ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'],
    western: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
  },

  // Levels
  levels: {
    level1: {
      name: 'المستوى 1: الصفحة الرئيسية',
      description: 'صفحة هادئة... في البداية. اجمع الروابط واهرب.',
    },
    level2: {
      name: 'المستوى 2: نموذج التسجيل',
      description: 'حقول كثيرة، كابتشا مزعجة. أكمل النموذج للعبور.',
    },
    level3: {
      name: 'المستوى 3: معرض الصور',
      description: 'الأرضية تختفي تحت قدميك. تحرك بسرعة!',
    },
    level4: {
      name: 'المستوى 4: لوحة التحكم',
      description: 'طاولات مكسورة، تجميد وهمي. احذر المشرف.',
    },
    level5: {
      name: 'المستوى 5: صفحة المشرف',
      description: 'المعركة النهائية. المشرف يراقب. اهزمه للحرية.',
    },
    endless: {
      name: 'الوضع اللانهائي',
      description: 'موجات لا تنتهي من الأعداء. كم ستصمد؟',
    },
  },

  // Credits
  credits: {
    title: 'الشكر والتقدير',
    gameDesign: 'تصميم اللعبة: مساعد ذكي',
    programming: 'البرمجة: مساعد ذكي',
    art: 'الفن: كود Canvas إجرائي',
    audio: 'الصوت: Web Audio API توليدي',
    font: 'الخط: Tajawal (خطوط جوجل، مستضافة ذاتياً)',
    inspiration: 'إلهام: ألعاب المتصفح الغريبة، كسر الجدار الرابع',
    specialThanks: 'شكر خاص: للويب الغريب والرائع',
    license: 'MIT License - مفتوح المصدر',
  },
};

// Helper function to format numbers based on user preference
export function fmt(number, useArabic = true) {
  const digits = useArabic ? STRINGS.numbers.arabic : STRINGS.numbers.western;
  return String(number).replace(/[0-9]/g, (d) => digits[parseInt(d, 10)]);
}

// Helper to get random item from array
export function randomChoice(array) {
  return array[Math.floor(Math.random() * array.length)];
}

// Helper to format string with placeholders
export function format(template, ...args) {
  return template.replace(/{(\w+)}/g, (match, key) => {
    const arg = args.find((a) => a && a[key] !== undefined);
    return arg ? arg[key] : match;
  });
}
