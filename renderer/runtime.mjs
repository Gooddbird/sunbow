// Keep this function self-contained. The launcher injects its serialized body.
export function mountArclightRuntime(mountEffects, version) {
  const root = document.documentElement;
  const body = document.body;
  if (!root || !body || !document.head || window !== window.top) {
    throw new Error('Codex window is not ready');
  }

  const key = 'sunbow-codex:appearance-v1';
  const legacyKey = 'arclight-codex:appearance-v1';
  const activeAttribute = 'data-arclight-codex-active';
  const wallpaperAttribute = 'data-arclight-codex-wallpaper';
  const mediaAttribute = 'data-arclight-codex-local-media';
  const stylesId = 'arclight-codex-theme';
  const panelId = 'arclight-codex-controls';
  const mediaId = 'arclight-codex-media';
  const palettes = {
    arclight: { label: '星际电弧', scheme: 'dark', surface: '#080D1A', sidebar: '#0E1529', ink: '#EAF4FF', accent: '#00F0FF', auroraA: '#00F0FF', auroraB: '#6366F1', auroraC: '#C084FC', weather: { density: 100, speed: 5, size: 50 } },
    obsidian: { label: '深空黑曜', scheme: 'dark', surface: '#0E0E11', sidebar: '#17151E', ink: '#F1EDF8', accent: '#BAA4FC', auroraA: '#BAA4FC', auroraB: '#5FB9C1', auroraC: '#7C6AE6', weather: { density: 18, speed: 32, size: 95 } },
    warm: { label: '暖炭玄岩', scheme: 'dark', surface: '#141413', sidebar: '#201D18', ink: '#F8EFE1', accent: '#E5B77C', auroraA: '#E5B77C', auroraB: '#D97757', auroraC: '#8F7055', weather: { density: 34, speed: 26, size: 85 } },
    aurora: { label: '极夜霓虹', scheme: 'dark', surface: '#0B101B', sidebar: '#111827', ink: '#EBF3FF', accent: '#5EEAD4', auroraA: '#5EEAD4', auroraB: '#F472B6', auroraC: '#818CF8', weather: { density: 22, speed: 28, size: 90 } },
    forest: { label: '暗夜松林', scheme: 'dark', surface: '#0C1310', sidebar: '#131E18', ink: '#E8F5EE', accent: '#6EE7B7', auroraA: '#34D399', auroraB: '#FBBF24', auroraC: '#38BDF8', weather: { density: 28, speed: 24, size: 110 } },
    cyberpunk: { label: '赛博朋克', scheme: 'dark', surface: '#0A0814', sidebar: '#120D22', ink: '#F4F0FF', accent: '#FF2E93', auroraA: '#FF2E93', auroraB: '#00F0FF', auroraC: '#9D4EDD', weather: { density: 42, speed: 45, size: 100 } },
    abyss: { label: '深海蓝鲸', scheme: 'dark', surface: '#070E18', sidebar: '#0D1829', ink: '#EAF4FF', accent: '#38BDF8', auroraA: '#22D3EE', auroraB: '#6366F1', auroraC: '#0EA5E9', weather: { density: 26, speed: 26, size: 95 } },
    sunsetDark: { label: '暗夜余晖', scheme: 'dark', surface: '#130D14', sidebar: '#1C131D', ink: '#FDF2F4', accent: '#FB7185', auroraA: '#FB7185', auroraB: '#F59E0B', auroraC: '#A855F7', weather: { density: 65, speed: 22, size: 90 } },
    oled: { label: '纯黑极光', scheme: 'dark', surface: '#000000', sidebar: '#0B0B0F', ink: '#F3F4F6', accent: '#10B981', auroraA: '#10B981', auroraB: '#3B82F6', auroraC: '#8B5CF6', weather: { density: 35, speed: 24, size: 95 } },
    matrix: { label: '黑客矩阵', scheme: 'dark', surface: '#050D08', sidebar: '#0A160E', ink: '#E6F9EC', accent: '#22C55E', auroraA: '#22C55E', auroraB: '#2DD4BF', auroraC: '#84CC16', weather: { density: 48, speed: 35, size: 100 } },
    vaporwave: { label: '蒸汽波梦', scheme: 'dark', surface: '#110A22', sidebar: '#191033', ink: '#F8F0FF', accent: '#F472B6', auroraA: '#F472B6', auroraB: '#22D3EE', auroraC: '#FB923C', weather: { density: 36, speed: 26, size: 85 } },
    crimson: { label: '绯红魅影', scheme: 'dark', surface: '#14090D', sidebar: '#1F0E14', ink: '#FFF0F3', accent: '#F43F5E', auroraA: '#F43F5E', auroraB: '#A855F7', auroraC: '#F97316', weather: { density: 38, speed: 30, size: 85 } },
    goldnoir: { label: '黑金流沙', scheme: 'dark', surface: '#0D0C09', sidebar: '#17140E', ink: '#FAF6EB', accent: '#EAB308', auroraA: '#F59E0B', auroraB: '#D97757', auroraC: '#FDE047', weather: { density: 42, speed: 18, size: 80 } },
    magma: { label: '熔岩黑曜', scheme: 'dark', surface: '#120A08', sidebar: '#1E110E', ink: '#FFF3ED', accent: '#FF5A1F', auroraA: '#FF5A1F', auroraB: '#F59E0B', auroraC: '#7C3AED', weather: { density: 40, speed: 32, size: 90 } },
    quantum: { label: '量子紫晶', scheme: 'dark', surface: '#0C0818', sidebar: '#150F29', ink: '#F4EEFF', accent: '#C084FC', auroraA: '#C084FC', auroraB: '#38BDF8', auroraC: '#F472B6', weather: { density: 34, speed: 16, size: 95 } },
    bladeRunner: { label: '银翼雨夜', scheme: 'dark', surface: '#091018', sidebar: '#101B28', ink: '#EDF5FF', accent: '#F59E0B', auroraA: '#F59E0B', auroraB: '#06B6D4', auroraC: '#1D4ED8', weather: { density: 58, speed: 48, size: 95 } },
    glacierDark: { label: '星辰冰川', scheme: 'dark', surface: '#071117', sidebar: '#0E1C25', ink: '#EBF9FF', accent: '#67E8F9', auroraA: '#67E8F9', auroraB: '#BAE6FD', auroraC: '#3B82F6', weather: { density: 46, speed: 22, size: 95 } },
    ronin: { label: '黑樱武士', scheme: 'dark', surface: '#100B10', sidebar: '#1B121B', ink: '#FDF2F8', accent: '#F472B6', auroraA: '#F472B6', auroraB: '#BE123C', auroraC: '#E2E8F0', weather: { density: 30, speed: 24, size: 105 } },
    xmasNight: { label: '圣诞夜语', scheme: 'dark', surface: '#0B1410', sidebar: '#122019', ink: '#F7F3E8', accent: '#E11D48', auroraA: '#DC2626', auroraB: '#10B981', auroraC: '#F59E0B', weather: { density: 44, speed: 24, size: 100 } },
    fireplace: { label: '壁炉暖冬', scheme: 'dark', surface: '#140B09', sidebar: '#1F110E', ink: '#FFF4E6', accent: '#F59E0B', auroraA: '#F97316', auroraB: '#EF4444', auroraC: '#FDE047', weather: { density: 32, speed: 22, size: 100 } },
    skyArc: { label: '晴空电弧', scheme: 'light', surface: '#F4F9FF', sidebar: '#E8F2FE', ink: '#172A45', accent: '#0EA5E9', auroraA: '#38BDF8', auroraB: '#A78BFA', auroraC: '#7DD3FC', weather: { density: 20, speed: 26, size: 88 } },
    sunset: { label: '蜜桃晨曦', scheme: 'light', surface: '#FAF8F5', sidebar: '#F5F2EE', ink: '#2B2420', accent: '#D97757', auroraA: '#EB9D68', auroraB: '#B2C3E4', auroraC: '#E5B299', weather: { density: 28, speed: 22, size: 100 } },
    sakura: { label: '樱雾晴空', scheme: 'light', surface: '#FCF8FA', sidebar: '#F6EFF3', ink: '#32222B', accent: '#D86B97', auroraA: '#F4A7B9', auroraB: '#A8C5F0', auroraC: '#F6C5D0', weather: { density: 32, speed: 24, size: 105 } },
    matcha: { label: '抹茶清露', scheme: 'light', surface: '#F6FAF7', sidebar: '#EAF2EC', ink: '#1E3328', accent: '#2E7D5B', auroraA: '#6EE7B7', auroraB: '#A5D8DD', auroraC: '#FDE68A', weather: { density: 24, speed: 20, size: 100 } },
    lavender: { label: '薰衣草雾', scheme: 'light', surface: '#FAF8FC', sidebar: '#F2ECF8', ink: '#2D233D', accent: '#7C5CBF', auroraA: '#D8B4FE', auroraB: '#BAE6FD', auroraC: '#F9A8D4', weather: { density: 26, speed: 20, size: 95 } },
    mint: { label: '海盐薄荷', scheme: 'light', surface: '#F4FBFA', sidebar: '#E6F4F2', ink: '#1A3436', accent: '#0D9488', auroraA: '#99F6E4', auroraB: '#7DD3FC', auroraC: '#FDA4AF', weather: { density: 24, speed: 24, size: 90 } },
    amber: { label: '焦糖拿铁', scheme: 'light', surface: '#FBF7F2', sidebar: '#F3EAE0', ink: '#3B2818', accent: '#B45309', auroraA: '#FDBA74', auroraB: '#E8998D', auroraC: '#E5D3B3', weather: { density: 22, speed: 22, size: 105 } },
    lemon: { label: '青柠气泡', scheme: 'light', surface: '#FAFDF6', sidebar: '#EFF6E6', ink: '#243318', accent: '#4D7C0F', auroraA: '#BEF264', auroraB: '#67E8F9', auroraC: '#FDE047', weather: { density: 28, speed: 28, size: 90 } },
    ocean: { label: '蔚蓝海风', scheme: 'light', surface: '#F4FAFF', sidebar: '#E6F3FD', ink: '#163047', accent: '#0284C7', auroraA: '#7DD3FC', auroraB: '#67E8F9', auroraC: '#FDBA74', weather: { density: 26, speed: 25, size: 95 } },
    peachplum: { label: '梅子晚霞', scheme: 'light', surface: '#FDF7FA', sidebar: '#F6EBF1', ink: '#361E3B', accent: '#9333EA', auroraA: '#F472B6', auroraB: '#D8B4FE', auroraC: '#FDBA74', weather: { density: 30, speed: 24, size: 80 } },
    paper: { label: '羊皮纸墨', scheme: 'light', surface: '#F7F2E7', sidebar: '#EFE6D5', ink: '#3A2A1A', accent: '#6B4423', auroraA: '#E6C28B', auroraB: '#B7C9A8', auroraC: '#D99B82', weather: { density: 20, speed: 20, size: 100 } },
    crystal: { label: '白昼冷晶', scheme: 'light', surface: '#F4F7FB', sidebar: '#E6EEF9', ink: '#243047', accent: '#315AB4', auroraA: '#8FB2F2', auroraB: '#6CC4CC', auroraC: '#C9D8F5', weather: { density: 38, speed: 20, size: 90 } },
    alabaster: { label: '暖白画册', scheme: 'light', surface: '#F6F4EE', sidebar: '#EDE5D9', ink: '#38291F', accent: '#8A492E', auroraA: '#E6B996', auroraB: '#D8A284', auroraC: '#DFD2C3', weather: { density: 32, speed: 16, size: 75 } },
    monet: { label: '莫奈睡莲', scheme: 'light', surface: '#F5FAF9', sidebar: '#E9F3F1', ink: '#1F363D', accent: '#2B7A8C', auroraA: '#86EFAC', auroraB: '#C4B5FD', auroraC: '#F9A8D4', weather: { density: 28, speed: 20, size: 100 } },
    grapefruit: { label: '冰萃西柚', scheme: 'light', surface: '#FDF6F8', sidebar: '#F7EAEF', ink: '#3A1E28', accent: '#F43F5E', auroraA: '#FDA4AF', auroraB: '#FDE047', auroraC: '#F9A8D4', weather: { density: 32, speed: 25, size: 82 } },
    celadon: { label: '白玉青瓷', scheme: 'light', surface: '#F4F8F6', sidebar: '#E7F0EC', ink: '#1C3530', accent: '#0F766E', auroraA: '#7DD3FC', auroraB: '#6EE7B7', auroraC: '#FDE68A', weather: { density: 40, speed: 36, size: 90 } },
    roseCloud: { label: '云端玫瑰', scheme: 'light', surface: '#FCF7F9', sidebar: '#F4EBF0', ink: '#38202B', accent: '#BE4B78', auroraA: '#F9A8D4', auroraB: '#FDE68A', auroraC: '#D8B4FE', weather: { density: 28, speed: 22, size: 100 } },
    titanium: { label: '极简银灰', scheme: 'light', surface: '#F4F5F7', sidebar: '#E9ECF0', ink: '#1E2530', accent: '#2563EB', auroraA: '#93C5FD', auroraB: '#C7D2FE', auroraC: '#CBD5E1', weather: { density: 28, speed: 15, size: 88 } },
    xmasSnow: { label: '初雪圣诞', scheme: 'light', surface: '#F8FAFC', sidebar: '#EEF4F8', ink: '#1E293B', accent: '#DC2626', auroraA: '#FCA5A5', auroraB: '#86EFAC', auroraC: '#BAE6FD', weather: { density: 42, speed: 24, size: 105 } },
    winterPine: { label: '霜雪松林', scheme: 'light', surface: '#F3F8F6', sidebar: '#E5F0EC', ink: '#163028', accent: '#0F766E', auroraA: '#99F6E4', auroraB: '#BAE6FD', auroraC: '#FDE68A', weather: { density: 50, speed: 26, size: 95 } },
  };
  const petCatalog = [
    { id: 'crab', icon: '🦀', defaultName: '小螃蟹' },
    { id: 'whale', icon: '🐳', defaultName: '蓝鲸鱼' },
    { id: 'octo', icon: '🐙', defaultName: '紫章鱼' },
    { id: 'whiteCat', icon: '🐱', defaultName: '小白猫' },
    { id: 'orangeCub', icon: '🦊', defaultName: '橘小猫' },
    { id: 'purpleCat', icon: '🐈‍⬛', defaultName: '紫罗兰' },
    { id: 'piglet', icon: '🐷', defaultName: '粉红小猪' },
  ];
  function defaultPetsMap() {
    const map = {};
    for (const item of petCatalog) {
      map[item.id] = { visible: true, name: item.defaultName, scale: 100, walk: true };
    }
    return map;
  }
  const defaults = {
    enabled: true, mode: 'dark', dark: 'arclight', light: 'skyArc',
    glow: true, glowIntensity: 105,
    pet: true, petWalk: true, petScale: 100, petSpeed: 100,
    petClickFx: 'random', petClickCount: 12, petClickSize: 100,
    motes: true, moteCount: 18, moteSize: 100,
    moteBubbles: true, bubbleCount: 10, bubbleSize: 100, bubbleSpeed: 50,
    energyRail: true, quotaHud: true, wallpaper: true, opacity: 64,
    weather: true, weatherMode: 'auto', weatherDensity: 100, weatherSpeed: 5, weatherSize: 50,
    petTreat: true, treatFood: 'random',
    typingSparks: true, sparkCount: 4, sparkSize: 100, sparkSpread: 48,
    replyCheer: true, cheerStyle: 'random', cheerIntensity: 200, cheerSize: 100, cheerDuration: 1000,
    clickRipple: true, rippleSize: 56,
    readProgress: true, progressHeight: 3,
    menuTab: 'theme',
    menuPos: null,
    folded: {},
    pets: defaultPetsMap(),
  };
  const weatherModes = [
    'auto', 'sakura', 'matrix', 'snow', 'snowflake', 'blizzard', 'xmasLights', 'xmasGifts',
    'cyber', 'meteor', 'embers', 'fireflies',
    'bubbles', 'leaves', 'rain', 'golddust', 'starlight',
    'confetti', 'fireworks', 'shockwave', 'comets', 'colorpetals', 'cyberpulse',
  ];
  const cheerStyles = ['random', 'confetti', 'fireworks', 'shockwave', 'bubbles', 'comets', 'petals', 'cyber'];
  const petClickFxs = ['random', 'bubbles', 'hearts', 'fireworks', 'music', 'spin', 'confetti', 'none'];
  const treatFoods = ['random', 'strawberry', 'fish', 'cake', 'donut', 'sushi', 'cookie', 'cherry', 'cupcake'];
  if (document.getElementById(stylesId) || document.getElementById(panelId)) {
    throw new Error('Arclight runtime already present');
  }

  const signal = new AbortController();
  const eventOptions = { signal: signal.signal };
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let prefs = load();
  let disposed = false;
  let effects;
  let localMedia;
  const nativeTheme = root.getAttribute('data-theme');
  let syncingTheme = false;
  function syncNativeTheme(targetMode) {
    syncingTheme = true;
    try {
      if (targetMode) {
        if (root.getAttribute('data-theme') !== targetMode) {
          root.setAttribute('data-theme', targetMode);
        }
      } else if (nativeTheme !== null) {
        if (root.getAttribute('data-theme') !== nativeTheme) {
          root.setAttribute('data-theme', nativeTheme);
        }
      } else {
        root.removeAttribute('data-theme');
      }
    } finally {
      syncingTheme = false;
    }
  }

  function sanitizePrefs(stored) {
    const value = { ...defaults, pets: defaultPetsMap() };
    if (!stored || typeof stored !== 'object') return value;
    if (['system', 'dark', 'light'].includes(stored.mode)) value.mode = stored.mode;
    for (const scheme of ['dark', 'light']) {
      if (Object.hasOwn(palettes, stored[scheme]) && palettes[stored[scheme]].scheme === scheme) {
        value[scheme] = stored[scheme];
      }
    }
    for (const name of [
      'enabled', 'glow', 'pet', 'petWalk', 'motes', 'moteBubbles', 'energyRail', 'quotaHud', 'wallpaper',
      'weather', 'petTreat', 'typingSparks', 'replyCheer', 'clickRipple', 'readProgress',
    ]) {
      if (typeof stored[name] === 'boolean') value[name] = stored[name];
    }
    if (weatherModes.includes(stored.weatherMode)) value.weatherMode = stored.weatherMode;
    if (cheerStyles.includes(stored.cheerStyle)) value.cheerStyle = stored.cheerStyle;
    if (petClickFxs.includes(stored.petClickFx)) value.petClickFx = stored.petClickFx;
    if (['theme', 'pet', 'fx'].includes(stored.menuTab)) value.menuTab = stored.menuTab;
    if (treatFoods.includes(stored.treatFood)) value.treatFood = stored.treatFood;
    const clampInt = (v, min, max) => Math.min(max, Math.max(min, Math.round(v)));
    if (Number.isFinite(stored.opacity)) value.opacity = clampInt(stored.opacity, 0, 75);
    if (Number.isFinite(stored.glowIntensity)) value.glowIntensity = clampInt(stored.glowIntensity, 40, 160);
    if (Number.isFinite(stored.moteCount)) value.moteCount = clampInt(stored.moteCount, 0, 300);
    if (Number.isFinite(stored.moteSize)) value.moteSize = clampInt(stored.moteSize, 0, 300);
    if (Number.isFinite(stored.bubbleCount)) value.bubbleCount = clampInt(stored.bubbleCount, 0, 300);
    if (Number.isFinite(stored.bubbleSize)) value.bubbleSize = clampInt(stored.bubbleSize, 0, 300);
    if (Number.isFinite(stored.bubbleSpeed)) value.bubbleSpeed = clampInt(stored.bubbleSpeed, 0, 100);
    if (Number.isFinite(stored.petScale)) value.petScale = clampInt(stored.petScale, 70, 130);
    if (Number.isFinite(stored.petSpeed)) value.petSpeed = clampInt(stored.petSpeed, 50, 180);
    if (Number.isFinite(stored.petClickCount)) value.petClickCount = clampInt(stored.petClickCount, 0, 300);
    if (Number.isFinite(stored.petClickSize)) value.petClickSize = clampInt(stored.petClickSize, 0, 300);
    if (Number.isFinite(stored.weatherDensity)) value.weatherDensity = clampInt(stored.weatherDensity, 0, 300);
    if (Number.isFinite(stored.weatherSpeed)) value.weatherSpeed = clampInt(stored.weatherSpeed, 0, 100);
    if (Number.isFinite(stored.weatherSize)) value.weatherSize = clampInt(stored.weatherSize, 0, 300);
    if (Number.isFinite(stored.sparkCount)) value.sparkCount = clampInt(stored.sparkCount, 0, 300);
    if (Number.isFinite(stored.sparkSize)) value.sparkSize = clampInt(stored.sparkSize, 0, 300);
    if (Number.isFinite(stored.sparkSpread)) value.sparkSpread = clampInt(stored.sparkSpread, 20, 90);
    if (Number.isFinite(stored.cheerIntensity)) value.cheerIntensity = clampInt(stored.cheerIntensity, 0, 500);
    if (Number.isFinite(stored.cheerSize)) value.cheerSize = clampInt(stored.cheerSize, 0, 300);
    if (Number.isFinite(stored.cheerDuration)) value.cheerDuration = clampInt(stored.cheerDuration, 500, 2000);
    if (Number.isFinite(stored.rippleSize)) value.rippleSize = clampInt(stored.rippleSize, 0, 300);
    if (Number.isFinite(stored.progressHeight)) value.progressHeight = clampInt(stored.progressHeight, 2, 6);
    if (stored.menuPos && typeof stored.menuPos === 'object' &&
        Number.isFinite(stored.menuPos.left) && Number.isFinite(stored.menuPos.top)) {
      value.menuPos = { left: Math.round(stored.menuPos.left), top: Math.round(stored.menuPos.top) };
    }
    if (stored.folded && typeof stored.folded === 'object') {
      const cleanFolded = {};
      for (const [k, v] of Object.entries(stored.folded)) {
        if (typeof v === 'boolean') cleanFolded[k] = v;
      }
      value.folded = cleanFolded;
    }
    if (stored.pets && typeof stored.pets === 'object') {
      for (const item of petCatalog) {
        const entry = stored.pets[item.id];
        if (!entry || typeof entry !== 'object') continue;
        const target = value.pets[item.id];
        if (typeof entry.visible === 'boolean') target.visible = entry.visible;
        if (typeof entry.walk === 'boolean') target.walk = entry.walk;
        if (Number.isFinite(entry.scale)) target.scale = clampInt(entry.scale, 60, 160);
        if (typeof entry.name === 'string') {
          const trimmed = entry.name.trim().slice(0, 12);
          if (trimmed) target.name = trimmed;
        }
      }
    }
    return value;
  }

  function load() {
    let stored;
    try {
      const raw = window.localStorage.getItem(key) || window.localStorage.getItem(legacyKey) || '{}';
      stored = JSON.parse(raw);
    } catch {}
    return sanitizePrefs(stored);
  }

  function selectPalette() {
    const mode = prefs.mode === 'system' ? (systemDark.matches ? 'dark' : 'light') : prefs.mode;
    return { mode, id: prefs[mode], ...palettes[prefs[mode]] };
  }

  const style = document.createElement('style');
  style.id = stylesId;
  document.head.append(style);

  // Apply only to known shell surfaces and their design tokens. Avoid layout overrides.
  const themeCss = `
    html[data-arclight-codex-active] {
      color-scheme: var(--arclight-codex-scheme);
      --arclight-codex-edge: color-mix(in srgb, var(--arclight-codex-accent) 26%, transparent);
      --arclight-codex-glass: var(--arclight-codex-composer-bg, color-mix(in srgb, var(--arclight-codex-surface) 94%, transparent));
      --arclight-codex-muted: color-mix(in srgb, var(--arclight-codex-ink) 72%, var(--arclight-codex-surface));
      --arclight-codex-soft: color-mix(in srgb, var(--arclight-codex-ink) 56%, var(--arclight-codex-surface));
      --arclight-codex-elevated: var(--arclight-codex-card-bg, color-mix(in srgb, var(--arclight-codex-sidebar) 88%, var(--arclight-codex-surface)));
      color: var(--arclight-codex-ink, inherit);
      background-color: var(--arclight-codex-surface);
    }
    html[data-arclight-codex-active] body,
    html[data-arclight-codex-active] #root {
      background-color: var(--arclight-codex-surface) !important;
      color: var(--arclight-codex-ink, inherit);
    }
    html[data-arclight-codex-active],
    html[data-arclight-codex-active] body,
    html[data-arclight-codex-active] #root,
    html[data-arclight-codex-active] [data-app-shell-workspace],
    html[data-arclight-codex-active] [data-radix-popper-content-wrapper],
    html[data-arclight-codex-active] [role="dialog"] {
      --codex-theme-accent-color: var(--arclight-codex-accent);
      --app-color-background-surface: var(--arclight-codex-surface);
      --app-color-background-elevated-primary: var(--arclight-codex-elevated);
      --app-color-background-elevated-secondary: var(--arclight-codex-elevated);
      --app-color-background-control: var(--arclight-codex-elevated);
      --app-color-background-editor-opaque: var(--arclight-codex-elevated);
      --color-surface-elevated: var(--arclight-codex-elevated);
      --color-surface-elevated-secondary: var(--arclight-codex-elevated);
      --color-surface-primary: var(--arclight-codex-elevated);
      --color-surface-secondary: var(--arclight-codex-elevated);
      --color-surface-tertiary: var(--arclight-codex-elevated);
      --color-background-primary: var(--arclight-codex-elevated);
      --color-background-secondary: var(--arclight-codex-elevated);
      --color-background-tertiary: var(--arclight-codex-elevated);
      --color-background-composer-surface: var(--arclight-codex-glass);
      --color-background-control-opaque: var(--arclight-codex-elevated);
      --color-background-callout-surface: var(--arclight-codex-elevated);
      --color-background-viewer-control: var(--arclight-codex-elevated);
      --color-background-mode-toggle-selected: var(--arclight-codex-elevated);
      --segmented-control-background: var(--arclight-codex-elevated);
      --menu-background-color: var(--arclight-codex-elevated);
      --app-shell-sidebar-popover-background: var(--arclight-codex-elevated);
      --color-background-tooltip-classic: var(--arclight-codex-elevated);
      --tooltip-background-color: var(--arclight-codex-elevated);
      --color-background-tooltip: var(--arclight-codex-elevated);
      --color-background-tooltip-shortcut: color-mix(in srgb, var(--arclight-codex-ink) 12%, transparent);
      --tooltip-shortcut-background-color: color-mix(in srgb, var(--arclight-codex-ink) 12%, transparent);
      --color-border-tooltip: var(--arclight-codex-edge);
      --tooltip-border-color: var(--arclight-codex-edge);
      --color-text-tooltip: var(--arclight-codex-ink);
      --tooltip-text-color: var(--arclight-codex-ink);
      --color-text-tooltip-classic: var(--arclight-codex-ink);
      --color-text-tooltip-secondary: var(--arclight-codex-muted);
      --color-text-tooltip-description: var(--arclight-codex-muted);
      --color-text-tooltip-tertiary: var(--arclight-codex-soft);
      --color-text-tooltip-shortcut: var(--arclight-codex-ink);
      --color-token-main-surface-primary: var(--arclight-codex-surface);
      --color-token-main-surface-secondary: var(--arclight-codex-elevated);
      --color-token-main-surface-tertiary: var(--arclight-codex-elevated);
      --color-token-bg-primary: var(--arclight-codex-surface);
      --color-token-bg-secondary: var(--arclight-codex-elevated);
      --color-token-bg-tertiary: var(--arclight-codex-elevated);
      --app-color-text-primary-solid: var(--arclight-codex-on-solid, #ffffff);
      --color-text-primary-solid: var(--arclight-codex-on-solid, #ffffff);
      --app-color-text-foreground: var(--arclight-codex-ink);
      --app-color-text-secondary: var(--arclight-codex-muted);
      --app-color-text-foreground-secondary: var(--arclight-codex-muted);
      --app-color-text-tertiary: var(--arclight-codex-soft);
      --app-color-text-quaternary: var(--arclight-codex-soft);
      --app-color-text-muted: var(--arclight-codex-muted);
      --color-text-primary: var(--arclight-codex-ink);
      --color-text-primary-surface: var(--arclight-codex-ink);
      --color-text-primary-soft: var(--arclight-codex-muted);
      --color-text-primary-soft-alt: var(--arclight-codex-ink);
      --color-text-primary-ghost-hover: var(--arclight-codex-ink);
      --color-text-accent-outline: var(--arclight-codex-ink);
      --color-text-secondary: var(--arclight-codex-muted);
      --color-text-secondary-solid: var(--arclight-codex-muted);
      --color-text-tertiary: var(--arclight-codex-soft);
      --color-text-quaternary: var(--arclight-codex-soft);
      --color-text-muted: var(--arclight-codex-muted);
      --color-codex-description: var(--arclight-codex-muted);
      --color-token-text-quaternary: var(--arclight-codex-soft);
      --color-text-accent: var(--arclight-codex-accent);
      --link-primary-text-color: var(--arclight-codex-accent);
      --color-codex-terminal-foreground: var(--arclight-codex-ink);
      --color-token-foreground: var(--arclight-codex-ink);
      --color-token-side-bar-background: var(--arclight-codex-sidebar);
      --color-token-text-primary: var(--arclight-codex-ink);
      --color-token-text-secondary: var(--arclight-codex-muted);
      --color-token-text-tertiary: var(--arclight-codex-soft);
      --color-token-main-surface-primary: var(--arclight-codex-surface);
      --color-token-main-surface-secondary: var(--arclight-codex-elevated);
      --color-token-bg-primary: var(--arclight-codex-surface);
      --color-token-bg-secondary: var(--arclight-codex-elevated);
      --color-token-diff-surface: var(--arclight-codex-elevated);
      --color-token-text-link-foreground: var(--arclight-codex-accent);
      --color-token-border-default: var(--arclight-codex-edge);
      --color-token-input-border: var(--arclight-codex-edge);
      --color-border-primary-outline: var(--arclight-codex-edge);
      --color-border-accent-outline: var(--arclight-codex-edge);
      --color-token-interactive-bg-secondary-selected: color-mix(in srgb, var(--arclight-codex-accent) 16%, transparent);
      color: var(--arclight-codex-ink, inherit);
    }
    html[data-arclight-codex-active] :is([data-app-shell-leading-sidebar], [data-sidebar-navigation-root]) {
      background-color: var(--arclight-codex-sidebar) !important;
    }
    html[data-arclight-codex-active] :is(
      [data-codex-composer][data-composer-floating-surface],
      [data-codex-composer-root][data-composer-floating-surface],
      :is([data-codex-composer], [data-codex-composer-root]) :is([data-composer-surface-variant], [data-composer-floating-surface])
    ) {
      background-color: var(--arclight-codex-glass) !important;
      border-color: var(--arclight-codex-edge) !important;
      border-radius: 22px !important;
    }
    html[data-arclight-codex-active] :is([data-composer-utility-rail], [data-composer-rail-item]) {
      background-color: var(--arclight-codex-elevated) !important;
      color: var(--arclight-codex-ink) !important;
      border-color: var(--arclight-codex-edge) !important;
    }
    html[data-arclight-codex-active][data-arclight-codex-scheme="light"] button.size-token-button-composer,
    html[data-arclight-codex-active][data-arclight-codex-scheme="light"] button.size-token-button-composer svg {
      color: #ffffff !important;
    }
    html[data-arclight-codex-active][data-arclight-codex-scheme="dark"] button.size-token-button-composer,
    html[data-arclight-codex-active][data-arclight-codex-scheme="dark"] button.size-token-button-composer svg {
      color: #141418 !important;
    }
    html[data-arclight-codex-active][data-arclight-codex-scheme="dark"] [data-codex-composer-root] [role="img"][aria-label],
    html[data-arclight-codex-active][data-arclight-codex-scheme="dark"] [data-codex-composer-root] [role="img"][aria-label] svg {
      color: var(--arclight-codex-ink) !important;
      opacity: 0.94;
    }
    html[data-arclight-codex-active][data-arclight-codex-scheme="dark"] [data-codex-composer-root] [role="img"][aria-label] :is(circle, path, rect) {
      stroke: currentColor;
    }
    html[data-arclight-codex-active] :is([data-codex-composer], [data-codex-composer-root]):focus-within [data-composer-surface-variant] {
      border-color: color-mix(in srgb, var(--arclight-codex-accent) 46%, transparent) !important;
    }
    html[data-arclight-codex-active] [data-user-message-bubble] {
      background-color: var(--arclight-codex-bubble-bg, color-mix(in srgb, var(--arclight-codex-accent) 10%, var(--arclight-codex-surface))) !important;
      border: 1px solid color-mix(in srgb, var(--arclight-codex-ink) 6%, transparent);
      box-shadow: 0 2px 10px -4px rgba(0, 0, 0, 0.06);
      transition: transform 180ms ease, box-shadow 180ms ease;
    }
    html[data-arclight-codex-active] [data-user-message-bubble]:hover,
    html[data-arclight-codex-active] [data-app-shell-workspace] pre:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 18px -6px color-mix(in srgb, var(--arclight-codex-accent) 28%, rgba(0,0,0,0.12));
    }
    html[data-arclight-codex-active] [data-app-shell-workspace] pre {
      transition: transform 180ms ease, box-shadow 180ms ease;
    }
    html[data-arclight-codex-active] :is([role="tooltip"], [data-slot="tooltip-content"]) {
      background-color: var(--arclight-codex-elevated) !important;
      color: var(--arclight-codex-ink) !important;
      border-color: var(--arclight-codex-edge) !important;
    }
    html[data-arclight-codex-active] [role="dialog"][data-state="open"] {
      border-color: var(--arclight-codex-edge);
    }
    html[data-arclight-codex-active][data-arclight-codex-scheme="dark"] :is([role="dialog"], [role="menu"], [data-radix-popper-content-wrapper], [data-slot="popover-content"], body > div[style*="transform"], body > div[data-state="open"]) {
      color: var(--arclight-codex-ink) !important;
    }
    html[data-arclight-codex-active][data-arclight-codex-scheme="dark"] :is([role="dialog"], [role="menu"], [data-radix-popper-content-wrapper], [data-slot="popover-content"], body > div[style*="transform"], body > div[data-state="open"]) :is([class*="text-gray"], [class*="text-neutral"], [class*="text-zinc"], [class*="text-slate"], [class*="text-black"], [class*="text-token-text"], [class*="text-secondary"], [class*="text-tertiary"], [class*="text-quaternary"], [class*="text-muted"], [class*="text-ink"], [class*="text-codex-description"], [class*="text-description"]) {
      color: var(--arclight-codex-muted) !important;
    }
    html[data-arclight-codex-active][data-arclight-codex-wallpaper] #root {
      background-size: 135% 135%;
      background-position: 20% 80%;
      background-image:
        radial-gradient(ellipse 68% 54% at 14% 96%, color-mix(in srgb, var(--arclight-codex-aurora-a, var(--arclight-codex-accent)) calc(var(--arclight-codex-aurora) * 0.88), transparent), transparent 72%),
        radial-gradient(ellipse 66% 52% at 88% 96%, color-mix(in srgb, var(--arclight-codex-aurora-b, #b2c3e4) calc(var(--arclight-codex-aurora) * 0.85), transparent), transparent 72%),
        radial-gradient(ellipse 58% 44% at 48% 88%, color-mix(in srgb, var(--arclight-codex-aurora-c, #e5b299) calc(var(--arclight-codex-aurora) * 0.62), transparent), transparent 70%),
        linear-gradient(180deg,
          transparent 0%,
          transparent 48%,
          color-mix(in srgb, var(--arclight-codex-aurora-a, var(--arclight-codex-accent)) calc(var(--arclight-codex-aurora) * 0.24), transparent) 82%,
          color-mix(in srgb, var(--arclight-codex-aurora-c, #e5b299) calc(var(--arclight-codex-aurora) * 0.42), transparent) 100%) !important;
    }
    @media (prefers-reduced-motion: no-preference) {
      html[data-arclight-codex-active][data-arclight-codex-wallpaper] #root {
        animation: arclight-codex-aurora-drift 16s ease-in-out infinite alternate;
      }
      html[data-arclight-codex-active][data-arclight-codex-wallpaper][data-arclight-codex-running] #root {
        animation-duration: 7s;
      }
    }
    @keyframes arclight-codex-aurora-drift {
      0% { background-position: 10% 85%; }
      50% { background-position: 85% 95%; }
      100% { background-position: 35% 70%; }
    }
    #arclight-codex-motes {
      position: fixed; inset: 0; z-index: 1; pointer-events: none; overflow: hidden;
    }
    #arclight-codex-motes[hidden] { display: none; }
    .arclight-mote {
      position: absolute; bottom: -20px; border-radius: 50%;
      background: radial-gradient(circle at 32% 32%, rgba(255,255,255,0.9) 0%, color-mix(in srgb, var(--arclight-codex-accent, #d97757) 58%, transparent) 62%, transparent 100%);
      opacity: 0;
      animation: arclight-codex-mote-rise var(--mote-dur, 16s) linear infinite;
      animation-delay: var(--mote-delay, 0s);
    }
    .arclight-mote.arclight-bubble {
      background: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.65), color-mix(in srgb, var(--arclight-codex-accent, #d97757) 18%, transparent) 68%, color-mix(in srgb, #8ee3ff 28%, transparent) 100%);
      border: 1px solid rgba(255, 255, 255, 0.45);
      box-shadow: 0 0 8px -2px color-mix(in srgb, var(--arclight-codex-accent, #d97757) 35%, transparent);
      animation-duration: calc(var(--mote-dur, 16s) / var(--arclight-bubble-speed, 1));
    }
    html[data-arclight-codex-running] .arclight-mote { animation-duration: calc(var(--mote-dur, 16s) * 0.65); }
    @keyframes arclight-codex-mote-rise {
      0% { opacity: 0; transform: translate3d(0, 0, 0) scale(0.7); }
      15% { opacity: var(--mote-alpha, 0.45); }
      85% { opacity: var(--mote-alpha, 0.45); }
      100% { opacity: 0; transform: translate3d(var(--mote-sway, 24px), -72vh, 0) scale(1.1); }
    }
    @media (prefers-reduced-motion: reduce) {
      #arclight-codex-motes { display: none !important; }
    }
    html[data-arclight-codex-active]:is([data-arclight-codex-wallpaper], [data-arclight-codex-local-media]) #root,
    html[data-arclight-codex-active]:is([data-arclight-codex-wallpaper], [data-arclight-codex-local-media]) [data-app-shell-workspace] {
      --color-surface: transparent;
      --app-color-background-surface: transparent;
      --color-token-main-surface-primary: transparent;
      --color-token-bg-primary: transparent;
    }
    html[data-arclight-codex-active]:is([data-arclight-codex-wallpaper], [data-arclight-codex-local-media]) :is([data-app-shell-frame], [data-app-shell-page-surface], main.bg-surface, .rounded-s-xl-base.bg-surface) {
      background-color: transparent !important;
      background-image: none !important;
    }
    html[data-arclight-codex-active]:is([data-arclight-codex-wallpaper], [data-arclight-codex-local-media]) [data-app-shell-workspace] :is(header, [data-thread-header], .sticky.top-0) {
      background-color: color-mix(in srgb, var(--arclight-codex-surface) 84%, transparent) !important;
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
    }
    html[data-arclight-codex-active][data-arclight-codex-local-media] #root {
      isolation: isolate;
    }
    html[data-arclight-codex-active] #arclight-codex-media {
      position: fixed;
      inset: 0;
      z-index: -1;
      overflow: hidden;
      pointer-events: none;
      opacity: var(--arclight-codex-aurora);
    }
    html[data-arclight-codex-active] #arclight-codex-media :is(img, video) {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
    }
    #arclight-codex-scene {
      position: fixed;
      inset: 0;
      z-index: 0;
      pointer-events: none;
      overflow: hidden;
      opacity: calc(var(--arclight-codex-aurora, 64%) * 0.95);
      transition: opacity 280ms ease;
    }
    #arclight-codex-scene[hidden] { display: none; }
    #arclight-codex-scene svg {
      width: 100%;
      height: 100%;
      display: block;
    }
    #arclight-codex-composer-ornament {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: visible;
      z-index: 4;
    }
    #arclight-codex-composer-ornament .al-hat-left {
      position: absolute;
      top: -17px;
      left: -10px;
      width: 34px;
      height: 30px;
      transform: rotate(-16deg);
      filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.22));
    }
    #arclight-codex-composer-ornament .al-snow-cap {
      position: absolute;
      top: -2px;
      right: 34px;
      width: 88px;
      height: 12px;
      opacity: 0.88;
    }
    #arclight-codex-composer-ornament .al-corner-crest {
      position: absolute;
      top: -10px;
      right: 14px;
      width: 28px;
      height: 28px;
      opacity: 0.85;
      filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.16));
    }
    #arclight-codex-composer-ornament .al-corner-left {
      position: absolute;
      top: -8px;
      left: -6px;
      width: 26px;
      height: 26px;
      opacity: 0.82;
    }
    #arclight-codex-composer-ornament .al-hud-tl {
      position: absolute;
      top: -2px;
      left: -2px;
      width: 22px;
      height: 22px;
      opacity: 0.82;
    }
    #arclight-codex-composer-ornament .al-hud-tr {
      position: absolute;
      top: -2px;
      right: -2px;
      width: 22px;
      height: 22px;
      opacity: 0.82;
    }
  `;

  const motes = document.createElement('div');
  motes.id = 'arclight-codex-motes';
  motes.setAttribute('aria-hidden', 'true');
  const moteNodes = [];
  const bubbleNodes = [];
  function ensureMotePool(targetCount) {
    while (moteNodes.length < targetCount) {
      const i = moteNodes.length;
      const mote = document.createElement('span');
      mote.className = 'arclight-mote';
      const size = 2 + (i % 3);
      mote.style.left = (4 + ((i * 37) % 92)) + '%';
      mote.style.width = `calc(${size}px * var(--arclight-mote-scale, 1))`;
      mote.style.height = `calc(${size}px * var(--arclight-mote-scale, 1))`;
      mote.style.setProperty('--mote-dur', (11 + (i % 7) * 2) + 's');
      mote.style.setProperty('--mote-delay', (-i * 1.1) + 's');
      mote.style.setProperty('--mote-sway', ((i % 2 ? 1 : -1) * (16 + (i % 5) * 8)) + 'px');
      mote.style.setProperty('--mote-alpha', String(0.32 + (i % 3) * 0.12));
      motes.append(mote);
      moteNodes.push(mote);
    }
  }
  function ensureBubblePool(targetCount) {
    while (bubbleNodes.length < targetCount) {
      const i = bubbleNodes.length;
      const b = document.createElement('span');
      b.className = 'arclight-mote arclight-bubble';
      const size = 5 + (i % 5);
      b.style.left = (5 + ((i * 43) % 90)) + '%';
      b.style.width = `calc(${size}px * var(--arclight-bubble-scale, 1))`;
      b.style.height = `calc(${size}px * var(--arclight-bubble-scale, 1))`;
      b.style.setProperty('--mote-dur', (12 + (i % 7) * 2) + 's');
      b.style.setProperty('--mote-delay', (-i * 1.3) + 's');
      b.style.setProperty('--mote-sway', ((i % 2 ? -1 : 1) * (18 + (i % 5) * 8)) + 'px');
      b.style.setProperty('--mote-alpha', String(0.42 + (i % 3) * 0.1));
      motes.append(b);
      bubbleNodes.push(b);
    }
  }
  const sceneLayer = document.createElement('div');
  sceneLayer.id = 'arclight-codex-scene';
  sceneLayer.setAttribute('aria-hidden', 'true');
  sceneLayer.hidden = true;
  let lastSceneId = '';

  function buildThemeSceneSvg(pal) {
    const id = pal.id;
    const isLight = pal.mode === 'light';
    const a = pal.accent;
    const b = pal.auroraB;
    const c = pal.auroraC;
    const ink = pal.ink;
    if (id === 'xmasNight') {
      return `<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <circle cx="960" cy="110" r="38" fill="#FDE68A" opacity="0.24"/>
        <circle cx="976" cy="99" r="33" fill="${pal.surface}"/>
        <g fill="#FEF3C7" opacity="0.55">
          <circle cx="280" cy="75" r="2"/><circle cx="390" cy="120" r="1.5"/><circle cx="520" cy="58" r="2.2"/>
          <circle cx="640" cy="95" r="1.8"/><circle cx="780" cy="65" r="2"/><circle cx="1110" cy="170" r="2.2"/>
          <path d="M440 72 l3 7 7 3 -7 3 -3 7 -3-7 -7-3 7-3z" opacity="0.7"/>
          <path d="M845 145 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5-6 -6-2.5 6-2.5z" opacity="0.65"/>
        </g>
        <g transform="translate(650, 128) rotate(-7)" opacity="0.46" fill="#FDE68A">
          <g transform="translate(155, -8)">
            <ellipse cx="14" cy="14" rx="11" ry="5.5"/>
            <path d="M22 12 L27 3 L32 4 L27 12 Z"/>
            <path d="M27 3 L24 -4 M27 3 L31 -3 M29 -1 L33 -4" stroke="#FDE68A" stroke-width="1.4" fill="none"/>
            <path d="M8 18 L5 28 M12 18 L12 28 M18 18 L21 28 M21 18 L26 26" stroke="#FDE68A" stroke-width="1.8" stroke-linecap="round"/>
            <circle cx="33" cy="4.5" r="2" fill="#FB7185"/>
          </g>
          <g transform="translate(105, -2)">
            <ellipse cx="14" cy="14" rx="11" ry="5.5"/>
            <path d="M22 12 L27 3 L32 4 L27 12 Z"/>
            <path d="M27 3 L24 -4 M27 3 L31 -3" stroke="#FDE68A" stroke-width="1.4" fill="none"/>
            <path d="M8 18 L4 27 M13 18 L14 27 M19 18 L23 27" stroke="#FDE68A" stroke-width="1.8" stroke-linecap="round"/>
          </g>
          <path d="M52 15 Q95 10 165 6" stroke="#FDE68A" stroke-width="1" fill="none" opacity="0.65"/>
          <path d="M8 20 Q12 30 28 30 L56 30 Q68 30 70 22" stroke="#FDE68A" stroke-width="2.2" fill="none"/>
          <path d="M16 26 L56 26 L62 15 L44 15 L38 20 L18 16 Z"/>
          <circle cx="35" cy="9" r="5"/>
          <path d="M27 18 Q35 11 44 18 Z"/>
          <path d="M31 6 L35 -2 L40 6 Z" fill="#F43F5E"/>
          <circle cx="35" cy="-2" r="2" fill="#FFF"/>
        </g>
        <g opacity="0.48">
          <path d="M980 0 Q1090 48 1200 10" fill="none" stroke="#15803D" stroke-width="8" stroke-linecap="round"/>
          <g transform="translate(1045, 34)">
            <path d="M-12 22 C-12 8 -6 0 0 0 C6 0 12 8 12 22 L16 26 L-16 26 Z" fill="#FBBF24"/>
            <circle cx="0" cy="28" r="3.5" fill="#F59E0B"/><circle cx="0" cy="0" r="4" fill="#E11D48"/>
          </g>
          <line x1="1125" y1="22" x2="1125" y2="75" stroke="#FBBF24" stroke-width="1.5"/>
          <circle cx="1125" cy="92" r="16" fill="#E11D48"/>
          <circle cx="1119" cy="86" r="4.5" fill="#FDA4AF" opacity="0.6"/>
          <line x1="995" y1="12" x2="995" y2="56" stroke="#FBBF24" stroke-width="1.5"/>
          <circle cx="995" cy="70" r="12" fill="#10B981"/>
        </g>
        <path d="M0 605 Q320 538 660 595 T1200 562 L1200 700 L0 700 Z" fill="#10251C" opacity="0.72"/>
        <path d="M0 642 Q430 592 840 638 T1200 615 L1200 700 L0 700 Z" fill="#163226" opacity="0.82"/>
        <g fill="#0E2B1E" opacity="0.75">
          <polygon points="245,638 275,548 305,638"/>
          <polygon points="285,644 322,522 359,644"/>
          <polygon points="322,522 317,509 327,509" fill="#FBBF24"/>
        </g>
        <g opacity="0.86">
          <g fill="#0D291D">
            <polygon points="945,642 990,515 1035,642"/>
            <polygon points="956,582 990,485 1024,582"/>
            <polygon points="1038,650 1100,470 1162,650"/>
            <polygon points="1052,585 1100,435 1148,585"/>
            <polygon points="1068,520 1100,415 1132,520"/>
          </g>
          <path d="M1100 398 l4 10 10 4 -10 4 -4 10 -4-10 -10-4 10-4z" fill="#FDE047"/>
          <path d="M1076 500 Q1100 515 1124 498 M1060 558 Q1100 578 1140 555 M1046 615 Q1100 638 1154 612" stroke="#F59E0B" stroke-width="2" fill="none" opacity="0.55"/>
          <circle cx="1090" cy="485" r="3.5" fill="#F43F5E"/><circle cx="1115" cy="512" r="3.5" fill="#38BDF8"/>
          <circle cx="1078" cy="548" r="4" fill="#FBBF24"/><circle cx="1124" cy="568" r="3.5" fill="#F43F5E"/>
          <circle cx="1068" cy="605" r="4" fill="#34D399"/><circle cx="1132" cy="618" r="4" fill="#FBBF24"/>
          <rect x="1018" y="626" width="26" height="22" rx="3" fill="#E11D48"/>
          <rect x="1029" y="626" width="4" height="22" fill="#FDE047"/>
          <rect x="1142" y="628" width="24" height="20" rx="3" fill="#10B981"/>
          <rect x="1152" y="628" width="4" height="20" fill="#F43F5E"/>
        </g>
      </svg>`;
    }
    if (id === 'fireplace') {
      return `<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <g opacity="0.24">
          <rect x="935" y="60" width="185" height="220" rx="14" fill="#1E293B" stroke="#FDE68A" stroke-width="2.5"/>
          <circle cx="1065" cy="115" r="22" fill="#FDE68A" opacity="0.45"/>
          <path d="M965 132 L1015 125 L1035 118" stroke="#FDE68A" stroke-width="2" fill="none"/>
          <line x1="1027" y1="60" x2="1027" y2="280" stroke="#FDE68A" stroke-width="2"/>
          <line x1="935" y1="170" x2="1120" y2="170" stroke="#FDE68A" stroke-width="2"/>
        </g>
        <path d="M220 0 Q430 62 640 0 Q850 62 1060 0 Q1140 28 1200 12" fill="none" stroke="#15803D" stroke-width="7" opacity="0.34"/>
        <path d="M220 0 Q430 62 640 0 Q850 62 1060 0 Q1140 28 1200 12" fill="none" stroke="#F59E0B" stroke-width="1.5" opacity="0.45"/>
        <g opacity="0.65">
          <circle cx="320" cy="24" r="4.5" fill="#FDE047"/><circle cx="430" cy="31" r="4.5" fill="#FB7185"/>
          <circle cx="540" cy="22" r="4.5" fill="#34D399"/><circle cx="745" cy="24" r="4.5" fill="#F59E0B"/>
          <circle cx="850" cy="31" r="4.5" fill="#FB7185"/><circle cx="960" cy="22" r="4.5" fill="#FDE047"/>
        </g>
        <g transform="translate(850, 32)" opacity="0.52">
          <path d="M-10 18 C-10 6 -5 0 0 0 C5 0 10 6 10 18 L13 22 L-13 22 Z" fill="#FBBF24"/>
          <circle cx="0" cy="0" r="3.5" fill="#DC2626"/>
        </g>
        <ellipse cx="1010" cy="675" rx="300" ry="135" fill="#F97316" opacity="0.16"/>
        <g opacity="0.48">
          <rect x="860" y="542" width="265" height="16" rx="5" fill="#7C2D12"/>
          <rect x="875" y="558" width="235" height="142" fill="#451A03" opacity="0.7"/>
          <path d="M935 700 L935 615 Q992 580 1050 615 L1050 700 Z" fill="#1C0A05"/>
          <path d="M965 692 Q975 642 992 666 Q1005 628 1020 692 Z" fill="#F97316" opacity="0.8"/>
          <path d="M976 692 Q992 652 1008 692 Z" fill="#FDE047" opacity="0.85"/>
          <g transform="translate(876, 514)">
            <path d="M4 28 L18 4 L34 28 Z" fill="#DC2626"/>
            <rect x="0" y="25" width="36" height="7" rx="3.5" fill="#FFF4E6"/>
            <circle cx="18" cy="3" r="4.5" fill="#FFF4E6"/>
          </g>
          <path d="M920 558 h22 v34 c0 10 -16 14 -24 8 c-6 -5 -2 -15 6 -16 v-26 z" fill="#DC2626"/>
          <rect x="918" y="556" width="26" height="8" rx="3" fill="#FFF4E6"/>
          <path d="M982 558 h22 v34 c0 10 -16 14 -24 8 c-6 -5 -2 -15 6 -16 v-26 z" fill="#15803D"/>
          <rect x="980" y="556" width="26" height="8" rx="3" fill="#FFF4E6"/>
          <path d="M1044 558 h22 v34 c0 10 -16 14 -24 8 c-6 -5 -2 -15 6 -16 v-26 z" fill="#D97706"/>
          <rect x="1042" y="556" width="26" height="8" rx="3" fill="#FFF4E6"/>
          <polygon points="755,690 795,555 835,690" fill="#14532D"/>
          <polygon points="766,635 795,525 824,635" fill="#166534"/>
          <circle cx="795" cy="520" r="5" fill="#FDE047"/>
          <rect x="825" y="668" width="28" height="24" rx="3" fill="#DC2626"/>
          <rect x="837" y="668" width="4" height="24" fill="#FDE047"/>
        </g>
      </svg>`;
    }
    if (id === 'xmasSnow') {
      return `<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <g transform="translate(730, 95) rotate(-5)" opacity="0.22" fill="#475569">
          <ellipse cx="95" cy="14" rx="10" ry="5"/><path d="M102 12 L107 4 L112 5 L107 12 Z"/>
          <path d="M107 4 L105 -2 M107 4 L110 -1" stroke="#475569" stroke-width="1.3" fill="none"/>
          <path d="M32 18 L66 18 L70 10 L56 10 L50 14 L34 11 Z"/><circle cx="48" cy="6" r="4"/>
        </g>
        <g opacity="0.52">
          <path d="M1200 0 C1100 50 1000 58 910 20" stroke="#15803D" stroke-width="8" stroke-linecap="round" fill="none"/>
          <path d="M1130 34 L1102 68 M1080 42 L1056 80 M1025 40 L1002 76 M970 33 L950 66" stroke="#16A34A" stroke-width="4" stroke-linecap="round"/>
          <g transform="translate(1070, 48) rotate(10)">
            <path d="M-11 20 C-11 6 -5 0 0 0 C5 0 11 6 11 20 L14 24 L-14 24 Z" fill="#F59E0B"/>
            <circle cx="0" cy="26" r="3" fill="#D97706"/><circle cx="0" cy="0" r="4.5" fill="#DC2626"/>
          </g>
          <line x1="990" y1="36" x2="990" y2="88" stroke="#94A3B8" stroke-width="1.5"/>
          <circle cx="990" cy="103" r="15" fill="#EF4444"/><circle cx="985" cy="98" r="4" fill="#FECACA"/>
          <circle cx="1135" cy="30" r="4" fill="#DC2626"/><circle cx="1144" cy="34" r="4" fill="#DC2626"/>
        </g>
        <path d="M0 605 Q290 540 600 598 T1200 568 L1200 700 L0 700 Z" fill="#DBEAFE" opacity="0.62"/>
        <path d="M0 644 Q430 594 840 638 T1200 618 L1200 700 L0 700 Z" fill="#FFFFFF" opacity="0.8"/>
        <g opacity="0.68">
          <polygon points="915,638 955,510 995,638" fill="#15803D"/>
          <polygon points="926,578 955,480 984,578" fill="#16A34A"/>
          <path d="M955 466 l3 7 7 3 -7 3 -3 7 -3-7 -7-3 7-3z" fill="#F59E0B"/>
          <polygon points="1115,642 1152,530 1189,642" fill="#166534"/>
          <g transform="translate(1055, 558)">
            <circle cx="0" cy="50" r="26" fill="#E2E8F0" stroke="#CBD5E1" stroke-width="1.5"/>
            <circle cx="0" cy="14" r="18" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
            <path d="M-13 -1 L2 -22 L15 -1 Z" fill="#DC2626"/>
            <rect x="-15" y="-3" width="30" height="6" rx="3" fill="#FFFFFF"/><circle cx="2" cy="-22" r="4" fill="#FFFFFF"/>
            <rect x="-14" y="28" width="28" height="7" rx="3" fill="#DC2626"/>
            <circle cx="-6" cy="11" r="2.2" fill="#334155"/><circle cx="6" cy="11" r="2.2" fill="#334155"/>
            <polygon points="0,14 11,16 0,18" fill="#F97316"/>
          </g>
          <rect x="985" y="618" width="26" height="22" rx="3" fill="#EF4444"/><rect x="996" y="618" width="4" height="22" fill="#FDE047"/>
          <rect x="1085" y="622" width="22" height="18" rx="3" fill="#0EA5E9"/><rect x="1094" y="622" width="4" height="18" fill="#FFFFFF"/>
        </g>
      </svg>`;
    }
    if (id === 'winterPine') {
      return `<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <g transform="translate(1035, 145)" stroke="#0F766E" stroke-width="2" stroke-linecap="round" opacity="0.14">
          <line x1="0" y1="-92" x2="0" y2="92"/><line x1="-80" y1="-46" x2="80" y2="46"/><line x1="-80" y1="46" x2="80" y2="-46"/>
          <polygon points="0,-50 43,-25 43,25 0,50 -43,25 -43,-25" fill="none"/>
        </g>
        <g opacity="0.34" transform="translate(1100, 0)">
          <line x1="0" y1="0" x2="0" y2="45" stroke="#0F766E" stroke-width="1.5"/>
          <path d="M-10 64 C-10 50 -5 44 0 44 C5 44 10 50 10 64 L13 68 L-13 68 Z" fill="#0F766E"/>
          <line x1="-45" y1="0" x2="-45" y2="30" stroke="#0F766E" stroke-width="1.5"/><circle cx="-45" cy="40" r="10" fill="#38BDF8"/>
        </g>
        <path d="M0 618 L240 505 L440 592 L720 472 L970 582 L1200 492 L1200 700 L0 700 Z" fill="#CCFBF1" opacity="0.58"/>
        <path d="M0 642 Q380 582 780 632 T1200 608 L1200 700 L0 700 Z" fill="#E0F2FE" opacity="0.72"/>
        <g opacity="0.35">
          <g fill="#0F766E">
            <polygon points="895,638 925,548 955,638"/><polygon points="945,642 985,515 1025,642"/>
            <polygon points="1105,640 1142,525 1179,640"/>
          </g>
          <g transform="translate(1028, 596)" fill="#0F766E">
            <ellipse cx="18" cy="18" rx="14" ry="7"/><path d="M27 14 L33 3 L39 4 L34 15 Z"/>
            <path d="M33 3 L30 -6 M33 3 L37 -5 M35 -2 L40 -5" stroke="#0F766E" stroke-width="1.8" fill="none"/>
            <path d="M10 24 L8 38 M15 24 L16 38 M23 24 L25 38 M27 24 L30 38" stroke="#0F766E" stroke-width="2.2" stroke-linecap="round"/>
          </g>
          <g transform="translate(825, 602)">
            <polygon points="0,18 22,0 44,18" fill="#0F766E"/><rect x="6" y="18" width="32" height="22" fill="#115E59"/>
            <rect x="17" y="24" width="10" height="10" rx="1.5" fill="#FDE047" opacity="0.9"/>
          </g>
        </g>
      </svg>`;
    }
    const ar = (p) => `<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${p}</svg>`;
    const hill = (d, col, op) => `<path d="${d}" fill="${col}" opacity="${op}"/>`;
    const star = (x, y, s, col, op = '0.7') => `<path d="M${x} ${y - s} L${x + s * 0.28} ${y - s * 0.28} L${x + s} ${y} L${x + s * 0.28} ${y + s * 0.28} L${x} ${y + s} L${x - s * 0.28} ${y + s * 0.28} L${x - s} ${y} L${x - s * 0.28} ${y - s * 0.28} Z" fill="${col}" opacity="${op}"/>`;
    switch (id) {
      case 'arclight':
        return ar(`
          <path d="M-40 480 Q420 120 1240 240" fill="none" stroke="${a}" stroke-width="2.2" opacity="0.24"/>
          <path d="M-40 530 Q480 180 1240 290" fill="none" stroke="${c}" stroke-width="1.4" stroke-dasharray="10 8" opacity="0.22"/>
          <g transform="translate(1035, 138)" stroke="${a}" fill="none" opacity="0.28">
            <ellipse cx="0" cy="0" rx="110" ry="38" transform="rotate(-24)" stroke-width="1.6"/>
            <ellipse cx="0" cy="0" rx="110" ry="38" transform="rotate(28)" stroke="${b}" stroke-width="1.3" stroke-dasharray="6 5"/>
            <polygon points="0,-24 20,0 0,24 -20,0" fill="${a}" opacity="0.4"/>
          </g>
          <g stroke="${a}" stroke-width="1" opacity="0.15">
            <path d="M0 570 H1200 M0 612 H1200 M0 662 H1200"/>
            <path d="M600 530 L100 700 M600 530 L350 700 M600 530 L600 700 M600 530 L850 700 M600 530 L1100 700"/>
          </g>${star(310, 96, 10, a, '0.55')}${star(860, 82, 7, c, '0.5')}`);
      case 'obsidian':
        return ar(`
          <g transform="translate(1015, 138)" opacity="0.34">
            <circle cx="0" cy="0" r="34" fill="${a}"/>
            <ellipse cx="0" cy="0" rx="82" ry="20" transform="rotate(-18)" fill="none" stroke="${c}" stroke-width="4.5"/>
            <ellipse cx="0" cy="0" rx="96" ry="25" transform="rotate(-18)" fill="none" stroke="${b}" stroke-width="1.4" stroke-dasharray="6 5"/>
          </g>
          <g stroke="${ink}" stroke-width="1" fill="${ink}" opacity="0.35">
            <path d="M290 92 L365 72 L425 110 L495 80" fill="none" stroke-dasharray="3 4"/>
            <circle cx="290" cy="92" r="2.5"/><circle cx="365" cy="72" r="3"/><circle cx="425" cy="110" r="2.5"/><circle cx="495" cy="80" r="3"/>
          </g>
          <g fill="${b}" opacity="0.28">
            <polygon points="880,700 925,535 965,700"/><polygon points="945,700 1005,475 1065,700"/>
            <polygon points="1035,700 1095,515 1155,700"/>
          </g>${hill('M0 645 Q420 595 840 640 T1200 618 L1200 700 L0 700 Z', a, '0.18')}`);
      case 'warm':
        return ar(`
          <circle cx="1010" cy="145" r="46" fill="${a}" opacity="0.24"/>
          <path d="M920 155 Q975 135 1030 152 Q1075 138 1120 155" fill="none" stroke="${pal.surface}" stroke-width="4" opacity="0.55"/>
          <g fill="${b}" opacity="0.28">
            <path d="M0 610 L180 545 L280 545 L350 610 L560 565 L690 565 L770 615 L1200 570 L1200 700 L0 700 Z"/>
          </g>
          <g transform="translate(1055, 515)" opacity="0.52">
            <line x1="0" y1="0" x2="0" y2="28" stroke="${a}" stroke-width="2"/>
            <rect x="-13" y="28" width="26" height="34" rx="8" fill="${a}" opacity="0.7"/>
            <circle cx="0" cy="45" r="7" fill="#FEF08A"/>
          </g>${hill('M0 648 Q420 605 840 645 T1200 626 L1200 700 L0 700 Z', a, '0.22')}`);
      case 'aurora':
        return ar(`
          <path d="M180 180 C340 40 540 210 740 80 C900 -10 1040 160 1200 65 L1200 220 C1020 290 880 120 710 210 C520 310 340 160 180 260 Z" fill="${a}" opacity="0.16"/>
          <path d="M320 130 C500 20 680 180 890 60 C1030 0 1120 110 1200 90 L1200 185 C1060 220 940 100 780 175 C600 250 450 130 320 190 Z" fill="${b}" opacity="0.14"/>
          ${star(410, 80, 7, a, '0.65')}${star(780, 62, 9, c, '0.6')}${star(1060, 110, 8, a, '0.7')}
          <path d="M0 615 L220 535 L430 595 L680 510 L920 585 L1200 518 L1200 700 L0 700 Z" fill="${c}" opacity="0.24"/>
          <g fill="#08121B" opacity="0.65">
            <polygon points="960,645 985,565 1010,645"/><polygon points="1015,650 1048,545 1081,650"/><polygon points="1090,646 1120,558 1150,646"/>
          </g>`);
      case 'forest':
        return ar(`
          <circle cx="965" cy="112" r="34" fill="#FEF3C7" opacity="0.22"/><circle cx="980" cy="102" r="30" fill="${pal.surface}"/>
          <path d="M0 602 Q300 542 620 596 T1200 568 L1200 700 L0 700 Z" fill="${b}" opacity="0.18"/>
          <g fill="#0A1B14" opacity="0.72">
            <polygon points="870,650 905,535 940,650"/><polygon points="930,655 975,495 1020,655"/>
            <polygon points="1010,655 1060,470 1110,655"/><polygon points="1095,650 1138,520 1181,650"/>
          </g>
          <g opacity="0.65">
            <line x1="1015" y1="0" x2="1015" y2="85" stroke="${b}" stroke-width="1.5"/>
            <rect x="1003" y="85" width="24" height="30" rx="8" fill="${b}" opacity="0.8"/>
            <circle cx="910" cy="540" r="3" fill="#FDE047"/><circle cx="985" cy="485" r="3.5" fill="${a}"/><circle cx="1075" cy="510" r="3" fill="#FDE047"/>
          </g>`);
      case 'cyberpunk':
        return ar(`
          <g transform="translate(1025, 130)" opacity="0.30">
            <rect x="-58" y="-36" width="116" height="72" rx="8" fill="none" stroke="${a}" stroke-width="2"/>
            <rect x="-46" y="-24" width="92" height="48" rx="4" fill="${b}" opacity="0.24"/>
            <path d="M-28 0 H28 M-18 -12 H18 M-12 12 H24" stroke="${a}" stroke-width="3" stroke-linecap="round"/>
          </g>
          <g fill="${b}" opacity="0.22">
            <rect x="780" y="540" width="36" height="160"/><rect x="826" y="485" width="46" height="215"/>
            <rect x="882" y="520" width="32" height="180"/><rect x="924" y="445" width="56" height="255"/>
            <rect x="992" y="495" width="42" height="205"/><rect x="1044" y="460" width="54" height="240"/>
            <rect x="1108" y="510" width="46" height="190"/>
          </g>
          <g fill="${a}" opacity="0.72">
            <rect x="936" y="464" width="10" height="4"/><rect x="952" y="464" width="10" height="4"/>
            <rect x="936" y="482" width="10" height="4"/><rect x="1058" y="480" width="12" height="4"/>
            <rect x="838" y="506" width="10" height="4"/><path d="M0 575 H1200 M0 622 H1200 M0 672 H1200" stroke="${a}" stroke-width="1" opacity="0.24"/>
          </g>`);
      case 'abyss':
        return ar(`
          <polygon points="820,0 990,0 1160,420 920,420" fill="${a}" opacity="0.07"/>
          <g transform="translate(875, 118) rotate(-11)" fill="${a}" opacity="0.28">
            <path d="M0 28 C34 -4 88 2 126 30 C148 12 168 10 176 24 C158 30 150 40 165 52 C142 54 128 44 118 42 C80 60 32 54 0 28 Z"/>
            <path d="M35 42 C24 54 18 64 26 68 C36 60 44 50 48 44 Z" opacity="0.75"/>
          </g>
          <g transform="translate(1095, 225)" opacity="0.34" stroke="${c}" fill="none">
            <path d="M-16 0 C-16 -18 16 -18 16 0 Z" fill="${c}" opacity="0.45"/>
            <path d="M-10 0 Q-14 18 -8 32 M0 0 Q4 20 -2 36 M10 0 Q14 16 8 30" stroke-width="1.6"/>
          </g>
          ${hill('M0 595 Q280 540 580 595 T1200 570 L1200 700 L0 700 Z', b, '0.24')}
          ${hill('M0 638 Q360 588 740 634 T1200 614 L1200 700 L0 700 Z', a, '0.20')}
          <g fill="${c}" opacity="0.38"><circle cx="960" cy="520" r="6"/><circle cx="998" cy="490" r="4"/><circle cx="1046" cy="536" r="8"/></g>`);
      case 'sunsetDark':
        return ar(`
          <circle cx="995" cy="185" r="62" fill="${b}" opacity="0.28"/>
          <circle cx="995" cy="185" r="88" fill="none" stroke="${a}" stroke-width="1.6" stroke-dasharray="10 6" opacity="0.28"/>
          <g stroke="${ink}" stroke-width="1.8" fill="none" opacity="0.42">
            <path d="M770 115 Q782 104 794 115 Q806 104 818 115"/>
            <path d="M830 142 Q839 133 848 142 Q857 133 866 142"/>
          </g>
          ${hill('M0 605 Q320 550 640 600 T1200 575 L1200 700 L0 700 Z', c, '0.24')}
          ${hill('M0 645 Q420 600 840 642 T1200 622 L1200 700 L0 700 Z', a, '0.22')}
          <g transform="translate(1075, 505)" fill="#1C131D" opacity="0.72">
            <polygon points="0,85 8,18 22,18 30,85"/><rect x="6" y="10" width="18" height="10" rx="2" fill="${b}"/>
            <polygon points="24,15 80,0 80,30" fill="${b}" opacity="0.22"/>
          </g>`);
      case 'oled':
        return ar(`
          <g stroke="${a}" stroke-width="1.6" opacity="0.34">
            <line x1="220" y1="680" x2="540" y2="520"/><line x1="1080" y1="680" x2="760" y2="520"/>
          </g>
          <g fill="${a}" opacity="0.34">
            <rect x="920" y="590" width="6" height="50" rx="3"/><rect x="936" y="560" width="6" height="80" rx="3"/>
            <rect x="952" y="540" width="6" height="100" rx="3"/><rect x="968" y="572" width="6" height="68" rx="3"/>
            <rect x="984" y="525" width="6" height="115" rx="3"/><rect x="1000" y="560" width="6" height="80" rx="3"/>
          </g>
          <g transform="translate(1045, 130)" stroke="${b}" fill="none" opacity="0.28">
            <polygon points="0,-54 47,27 -47,27" stroke-width="1.8"/>
            <polygon points="0,54 47,-27 -47,-27" stroke="${c}" stroke-width="1.4"/>
          </g>`);
      case 'matrix':
        return ar(`
          <g stroke="${a}" stroke-width="1.5" fill="none" opacity="0.26">
            <rect x="955" y="75" width="140" height="140" rx="14"/>
            <rect x="980" y="100" width="90" height="90" rx="8" fill="${a}" opacity="0.1"/>
            <path d="M925 110 H955 M925 145 H955 M925 180 H955 M1095 110 H1125 M1095 145 H1125 M1095 180 H1125"/>
            <path d="M990 45 V75 M1025 45 V75 M1060 45 V75 M990 215 V245 M1025 215 V245 M1060 215 V245"/>
            <path d="M810 660 L875 595 H990 L1045 540 H1160"/>
          </g>
          <g fill="${a}" opacity="0.34" font-family="ui-monospace, monospace" font-size="14">
            <text x="995" y="150">0101</text><text x="310" y="95">0xA7</text><text x="840" y="635">10110</text>
          </g>`);
      case 'vaporwave':
        return ar(`
          <g transform="translate(1010, 145)" opacity="0.34">
            <circle cx="0" cy="0" r="76" fill="${a}"/>
            <g fill="${pal.surface}">
              <rect x="-80" y="12" width="160" height="5"/><rect x="-80" y="26" width="160" height="7"/>
              <rect x="-80" y="42" width="160" height="9"/><rect x="-80" y="60" width="160" height="12"/>
            </g>
          </g>
          <g stroke="${b}" stroke-width="1.2" opacity="0.22">
            <path d="M0 560 H1200 M0 595 H1200 M0 635 H1200 M0 680 H1200"/>
            <path d="M600 520 L80 700 M600 520 L310 700 M600 520 L520 700 M600 520 L700 700 M600 520 L910 700 M600 520 L1140 700"/>
          </g>
          <g transform="translate(1075, 520)" fill="${a}" opacity="0.30">
            <rect x="-4" y="20" width="8" height="110"/>
            <path d="M0 24 Q-32 4 -52 24 Q-26 18 0 24 Z M0 24 Q34 4 54 24 Q26 18 0 24 Z M0 24 Q-24 -12 -44 -6 Q-18 4 0 24 Z M0 24 Q24 -12 44 -6 Q18 4 0 24 Z"/>
          </g>`);
      case 'crimson':
        return ar(`
          <circle cx="1015" cy="135" r="56" fill="${a}" opacity="0.22"/>
          <g transform="translate(1015, 135)" stroke="${ink}" fill="none" opacity="0.24">
            <circle cx="0" cy="0" r="70" stroke-width="1.4"/><polygon points="0,-64 55,32 -55,32" stroke-width="1.2"/>
            <polygon points="0,64 55,-32 -55,-32" stroke-width="1.2"/>
          </g>
          <g fill="${ink}" opacity="0.34">
            <path d="M770 120 Q785 106 800 116 Q815 106 830 120 Q812 118 800 126 Q788 118 770 120 Z"/>
            <path d="M845 152 Q857 141 869 149 Q881 141 893 152 Q878 150 869 156 Q860 150 845 152 Z"/>
          </g>
          ${hill('M0 618 Q360 562 740 612 T1200 588 L1200 700 L0 700 Z', b, '0.24')}
          ${hill('M0 652 Q420 605 840 648 T1200 628 L1200 700 L0 700 Z', a, '0.20')}`);
      case 'goldnoir':
        return ar(`
          <g transform="translate(1030, 150)" stroke="${a}" fill="none" opacity="0.28">
            <path d="M-90 40 A90 90 0 0 1 90 40" stroke-width="2"/><path d="M-65 40 A65 65 0 0 1 65 40" stroke-width="1.5"/>
            <line x1="0" y1="40" x2="-78" y2="-15"/><line x1="0" y1="40" x2="-42" y2="-45"/>
            <line x1="0" y1="40" x2="0" y2="-56"/><line x1="0" y1="40" x2="42" y2="-45"/><line x1="0" y1="40" x2="78" y2="-15"/>
          </g>
          ${hill('M0 615 Q260 545 540 608 T1200 568 L1200 700 L0 700 Z', b, '0.24')}
          ${hill('M0 648 Q420 588 860 640 T1200 618 L1200 700 L0 700 Z', a, '0.22')}
          ${star(880, 110, 9, c, '0.65')}${star(350, 95, 7, a, '0.5')}`);
      case 'magma':
        return ar(`
          <g fill="#2A120C" opacity="0.72">
            <polygon points="780,700 940,515 1020,515 1170,700"/>
          </g>
          <path d="M960 515 Q952 580 978 630 T965 700" fill="none" stroke="${a}" stroke-width="4" opacity="0.72"/>
          <path d="M985 515 Q1002 570 990 640 T1012 700" fill="none" stroke="${b}" stroke-width="3" opacity="0.65"/>
          <g fill="${b}" opacity="0.52">
            <circle cx="965" cy="465" r="4"/><circle cx="995" cy="435" r="3"/><circle cx="945" cy="415" r="5"/>
            <circle cx="1015" cy="475" r="3.5"/><circle cx="980" cy="390" r="2.5"/>
          </g>
          ${hill('M0 638 Q360 590 740 632 T1200 612 L1200 700 L0 700 Z', a, '0.18')}`);
      case 'quantum':
        return ar(`
          <g transform="translate(1030, 145)" stroke="${a}" fill="none" opacity="0.30">
            <ellipse cx="0" cy="0" rx="95" ry="30" transform="rotate(0)" stroke-width="1.6"/>
            <ellipse cx="0" cy="0" rx="95" ry="30" transform="rotate(60)" stroke="${b}" stroke-width="1.6"/>
            <ellipse cx="0" cy="0" rx="95" ry="30" transform="rotate(120)" stroke="${c}" stroke-width="1.6"/>
            <circle cx="0" cy="0" r="10" fill="${a}" opacity="0.75"/>
          </g>
          <path d="M0 610 Q150 560 300 610 T600 610 T900 610 T1200 610" fill="none" stroke="${b}" stroke-width="2" opacity="0.24"/>
          <path d="M0 635 Q150 585 300 635 T600 635 T900 635 T1200 635" fill="none" stroke="${c}" stroke-width="1.6" opacity="0.20"/>`);
      case 'bladeRunner':
        return ar(`
          <g fill="#0E1722" opacity="0.72">
            <rect x="810" y="505" width="44" height="195"/><rect x="866" y="455" width="58" height="245"/>
            <rect x="936" y="485" width="48" height="215"/><rect x="996" y="435" width="66" height="265"/>
            <rect x="1074" y="495" width="52" height="205"/>
          </g>
          <polygon points="880,700 940,700 1090,110 990,110" fill="${a}" opacity="0.08"/>
          <polygon points="1030,700 1085,700 920,90 845,90" fill="${b}" opacity="0.07"/>
          <g stroke="${a}" stroke-width="2" opacity="0.48" stroke-linecap="round">
            <line x1="720" y1="150" x2="835" y2="128"/><line x1="740" y1="162" x2="815" y2="148" stroke="${b}"/>
          </g>
          <g fill="${a}" opacity="0.72">
            <rect x="1010" y="452" width="12" height="4"/><rect x="1028" y="452" width="12" height="4"/>
            <rect x="878" y="476" width="10" height="4"/>
          </g>`);
      case 'glacierDark':
        return ar(`
          <g transform="translate(1035, 138)" stroke="${a}" stroke-width="1.8" stroke-linecap="round" fill="none" opacity="0.30">
            <line x1="0" y1="-68" x2="0" y2="68"/><line x1="-59" y1="-34" x2="59" y2="34"/><line x1="-59" y1="34" x2="59" y2="-34"/>
            <polygon points="0,-42 36,-21 36,21 0,42 -36,21 -36,-21"/>
            <polygon points="0,-20 17,-10 17,10 0,20 -17,10 -17,-10" fill="${b}" opacity="0.24"/>
          </g>
          ${star(330, 88, 7, a, '0.6')}${star(780, 105, 8, b, '0.55')}
          <path d="M0 618 L180 540 L310 595 L490 505 L660 585 L870 492 L1040 578 L1200 508 L1200 700 L0 700 Z" fill="${b}" opacity="0.24"/>
          <path d="M0 648 L240 588 L460 632 L720 562 L960 626 L1200 572 L1200 700 L0 700 Z" fill="${a}" opacity="0.18"/>`);
      case 'ronin':
        return ar(`
          <circle cx="945" cy="145" r="48" fill="${a}" opacity="0.22"/>
          <g opacity="0.48">
            <path d="M1200 22 C1085 60 970 45 865 98" stroke="${ink}" stroke-width="4" stroke-linecap="round" fill="none" opacity="0.45"/>
            <circle cx="932" cy="74" r="10" fill="${a}"/><circle cx="980" cy="54" r="8" fill="${c}"/><circle cx="1048" cy="58" r="11" fill="${a}"/>
          </g>
          <g transform="translate(1015, 488)" fill="${ink}" opacity="0.28">
            <path d="M-8 24 Q48 8 104 24 L94 34 H2 Z"/><rect x="18" y="34" width="11" height="86"/><rect x="67" y="34" width="11" height="86"/>
            <rect x="6" y="48" width="84" height="9" rx="2"/>
          </g>
          ${hill('M0 610 Q320 545 640 598 T1200 572 L1200 700 L0 700 Z', b, '0.22')}`);
      case 'skyArc':
        return ar(`
          <g transform="translate(960, 125) rotate(-14)" opacity="0.42">
            <polygon points="0,18 64,0 20,26" fill="${a}"/><polygon points="20,26 64,0 32,38" fill="${b}"/>
            <path d="M-180 58 Q-80 42 -6 22" fill="none" stroke="${a}" stroke-width="2" stroke-dasharray="6 5"/>
          </g>
          <g fill="#FFFFFF" opacity="0.68">
            <path d="M840 185 Q855 162 885 168 Q905 148 935 162 Q960 158 972 185 Z"/>
            <path d="M260 125 Q275 106 300 112 Q318 96 342 108 Q362 106 372 125 Z"/>
          </g>
          ${hill('M0 612 Q320 555 640 605 T1200 578 L1200 700 L0 700 Z', c, '0.28')}
          ${hill('M0 648 Q420 602 840 642 T1200 622 L1200 700 L0 700 Z', a, '0.18')}`);
      case 'sunset':
        return ar(`
          <circle cx="990" cy="175" r="52" fill="${a}" opacity="0.28"/>
          <g transform="translate(865, 115)" opacity="0.45">
            <ellipse cx="0" cy="0" rx="18" ry="22" fill="${a}"/><polygon points="-8,18 8,18 5,28 -5,28" fill="${b}"/>
            <rect x="-5" y="32" width="10" height="8" rx="2" fill="${ink}" opacity="0.6"/>
          </g>
          ${hill('M0 608 Q320 552 640 600 T1200 574 L1200 700 L0 700 Z', c, '0.32')}
          ${hill('M0 645 Q420 600 840 642 T1200 622 L1200 700 L0 700 Z', a, '0.24')}`);
      case 'sakura':
        return ar(`
          <g opacity="0.48">
            <path d="M1200 18 C1085 56 975 40 870 94" stroke="${ink}" stroke-width="4" stroke-linecap="round" fill="none" opacity="0.38"/>
            <circle cx="932" cy="72" r="11" fill="${a}"/><circle cx="978" cy="52" r="9" fill="${c}"/><circle cx="1042" cy="56" r="12" fill="${a}"/>
            <circle cx="1105" cy="40" r="10" fill="${c}"/><circle cx="958" cy="114" r="8" fill="${a}"/>
          </g>
          <path d="M840 620 L955 505 L1070 620 Z" fill="${b}" opacity="0.24"/>
          <polygon points="928,532 955,505 982,532 968,526 955,534 942,526" fill="#FFFFFF" opacity="0.72"/>
          ${hill('M0 638 Q360 585 740 632 T1200 610 L1200 700 L0 700 Z', a, '0.22')}`);
      case 'matcha':
        return ar(`
          <g stroke="${a}" stroke-width="3.5" fill="none" opacity="0.28">
            <path d="M1070 700 Q1055 520 1075 360"/><path d="M1115 700 Q1128 530 1108 390"/>
            <ellipse cx="1045" cy="450" rx="18" ry="5" transform="rotate(-25 1045 450)" fill="${a}"/>
            <ellipse cx="1095" cy="415" rx="16" ry="4.5" transform="rotate(22 1095 415)" fill="${a}"/>
            <ellipse cx="1138" cy="475" rx="18" ry="5" transform="rotate(18 1138 475)" fill="${a}"/>
          </g>
          <g transform="translate(950, 125)" opacity="0.32" fill="${a}">
            <path d="M-24 0 H24 C22 22 10 28 0 28 C-10 28 -22 22 -24 0 Z"/>
            <path d="M-10 -12 Q-14 -24 -6 -32 M6 -12 Q2 -24 10 -32" stroke="${b}" stroke-width="2" fill="none"/>
          </g>
          ${hill('M0 615 Q320 558 640 608 T1200 582 L1200 700 L0 700 Z', b, '0.28')}
          ${hill('M0 648 Q420 605 840 645 T1200 624 L1200 700 L0 700 Z', a, '0.18')}`);
      case 'lavender':
        return ar(`
          <g opacity="0.32" fill="${a}">
            <path d="M1085 520 L1115 520 L1122 590 L1078 590 Z" fill="${ink}" opacity="0.35"/>
            <path d="M1100 520 L1068 485 M1100 520 L1132 485 M1100 520 L1075 552 M1100 520 L1125 552" stroke="${ink}" stroke-width="3" opacity="0.4"/>
          </g>
          <g transform="translate(960, 120)" opacity="0.45" fill="${a}">
            <ellipse cx="-8" cy="-4" rx="10" ry="6" transform="rotate(-25 -8 -4)"/><ellipse cx="8" cy="-4" rx="10" ry="6" transform="rotate(25 8 -4)"/>
            <ellipse cx="-6" cy="6" rx="7" ry="4" transform="rotate(20 -6 6)" fill="${c}"/><ellipse cx="6" cy="6" rx="7" ry="4" transform="rotate(-20 6 6)" fill="${c}"/>
          </g>
          ${hill('M0 608 Q320 555 640 602 T1200 578 L1200 700 L0 700 Z', b, '0.28')}
          ${hill('M0 645 Q420 598 840 640 T1200 620 L1200 700 L0 700 Z', a, '0.20')}`);
      case 'mint':
        return ar(`
          <g transform="translate(1015, 535)" opacity="0.38">
            <polygon points="0,0 0,58 -36,58" fill="${a}"/><polygon points="4,10 4,58 32,58" fill="${b}"/>
            <path d="M-44 62 H40 L30 74 H-34 Z" fill="${ink}" opacity="0.45"/>
          </g>
          ${hill('M0 605 Q260 552 560 602 T1200 578 L1200 700 L0 700 Z', b, '0.28')}
          ${hill('M0 642 Q360 592 740 638 T1200 616 L1200 700 L0 700 Z', a, '0.22')}
          <g fill="${c}" opacity="0.42"><circle cx="965" cy="135" r="7"/><circle cx="1002" cy="108" r="5"/><circle cx="1038" cy="145" r="9"/></g>`);
      case 'amber':
        return ar(`
          <g transform="translate(1035, 130)" opacity="0.34">
            <path d="M-24 -8 H24 C22 18 12 26 0 26 C-12 26 -22 18 -24 -8 Z" fill="${a}"/>
            <path d="M24 -2 C32 -2 32 14 22 14" fill="none" stroke="${a}" stroke-width="3.5"/>
            <path d="M-10 -18 Q-15 -30 -6 -38 M6 -18 Q1 -30 10 -38" stroke="${b}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
          </g>
          <g fill="${b}" opacity="0.32">
            <ellipse cx="945" cy="540" rx="14" ry="8" transform="rotate(-28 945 540)"/><ellipse cx="1115" cy="515" rx="12" ry="7" transform="rotate(32 1115 515)"/>
          </g>
          ${hill('M0 618 Q360 568 740 615 T1200 592 L1200 700 L0 700 Z', c, '0.32')}
          ${hill('M0 652 Q420 608 840 648 T1200 628 L1200 700 L0 700 Z', a, '0.20')}`);
      case 'lemon':
        return ar(`
          <g transform="translate(1045, 125)" opacity="0.36">
            <circle cx="0" cy="0" r="46" fill="${a}"/><circle cx="0" cy="0" r="38" fill="none" stroke="${pal.surface}" stroke-width="3"/>
            <path d="M0 -38 V38 M-38 0 H38 M-27 -27 L27 27 M-27 27 L27 -27" stroke="${pal.surface}" stroke-width="2.5"/>
            <ellipse cx="-52" cy="-24" rx="22" ry="10" transform="rotate(-30 -52 -24)" fill="${b}"/>
          </g>
          <g fill="${c}" opacity="0.45"><circle cx="945" cy="545" r="8"/><circle cx="980" cy="505" r="5"/><circle cx="1025" cy="535" r="10"/></g>
          ${hill('M0 620 Q360 570 740 616 T1200 594 L1200 700 L0 700 Z', b, '0.26')}`);
      case 'ocean':
        return ar(`
          <g stroke="${ink}" stroke-width="1.8" fill="none" opacity="0.34">
            <path d="M840 115 Q850 105 860 115 Q870 105 880 115"/><path d="M905 142 Q913 134 921 142 Q929 134 937 142"/>
          </g>
          <g transform="translate(1080, 495)" opacity="0.36">
            <polygon points="0,95 10,16 26,16 36,95" fill="${ink}" opacity="0.5"/>
            <rect x="8" y="8" width="20" height="10" rx="2" fill="${a}"/>
            <polygon points="28,13 95,-4 95,30" fill="${c}" opacity="0.45"/>
          </g>
          ${hill('M0 595 Q280 540 580 595 T1200 570 L1200 700 L0 700 Z', b, '0.28')}
          ${hill('M0 638 Q360 588 740 634 T1200 614 L1200 700 L0 700 Z', a, '0.22')}`);
      case 'peachplum':
        return ar(`
          <circle cx="950" cy="122" r="28" fill="${b}" opacity="0.30"/><circle cx="964" cy="113" r="24" fill="${pal.surface}"/>
          <g opacity="0.42">
            <path d="M1200 28 C1085 65 985 52 895 102" stroke="${ink}" stroke-width="3.5" fill="none" opacity="0.35"/>
            <circle cx="945" cy="82" r="10" fill="${a}"/><circle cx="1010" cy="66" r="11" fill="${c}"/><circle cx="1085" cy="54" r="9" fill="${a}"/>
          </g>
          ${hill('M0 612 Q320 558 640 605 T1200 578 L1200 700 L0 700 Z', b, '0.28')}
          ${hill('M0 648 Q420 602 840 642 T1200 622 L1200 700 L0 700 Z', c, '0.24')}`);
      case 'paper':
        return ar(`
          <g transform="translate(1035, 145)" stroke="${a}" fill="none" opacity="0.26">
            <circle cx="0" cy="0" r="80" stroke-width="1.4"/><circle cx="0" cy="0" r="56" stroke-dasharray="5 5" stroke-width="1"/>
            <polygon points="0,-64 12,-12 64,0 12,12 0,64 -12,12 -64,0 -12,-12" fill="${a}" opacity="0.2"/>
          </g>
          <g transform="translate(1055, 530) rotate(22)" opacity="0.34" fill="${a}">
            <path d="M0 0 C18 -24 44 -48 70 -62 C52 -28 32 -8 0 24 L-12 36 Z"/>
          </g>
          ${hill('M0 622 Q360 570 720 618 T1200 596 L1200 700 L0 700 Z', b, '0.26')}`);
      case 'crystal':
        return ar(`
          <g transform="translate(1035, 138)" stroke="${a}" fill="none" opacity="0.28">
            <polygon points="0,-66 56,0 0,66 -56,0" stroke-width="1.8" fill="${b}" fill-opacity="0.14"/>
            <polygon points="0,-36 30,0 0,36 -30,0" stroke-width="1.2"/>
            <line x1="-56" y1="0" x2="56" y2="0"/><line x1="0" y1="-66" x2="0" y2="66"/>
          </g>
          <path d="M0 618 L180 540 L310 595 L490 505 L660 585 L870 492 L1040 578 L1200 508 L1200 700 L0 700 Z" fill="${b}" opacity="0.32"/>
          <path d="M0 648 L240 588 L460 632 L720 562 L960 626 L1200 572 L1200 700 L0 700 Z" fill="${a}" opacity="0.20"/>`);
      case 'alabaster':
        return ar(`
          <g transform="translate(1035, 145)" stroke="${a}" fill="none" opacity="0.24">
            <path d="M-54 64 V-12 A54 54 0 0 1 54 -12 V64" stroke-width="2.2"/>
            <circle cx="0" cy="-12" r="24" fill="${b}" fill-opacity="0.22"/>
          </g>
          <g fill="${b}" opacity="0.32">
            <path d="M980 650 Q1035 555 1105 520 Q1065 595 980 650 Z"/>
            <path d="M1025 655 Q1085 590 1155 575 Q1100 630 1025 655 Z"/>
          </g>
          ${hill('M0 624 Q360 574 720 620 T1200 598 L1200 700 L0 700 Z', c, '0.28')}`);
      case 'monet':
        return ar(`
          <g opacity="0.32">
            <path d="M900 615 Q1020 548 1140 615" stroke="${ink}" stroke-width="5" fill="none"/>
            <path d="M920 622 Q1020 565 1120 622" stroke="${ink}" stroke-width="2" fill="none"/>
            <ellipse cx="950" cy="655" rx="28" ry="10" fill="${b}"/><ellipse cx="1075" cy="648" rx="32" ry="11" fill="${b}"/>
            <circle cx="950" cy="650" r="7" fill="${a}"/><circle cx="1075" cy="642" r="8" fill="${c}"/>
          </g>
          <g stroke="${b}" stroke-width="2" fill="none" opacity="0.30">
            <path d="M1020 0 Q1010 75 1025 145"/><path d="M1065 0 Q1055 95 1070 175"/><path d="M1110 0 Q1100 65 1115 130"/>
          </g>
          ${hill('M0 628 Q360 582 740 625 T1200 604 L1200 700 L0 700 Z', a, '0.18')}`);
      case 'grapefruit':
        return ar(`
          <g transform="translate(1045, 125)" opacity="0.36">
            <circle cx="0" cy="0" r="46" fill="${a}"/><circle cx="0" cy="0" r="38" fill="none" stroke="${pal.surface}" stroke-width="3"/>
            <path d="M0 -38 V38 M-38 0 H38 M-27 -27 L27 27 M-27 27 L27 -27" stroke="${pal.surface}" stroke-width="2.5"/>
          </g>
          <g stroke="${b}" stroke-width="2" fill="${b}" fill-opacity="0.2" opacity="0.45">
            <rect x="945" y="520" width="26" height="26" rx="5" transform="rotate(14 958 533)"/>
            <rect x="995" y="545" width="22" height="22" rx="4" transform="rotate(-18 1006 556)"/>
          </g>
          ${hill('M0 620 Q360 572 740 618 T1200 596 L1200 700 L0 700 Z', c, '0.26')}`);
      case 'celadon':
        return ar(`
          <g opacity="0.28" fill="none" stroke="${a}" stroke-width="2.2">
            <path d="M900 120 Q935 96 970 116 Q1010 90 1055 114 Q1090 102 1125 120" stroke-linecap="round"/>
            <path d="M1145 0 C1120 65 1135 130 1110 195" stroke="${b}" stroke-width="3"/>
            <ellipse cx="1095" cy="115" rx="14" ry="5" transform="rotate(-25 1095 115)" fill="${a}"/>
          </g>
          <g transform="translate(1045, 515)" fill="${a}" opacity="0.26">
            <path d="M-12 0 H12 L16 14 C30 28 28 65 16 88 H-16 C-28 65 -30 28 -16 14 Z"/>
          </g>
          ${hill('M0 612 L240 520 L480 595 L760 505 L1020 585 L1200 525 L1200 700 L0 700 Z', b, '0.26')}`);
      case 'roseCloud':
        return ar(`
          <g fill="#FFFFFF" opacity="0.72">
            <path d="M890 175 Q910 140 945 150 Q972 125 1012 142 Q1048 135 1068 175 Z"/>
            <path d="M260 125 Q280 96 310 105 Q332 85 362 98 Q388 94 402 125 Z"/>
          </g>
          <g transform="translate(1045, 130)" opacity="0.34" fill="${a}">
            <circle cx="0" cy="0" r="18"/><circle cx="-12" cy="-6" r="12" fill="${c}"/><circle cx="12" cy="-6" r="12" fill="${c}"/>
          </g>
          ${hill('M0 612 Q320 558 640 605 T1200 578 L1200 700 L0 700 Z', b, '0.26')}
          ${hill('M0 648 Q420 602 840 642 T1200 622 L1200 700 L0 700 Z', a, '0.20')}`);
      case 'titanium':
        return ar(`
          <g transform="translate(1035, 138)" stroke="${a}" fill="none" opacity="0.26">
            <polygon points="0,-54 47,-27 47,27 0,54 -47,27 -47,-27" stroke-width="1.6"/>
            <path d="M0 -54 V0 M-47 -27 L0 0 M47 -27 L0 0 M0 0 V54" stroke-width="1.4"/>
          </g>
          <g stroke="${ink}" stroke-width="1.2" opacity="0.18">
            <path d="M820 660 H1160 M840 652 V668 M880 652 V668 M920 652 V668 M960 652 V668 M1000 652 V668 M1040 652 V668"/>
          </g>
          ${hill('M0 626 Q360 578 720 622 T1200 602 L1200 700 L0 700 Z', b, '0.24')}`);
      default:
        return ar(`${hill('M0 615 Q360 565 740 612 T1200 588 L1200 700 L0 700 Z', b, '0.22')}`);
    }
  }

  const santaHatSvg = '<svg viewBox="0 0 36 32" xmlns="http://www.w3.org/2000/svg"><path d="M5 24 C8 12 18 4 29 8 C24 12 24 18 28 24 Z" fill="#DC2626"/><rect x="3" y="22" width="27" height="6" rx="3" fill="#FFFFFF"/><circle cx="29" cy="8" r="4" fill="#FFFFFF"/></svg>';
  const snowCapSvg = '<svg viewBox="0 0 84 12" xmlns="http://www.w3.org/2000/svg"><path d="M2 2 Q18 11 32 4 Q48 12 64 4 Q76 9 82 2 Z" fill="#FFFFFF"/></svg>';
  const xmasSet = new Set(['xmasNight', 'fireplace', 'xmasSnow', 'winterPine']);
  let composerOrnamentEl;

  function buildLauncherBadgeSvg(pal) {
    const id = pal.id;
    const a = pal.accent;
    const b = pal.auroraB;
    const c = pal.auroraC;
    if (xmasSet.has(id)) return santaHatSvg;
    const map = {
      arclight: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><polygon points="12,2 20,12 12,22 4,12" fill="${a}" stroke="#fff" stroke-width="1.3"/></svg>`,
      obsidian: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="5" fill="${a}"/><ellipse cx="12" cy="12" rx="10" ry="3.5" transform="rotate(-22 12 12)" fill="none" stroke="${c}" stroke-width="1.8"/></svg>`,
      warm: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="7" y="7" width="10" height="12" rx="3" fill="${a}"/><circle cx="12" cy="13" r="3" fill="#FEF08A"/></svg>`,
      aurora: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M3 16 Q9 6 14 12 T21 6" fill="none" stroke="${a}" stroke-width="3" stroke-linecap="round"/><circle cx="18" cy="16" r="2.2" fill="${b}"/></svg>`,
      forest: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><polygon points="12,3 19,15 5,15" fill="${a}"/><polygon points="12,9 20,20 4,20" fill="${b}"/></svg>`,
      cyberpunk: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><polygon points="13,2 5,13 11,13 9,22 19,10 13,10" fill="${a}" stroke="${b}" stroke-width="1"/></svg>`,
      abyss: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M5 13 C9 7 15 8 19 13 C15 16 9 16 5 13 Z" fill="${a}"/><circle cx="17" cy="7" r="2" fill="${c}"/></svg>`,
      sunsetDark: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="13" r="6" fill="${b}"/><path d="M4 17 H20" stroke="${a}" stroke-width="2" stroke-linecap="round"/></svg>`,
      oled: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><polygon points="12,3 20,18 4,18" fill="none" stroke="${a}" stroke-width="2"/><circle cx="12" cy="13" r="2.5" fill="${b}"/></svg>`,
      matrix: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="6" y="6" width="12" height="12" rx="2" fill="${a}" stroke="#fff" stroke-width="1.2"/><circle cx="12" cy="12" r="2.5" fill="#050D08"/></svg>`,
      vaporwave: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="8" fill="${a}"/><rect x="4" y="12" width="16" height="2" fill="#110A22"/><rect x="5" y="16" width="14" height="2" fill="#110A22"/></svg>`,
      crimson: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M4 14 Q8 7 12 12 Q16 7 20 14 Q15 13 12 18 Q9 13 4 14 Z" fill="${a}"/></svg>`,
      goldnoir: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><polygon points="5,18 7,8 12,13 17,8 19,18" fill="${a}" stroke="#FEF08A" stroke-width="1"/></svg>`,
      magma: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M12 3 C16 9 18 13 16 18 C14 21 10 21 8 18 C6 14 9 9 12 3 Z" fill="${a}"/><circle cx="12" cy="15" r="2.5" fill="#FDE047"/></svg>`,
      quantum: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(35 12 12)" fill="none" stroke="${a}" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-35 12 12)" fill="none" stroke="${b}" stroke-width="1.6"/><circle cx="12" cy="12" r="2.5" fill="${c}"/></svg>`,
      bladeRunner: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><polygon points="4,15 18,9 20,13 6,18" fill="${a}"/><circle cx="18" cy="11" r="2" fill="${b}"/></svg>`,
      glacierDark: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><polygon points="12,3 19,12 12,21 5,12" fill="${a}" opacity="0.85"/><line x1="12" y1="3" x2="12" y2="21" stroke="#fff" stroke-width="1.2"/></svg>`,
      ronin: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M5 9 H19 M7 12 H17 M9 12 V20 M15 12 V20" stroke="${a}" stroke-width="2" stroke-linecap="round"/></svg>`,
      skyArc: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><polygon points="4,13 20,6 13,20 11,14" fill="${a}"/></svg>`,
      sunset: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="9" r="6" fill="${a}"/><rect x="10" y="16" width="4" height="4" rx="1" fill="${b}"/></svg>`,
      sakura: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="7" r="3.8" fill="${a}"/><circle cx="17" cy="11" r="3.8" fill="${c}"/><circle cx="15" cy="17" r="3.8" fill="${a}"/><circle cx="9" cy="17" r="3.8" fill="${c}"/><circle cx="7" cy="11" r="3.8" fill="${a}"/><circle cx="12" cy="12" r="2.2" fill="#FEF08A"/></svg>`,
      matcha: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M5 10 H19 C18 17 15 20 12 20 C9 20 6 17 5 10 Z" fill="${a}"/></svg>`,
      lavender: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><ellipse cx="8" cy="10" rx="5" ry="3.5" transform="rotate(-25 8 10)" fill="${a}"/><ellipse cx="16" cy="10" rx="5" ry="3.5" transform="rotate(25 16 10)" fill="${c}"/></svg>`,
      mint: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><polygon points="12,4 12,17 5,17" fill="${a}"/><polygon points="13,7 13,17 19,17" fill="${b}"/><path d="M4 18 H20 L17 21 H7 Z" fill="${pal.ink}"/></svg>`,
      amber: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M6 10 H17 C16 17 14 19 11.5 19 C9 19 7 17 6 10 Z" fill="${a}"/><path d="M17 11 C20 11 20 15 16.5 15" fill="none" stroke="${a}" stroke-width="2"/></svg>`,
      lemon: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="8" fill="${a}"/><circle cx="12" cy="12" r="5" fill="none" stroke="#fff" stroke-width="1.5"/></svg>`,
      ocean: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M12 4 V18 M8 8 H16 M6 14 C6 19 18 19 18 14" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round"/></svg>`,
      peachplum: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M15 4 A7.5 7.5 0 1 0 20 15 A6 6 0 1 1 15 4 Z" fill="${a}"/><circle cx="16" cy="8" r="2" fill="${b}"/></svg>`,
      paper: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M6 18 C10 10 14 6 20 4 C18 10 14 14 8 18 Z" fill="${a}"/></svg>`,
      crystal: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><polygon points="12,3 20,12 12,21 4,12" fill="${a}" stroke="#fff" stroke-width="1.2"/></svg>`,
      alabaster: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M12 19 V12 M12 12 C6 10 5 5 12 4 C19 5 18 10 12 12 Z" fill="${a}"/></svg>`,
      monet: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><ellipse cx="12" cy="16" rx="8" ry="3.5" fill="${b}"/><circle cx="12" cy="12" r="4" fill="${a}"/></svg>`,
      grapefruit: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="8" fill="${a}"/><path d="M12 6 V18 M6 12 H18" stroke="#fff" stroke-width="1.5"/></svg>`,
      celadon: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M9 5 H15 L16 9 C19 13 18 18 15 20 H9 C6 18 5 13 8 9 Z" fill="${a}"/></svg>`,
      roseCloud: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="6" fill="${a}"/><circle cx="9" cy="10" r="4" fill="${c}"/><circle cx="15" cy="10" r="4" fill="${c}"/></svg>`,
      titanium: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><polygon points="12,3 20,8 20,16 12,21 4,16 4,8" fill="none" stroke="${a}" stroke-width="2"/><circle cx="12" cy="12" r="2.5" fill="${a}"/></svg>`,
    };
    return map[id] || `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="6" fill="${a}"/></svg>`;
  }

  function syncComposerOrnament(pal, enabled) {
    const host = document.querySelector('[data-codex-composer-root] [data-composer-surface-variant], [data-codex-composer] [data-composer-surface-variant], [data-codex-composer-root], [data-codex-composer]');
    if (!enabled || !prefs.wallpaper || !host) {
      if (composerOrnamentEl) {
        composerOrnamentEl.remove();
        composerOrnamentEl = undefined;
      }
      return;
    }
    if (!composerOrnamentEl) {
      composerOrnamentEl = document.createElement('div');
      composerOrnamentEl.id = 'arclight-codex-composer-ornament';
      composerOrnamentEl.setAttribute('aria-hidden', 'true');
    }
    if (getComputedStyle(host).position === 'static') {
      host.style.position = 'relative';
    }
    if (composerOrnamentEl.parentElement !== host) {
      host.append(composerOrnamentEl);
    }
    const id = pal.id;
    const a = pal.accent;
    const b = pal.auroraB;
    const c = pal.auroraC;
    if (xmasSet.has(id)) {
      composerOrnamentEl.innerHTML = `<span class="al-hat-left">${santaHatSvg}</span><span class="al-snow-cap">${snowCapSvg}</span>`;
      return;
    }
    const badge = buildLauncherBadgeSvg(pal);
    const hud = id === 'arclight' || id === 'cyberpunk' || id === 'matrix' || id === 'oled' || id === 'bladeRunner' || id === 'quantum' || id === 'vaporwave' || id === 'skyArc'
      ? `<svg class="al-hud-tl" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M2 16 V4 Q2 2 4 2 H16" fill="none" stroke="${a}" stroke-width="2.4" stroke-linecap="round"/><circle cx="19" cy="2" r="2" fill="${b}"/></svg>`
      : `<span class="al-corner-left">${badge}</span>`;
    const rightAccent = `<svg class="al-corner-crest" viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg"><circle cx="14" cy="14" r="10" fill="${b}" opacity="0.22"/></svg><span class="al-corner-crest">${badge}</span>`;
    composerOrnamentEl.innerHTML = `${hud}${rightAccent}`;
  }

  ensureMotePool(prefs.moteCount);
  ensureBubblePool(prefs.bubbleCount);
  body.append(sceneLayer, motes);

  const controls = document.createElement('div');
  controls.id = panelId;
  controls.setAttribute('lang', 'zh-CN');
  const shadow = controls.attachShadow({ mode: 'open' });
  const panelStyle = document.createElement('style');
  panelStyle.textContent = `
    :host {
      all: initial;
      position: fixed;
      top: 82px;
      right: 18px;
      z-index: 10000;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 8px;
      color-scheme: var(--arclight-codex-scheme, light dark);
      color: var(--arclight-codex-ink, #2b2420);
      font: 13px/1.4 -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei UI', sans-serif;
      -webkit-app-region: no-drag;
    }
    :host([data-align="left"]) { align-items: flex-start; }
    :host([data-valign="bottom"]) { flex-direction: column-reverse; }
    :host([data-scheme="dark"]) {
      color-scheme: dark;
    }
    * { box-sizing: border-box; }
    [hidden] { display: none !important; }
    button, input { font: inherit; }
    button { color: inherit; cursor: pointer; }
    button:focus-visible, input:focus-visible, select:focus-visible { outline: 2px solid var(--arclight-codex-accent, #af92ff); outline-offset: 3px; }
    .launch, .panel {
      background: var(--arclight-codex-glass, rgba(250, 248, 245, 0.94));
      border: 1px solid var(--arclight-codex-edge, rgba(130, 120, 150, 0.25));
      backdrop-filter: blur(24px);
      -webkit-backdrop-filter: blur(24px);
      box-shadow: 0 12px 36px rgba(0, 0, 0, 0.18);
    }
    :host([data-scheme="dark"]) .launch,
    :host([data-scheme="dark"]) .panel {
      background: var(--arclight-codex-panel-bg, rgba(18, 17, 26, 0.92));
      border-color: var(--arclight-codex-edge, rgba(186, 164, 252, 0.28));
      box-shadow: 0 14px 40px rgba(0, 0, 0, 0.52);
    }
    .launch {
      position: relative;
      min-height: 36px;
      padding: 0 12px 0 8px;
      display: inline-flex;
      gap: 7px;
      align-items: center;
      border-radius: 11px;
      font-weight: 650;
      cursor: grab;
      touch-action: none;
      user-select: none;
      transition: transform 160ms cubic-bezier(.22, 1, .36, 1), box-shadow 160ms ease;
    }
    .launch-ornament {
      position: absolute;
      top: -11px;
      right: -7px;
      width: 22px;
      height: 20px;
      transform: rotate(16deg);
      pointer-events: none;
      z-index: 2;
      filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
    }
    .launch[data-dragging] { cursor: grabbing; transform: scale(1.03); }
    .launch:hover { transform: translateY(-1px); }
    .mark {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 20px;
      height: 20px;
      flex: 0 0 auto;
      filter: drop-shadow(0 0 6px color-mix(in srgb, var(--arclight-codex-accent, #38bdf8) 55%, transparent));
      transition: transform 220ms cubic-bezier(.22, 1, .36, 1);
    }
    .launch:hover .mark { transform: scale(1.08) rotate(-4deg); }
    .header-brand { display: flex; align-items: center; gap: 9px; }
    .header-brand .mark { width: 28px; height: 28px; }
    .panel {
      width: min(330px, calc(100vw - 36px));
      max-height: calc(100vh - 145px);
      overflow: auto;
      padding: 15px;
      border-radius: 15px;
    }
    .header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 13px; }
    h2 { font-size: 16px; font-weight: 650; line-height: 1.3; margin: 0; }
    .current { color: var(--arclight-codex-muted); font-size: 11px; margin-top: 3px; }
    .close { border: 0; padding: 2px 7px; border-radius: 6px; background: transparent; font-size: 20px; }
    .close:hover { background: var(--arclight-codex-edge); }
    fieldset { margin: 0 0 12px; padding: 0; border: 0; min-width: 0; }
    legend {
      margin: 0 0 6px; padding: 0; color: var(--arclight-codex-muted); font-size: 11px; font-weight: 650;
      display: flex; align-items: center; gap: 5px; width: 100%;
    }
    .fold-btn {
      display: inline-flex; align-items: center; gap: 4px; border: 0; background: transparent;
      padding: 0; color: inherit; font: inherit; text-align: left; cursor: pointer;
    }
    .fold-btn:hover { color: var(--arclight-codex-ink); }
    .fold-caret { display: inline-block; width: 11px; font-size: 10px; opacity: 0.78; transition: transform 140ms ease; }
    .toggle-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 29px; }
    .toggle-row .fold-btn { flex: 1 1 auto; min-height: 26px; }
    .master-row {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 8px 10px; margin-bottom: 8px; border-radius: 10px;
      background: color-mix(in srgb, var(--arclight-codex-accent) 12%, transparent);
      border: 1px solid var(--arclight-codex-edge); font-weight: 650; cursor: pointer;
    }
    .config-bar {
      display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
      margin-bottom: 10px;
    }
    .config-bar button {
      background: transparent; border: 1px solid var(--arclight-codex-edge);
      border-radius: 7px; padding: 3px 8px; font-size: 11.5px;
    }
    .config-bar button:hover { background: var(--arclight-codex-edge); }
    .config-note { color: var(--arclight-codex-muted); font-size: 11px; margin-bottom: 8px; }
    .config-note:empty { display: none; }
    .panel-body[data-disabled] { opacity: 0.42; pointer-events: none; filter: grayscale(0.4); }
    .nav-tabs {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin-bottom: 12px;
      padding: 3px; border-radius: 9px;
      background: color-mix(in srgb, var(--arclight-codex-ink, #888) 5%, transparent);
      border: 1px solid var(--arclight-codex-edge, rgba(130, 120, 150, 0.2));
    }
    .nav-tabs button {
      min-height: 26px; padding: 3px 4px; border: 0; border-radius: 6px;
      background: transparent; font-size: 12px; font-weight: 600;
      color: var(--arclight-codex-muted);
    }
    .nav-tabs button[aria-selected="true"] {
      background: color-mix(in srgb, var(--arclight-codex-accent, #38bdf8) 20%, transparent);
      color: var(--arclight-codex-ink);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--arclight-codex-accent, #38bdf8) 45%, transparent);
    }
    .scheme-tabs { display: grid; grid-template-columns: repeat(2, 1fr); gap: 5px; margin-bottom: 7px; }
    .scheme-tabs button {
      min-height: 28px; padding: 4px 8px; background: transparent;
      border: 1px solid var(--arclight-codex-edge); border-radius: 7px; font-size: 12px; font-weight: 600;
    }
    .scheme-tabs button[aria-pressed="true"] { background: var(--arclight-codex-edge); border-color: var(--arclight-codex-accent); }
    .modes, .palettes { display: grid; gap: 5px; }
    .modes { grid-template-columns: repeat(3, 1fr); }
    .palettes { grid-template-columns: repeat(2, 1fr); }
    .modes button, .palette {
      min-height: 30px;
      padding: 5px 7px;
      background: transparent;
      border: 1px solid var(--arclight-codex-edge);
      border-radius: 7px;
    }
    .modes button[aria-pressed="true"] { background: var(--arclight-codex-edge); border-color: var(--arclight-codex-accent); }
    .palette { min-height: 38px; display: flex; align-items: center; gap: 6px; font-size: 12px; }
    .palette[aria-pressed="true"] { border-color: var(--arclight-codex-accent); box-shadow: inset 0 0 0 1px var(--arclight-codex-accent); }
    .swatch {
      display: block;
      width: 17px;
      height: 17px;
      border-radius: 4px;
      border: 1px solid var(--arclight-codex-edge);
      background: var(--swatch);
    }
    label { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 29px; }
    label:has(input[type=checkbox]) { cursor: pointer; }
    .sub-group {
      margin: 2px 0 8px 8px; padding: 5px 8px; border-left: 2px solid var(--arclight-codex-edge);
      background: color-mix(in srgb, var(--arclight-codex-ink) 3%, transparent);
      border-radius: 0 8px 8px 0;
    }
    .sub-group label { min-height: 26px; font-size: 12px; color: var(--arclight-codex-muted); }
    .range-wrap { display: inline-flex; align-items: center; gap: 6px; }
    .val { font-size: 11px; font-variant-numeric: tabular-nums; color: var(--arclight-codex-muted); min-width: 34px; text-align: right; }
    select {
      font: inherit; font-size: 12px; color: inherit; background: var(--arclight-codex-elevated, var(--arclight-codex-surface, transparent));
      border: 1px solid var(--arclight-codex-edge, rgba(130, 120, 150, 0.25)); border-radius: 6px; padding: 2px 6px; cursor: pointer;
    }
    select option {
      background: var(--arclight-codex-sidebar, #f5f2ee);
      color: var(--arclight-codex-ink, #2b2420);
    }
    input { accent-color: var(--arclight-codex-accent); }
    input[type=range] { width: 92px; }
    .media-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin: 4px 0; }
    .media-actions button, .mini-btn {
      background: transparent; border: 1px solid var(--arclight-codex-edge); border-radius: 7px; padding: 4px 8px; font-size: 12px;
    }
    .media-actions button:hover, .mini-btn:hover { background: var(--arclight-codex-edge); }
    .media-name { color: var(--arclight-codex-muted); font-size: 11px; overflow-wrap: anywhere; }
    .pet-list-head {
      display: flex; align-items: center; justify-content: space-between;
      margin: 8px 0 6px; font-size: 11px; font-weight: 650; color: var(--arclight-codex-muted);
    }
    .pet-list { display: flex; flex-direction: column; gap: 6px; margin-bottom: 6px; }
    .pet-card {
      padding: 6px 8px; border-radius: 8px;
      border: 1px solid var(--arclight-codex-edge, rgba(130, 120, 150, 0.25));
      background: color-mix(in srgb, var(--arclight-codex-ink, #888) 3%, transparent);
    }
    .pet-card[data-off] { opacity: 0.52; }
    .pet-card-top { display: flex; align-items: center; gap: 6px; }
    .pet-icon { font-size: 14px; line-height: 1; flex: 0 0 auto; }
    .pet-name-input {
      flex: 1 1 auto; min-width: 0; font: inherit; font-size: 12px; font-weight: 600;
      color: inherit; background: transparent; border: 1px solid transparent; border-radius: 5px;
      padding: 2px 5px;
    }
    .pet-name-input:hover, .pet-name-input:focus {
      border-color: var(--arclight-codex-edge, rgba(130, 120, 150, 0.3));
      background: color-mix(in srgb, var(--arclight-codex-surface, transparent) 65%, transparent);
      outline: none;
    }
    .pet-card-ctrl {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      margin-top: 5px; padding-top: 5px; border-top: 1px dashed var(--arclight-codex-edge, rgba(130, 120, 150, 0.2));
      font-size: 11px; color: var(--arclight-codex-muted);
    }
    .pet-card-ctrl input[type=range] { width: 78px; }
    .pet-walk-chip { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; min-height: 20px; }
    @media (max-height: 460px) { :host { top: 43px; } .panel { max-height: calc(100vh - 98px); } }
    @media (prefers-reduced-transparency: reduce) { .launch, .panel { background: var(--arclight-codex-surface); } }
  `;
  shadow.append(panelStyle);

  function button(label, cssClass) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = cssClass;
    element.textContent = label;
    return element;
  }

  function makeEmblem(uid) {
    const wrap = document.createElement('span');
    wrap.className = 'mark';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = `<svg viewBox="0 0 32 32" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${uid}-bg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFDF8"/>
          <stop offset="100%" stop-color="#F1F5F9"/>
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="8" fill="url(#${uid}-bg)" stroke="#0F172A" stroke-opacity="0.14" stroke-width="1.2"/>
      <path d="M5 21 A11 11 0 0 1 27 21" stroke="#FB7185" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M8 21 A8 8 0 0 1 24 21" stroke="#34D399" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M11 21 A5 5 0 0 1 21 21" stroke="#38BDF8" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="16" cy="21" r="2.8" fill="#F59E0B" stroke="#FFFFFF" stroke-width="1"/>
      <polygon points="16,5 17.6,8 14.4,8" fill="#8B5CF6"/>
    </svg>`;
    return wrap;
  }

  const launcher = button('Sunbow', 'launch');
  launcher.setAttribute('aria-controls', 'appearance-panel');
  launcher.setAttribute('aria-expanded', 'false');
  launcher.prepend(makeEmblem('al-btn'));
  const launcherOrnament = document.createElement('span');
  launcherOrnament.className = 'launch-ornament';
  launcherOrnament.setAttribute('aria-hidden', 'true');
  launcher.append(launcherOrnament);

  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.id = 'appearance-panel';
  panel.setAttribute('aria-labelledby', 'arclight-panel-title');
  panel.hidden = true;
  const header = document.createElement('div');
  header.className = 'header';
  const headerBrand = document.createElement('div');
  headerBrand.className = 'header-brand';
  const titleBlock = document.createElement('div');
  const title = document.createElement('h2');
  title.id = 'arclight-panel-title';
  title.textContent = 'Sunbow 外观';
  const current = document.createElement('div');
  current.className = 'current';
  current.setAttribute('aria-live', 'polite');
  titleBlock.append(title, current);
  headerBrand.append(makeEmblem('al-hdr'), titleBlock);
  const headerActions = document.createElement('div');
  headerActions.style.cssText = 'display:flex;align-items:center;gap:6px;';
  const quickResetBtn = button('恢复默认', 'mini-btn');
  quickResetBtn.title = '一键恢复推荐默认配置（星际电弧）';
  const close = button('×', 'close');
  close.setAttribute('aria-label', '关闭 Sunbow 外观');
  headerActions.append(quickResetBtn, close);
  header.append(headerBrand, headerActions);
  panel.append(header);
  shadow.append(launcher, panel);
  body.append(controls);

  const masterRow = document.createElement('label');
  masterRow.className = 'master-row';
  masterRow.textContent = '启用全部效果';
  const masterCheckbox = document.createElement('input');
  masterCheckbox.type = 'checkbox';
  masterCheckbox.addEventListener('change', () => update({ enabled: masterCheckbox.checked }), eventOptions);
  masterRow.append(masterCheckbox);
  panel.append(masterRow);

  const configBar = document.createElement('div');
  configBar.className = 'config-bar';
  const exportBtn = button('导出配置', '');
  const importBtn = button('导入配置', '');
  const resetMenuPosBtn = button('重置按钮位置', '');
  const importInput = document.createElement('input');
  importInput.type = 'file';
  importInput.accept = 'application/json,.json';
  importInput.hidden = true;
  const configNote = document.createElement('div');
  configNote.className = 'config-note';
  configNote.setAttribute('role', 'status');
  configBar.append(exportBtn, importBtn, resetMenuPosBtn, importInput);
  panel.append(configBar, configNote);

  const panelBody = document.createElement('div');
  panelBody.className = 'panel-body';
  panel.append(panelBody);

  const panelTabsNav = document.createElement('div');
  panelTabsNav.className = 'nav-tabs';
  panelTabsNav.setAttribute('role', 'tablist');
  const navTabButtons = new Map();
  const tabSections = new Map();
  for (const [tabId, tabLabel] of [['theme', '主题'], ['fx', '特效'], ['pet', '宠物']]) {
    const btn = button(tabLabel, '');
    btn.setAttribute('role', 'tab');
    btn.addEventListener('click', () => update({ menuTab: tabId }), eventOptions);
    navTabButtons.set(tabId, btn);
    tabSections.set(tabId, []);
    panelTabsNav.append(btn);
  }
  panelBody.append(panelTabsNav);

  const foldControls = new Map();

  function toggleFold(foldKey) {
    const next = { ...(prefs.folded || {}), [foldKey]: !prefs.folded?.[foldKey] };
    update({ folded: next });
  }

  function group(label, className, tabId = 'theme') {
    const fieldset = document.createElement('fieldset');
    const legend = document.createElement('legend');
    const foldKey = 'sec:' + label;
    const foldBtn = document.createElement('button');
    foldBtn.type = 'button';
    foldBtn.className = 'fold-btn';
    const caret = document.createElement('span');
    caret.className = 'fold-caret';
    caret.textContent = '▾';
    const txt = document.createElement('span');
    txt.textContent = label;
    foldBtn.append(caret, txt);
    foldBtn.addEventListener('click', () => toggleFold(foldKey), eventOptions);
    legend.append(foldBtn);
    const content = document.createElement('div');
    content.className = className;
    fieldset.append(legend, content);
    panelBody.append(fieldset);
    tabSections.get(tabId)?.push(fieldset);
    foldControls.set(foldKey, { target: content, caret, btn: foldBtn });
    return content;
  }

  function setOpen(open, restoreFocus = false) {
    panel.hidden = !open;
    launcher.setAttribute('aria-expanded', String(open));
    applyMenuPos(prefs.menuPos);
    if (open) close.focus();
    else if (restoreFocus) launcher.focus();
  }

  function applyMenuPos(pos) {
    if (!pos) {
      controls.style.removeProperty('left');
      controls.style.removeProperty('bottom');
      controls.style.top = '82px';
      controls.style.right = '18px';
      controls.removeAttribute('data-align');
      controls.removeAttribute('data-valign');
      panel.style.maxHeight = Math.max(220, window.innerHeight - 145) + 'px';
      return;
    }
    const w = launcher.offsetWidth || 104;
    const h = launcher.offsetHeight || 36;
    const left = Math.max(8, Math.min(window.innerWidth - w - 8, pos.left));
    const top = Math.max(40, Math.min(window.innerHeight - h - 8, pos.top));
    const alignLeft = (left + w / 2) < (window.innerWidth / 2);
    const openUpward = (top + h / 2) > (window.innerHeight / 2);

    controls.toggleAttribute('data-align', alignLeft);
    controls.toggleAttribute('data-valign', openUpward);

    if (alignLeft) {
      controls.style.right = 'auto';
      controls.style.left = Math.round(left) + 'px';
    } else {
      controls.style.left = 'auto';
      controls.style.right = Math.round(Math.max(8, window.innerWidth - left - w)) + 'px';
    }

    if (openUpward) {
      controls.style.top = 'auto';
      controls.style.bottom = Math.round(Math.max(8, window.innerHeight - top - h)) + 'px';
      panel.style.maxHeight = Math.max(200, Math.round(top - 22)) + 'px';
    } else {
      controls.style.bottom = 'auto';
      controls.style.top = Math.round(top) + 'px';
      panel.style.maxHeight = Math.max(200, Math.round(window.innerHeight - top - h - 22)) + 'px';
    }
  }

  let menuDrag = null;
  let menuDisarmClick = false;
  launcher.title = '点击打开外观面板（按住可拖动位置，双击重置）';
  launcher.addEventListener('pointerdown', event => {
    if (event.button !== 0 || menuDrag) return;
    const rect = launcher.getBoundingClientRect();
    menuDisarmClick = false;
    menuDrag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origLeft: rect.left,
      origTop: rect.top,
    };
    launcher.setPointerCapture?.(event.pointerId);
  }, eventOptions);
  launcher.addEventListener('pointermove', event => {
    if (menuDrag?.id !== event.pointerId) return;
    const dx = event.clientX - menuDrag.startX;
    const dy = event.clientY - menuDrag.startY;
    if (!menuDisarmClick && Math.abs(dx) + Math.abs(dy) < 5) return;
    menuDisarmClick = true;
    launcher.setAttribute('data-dragging', '');
    applyMenuPos({ left: menuDrag.origLeft + dx, top: menuDrag.origTop + dy });
  }, eventOptions);
  function finishMenuDrag(event) {
    if (menuDrag?.id !== event.pointerId) return;
    const moved = menuDisarmClick;
    menuDrag = null;
    launcher.removeAttribute('data-dragging');
    if (launcher.hasPointerCapture?.(event.pointerId)) launcher.releasePointerCapture(event.pointerId);
    if (moved) {
      const rect = launcher.getBoundingClientRect();
      update({ menuPos: { left: Math.round(rect.left), top: Math.round(rect.top) } });
    }
  }
  launcher.addEventListener('pointerup', finishMenuDrag, eventOptions);
  launcher.addEventListener('pointercancel', finishMenuDrag, eventOptions);
  launcher.addEventListener('lostpointercapture', finishMenuDrag, eventOptions);
  launcher.addEventListener('dblclick', event => {
    event.preventDefault();
    update({ menuPos: null });
  }, eventOptions);
  launcher.addEventListener('click', () => {
    if (menuDisarmClick) { menuDisarmClick = false; return; }
    setOpen(panel.hidden);
  }, eventOptions);
  close.addEventListener('click', () => setOpen(false, true), eventOptions);
  window.addEventListener('resize', () => applyMenuPos(prefs.menuPos), eventOptions);
  shadow.addEventListener('keydown', event => {
    if (!panel.hidden && event.key === 'Escape') {
      event.stopPropagation();
      setOpen(false, true);
    }
  }, eventOptions);
  document.addEventListener('pointerdown', event => {
    if (!panel.hidden && !event.composedPath().includes(controls)) setOpen(false);
  }, { ...eventOptions, capture: true });

  function update(patch) {
    prefs = { ...prefs, ...patch };
    try { window.localStorage.setItem(key, JSON.stringify(prefs)); } catch {}
    paint();
  }

  let activeTab = selectPalette().mode;
  const paletteField = group('主题配色（点击即生效）', '', 'theme');
  const tabBar = document.createElement('div');
  tabBar.className = 'scheme-tabs';
  const tabButtons = new Map();
  const paletteGrids = new Map();
  const paletteButtons = new Map();

  function setTab(scheme) {
    activeTab = scheme;
    for (const [id, btn] of tabButtons) btn.setAttribute('aria-pressed', String(id === scheme));
    for (const [id, grid] of paletteGrids) grid.hidden = id !== scheme;
  }

  const lightCount = Object.values(palettes).filter(p => p.scheme === 'light').length;
  const darkCount = Object.values(palettes).filter(p => p.scheme === 'dark').length;
  for (const [scheme, label] of [['light', `浅色主题 (${lightCount})`], ['dark', `深色主题 (${darkCount})`]]) {
    const tab = button(label, '');
    tab.addEventListener('click', () => setTab(scheme), eventOptions);
    tabButtons.set(scheme, tab);
    tabBar.append(tab);
  }
  paletteField.append(tabBar);

  for (const scheme of ['light', 'dark']) {
    const grid = document.createElement('div');
    grid.className = 'palettes';
    for (const [id, palette] of Object.entries(palettes)) {
      if (palette.scheme !== scheme) continue;
      const choice = button(palette.label, 'palette');
      const swatch = document.createElement('span');
      swatch.className = 'swatch';
      swatch.style.setProperty('--swatch', 'linear-gradient(135deg,' + palette.sidebar + ' 0 48%,' + palette.accent + ' 52%)');
      swatch.setAttribute('aria-hidden', 'true');
      choice.prepend(swatch);
      choice.addEventListener('click', () => {
        const w = palette.weather || { density: 32, speed: 24, size: 100 };
        update({
          mode: scheme,
          [scheme]: id,
          weatherMode: 'auto',
          weatherDensity: w.density,
          weatherSpeed: w.speed,
          weatherSize: w.size,
        });
      }, eventOptions);
      paletteButtons.set(id, choice);
      grid.append(choice);
    }
    paletteGrids.set(scheme, grid);
    paletteField.append(grid);
  }
  setTab(activeTab);

  const toggles = new Map([['enabled', masterCheckbox]]);
  const ranges = new Map();
  const selects = new Map();

  function addToggle(container, id, label, foldTarget = null) {
    if (foldTarget) {
      const row = document.createElement('div');
      row.className = 'toggle-row';
      const foldKey = 'sub:' + id;
      const foldBtn = document.createElement('button');
      foldBtn.type = 'button';
      foldBtn.className = 'fold-btn';
      const caret = document.createElement('span');
      caret.className = 'fold-caret';
      caret.textContent = '▾';
      const txt = document.createElement('span');
      txt.textContent = label;
      foldBtn.append(caret, txt);
      foldBtn.addEventListener('click', () => toggleFold(foldKey), eventOptions);
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.setAttribute('aria-label', label);
      checkbox.addEventListener('change', () => update({ [id]: checkbox.checked }), eventOptions);
      row.append(foldBtn, checkbox);
      container.append(row);
      toggles.set(id, checkbox);
      foldControls.set(foldKey, { target: foldTarget, caret, btn: foldBtn });
      return row;
    }
    const row = document.createElement('label');
    row.textContent = label;
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.addEventListener('change', () => update({ [id]: checkbox.checked }), eventOptions);
    row.append(checkbox);
    container.append(row);
    toggles.set(id, checkbox);
    return row;
  }

  function addRange(container, id, label, min, max, unit = '', step = 1, format = null) {
    const row = document.createElement('label');
    row.textContent = label;
    const wrap = document.createElement('span');
    wrap.className = 'range-wrap';
    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    const val = document.createElement('span');
    val.className = 'val';
    input.addEventListener('input', () => update({ [id]: Number(input.value) }), eventOptions);
    wrap.append(input, val);
    row.append(wrap);
    container.append(row);
    ranges.set(id, { row, input, val, unit, format });
    return row;
  }

  function addSelect(container, id, label, options) {
    const row = document.createElement('label');
    row.textContent = label;
    const select = document.createElement('select');
    for (const [val, text] of options) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = text;
      select.append(opt);
    }
    select.addEventListener('change', () => update({ [id]: select.value }), eventOptions);
    row.append(select);
    container.append(row);
    selects.set(id, { row, select });
    return row;
  }

  function addSubGroup(container) {
    const sub = document.createElement('div');
    sub.className = 'sub-group';
    container.append(sub);
    return sub;
  }

  const bgGroup = group('背景与光晕', '', 'theme');
  const wallpaperSub = addSubGroup(bgGroup);
  bgGroup.removeChild(wallpaperSub);
  addToggle(bgGroup, 'wallpaper', '极光底色', wallpaperSub);
  bgGroup.append(wallpaperSub);
  addRange(wallpaperSub, 'opacity', '背景强度', 0, 75, '%');
  const motesSub = addSubGroup(bgGroup);
  bgGroup.removeChild(motesSub);
  addToggle(bgGroup, 'motes', '背景星尘', motesSub);
  bgGroup.append(motesSub);
  addRange(motesSub, 'moteCount', '星尘数量', 0, 300, '');
  addRange(motesSub, 'moteSize', '星尘大小', 0, 300, '%');
  const bubblesSub = addSubGroup(bgGroup);
  bgGroup.removeChild(bubblesSub);
  addToggle(bgGroup, 'moteBubbles', '上浮气泡', bubblesSub);
  bgGroup.append(bubblesSub);
  addRange(bubblesSub, 'bubbleCount', '气泡数量', 0, 300, '');
  addRange(bubblesSub, 'bubbleSize', '气泡大小', 0, 300, '%');
  addRange(bubblesSub, 'bubbleSpeed', '上浮速度', 0, 100, '%');
  const glowSub = addSubGroup(bgGroup);
  bgGroup.removeChild(glowSub);
  addToggle(bgGroup, 'glow', '对话光晕', glowSub);
  bgGroup.append(glowSub);
  addRange(glowSub, 'glowIntensity', '光晕强度', 40, 160, '%');

  const mediaActions = document.createElement('div');
  mediaActions.className = 'media-actions';
  const chooser = document.createElement('input');
  chooser.type = 'file';
  chooser.accept = 'image/png,image/jpeg,image/webp,video/mp4,video/webm,.png,.jpg,.jpeg,.webp,.mp4,.webm';
  chooser.hidden = true;
  const pick = button('选择本地壁纸', '');
  const clear = button('移除本地壁纸', '');
  const mediaNote = document.createElement('div');
  mediaNote.className = 'media-name';
  mediaNote.setAttribute('role', 'status');
  mediaActions.append(pick, clear, chooser);
  bgGroup.append(mediaActions, mediaNote);

  const meterGroup = group('状态能量条', '', 'theme');
  addToggle(meterGroup, 'energyRail', '上下文能量条');
  addToggle(meterGroup, 'quotaHud', '额度能量条');

  const petGroup = group('像素宠物', '', 'pet');
  const petSub = addSubGroup(petGroup);
  petGroup.removeChild(petSub);
  addToggle(petGroup, 'pet', '显示像素宠物', petSub);
  petGroup.append(petSub);
  addToggle(petSub, 'petWalk', '自动走动');
  addRange(petSub, 'petScale', '整体大小', 70, 130, '%');
  addRange(petSub, 'petSpeed', '移动速度', 50, 180, '%');
  addSelect(petSub, 'petClickFx', '点击特效', [
    ['random', '🎲 每次随机'],
    ['bubbles', '🫧 彩虹泡泡'],
    ['hearts', '💖 爱心喷泉'],
    ['fireworks', '✨ 星光烟花'],
    ['music', '🎵 音符跳动'],
    ['spin', '🌀 旋风翻滚'],
    ['confetti', '🎉 迷你彩带'],
    ['none', '🚫 仅轻跳无粒子'],
  ]);
  addRange(petSub, 'petClickCount', '点击粒子数', 0, 300, '');
  addRange(petSub, 'petClickSize', '点击粒子大小', 0, 300, '%');
  const treatModKey = /Mac|iPhone|iPad/i.test(navigator.platform || '') ? 'Option' : 'Alt';
  addToggle(petSub, 'petTreat', `投喂零食（可 ${treatModKey}+点击投喂）`);
  const treatFoodRow = addSelect(petSub, 'treatFood', '零食种类', [
    ['random', '随机掉落'],
    ['strawberry', '🍓 草莓'],
    ['fish', '🐟 小鱼'],
    ['cake', '🍰 蛋糕'],
    ['donut', '🍩 甜甜圈'],
    ['sushi', '🍣 寿司'],
    ['cookie', '🍪 曲奇'],
    ['cherry', '🍒 樱桃'],
    ['cupcake', '🧁 纸杯蛋糕'],
  ]);
  const petActions = document.createElement('div');
  petActions.className = 'media-actions';
  const feedPetBtn = button('投喂零食', '');
  const resetPetsBtn = button('重置宠物站位', '');
  petActions.append(feedPetBtn, resetPetsBtn);
  petSub.append(petActions);
  feedPetBtn.addEventListener('click', () => effects?.dropTreat?.(), eventOptions);
  resetPetsBtn.addEventListener('click', () => effects?.resetPets?.(), eventOptions);

  const petListHead = document.createElement('div');
  petListHead.className = 'pet-list-head';
  const petListFoldBtn = document.createElement('button');
  petListFoldBtn.type = 'button';
  petListFoldBtn.className = 'fold-btn';
  const petListCaret = document.createElement('span');
  petListCaret.className = 'fold-caret';
  petListCaret.textContent = '▾';
  const petListTitle = document.createElement('span');
  petListTitle.textContent = `宠物成员（${petCatalog.length}）`;
  petListFoldBtn.append(petListCaret, petListTitle);
  petListFoldBtn.addEventListener('click', () => toggleFold('sub:petList'), eventOptions);
  const petResetAllBtn = button('恢复默认', 'mini-btn');
  petResetAllBtn.addEventListener('click', () => update({ pets: defaultPetsMap() }), eventOptions);
  petListHead.append(petListFoldBtn, petResetAllBtn);
  petSub.append(petListHead);

  const petList = document.createElement('div');
  petList.className = 'pet-list';
  foldControls.set('sub:petList', { target: petList, caret: petListCaret, btn: petListFoldBtn });
  const petControls = new Map();
  function updatePetPref(id, patch) {
    const nextPets = { ...prefs.pets, [id]: { ...prefs.pets[id], ...patch } };
    update({ pets: nextPets });
  }
  for (const item of petCatalog) {
    const card = document.createElement('div');
    card.className = 'pet-card';
    const top = document.createElement('div');
    top.className = 'pet-card-top';
    const icon = document.createElement('span');
    icon.className = 'pet-icon';
    icon.textContent = item.icon;
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'pet-name-input';
    nameInput.maxLength = 12;
    nameInput.setAttribute('aria-label', `${item.defaultName} 名称`);
    nameInput.addEventListener('change', () => {
      const val = nameInput.value.trim().slice(0, 12) || item.defaultName;
      nameInput.value = val;
      updatePetPref(item.id, { name: val });
    }, eventOptions);
    const visCheck = document.createElement('input');
    visCheck.type = 'checkbox';
    visCheck.title = '是否展示该宠物';
    visCheck.addEventListener('change', () => updatePetPref(item.id, { visible: visCheck.checked }), eventOptions);
    top.append(icon, nameInput, visCheck);

    const ctrl = document.createElement('div');
    ctrl.className = 'pet-card-ctrl';
    const sizeWrap = document.createElement('span');
    sizeWrap.className = 'range-wrap';
    const sizeLbl = document.createElement('span');
    sizeLbl.textContent = '大小';
    const sizeInput = document.createElement('input');
    sizeInput.type = 'range';
    sizeInput.min = '60';
    sizeInput.max = '160';
    const sizeVal = document.createElement('span');
    sizeVal.className = 'val';
    sizeInput.addEventListener('input', () => updatePetPref(item.id, { scale: Number(sizeInput.value) }), eventOptions);
    sizeWrap.append(sizeLbl, sizeInput, sizeVal);

    const walkChip = document.createElement('label');
    walkChip.className = 'pet-walk-chip';
    walkChip.textContent = '走动';
    const walkCheck = document.createElement('input');
    walkCheck.type = 'checkbox';
    walkCheck.addEventListener('change', () => updatePetPref(item.id, { walk: walkCheck.checked }), eventOptions);
    walkChip.append(walkCheck);

    ctrl.append(sizeWrap, walkChip);
    card.append(top, ctrl);
    petList.append(card);
    petControls.set(item.id, { card, nameInput, visCheck, ctrl, sizeInput, sizeVal, walkCheck });
  }
  petSub.append(petList);

  const fxGroup = group('氛围特效', '', 'fx');
  const weatherSub = addSubGroup(fxGroup);
  fxGroup.removeChild(weatherSub);
  addToggle(fxGroup, 'weather', '主题天气粒子', weatherSub);
  fxGroup.append(weatherSub);
  addSelect(weatherSub, 'weatherMode', '粒子风格', [
    ['auto', '自动匹配主题'],
    ['sakura', '🌸 樱花飘落'],
    ['matrix', '🟩 黑客矩阵雨'],
    ['snow', '❄️ 柔光飘雪'],
    ['snowflake', '❄️ 六瓣冰晶'],
    ['blizzard', '🌨️ 暴风飞雪'],
    ['xmasLights', '✨ 圣诞彩灯'],
    ['xmasGifts', '🎄 圣诞礼物'],
    ['cyber', '⚡ 赛博扫描线'],
    ['meteor', '🌠 流星雨'],
    ['embers', '🔥 熔岩余烬'],
    ['fireflies', '🪲 夏夜萤火虫'],
    ['bubbles', '🫧 深海气泡'],
    ['leaves', '🍁 秋日落叶'],
    ['rain', '☔ 霓虹夜雨'],
    ['golddust', '✨ 金沙星尘'],
    ['starlight', '🌟 呼吸星芒'],
    ['confetti', '🎉 彩带飘落'],
    ['fireworks', '🎆 空中烟花'],
    ['shockwave', '⚡ 弧光脉冲波'],
    ['comets', '☄️ 极光流星簇'],
    ['colorpetals', '💐 缤纷花瓣雨'],
    ['cyberpulse', '🪩 赛博数据流'],
  ]);
  addRange(weatherSub, 'weatherDensity', '粒子密度', 0, 300, '');
  addRange(weatherSub, 'weatherSpeed', '飘落速度', 0, 100, '%');
  addRange(weatherSub, 'weatherSize', '粒子大小', 0, 300, '%');

  const sparkSub = addSubGroup(fxGroup);
  fxGroup.removeChild(sparkSub);
  addToggle(fxGroup, 'typingSparks', '打字光标火花', sparkSub);
  fxGroup.append(sparkSub);
  addRange(sparkSub, 'sparkCount', '火花数量', 0, 300, '');
  addRange(sparkSub, 'sparkSize', '火花大小', 0, 300, '%');
  addRange(sparkSub, 'sparkSpread', '飞散范围', 20, 90, 'px');

  const cheerSub = addSubGroup(fxGroup);
  fxGroup.removeChild(cheerSub);
  addToggle(fxGroup, 'replyCheer', 'AI 回复完成庆祝', cheerSub);
  fxGroup.append(cheerSub);
  addSelect(cheerSub, 'cheerStyle', '庆祝风格', [
    ['random', '🎲 每次随机'],
    ['confetti', '🎉 礼炮彩带'],
    ['fireworks', '🎆 高空烟花'],
    ['shockwave', '⚡ 弧光冲击波'],
    ['bubbles', '🫧 虹彩泡泡泉'],
    ['comets', '🌠 极光流星簇'],
    ['petals', '🌸 凯旋花瓣雨'],
    ['cyber', '🪩 赛博数据脉冲'],
  ]);
  addRange(cheerSub, 'cheerIntensity', '庆祝粒子数', 0, 500, '');
  addRange(cheerSub, 'cheerSize', '粒子大小', 0, 300, '%');
  addRange(cheerSub, 'cheerDuration', '庆祝时长', 500, 2000, 's', 100, v => (v / 1000).toFixed(1) + 's');
  const cheerTestRow = document.createElement('div');
  cheerTestRow.className = 'media-actions';
  const cheerTestBtn = button('试放庆祝动画', 'mini-btn');
  cheerTestBtn.addEventListener('click', () => effects?.celebrate?.(), eventOptions);
  cheerTestRow.append(cheerTestBtn);
  cheerSub.append(cheerTestRow);

  const rippleSub = addSubGroup(fxGroup);
  fxGroup.removeChild(rippleSub);
  addToggle(fxGroup, 'clickRipple', '点击水波纹', rippleSub);
  fxGroup.append(rippleSub);
  addRange(rippleSub, 'rippleSize', '波纹大小', 0, 300, 'px');

  const progressSub = addSubGroup(fxGroup);
  fxGroup.removeChild(progressSub);
  addToggle(fxGroup, 'readProgress', '顶部阅读进度条', progressSub);
  fxGroup.append(progressSub);
  addRange(progressSub, 'progressHeight', '进度条粗细', 2, 6, 'px');

  exportBtn.addEventListener('click', () => {
    try {
      let petStack = null;
      try { petStack = JSON.parse(window.localStorage.getItem('arclight-codex:pet-stack-v3') || 'null'); } catch {}
      const payload = { app: 'arclight-codex', version: 1, exportedAt: new Date().toISOString(), appearance: prefs, petStack };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `arclight-config-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      configNote.textContent = '配置已导出为 JSON 文件';
    } catch {
      configNote.textContent = '导出失败，请重试';
    }
  }, eventOptions);
  importBtn.addEventListener('click', () => importInput.click(), eventOptions);
  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    importInput.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const rawAppearance = parsed?.appearance && typeof parsed.appearance === 'object' ? parsed.appearance : parsed;
      const next = sanitizePrefs(rawAppearance);
      if (parsed?.petStack && typeof parsed.petStack === 'object') {
        try { window.localStorage.setItem('arclight-codex:pet-stack-v3', JSON.stringify(parsed.petStack)); } catch {}
      }
      update(next);
      setTab(selectPalette().mode);
      configNote.textContent = `已导入配置：${file.name}`;
    } catch {
      configNote.textContent = '配置文件格式无效，请选择正确的 JSON';
    }
  }, eventOptions);
  resetMenuPosBtn.addEventListener('click', () => {
    update({ menuPos: null });
    configNote.textContent = '菜单图标位置已重置到右上角';
  }, eventOptions);
  function restoreAllDefaults() {
    removeMedia();
    mediaNote.textContent = '';
    try { window.localStorage.removeItem('arclight-codex:pet-stack-v3'); } catch {}
    update(sanitizePrefs({}));
    setTab(selectPalette().mode);
    effects?.resetPets?.();
    configNote.textContent = '已恢复默认配置（星际电弧 + 流星雨）';
  }
  quickResetBtn.addEventListener('click', restoreAllDefaults, eventOptions);
  pick.addEventListener('click', () => chooser.click(), eventOptions);
  clear.addEventListener('click', () => {
    removeMedia();
    mediaNote.textContent = '';
    paint();
    pick.focus();
  }, eventOptions);
  chooser.addEventListener('change', () => {
    const file = chooser.files?.[0];
    chooser.value = '';
    if (!file) return;
    const kind = /^(?:image\/(?:png|jpeg|webp))$/i.test(file.type) || (!file.type && /\.(?:png|jpe?g|webp)$/i.test(file.name))
      ? 'image'
      : /^(?:video\/(?:mp4|webm))$/i.test(file.type) || (!file.type && /\.(?:mp4|webm)$/i.test(file.name))
        ? 'video'
        : null;
    const app = document.getElementById('root');
    if (!kind || !app) {
      mediaNote.textContent = kind ? '当前窗口暂不可加载壁纸' : '请选择 PNG、JPEG、WebP、MP4 或 WebM';
      return;
    }

    const url = URL.createObjectURL(file);
    const layer = document.createElement('div');
    layer.id = mediaId;
    layer.setAttribute('aria-hidden', 'true');
    const element = document.createElement(kind === 'video' ? 'video' : 'img');
    if (kind === 'video') {
      element.muted = true;
      element.loop = true;
      element.playsInline = true;
      element.preload = 'metadata';
      element.addEventListener('loadeddata', refreshMedia, eventOptions);
    } else {
      element.alt = '';
    }
    element.addEventListener('error', () => {
      if (localMedia?.element !== element) return;
      removeMedia();
      mediaNote.textContent = '此文件无法在当前窗口预览';
      paint();
    }, eventOptions);

    removeMedia();
    localMedia = { url, layer, element, kind };
    layer.append(element);
    app.prepend(layer);
    element.src = url;
    mediaNote.textContent = file.name;
    paint();
  }, eventOptions);

  function refreshMedia() {
    const media = localMedia;
    if (media?.kind !== 'video') return;
    if (document.hidden || reducedMotion.matches) {
      media.element.pause();
    } else if (media.element.paused) {
      media.element.play().catch(() => {});
    }
  }

  function removeMedia() {
    const media = localMedia;
    if (!media) return;
    localMedia = undefined;
    if (media.kind === 'video') media.element.pause();
    media.element.removeAttribute('src');
    media.layer.remove();
    URL.revokeObjectURL(media.url);
  }

  function paint() {
    const palette = selectPalette();
    if (!prefs.enabled) {
      syncNativeTheme(null);
      root.removeAttribute(activeAttribute);
      root.removeAttribute('data-arclight-codex-scheme');
      root.removeAttribute('data-arclight-codex-palette');
      root.removeAttribute(wallpaperAttribute);
      root.removeAttribute(mediaAttribute);
      style.textContent = '';
      motes.hidden = true;
      sceneLayer.hidden = true;
      launcherOrnament.hidden = true;
      syncComposerOrnament(palette, false);
      const fallbackDark = systemDark.matches;
      controls.setAttribute('data-scheme', fallbackDark ? 'dark' : 'light');
      controls.style.setProperty('--arclight-codex-ink', fallbackDark ? '#f1edf8' : '#2b2420');
      controls.style.setProperty('--arclight-codex-muted', fallbackDark ? 'rgba(241,237,248,0.68)' : 'rgba(43,36,32,0.68)');
      controls.style.setProperty('--arclight-codex-sidebar', fallbackDark ? '#17151e' : '#f5f2ee');
      controls.style.setProperty('--arclight-codex-elevated', fallbackDark ? '#1f1d29' : '#ffffff');
      if (localMedia?.kind === 'video') localMedia.element.pause();
    } else {
      syncNativeTheme(palette.mode);
      root.setAttribute(activeAttribute, '');
      root.setAttribute('data-arclight-codex-scheme', palette.mode);
      root.setAttribute('data-arclight-codex-palette', palette.id);
      root.toggleAttribute(wallpaperAttribute, prefs.wallpaper);
      root.toggleAttribute(mediaAttribute, Boolean(localMedia));
      const isLight = palette.mode === 'light';
      controls.setAttribute('data-scheme', palette.mode);
      controls.style.removeProperty('--arclight-codex-ink');
      controls.style.removeProperty('--arclight-codex-muted');
      controls.style.removeProperty('--arclight-codex-sidebar');
      controls.style.removeProperty('--arclight-codex-elevated');
      style.textContent = 'html[data-arclight-codex-active]{' +
        '--arclight-codex-scheme:' + palette.mode +
        ';--arclight-codex-surface:' + palette.surface +
        ';--arclight-codex-sidebar:' + palette.sidebar +
        ';--arclight-codex-ink:' + palette.ink +
        ';--arclight-codex-accent:' + palette.accent +
        ';--arclight-codex-aurora-a:' + palette.auroraA +
        ';--arclight-codex-aurora-b:' + palette.auroraB +
        ';--arclight-codex-aurora-c:' + palette.auroraC +
        ';--arclight-codex-on-solid:' + (isLight ? '#ffffff' : '#141418') +
        ';--arclight-codex-composer-bg:' + (isLight ? 'rgba(255,255,255,0.94)' : 'color-mix(in srgb,' + palette.surface + ' 88%,transparent)') +
        ';--arclight-codex-panel-bg:' + (isLight ? 'rgba(255,255,255,0.94)' : 'color-mix(in srgb,' + palette.sidebar + ' 92%,' + palette.surface + ')') +
        ';--arclight-codex-card-bg:' + (isLight ? 'rgba(255,255,255,0.90)' : 'color-mix(in srgb,' + palette.sidebar + ' 92%,' + palette.ink + ' 4%)') +
        ';--arclight-codex-bubble-bg:' + (isLight ? 'color-mix(in srgb, ' + palette.accent + ' 16%, ' + palette.surface + ')' : 'color-mix(in srgb,' + palette.accent + ' 18%,' + palette.surface + ')') +
        ';--arclight-codex-glow-scale:' + (prefs.glowIntensity / 100).toFixed(2) +
        ';--arclight-codex-aurora:' + prefs.opacity + '%;}' + themeCss;
      const showMotes = prefs.motes && prefs.moteCount > 0 && prefs.moteSize > 0;
      const showBubbles = prefs.moteBubbles && prefs.bubbleCount > 0 && prefs.bubbleSize > 0 && prefs.bubbleSpeed > 0;
      motes.hidden = (!showMotes && !showBubbles) || !prefs.wallpaper || Boolean(localMedia) || reducedMotion.matches;
      sceneLayer.hidden = !prefs.wallpaper || Boolean(localMedia);
      if (!sceneLayer.hidden && lastSceneId !== palette.id) {
        lastSceneId = palette.id;
        sceneLayer.innerHTML = buildThemeSceneSvg(palette);
      }
      if (prefs.wallpaper) {
        launcherOrnament.innerHTML = buildLauncherBadgeSvg(palette);
        launcherOrnament.hidden = false;
      } else {
        launcherOrnament.hidden = true;
      }
      syncComposerOrnament(palette, true);
      motes.style.setProperty('--arclight-mote-scale', (prefs.moteSize / 100).toFixed(2));
      motes.style.setProperty('--arclight-bubble-scale', (prefs.bubbleSize / 100).toFixed(2));
      motes.style.setProperty('--arclight-bubble-speed', Math.max(0.05, prefs.bubbleSpeed / 50).toFixed(2));
      ensureMotePool(prefs.moteCount);
      for (let i = 0; i < moteNodes.length; i += 1) {
        moteNodes[i].hidden = !showMotes || i >= prefs.moteCount;
      }
      ensureBubblePool(prefs.bubbleCount);
      for (let i = 0; i < bubbleNodes.length; i += 1) {
        bubbleNodes[i].hidden = !showBubbles || i >= prefs.bubbleCount;
      }
      refreshMedia();
    }

    const status = prefs.enabled ? ('当前使用 · ' + palette.label) : '已暂停全部效果';
    if (current.textContent !== status) current.textContent = status;
    panelBody.toggleAttribute('data-disabled', !prefs.enabled);
    for (const [id, btn] of navTabButtons) btn.setAttribute('aria-selected', String(id === prefs.menuTab));
    for (const [id, list] of tabSections) {
      const hide = id !== prefs.menuTab;
      for (const sec of list) sec.hidden = hide;
    }
    for (const [id, node] of paletteButtons) node.setAttribute('aria-pressed', String(id === palette.id));
    for (const [id, node] of toggles) node.checked = Boolean(prefs[id]);
    for (const [id, entry] of ranges) {
      entry.input.value = String(prefs[id]);
      entry.val.textContent = entry.format ? entry.format(prefs[id]) : (String(prefs[id]) + entry.unit);
    }
    for (const [id, entry] of selects) {
      entry.select.value = String(prefs[id]);
    }
    for (const item of petCatalog) {
      const ui = petControls.get(item.id);
      const cfg = prefs.pets?.[item.id];
      if (!ui || !cfg) continue;
      if (shadow.activeElement !== ui.nameInput) ui.nameInput.value = cfg.name;
      ui.visCheck.checked = cfg.visible;
      ui.card.toggleAttribute('data-off', !cfg.visible);
      ui.ctrl.hidden = !cfg.visible;
      ui.sizeInput.value = String(cfg.scale);
      ui.sizeVal.textContent = cfg.scale + '%';
      ui.walkCheck.checked = cfg.walk;
    }
    for (const [k, entry] of foldControls) {
      const isFolded = Boolean(prefs.folded?.[k]);
      entry.target.hidden = isFolded;
      entry.caret.textContent = isFolded ? '▸' : '▾';
      entry.btn.setAttribute('aria-expanded', String(!isFolded));
    }
    clear.hidden = !localMedia;
    resetMenuPosBtn.hidden = !prefs.menuPos;
    applyMenuPos(prefs.menuPos);
    effects?.refresh?.();
  }

  function health() {
    const rawThreadId = document.querySelector('[data-app-action-sidebar-thread-active="true"]')
      ?.getAttribute('data-app-action-sidebar-thread-id') || '';
    const threadId = rawThreadId.replace(/^[^:]+:/, '') || null;
    return {
      mounted: !disposed,
      version,
      threadId,
      css: style.isConnected && style.sheet !== null,
      menu: controls.isConnected,
      panelOpen: !panel.hidden,
      palette: selectPalette().id,
      mode: prefs.mode,
      wallpaper: { aurora: prefs.wallpaper, local: localMedia?.kind ?? null },
      anchors: {
        workspace: !!document.querySelector('[data-app-shell-workspace]'),
        sidebar: !!document.querySelector('[data-app-shell-leading-sidebar], [data-sidebar-navigation-root]'),
        composer: !!document.querySelector('[data-codex-composer], [data-codex-composer-root]'),
        messages: !!document.querySelector('[data-user-message-bubble]'),
      },
      effects: effects?.health?.() ?? null,
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try {
      effects?.dispose?.();
    } finally {
      signal.abort();
      themeObserver.disconnect();
      syncNativeTheme(null);
      removeMedia();
      root.removeAttribute(activeAttribute);
      root.removeAttribute('data-arclight-codex-scheme');
      root.removeAttribute('data-arclight-codex-palette');
      root.removeAttribute(wallpaperAttribute);
      root.removeAttribute(mediaAttribute);
      style.remove();
      sceneLayer.remove();
      composerOrnamentEl?.remove();
      motes.remove();
      controls.remove();
    }
  }

  const themeObserver = new MutationObserver(() => {
    if (disposed || syncingTheme || !prefs.enabled) return;
    const expected = selectPalette().mode;
    if (root.getAttribute('data-theme') !== expected) {
      syncNativeTheme(expected);
    }
  });

  try {
    themeObserver.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    systemDark.addEventListener('change', paint, eventOptions);
    reducedMotion.addEventListener('change', refreshMedia, eventOptions);
    document.addEventListener('visibilitychange', refreshMedia, eventOptions);
    window.addEventListener('storage', event => {
      if (event.key === key) {
        prefs = load();
        paint();
      }
    }, eventOptions);
    paint();
    effects = mountEffects?.({ settings: () => prefs, root });
    effects?.refresh?.();
  } catch (error) {
    dispose();
    throw error;
  }

  return { health, setQuota: q => effects?.setQuota?.(q), dispose };
}
