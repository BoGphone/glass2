// 醉梦顶栏 — replaces the rb top bar: the chat header (avatar, name, author,
// favourite, chat actions), background controls (brightness, blur, the
// character card as a background) and font controls (one font for the whole
// tavern, dialogue colours). Settings live in the tavern's own settings,
// so phone and computer share them.
//
// Dialogue colours style the <q> the tavern already wraps every quote in, so
// no regex is needed (the old .dlg-glow spans are styled too).

const KEY = 'zmjTopbar';
const NATIVE_MENU = [
  ['option_new_bookmark', 'fa-bookmark', '保存检查点'],
  ['option_select_chat', 'fa-folder-open', '管理聊天文件'],
  ['option_start_new_chat', 'fa-plus', '开始新聊天'],
];
const DEFAULT_FONTS = [
  { id: 'bj-144', name: "975 朦胧黑体", family: "LXGW 975 HazyGo SC 500W", url: 'https://fontsapi.zeoseven.com/144/main/result.css', note: "黑体", tags: ["黑体"] },
  { id: 'bj-387', name: "Nowar Rounded 有爱圆体", family: "Nowar Rounded TW Wc", url: 'https://fontsapi.zeoseven.com/387/main/result.css', note: "圆体", tags: ["圆体"] },
  { id: 'bj-309', name: "京華老宋体", family: "KingHwaOldSong", url: 'https://fontsapi.zeoseven.com/309/main/result.css', note: "宋体", tags: ["宋体"] },
  { id: 'bj-232', name: "Y式筆書", family: "YshiPen-ShutiCL", url: 'https://fontsapi.zeoseven.com/232/main/result.css', note: "楷书", tags: ["楷书"] },
  { id: 'bj-546', name: "昭源宋體", family: "Chiron Sung HK VF", url: 'https://fontsapi.zeoseven.com/546/main/result.css', note: "宋体", tags: ["宋体"] },
  { id: 'bj-427', name: "GuanKiapTsingKhai 原俠正楷", family: "GuanKiapTsingKhai", url: 'https://fontsapi.zeoseven.com/427/main/result.css', note: "楷书", tags: ["楷书"] },
  { id: 'bj-256', name: "Huiwen Mincho 汇文明朝体", family: "Huiwen-mincho", url: 'https://fontsapi.zeoseven.com/256/main/result.css', note: "创意", tags: ["创意"] },
  { id: 'preset-lxgw', name: '霞鹜文楷', family: 'LXGW WenKai, 霞鹜文楷', url: 'https://cdn.jsdelivr.net/npm/lxgw-wenkai-webfont@1.7.0/style.css' },
];
// 啵叽's colour schemes, there from the start
const DEFAULT_SCHEMES = [
  {
    "name": "RB",
    "mode": "gradient",
    "g1": "#ffde4a",
    "g2": "#9EE684",
    "g3": "#75FBFD",
    "s": "#e6aeae"
  },
  {
    "name": "Yuki❄️",
    "mode": "gradient",
    "g1": "#ffffff",
    "g2": "#e1faf6",
    "g3": "#77fafc",
    "s": "#e6aeae"
  },
  {
    "name": "ice cream 🍨",
    "mode": "gradient",
    "g1": "#fffdf7",
    "g2": "#ffe2c9",
    "g3": "#ffb3d2",
    "s": "#e6aeae"
  }
];
const DEFAULTS = {
  bright: 100,
  blur: 0,
  stageOn: false,
  stages: {},
  fonts: DEFAULT_FONTS,
  activeFont: null,
  color: { mode: 'gradient', g1: '#F8D748', g2: '#9EE684', g3: '#75FBFD', s: '#9EE684', glow: true, strength: 25 },
  // OS (inner monologue): which marks count, and how it looks
  os: { star: true, paren: false, color: '#c9d2e3', italic: true, opacity: 85 },
  // how dark the shadow under the body text is (0 = none); the theme's own is 80
  shadow: 80,
};
// 字体库 = the fonts saved in 毛球点心铺 (Acsus-Paws-Puffs) → 字体管理, read
// live, so a font added there shows up here too. Its entries are kept as
// [name, font] pairs; fonts of the @font-face kind carry their own CSS.
function pawsFonts() {
  const fm = ctx().extensionSettings['Acsus-Paws-Puffs']?.fontManager;
  const entries = fm?.fonts?.fonts;
  if (!Array.isArray(entries)) return [];
  return entries
    .map((entry) => (Array.isArray(entry) ? entry[1] : entry))
    .filter((f) => f && f.fontFamily && f.fontFamily !== 'undefined')
    .map((f) => ({
      id: `paws:${f.name}`,
      name: f.displayName || f.name,
      note: (f.tags || []).join(' · '),
      tags: f.tags || [],
      family: f.fontFamily,
      url: f.type === 'fontface' ? '' : f.url || '',
      css: f.type === 'fontface' ? f.css || '' : '',
    }));
}
// 长按 a font to hide, rename or pin it. That only changes this list: fonts
// in 毛球点心铺 themselves are never touched (your own fonts are deleted).
function fontMeta() {
  const s = settings();
  if (!s.fontMeta || typeof s.fontMeta !== 'object') s.fontMeta = {};
  const meta = s.fontMeta;
  if (!Array.isArray(meta.hidden)) meta.hidden = [];
  if (!Array.isArray(meta.pinned)) meta.pinned = [];
  if (!meta.names || typeof meta.names !== 'object') meta.names = {};
  return s.fontMeta;
}
function allFonts() {
  const meta = fontMeta();
  const paws = pawsFonts();
  const pawsUrls = new Set(paws.map((f) => f.url).filter(Boolean));
  const own = settings().fonts.filter((f) => !(f.id.startsWith('bj-') && pawsUrls.has(f.url)));
  const list = [...paws, ...own]
    .filter((f) => !meta.hidden.includes(f.id))
    .map((f) => (meta.names[f.id] ? { ...f, name: meta.names[f.id] } : f));
  const pinned = meta.pinned.map((id) => list.find((f) => f.id === id)).filter(Boolean).map((f) => ({ ...f, pinned: true }));
  return [...pinned, ...list.filter((f) => !meta.pinned.includes(f.id))];
}
const STAGE_DEFAULT = { full: false, contain: false, zoom: 100, x: 50, y: 50 };

const ctx = () => SillyTavern.getContext();
// First run: carry over what the rb top bar kept in this browser.
function fromRb() {
  const read = (key) => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return undefined;
      try {
        return JSON.parse(raw);
      } catch {
        return raw;
      }
    } catch {
      return undefined;
    }
  };
  const s = structuredClone(DEFAULTS);
  const bright = Number(read('mufy_pref_brightness_v1'));
  const blur = Number(read('mufy_pref_blur_v1'));
  if (Number.isFinite(bright)) s.bright = bright;
  if (Number.isFinite(blur)) s.blur = blur;
  s.stageOn = String(read('mufy_pref_char_bg_active_v1')) === 'true';
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith('mufy_stage_v1:')) continue;
      const tune = read(key);
      if (tune && typeof tune === 'object') s.stages[key.slice('mufy_stage_v1:'.length)] = tune;
    }
  } catch {
    /* storage blocked */
  }
  const colors = read('dlg_grad_colors');
  if (colors && typeof colors === 'object') Object.assign(s.color, colors);
  const mode = read('dlg_color_mode');
  if (mode === 'solid' || mode === 'gradient') s.color.mode = mode;
  const glow = read('dlg_glow_on');
  if (typeof glow === 'boolean') s.color.glow = glow;
  const strength = Number(read('dlg_glow_strength_v2'));
  if (Number.isFinite(strength)) s.color.strength = strength;
  const fonts = read('dlg_fonts');
  if (Array.isArray(fonts) && fonts.length) s.fonts = [...fonts, ...s.fonts.filter((d) => !fonts.some((f) => f.id === d.id || f.url === d.url))];
  const activeFont = read('dlg_font_active');
  if (typeof activeFont === 'string') s.activeFont = activeFont;
  return s;
}

function settings() {
  const all = ctx().extensionSettings;
  if (!all[KEY]) {
    all[KEY] = fromRb();
    ctx().saveSettingsDebounced();
  }
  const s = all[KEY];
  for (const [k, v] of Object.entries(DEFAULTS)) if (s[k] === undefined) s[k] = structuredClone(v);
  // fill in missing fields without replacing the objects: the panels keep
  // references to them, and edits must land on the live settings
  for (const key of ['color', 'os']) {
    if (!s[key] || typeof s[key] !== 'object') s[key] = {};
    for (const [k, v] of Object.entries(DEFAULTS[key])) if (s[key][k] === undefined) s[key][k] = v;
  }
  if (!Array.isArray(s.schemes)) {
    let fromRbTemplates = [];
    try {
      const raw = JSON.parse(localStorage.getItem('dlg_grad_templates') || '[]');
      if (Array.isArray(raw)) fromRbTemplates = raw.filter((t) => t && t.name);
    } catch {
      /* nothing to carry over */
    }
    s.schemes = [...fromRbTemplates, ...structuredClone(DEFAULT_SCHEMES)];
    ctx().saveSettingsDebounced();
  }
  // size / spacing / margins are no longer set here: drop any leftover values
  // so the theme and the tavern's own font scale decide again
  if (s.typo) {
    s.typo = null;
    ctx().saveSettingsDebounced();
  }
  return s;
}
const save = () => ctx().saveSettingsDebounced();

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

let root;
let dimmer;
let stage;
let dynamicStyle;
let sheet;
let stageRatio = 0;
let stageUrl = '';

/* ───────── current character ───────── */
function currentChar() {
  const c = ctx();
  if (c.groupId) return null;
  return c.characters?.[c.characterId] || null;
}
function stageKey() {
  const ch = currentChar();
  const orient = innerWidth > innerHeight ? 'land' : 'port';
  return `${ch ? ch.avatar : '_default'}:${orient}`;
}

/* ───────── header ───────── */
function syncHeader() {
  if (!root) return;
  const c = ctx();
  const ch = currentChar();
  const group = c.groupId ? c.groups?.find((g) => g.id === c.groupId) : null;
  const name = group?.name || c.name2 || '';
  root.querySelector('.zg-tb-name').textContent = name;
  const creator = ch ? (ch.data?.creator || ch.creator || '') : '';
  root.querySelector('.zg-tb-sub').textContent = creator ? `@${String(creator).trim()}` : '';
  const img = root.querySelector('.zg-tb-avatar img');
  const src = ch?.avatar ? `/thumbnail?type=avatar&file=${encodeURIComponent(ch.avatar)}` : '';
  img.hidden = !src;
  if (src && img.getAttribute('src') !== src) img.src = src;
  const fav = document.getElementById('favorite_button');
  const isFav = !!fav && (fav.classList.contains('fav_on') || fav.classList.contains('is_fav'));
  const follow = root.querySelector('.zg-tb-follow');
  follow.classList.toggle('is-on', isFav);
  follow.title = isFav ? '已收藏' : '收藏';
  follow.hidden = !ch;
  if (settings().stageOn) applyStage();
}

function buildHeader() {
  root = el('div');
  root.id = 'zg-topbar';
  root.innerHTML = `
    <div class="zg-tb-who">
      <span class="zg-tb-avatar"><img alt=""></span>
      <span class="zg-tb-meta"><span class="zg-tb-name"></span><span class="zg-tb-sub"></span></span>
    </div>
    <div class="zg-tb-actions">
      <button type="button" class="zg-tb-follow" title="收藏"><i class="fa-solid fa-plus"></i><i class="fa-solid fa-check"></i></button>
    </div>
    <button type="button" class="zg-tb-icon zg-tb-gear" title="背景与字体"><i class="fa-solid fa-sliders"></i></button>
    <button type="button" class="zg-tb-icon zg-tb-chat" title="聊天操作"><i class="fa-solid fa-comment"></i></button>
    <div class="zg-tb-menu" hidden>
      ${NATIVE_MENU.map(([id, icon, label]) => `<button type="button" data-native="${id}"><i class="fa-solid ${icon}"></i><span>${label}</span></button>`).join('')}
    </div>`;
  document.body.append(root);

  root.querySelector('.zg-tb-follow').addEventListener('click', (event) => {
    event.stopPropagation();
    document.getElementById('favorite_button')?.click();
    setTimeout(syncHeader, 150);
  });
  const menu = root.querySelector('.zg-tb-menu');
  root.querySelector('.zg-tb-chat').addEventListener('click', (event) => {
    event.stopPropagation();
    menu.hidden = !menu.hidden;
  });
  menu.addEventListener('click', (event) => {
    event.stopPropagation();
    const item = event.target.closest('[data-native]');
    if (!item) return;
    menu.hidden = true;
    document.getElementById(item.dataset.native)?.click();
  });
  document.addEventListener('click', () => (menu.hidden = true));
  root.querySelector('.zg-tb-gear').addEventListener('click', (event) => {
    event.stopPropagation();
    menu.hidden = true;
    toggleSheet();
  });
}

// keep the bar right under the tavern's own icon row
function placeBar() {
  const native = document.getElementById('top-settings-holder') || document.getElementById('top-bar');
  const bottom = native ? Math.round(native.getBoundingClientRect().bottom) : 40;
  document.documentElement.style.setProperty('--zg-tb-top', `${bottom}px`);
}

/* ───────── background ───────── */
function buildBackgroundLayers() {
  dimmer = el('div');
  dimmer.id = 'zg-tb-dimmer';
  stage = el('div');
  stage.id = 'zg-tb-stage';
  const form = document.getElementById('form_sheld');
  if (form?.parentNode) {
    form.parentNode.insertBefore(stage, form);
    form.parentNode.insertBefore(dimmer, form);
  } else {
    document.body.prepend(dimmer);
    document.body.prepend(stage);
  }
}

/* One slider for clarity: 0 is the original picture, right (1…20) blurs by
   that many px, left (−1…−20) sharpens.
   Sharpening is an unsharp mask, the kind photo editors use: blur the picture
   a little, then push the original away from that blur —
   out = (1 + a)·original − a·blurred. The radius is in screen px, so it
   strengthens outlines you can actually see; the preview frame gets its own
   copy with the radius shrunk to its size so both look alike. */
const SHARPEN_RADIUS = 1.6; // px on screen
function sharpenFilterId(amount, scale) {
  const id = scale < 1 ? 'zg-tb-sharpen-preview' : 'zg-tb-sharpen';
  let svg = document.getElementById('zg-tb-svg');
  if (!svg) {
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'zg-tb-svg';
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    document.body.append(svg);
  }
  let filter = svg.querySelector(`#${id}`);
  if (!filter) {
    filter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
    filter.id = id;
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    filter.innerHTML =
      '<feGaussianBlur in="SourceGraphic" result="soft" edgeMode="duplicate"/>' +
      '<feComposite in="SourceGraphic" in2="soft" operator="arithmetic" k1="0" k4="0"/>';
    svg.append(filter);
  }
  const a = Math.min(20, Math.abs(amount)) * 0.12; // up to 2.4× the difference
  filter.querySelector('feGaussianBlur').setAttribute('stdDeviation', String(Math.max(0.3, SHARPEN_RADIUS * scale).toFixed(2)));
  const composite = filter.querySelector('feComposite');
  composite.setAttribute('k2', (1 + a).toFixed(2));
  composite.setAttribute('k3', (-a).toFixed(2));
  return id;
}
function clarityFilter(value, scale = 1) {
  const v = Number(value) || 0;
  if (v > 0) return `blur(${(v * scale).toFixed(2)}px)`;
  if (v < 0) return `url(#${sharpenFilterId(v, scale)})`;
  return '';
}
const clarityLabel = (v) => (v > 0 ? `模糊 ${v}px` : v < 0 ? `锐化 ${-v}` : '原图');

function applyFilters() {
  const s = settings();
  dimmer.style.opacity = String((1 - s.bright / 100).toFixed(2));
  const blur = clarityFilter(s.blur);
  stage.style.filter = blur;
  const bg = document.getElementById('bg1') || document.getElementById('bg_custom');
  if (bg) bg.style.filter = blur;
  scheduleStatusColor();
  updatePreview();
}

/* A small frame in the 背景 tab, shaped like this screen, that mirrors what
   the background currently looks like: the tavern's own background, the card
   on top of it (position, zoom, 完整显示), brightness and blur. */
let previewFrame = null;
function buildPreview() {
  const frame = el('div', 'zg-tb-frame');
  frame.style.aspectRatio = `${innerWidth} / ${innerHeight}`;
  frame.innerHTML = '<div class="zg-tb-frame-native"></div><div class="zg-tb-frame-pic"></div><div class="zg-tb-frame-dim"></div>';
  previewFrame = frame;
  setTimeout(updatePreview, 0);
  const wrap = el('div', 'zg-tb-frame-wrap');
  wrap.append(frame, el('div', 'zg-tb-hint', '预览 · 按你现在的屏幕比例'));
  return wrap;
}
function updatePreview() {
  const frame = previewFrame;
  if (!frame?.isConnected) return;
  const s = settings();
  const W = frame.clientWidth;
  const H = frame.clientHeight;
  if (!W || !H) return;
  const scale = W / innerWidth;
  const native = frame.querySelector('.zg-tb-frame-native');
  const pic = frame.querySelector('.zg-tb-frame-pic');
  frame.querySelector('.zg-tb-frame-dim').style.opacity = String((1 - s.bright / 100).toFixed(2));
  const blur = clarityFilter(s.blur, scale);

  // the tavern's own background, sized the same way it is on screen
  const bgEl = document.getElementById('bg_custom') || document.getElementById('bg1');
  if (bgEl) {
    const cs = getComputedStyle(bgEl);
    native.style.backgroundImage = cs.backgroundImage;
    native.style.backgroundSize = cs.backgroundSize;
    native.style.backgroundPosition = cs.backgroundPosition;
    native.style.backgroundRepeat = cs.backgroundRepeat;
  }
  native.style.filter = blur;

  // the card, at the same place and width as the real layer
  const on = stage.classList.contains('is-on');
  pic.hidden = !on;
  if (!on) return;
  const rect = stage.getBoundingClientRect();
  const pw = rect.width * scale;
  pic.style.left = `${rect.left * scale}px`;
  pic.style.width = `${pw}px`;
  pic.style.filter = blur;
  const cs = getComputedStyle(stage);
  for (const name of ['--zg-stage-img', '--zg-stage-fit', '--zg-stage-zoom', '--zg-stage-x', '--zg-stage-y']) {
    pic.style.setProperty(name, cs.getPropertyValue(name));
  }
  pic.style.webkitMaskImage = cs.webkitMaskImage;
  pic.style.maskImage = cs.maskImage;
  const tune = Object.assign({}, STAGE_DEFAULT, s.stages[stageKey()]);
  pic.classList.toggle('is-contain', !!tune.contain);
  if (tune.contain && stageRatio) {
    let w = pw;
    let h = pw / stageRatio;
    if (h > H) {
      h = H;
      w = H * stageRatio;
    }
    pic.style.setProperty('--zg-stage-w', `${w}px`);
    pic.style.setProperty('--zg-stage-h', `${h}px`);
    pic.style.setProperty('--zg-stage-l', `${((pw - w) * tune.x) / 100}px`);
    pic.style.setProperty('--zg-stage-t', `${((H - h) * tune.y) / 100}px`);
    pic.classList.toggle('fade-x', w < pw - 1);
    pic.classList.toggle('fade-y', h < H - 1);
  } else {
    pic.classList.remove('fade-x', 'fade-y');
  }
}

// The background is the character's avatar picture itself. When a new avatar
// is uploaded the file keeps its name, so a version number forces the new one in.
let avatarVersion = 0;
function cardUrl() {
  const ch = currentChar();
  if (!ch?.avatar) return '';
  const url = `/characters/${encodeURIComponent(ch.avatar)}`;
  return avatarVersion ? `${url}?v=${avatarVersion}` : url;
}
function watchAvatarChanges() {
  const preview = document.getElementById('avatar_load_preview');
  if (!preview) return;
  let last = preview.getAttribute('src');
  new MutationObserver(() => {
    const src = preview.getAttribute('src');
    if (src === last) return;
    last = src;
    // a freshly picked picture shows up here as a data: URL; the tavern saves
    // it a moment later, then the background reloads it
    if (!String(src).startsWith('data:')) return;
    setTimeout(() => {
      avatarVersion = Date.now();
      applyStage();
      const img = root?.querySelector('.zg-tb-avatar img');
      if (img?.src) {
        const base = img.src.split('&v=')[0];
        img.src = `${base}&v=${avatarVersion}`;
      }
    }, 2500);
  }).observe(preview, { attributes: true, attributeFilter: ['src'] });
}

function applyStage() {
  const s = settings();
  const url = s.stageOn ? cardUrl() : '';
  stage.classList.toggle('is-on', !!url);
  if (url !== stageUrl) {
    stageUrl = url;
    if (url) {
      stage.style.setProperty('--zg-stage-img', `url("${url}")`);
      const probe = new Image();
      probe.onload = () => {
        stageRatio = probe.naturalWidth / probe.naturalHeight || 0;
        layoutContain();
        updatePreview();
      };
      probe.src = url;
    } else {
      stage.style.removeProperty('--zg-stage-img');
    }
  }
  const tune = Object.assign({}, STAGE_DEFAULT, s.stages[stageKey()]);
  stage.classList.toggle('is-full', !!tune.full);
  stage.classList.toggle('is-contain', !!tune.contain);
  stage.style.setProperty('--zg-stage-fit', tune.contain ? 'contain' : 'cover');
  stage.style.setProperty('--zg-stage-zoom', String(tune.zoom / 100));
  stage.style.setProperty('--zg-stage-x', `${tune.x}%`);
  stage.style.setProperty('--zg-stage-y', `${tune.y}%`);
  layoutContain(tune);
  scheduleStatusColor();
  updatePreview();
}

// 完整显示：place the picture inside the frame and fade only the sides with a gap
function layoutContain(tune = Object.assign({}, STAGE_DEFAULT, settings().stages[stageKey()])) {
  if (!tune.contain || !stageRatio) return;
  const { width: W, height: H } = stage.getBoundingClientRect();
  if (!W || !H) return;
  let w = W;
  let h = W / stageRatio;
  if (h > H) {
    h = H;
    w = H * stageRatio;
  }
  stage.style.setProperty('--zg-stage-w', `${w}px`);
  stage.style.setProperty('--zg-stage-h', `${h}px`);
  stage.style.setProperty('--zg-stage-l', `${((W - w) * tune.x) / 100}px`);
  stage.style.setProperty('--zg-stage-t', `${((H - h) * tune.y) / 100}px`);
  stage.classList.toggle('fade-x', w < W - 1);
  stage.classList.toggle('fade-y', h < H - 1);
}

// phone status bar colour (home-screen app): the average of the top of the background
let statusTimer;
function scheduleStatusColor() {
  clearTimeout(statusTimer);
  statusTimer = setTimeout(updateStatusColor, 300);
}
function visibleBackgroundUrl() {
  if (stage.classList.contains('is-on') && stageUrl) return stageUrl;
  for (const id of ['bg_custom', 'bg1']) {
    const node = document.getElementById(id);
    if (!node) continue;
    const match = /url\(["']?(.*?)["']?\)/.exec(getComputedStyle(node).backgroundImage || '');
    if (match?.[1]) return match[1];
  }
  return '';
}
function updateStatusColor() {
  const url = visibleBackgroundUrl();
  if (!url) return;
  const bright = settings().bright / 100;
  const img = new Image();
  img.onload = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 16;
      canvas.height = 2;
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0, img.naturalWidth, Math.max(1, img.naturalHeight * 0.08), 0, 0, 16, 2);
      const px = g.getImageData(0, 0, 16, 2).data;
      let r = 0;
      let gg = 0;
      let b = 0;
      for (let i = 0; i < px.length; i += 4) {
        r += px[i];
        gg += px[i + 1];
        b += px[i + 2];
      }
      const n = px.length / 4;
      const f = (v) => Math.round((v / n) * bright);
      let meta = document.querySelector('meta[name="theme-color"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'theme-color';
        document.head.append(meta);
      }
      meta.content = `rgb(${f(r)}, ${f(gg)}, ${f(b)})`;
    } catch {
      /* cross-origin picture: keep the old colour */
    }
  };
  img.src = url;
}

/* ───────── font, dialogue colours ───────── */
const FAMILY_GENERIC = ['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui'];
function familyList(value) {
  return String(value)
    .split(',')
    .map((x) => x.replace(/[;{}"'<>\\]/g, '').trim())
    .filter(Boolean)
    .map((x) => (FAMILY_GENERIC.includes(x.toLowerCase()) ? x : `"${x}"`))
    .join(', ');
}
// Some saved fonts are called something else inside their own CSS (so the
// browser can't find them), and some links are gone (404). Each font's CSS is
// read once; the real name, or "broken", is remembered in the settings.
const fontChecks = new Map();
function fontFix() {
  const s = settings();
  if (!s.fontFix || typeof s.fontFix !== 'object') s.fontFix = {};
  return s.fontFix;
}
const realFamily = (font) => fontFix()[font.id]?.family || font.family;
const isBroken = (font) => !!fontFix()[font.id]?.broken;
const isLatinOnly = (font) => !!fontFix()[font.id]?.latinOnly;
// v2 checks also look at which characters the font has
const FONT_CHECK_VERSION = 2;
const needsCheck = (font) => {
  const fix = fontFix()[font.id];
  return fix === undefined || (!fix.broken && fix.v !== FONT_CHECK_VERSION);
};
// Does the CSS cover Chinese characters (U+4E00–9FFF)? Fonts split into
// pieces list their ranges; a font with no ranges at all is taken as full.
function coversChinese(css) {
  const ranges = [...css.matchAll(/unicode-range\s*:\s*([^;}]+)/gi)].flatMap((m) => m[1].split(','));
  if (!ranges.length) return true;
  return ranges.some((range) => {
    const r = range.trim().replace(/^U\+/i, '');
    let lo;
    let hi;
    if (r.includes('?')) {
      lo = parseInt(r.replace(/\?/g, '0'), 16);
      hi = parseInt(r.replace(/\?/g, 'F'), 16);
    } else {
      const [a, b] = r.split('-');
      lo = parseInt(a, 16);
      hi = b ? parseInt(b.replace(/^U\+/i, ''), 16) : lo;
    }
    return hi >= 0x4e00 && lo <= 0x9fff;
  });
}
function checkFont(font) {
  if (!font?.url || !needsCheck(font)) return Promise.resolve();
  if (fontChecks.has(font.id)) return fontChecks.get(font.id);
  const job = fetch(font.url)
    .then(async (r) => {
      if (!r.ok) {
        fontFix()[font.id] = { broken: true };
      } else {
        const css = await r.text();
        const declared = [...new Set([...css.matchAll(/font-family\s*:\s*["']?([^"';}]+?)["']?\s*[;}]/g)].map((m) => m[1].trim()))];
        const fix = { v: FONT_CHECK_VERSION };
        if (declared.length && !declared.includes(String(font.family).trim())) fix.family = declared[0];
        if (!coversChinese(css)) fix.latinOnly = true;
        fontFix()[font.id] = fix;
      }
      save();
    })
    .catch(() => fontChecks.delete(font.id)); // offline: try again later
  fontChecks.set(font.id, job);
  return job;
}

// Each font's stylesheet is added once, remembered by its link (or its CSS
// text). Keying by a cleaned-up name was a bug: Chinese names all turned into
// the same underscores, so a font with as many characters as one already
// loaded was skipped.
const loadedFonts = new Set();
function loadFontLink(font) {
  if (font?.css) {
    if (loadedFonts.has(font.css)) return;
    loadedFonts.add(font.css);
    const style = document.createElement('style');
    style.className = 'zg-tb-fontcss';
    style.textContent = font.css;
    document.head.append(style);
    return;
  }
  if (!font?.url || !/^(https:\/\/|data:text\/css)/.test(font.url)) return;
  if (loadedFonts.has(font.url)) return;
  loadedFonts.add(font.url);
  const link = document.createElement('link');
  link.className = 'zg-tb-fontlink';
  link.rel = 'stylesheet';
  link.href = font.url;
  document.head.append(link);
}
function gradient(c) {
  return c.mode === 'solid' ? c.s : `linear-gradient(90deg, ${c.g1} 0%, ${c.g2} 50%, ${c.g3} 100%)`;
}
function glowFilter(c) {
  if (!c.glow || c.strength <= 0) return 'none';
  const base = c.mode === 'solid' ? c.s : c.g2;
  const p = c.strength;
  return [
    `drop-shadow(0 0 3px color-mix(in srgb, ${base} ${Math.min(100, Math.round(p * 1.3))}%, transparent))`,
    `drop-shadow(0 0 8px color-mix(in srgb, ${base} ${Math.round(p)}%, transparent))`,
    `drop-shadow(0 0 14px color-mix(in srgb, ${base} ${Math.round(p * 0.5)}%, transparent))`,
  ].join(' ');
}
function applyLook() {
  const s = settings();
  const c = s.color;
  const rules = [];
  // body text shadow: the 醉梦·玻璃 theme reads --zg-text-shadow
  const shade = Math.max(0, Math.min(100, Number(s.shadow) || 0));
  const shadow = shade ? `0 1px 3px rgba(0, 0, 0, ${(shade / 100).toFixed(2)})` : 'none';
  rules.push(`html:root { --zg-text-shadow: ${shadow}; }`);
  rules.push(`#zg-tb-sheet .zg-tb-preview p { text-shadow: var(--zg-text-shadow) !important; }`);
  // dialogue: the <q> the tavern wraps quotes in, plus the old regex spans
  rules.push(`#chat .mes_text q, #chat .mes_text :is(.dlg-glow, .custom-dlg-glow), #zg-tb-sheet .zg-tb-preview q {
    background: ${gradient(c)} !important;
    -webkit-background-clip: text !important; background-clip: text !important;
    color: transparent !important; -webkit-text-fill-color: transparent !important;
    filter: ${glowFilter(c)} !important; text-shadow: none !important;
  }`);
  rules.push(`#chat .mes_text q * { -webkit-text-fill-color: transparent !important; }`);
  // one font for the whole tavern (menus, panels, chat, input), icons and code
  // excepted; "html body" outranks 毛球点心铺's own global font rule
  const font = allFonts().find((f) => f.id === s.activeFont);
  if (font) {
    loadFontLink(font);
    if (needsCheck(font)) {
      checkFont(font).then(() => {
        if (settings().activeFont !== font.id) return;
        if (isBroken(font)) {
          // the link turned out dead: go back to no override
          settings().activeFont = null;
          save();
          toastr.info(`「${font.name}」的下载链接已经失效，显示不出来，已经换回原来的字体。`, '', { timeOut: 5000 });
          const body = sheet?.querySelector('.zg-tb-sheet-body');
          if (body && !sheet.hidden && sheet.querySelector('[data-tab="font"].is-on')) renderFontTab(body);
        }
        applyLook();
      });
    }
    const fam = `${familyList(realFamily(font))}, sans-serif`;
    // the :not(#zg-tb-none) only adds weight, so this beats 毛球点心铺's own global rule
    const notIcon = ':not(#zg-tb-none):not(i):not(svg):not(svg *):not([class*="fa-"]):not(.fa):not(.fas):not(.far):not(.fab):not(code):not(pre):not(pre *)';
    rules.push(`html body, html body *${notIcon}, html body #send_textarea::placeholder { font-family: ${fam} !important; }`);
  }
  // OS: *星号* (the tavern turns it into <em>) and/or （全角括号） (wrapped below)
  const os = s.os;
  const osTargets = [];
  if (os.star) osTargets.push('#chat .mes_text em:not(q *)', '#zg-tb-sheet .zg-tb-preview em');
  if (os.paren) osTargets.push('#chat .mes_text .zg-os', '#zg-tb-sheet .zg-tb-preview .zg-os');
  if (osTargets.length) {
    rules.push(`${osTargets.join(', ')} {
      color: ${os.color} !important; -webkit-text-fill-color: ${os.color} !important;
      font-style: ${os.italic ? 'italic' : 'normal'} !important;
      opacity: ${os.opacity / 100} !important;
      border: none !important; text-decoration: none !important;
    }`);
  }
  dynamicStyle.textContent = rules.join('\n');
  updateFontPreview();
}

// Full-width brackets aren't marked by the tavern, so their text gets a
// <span class="zg-os"> around it after each message renders. Quotes, code
// and anything already wrapped are left alone.
const OS_PAREN = /（[^（）\n]{1,200}）/g;
function wrapOs(container) {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.parentElement?.closest('q, code, pre, script, style, .zg-os') || !node.nodeValue.includes('（')
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const text = node.nodeValue;
    OS_PAREN.lastIndex = 0;
    if (!OS_PAREN.test(text)) continue;
    OS_PAREN.lastIndex = 0;
    const frag = document.createDocumentFragment();
    let last = 0;
    for (const m of text.matchAll(OS_PAREN)) {
      if (m.index > last) frag.append(text.slice(last, m.index));
      const span = document.createElement('span');
      span.className = 'zg-os';
      span.textContent = m[0];
      frag.append(span);
      last = m.index + m[0].length;
    }
    if (last < text.length) frag.append(text.slice(last));
    node.replaceWith(frag);
  }
}
let osTimer;
function wrapAllOs() {
  clearTimeout(osTimer);
  osTimer = setTimeout(() => {
    if (!settings().os.paren) return;
    document.querySelectorAll('#chat .mes_text').forEach(wrapOs);
  }, 150);
}

/* ───────── small UI pieces: long press, action menu, colour picker ───────── */

// Long press (or right click) runs handler; the tap that follows is swallowed.
// Moving the finger more than a few px (scrolling) cancels it.
function onLongPress(node, handler) {
  let timer;
  let startX = 0;
  let startY = 0;
  let fired = false;
  const cancel = () => clearTimeout(timer);
  node.addEventListener('pointerdown', (event) => {
    fired = false;
    startX = event.clientX;
    startY = event.clientY;
    timer = setTimeout(() => {
      fired = true;
      handler();
    }, 550);
  });
  node.addEventListener('pointermove', (event) => {
    if (Math.abs(event.clientX - startX) > 8 || Math.abs(event.clientY - startY) > 8) cancel();
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) node.addEventListener(type, cancel);
  node.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    cancel();
    fired = true;
    handler();
  });
  node.addEventListener(
    'click',
    (event) => {
      if (!fired) return;
      fired = false;
      event.stopImmediatePropagation();
      event.preventDefault();
    },
    true,
  );
}

// A small in-page menu over the settings panel: items are [label, onClick, danger?]
function actionMenu(title, items) {
  sheet.querySelector('.zg-tb-action')?.remove();
  const box = el('div', 'zg-tb-action');
  const card = el('div', 'zg-tb-action-card');
  card.append(el('div', 'zg-tb-action-title', title));
  for (const [label, onClick, danger] of items) {
    const b = el('button', danger ? 'is-danger' : '', label);
    b.type = 'button';
    b.addEventListener('click', () => {
      box.remove();
      onClick();
    });
    card.append(b);
  }
  const cancel = el('button', 'zg-tb-action-cancel', '取消');
  cancel.type = 'button';
  cancel.addEventListener('click', () => box.remove());
  card.append(cancel);
  box.append(card);
  box.addEventListener('click', (event) => {
    if (event.target === box) box.remove();
  });
  sheet.append(box);
}

async function askName(title, current) {
  const value = await ctx().Popup.show.input(title, '', current);
  return value == null ? null : String(value).trim();
}

function hsvToHex({ h, s, v }) {
  const sat = s / 100;
  const val = v / 100;
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return val - val * sat * Math.max(0, Math.min(k, 4 - k, 1));
  };
  const to = (x) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${to(f(5))}${to(f(3))}${to(f(1))}`;
}
function hexToHsv(hex) {
  let x = String(hex || '#ffffff').replace('#', '');
  if (x.length === 3) x = x.split('').map((c) => c + c).join('');
  const r = parseInt(x.slice(0, 2), 16) / 255;
  const g = parseInt(x.slice(2, 4), 16) / 255;
  const b = parseInt(x.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h: Math.round(h), s: Math.round(max ? (d / max) * 100 : 0), v: Math.round(max * 100) };
}

// 色相 / 饱和度 / 明度 sliders whose tracks show the colours they pick, a
// swatch, and a hex box. get() reads the colour being edited, set(hex) stores
// it; refresh() reloads after the edited colour changes (another slot).
function colorPicker(get, set) {
  const wrap = el('div', 'zg-tb-picker');
  let hsv = hexToHsv(get());
  const head = el('div', 'zg-tb-picker-head');
  const swatch = el('span', 'zg-tb-picker-swatch');
  const hex = el('input', 'zg-tb-input zg-tb-picker-hex');
  hex.maxLength = 7;
  hex.spellcheck = false;
  head.append(swatch, hex);
  const row = (label, max) => {
    const r = el('label', 'zg-tb-picker-row');
    const input = el('input');
    input.type = 'range';
    input.min = '0';
    input.max = String(max);
    input.step = '1';
    r.append(el('span', '', label), input);
    return { r, input };
  };
  const H = row('色相', 360);
  const S = row('饱和度', 100);
  const V = row('明度', 100);
  const paint = () => {
    const cur = hsvToHex(hsv);
    swatch.style.background = cur;
    if (document.activeElement !== hex) hex.value = cur.toUpperCase();
    H.input.value = String(hsv.h);
    S.input.value = String(hsv.s);
    V.input.value = String(hsv.v);
    H.input.style.setProperty('--track', 'linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)');
    S.input.style.setProperty('--track', `linear-gradient(90deg, ${hsvToHex({ h: hsv.h, s: 0, v: hsv.v })}, ${hsvToHex({ h: hsv.h, s: 100, v: hsv.v })})`);
    V.input.style.setProperty('--track', `linear-gradient(90deg, #000, ${hsvToHex({ h: hsv.h, s: hsv.s, v: 100 })})`);
  };
  const push = () => {
    set(hsvToHex(hsv));
    paint();
  };
  H.input.addEventListener('input', () => {
    hsv.h = Number(H.input.value);
    push();
  });
  S.input.addEventListener('input', () => {
    hsv.s = Number(S.input.value);
    push();
  });
  V.input.addEventListener('input', () => {
    hsv.v = Number(V.input.value);
    push();
  });
  hex.addEventListener('change', () => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex.value.trim());
    if (!m) return paint();
    hsv = hexToHsv(`#${m[1]}`);
    push();
  });
  wrap.append(head, H.r, S.r, V.r);
  wrap.refresh = () => {
    hsv = hexToHsv(get());
    paint();
  };
  paint();
  return wrap;
}

/* ───────── settings sheet ───────── */
function slider(label, min, max, step, value, unit, onInput) {
  const row = el('label', 'zg-tb-slider');
  const head = el('span', 'zg-tb-slider-head');
  const name = el('span', '', label);
  // unit is a suffix, or a function that formats the whole value
  const show = (v) => (typeof unit === 'function' ? unit(v) : `${v}${unit}`);
  const val = el('span', 'zg-tb-val', show(value));
  head.append(name, val);
  const input = el('input');
  input.type = 'range';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);
  input.addEventListener('input', () => {
    val.textContent = show(Number(input.value));
    onInput(Number(input.value));
  });
  row.append(head, input);
  return row;
}
// a slider whose middle is 0, with a small mark there
function centered(row) {
  row.classList.add('is-centered');
  return row;
}
function check(label, checked, onChange) {
  const row = el('label', 'zg-tb-check');
  const input = el('input');
  input.type = 'checkbox';
  input.checked = !!checked;
  input.addEventListener('change', () => onChange(input.checked));
  row.append(input, el('span', '', label));
  return row;
}
function textButton(label, onClick, extra = '') {
  const b = el('button', `zg-tb-textbtn ${extra}`, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

function renderBackgroundTab(body) {
  const s = settings();
  body.replaceChildren();
  body.append(
    slider('空间亮度', 0, 100, 1, s.bright, '%', (v) => {
      s.bright = v;
      applyFilters();
      save();
    }),
    centered(slider('背景模糊 / 锐化', -20, 20, 1, s.blur, clarityLabel, (v) => {
      s.blur = v;
      applyFilters();
      save();
    })),
    buildPreview(),
    check('用角色卡面做背景', s.stageOn, (on) => {
      s.stageOn = on;
      save();
      applyStage();
      renderBackgroundTab(body);
    }),
  );
  if (!s.stageOn) return;
  const key = stageKey();
  const tune = Object.assign({}, STAGE_DEFAULT, s.stages[key]);
  const put = (patch) => {
    s.stages[key] = Object.assign({}, tune, patch);
    Object.assign(tune, patch);
    save();
    applyStage();
  };
  const box = el('div', 'zg-tb-group');
  box.append(
    el('div', 'zg-tb-hint', `${currentChar() ? '当前角色' : '默认'} · ${key.endsWith(':land') ? '横屏' : '竖屏'}`),
    check('铺满全屏', tune.full, (on) => put({ full: on })),
    check('完整显示（两侧模糊填充）', tune.contain, (on) => put({ contain: on })),
    slider('缩放', 100, 300, 1, tune.zoom, '%', (v) => put({ zoom: v })),
    slider('左右位置', 0, 100, 1, tune.x, '%', (v) => put({ x: v })),
    slider('上下位置', 0, 100, 1, tune.y, '%', (v) => put({ y: v })),
    textButton('重置卡面范围', () => {
      delete s.stages[key];
      save();
      applyStage();
      renderBackgroundTab(body);
    }),
  );
  body.append(box);
}

// The preview looks like a bit of chat at the real size, with the same font,
// size, spacing, line height, margins and dialogue colours as the chat.
function updateFontPreview() {
  const box = sheet?.querySelector('.zg-tb-preview-text');
  if (!box) return;
  // copy what the chat text really ends up with (theme + tavern font scale + these settings)
  const chatText = document.querySelector('#chat .mes_text');
  if (chatText) {
    const cs = getComputedStyle(chatText);
    for (const prop of ['fontFamily', 'fontSize', 'letterSpacing', 'lineHeight', 'paddingLeft', 'paddingRight']) box.style[prop] = cs[prop];
    return;
  }
  // no message on screen yet: just show the chosen font
  const font = allFonts().find((f) => f.id === settings().activeFont);
  box.style.fontFamily = font ? `${familyList(realFamily(font))}, sans-serif` : '';
}

function renderFontTab(body) {
  const s = settings();
  body.replaceChildren();

  // preview: a bit of chat at the real size
  body.append(previewBlock('<p>　　窗外的雨停了，路灯把积水照成一小片碎金。她抬起头，<q>“这是一句预览台词，看看字好不好读。”</q>然后把杯子推了过去。</p>'));

  // font library: 毛球点心铺's fonts + your own, with search and tag filter
  const fonts = allFonts();
  const current = fonts.find((f) => f.id === s.activeFont);
  body.append(el('div', 'zg-tb-sec', `全文字体 · 当前：${current ? current.name : '不改字体'}`));
  if (!pawsFonts().length) {
    body.append(el('div', 'zg-tb-hint', '没读到毛球点心铺的字体库：确认它装着并且在「字体管理」里存过字体。'));
  }
  const search = el('input', 'zg-tb-input');

  const tags = el('div', 'zg-tb-tags');
  const tagNames = [...new Set(fonts.flatMap((f) => f.tags || []))];
  let activeTag = '';
  const list = el('div', 'zg-tb-fonts zg-tb-fonts-scroll');
  // a font's own CSS is fetched only when its row scrolls into view
  const seen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const font = entry.target.zgFont;
        loadFontLink(font);
        const row = entry.target;
        const nameEl = row.querySelector('.zg-tb-font-name');
        nameEl.style.fontFamily = `${familyList(realFamily(font))}, sans-serif`;
        checkFont(font).then(() => {
          nameEl.style.fontFamily = `${familyList(realFamily(font))}, sans-serif`;
          markBroken(row, font);
        });
        seen.unobserve(entry.target);
      }
    },
    { root: list, rootMargin: '120px' },
  );
  const markBroken = (row, font) => {
    const sub = row.querySelector('.zg-tb-font-sub');
    if (isBroken(font)) {
      row.classList.add('is-broken');
      if (sub) sub.textContent = '链接失效';
    } else if (isLatinOnly(font) && sub) {
      sub.textContent = '只有英文字母，中文会用别的字体';
    }
  };
  const chip = (font) => {
    const id = font ? font.id : null;
    const b = el('button', `zg-tb-font${(s.activeFont || null) === id ? ' is-on' : ''}`);
    b.type = 'button';
    const name = font ? font.name : '不改字体';
    const sub = font ? font.note || font.family : '用主题或毛球点心铺的字体';
    b.innerHTML = `<i class="zg-tb-tick"></i><span class="zg-tb-font-name">${esc(name)}</span><span class="zg-tb-font-sub">${esc(sub)}</span>${font?.pinned ? '<i class="fa-solid fa-thumbtack zg-tb-pin"></i>' : ''}`;
    if (font) {
      b.zgFont = font;
      seen.observe(b);
    }
    if (font) markBroken(b, font);
    b.addEventListener('click', () => {
      if (font && isBroken(font)) {
        toastr.info('这个字体的下载链接已经失效了，选了也显示不出来。可以在毛球点心铺里换一个链接，或者长按把它隐藏。', '', { timeOut: 5000 });
        return;
      }
      s.activeFont = id;
      save();
      applyLook();
      renderFontTab(body);
    });
    if (font) {
      if (font.pinned) b.classList.add('is-pinned');
      onLongPress(b, () => {
        const meta = fontMeta();
        const own = !id.startsWith('paws:');
        actionMenu(font.name, [
          [
            font.pinned ? '取消置顶' : '置顶',
            () => {
              meta.pinned = meta.pinned.filter((x) => x !== id);
              if (!font.pinned) meta.pinned.unshift(id);
              save();
              renderFontTab(body);
            },
          ],
          [
            '改名',
            async () => {
              const name = await askName('给这个字体改名', font.name);
              if (name === null) return;
              if (name) meta.names[id] = name;
              else delete meta.names[id];
              save();
              renderFontTab(body);
            },
          ],
          [
            own ? '删除' : '从列表里隐藏',
            async () => {
              const ok = await ctx().Popup.show.confirm(
                own ? '删除这个字体？' : '从这里隐藏这个字体？',
                own ? `「${font.name}」会被删掉。` : `「${font.name}」在毛球点心铺里还在，之后可以在列表最下面恢复。`,
              );
              if (!ok) return;
              if (own) s.fonts = s.fonts.filter((f) => f.id !== id);
              else meta.hidden.push(id);
              meta.pinned = meta.pinned.filter((x) => x !== id);
              if (s.activeFont === id) s.activeFont = null;
              save();
              applyLook();
              renderFontTab(body);
            },
            true,
          ],
        ]);
      });
    }
    return b;
  };
  const fill = () => {
    const q = search.value.trim().toLowerCase();
    const scroll = list.scrollTop;
    list.replaceChildren();
    if (!q && !activeTag) list.append(chip(null));
    const usable = fonts.filter((f) => !isBroken(f) || f.id === s.activeFont);
    search.placeholder = `搜索字体（共 ${usable.length} 个）`;
    for (const f of usable) {
      if (activeTag && !(f.tags || []).includes(activeTag)) continue;
      if (q && !`${f.name} ${f.family} ${f.note || ''}`.toLowerCase().includes(q)) continue;
      list.append(chip(f));
    }
    if (!list.children.length) list.append(el('div', 'zg-tb-hint', '没有找到'));
    list.scrollTop = scroll;
  };
  const tagButton = (tag, label) => {
    const t = el('button', `zg-tb-tag${activeTag === tag ? ' is-on' : ''}`, label);
    t.type = 'button';
    t.addEventListener('click', () => {
      activeTag = tag;
      tags.querySelectorAll('.zg-tb-tag').forEach((x) => x.classList.toggle('is-on', x === t));
      fill();
    });
    return t;
  };
  tags.append(tagButton('', '全部'), ...tagNames.map((t) => tagButton(t, t)));
  search.addEventListener('input', fill);
  fill();
  // check every font not checked yet, a few at a time, then drop the dead ones
  const unchecked = fonts.filter((f) => f.url && needsCheck(f));
  if (unchecked.length) {
    let next = 0;
    const worker = async () => {
      while (next < unchecked.length) await checkFont(unchecked[next++]);
    };
    Promise.all(Array.from({ length: 6 }, worker)).then(() => {
      if (list.isConnected && fonts.some(isBroken)) fill();
    });
  }
  body.append(search, tags, list, el('div', 'zg-tb-hint', '长按字体可以置顶、改名、删除'));
  const hiddenCount = fontMeta().hidden.length;
  if (hiddenCount) {
    body.append(
      textButton(`恢复隐藏的字体（${hiddenCount}）`, () => {
        fontMeta().hidden = [];
        save();
        renderFontTab(body);
      }),
    );
  }

  // add your own font
  body.append(el('div', 'zg-tb-sec', '添加自己的字体'));
  const form = el('div', 'zg-tb-form');
  const nameIn = el('input');
  nameIn.placeholder = '显示名称，例如：霞鹜文楷';
  const famIn = el('input');
  famIn.placeholder = '字体名 font-family，例如：LXGW WenKai';
  const urlIn = el('input');
  urlIn.placeholder = '字体 CSS 链接（选填，https 开头）';
  for (const i of [nameIn, famIn, urlIn]) i.className = 'zg-tb-input';
  form.append(
    nameIn,
    famIn,
    urlIn,
    textButton('添加字体', () => {
      const family = famIn.value.trim();
      if (!family) return toastr.info('先填字体名');
      const url = urlIn.value.trim();
      if (url && !/^https:\/\//.test(url)) return toastr.info('链接要以 https:// 开头');
      const font = { id: `font-${Date.now()}`, name: nameIn.value.trim() || family.split(',')[0], family, url };
      s.fonts.push(font);
      s.activeFont = font.id;
      save();
      applyLook();
      renderFontTab(body);
    }, 'is-primary'),
  );
  body.append(form);
}

// a small piece of chat at the real size, used by the 字体 / 对话 / OS tabs
function previewBlock(html) {
  const preview = el('div', 'zg-tb-preview');
  preview.innerHTML = `<div class="zg-tb-preview-name">${esc(ctx().name2 || '角色')}</div><div class="zg-tb-preview-text">${html}</div>`;
  setTimeout(updateFontPreview, 0);
  return preview;
}

let dialogueSlot = 'g1';
function renderDialogueTab(body) {
  const s = settings();
  const c = s.color;
  body.replaceChildren();
  body.append(previewBlock('<p>　　她把杯子推过去，<q>“这是一句对话，看看颜色好不好看。”</q>然后笑了。</p>'));
  body.append(el('div', 'zg-tb-sec', '对话颜色'));
  const seg = el('div', 'zg-tb-seg');
  for (const [mode, label] of [['gradient', '三色渐变'], ['solid', '纯色']]) {
    const btn = el('button', c.mode === mode ? 'is-on' : '', label);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      c.mode = mode;
      dialogueSlot = mode === 'solid' ? 's' : 'g1';
      save();
      applyLook();
      renderDialogueTab(body);
    });
    seg.append(btn);
  }

  // which colour the picker edits
  const slots = c.mode === 'solid' ? [['s', '颜色']] : [['g1', '起点'], ['g2', '中间'], ['g3', '终点']];
  if (!slots.some(([k]) => k === dialogueSlot)) dialogueSlot = slots[0][0];
  const slotRow = el('div', 'zg-tb-slots');
  const paintSlots = () =>
    slotRow.querySelectorAll('.zg-tb-slot').forEach((b) => (b.querySelector('.zg-tb-slot-sw').style.background = c[b.dataset.k]));
  const picker = colorPicker(
    () => c[dialogueSlot],
    (hex) => {
      c[dialogueSlot] = hex;
      paintSlots();
      applyLook();
      save();
    },
  );
  for (const [k, label] of slots) {
    const b = el('button', `zg-tb-slot${k === dialogueSlot ? ' is-on' : ''}`);
    b.type = 'button';
    b.dataset.k = k;
    b.innerHTML = `<span class="zg-tb-slot-sw"></span><span>${label}</span>`;
    b.addEventListener('click', () => {
      dialogueSlot = k;
      slotRow.querySelectorAll('.zg-tb-slot').forEach((x) => x.classList.toggle('is-on', x === b));
      picker.refresh();
    });
    slotRow.append(b);
  }
  paintSlots();
  body.append(
    seg,
    slotRow,
    picker,
    check('光晕', c.glow, (on) => {
      c.glow = on;
      save();
      applyLook();
    }),
    slider('光晕强度', 0, 100, 1, c.strength, '', (v) => {
      c.strength = v;
      applyLook();
      save();
    }),
    el('div', 'zg-tb-sec', '正文阴影'),
    slider('阴影浓淡', 0, 100, 1, s.shadow, '%', (v) => {
      s.shadow = v;
      applyLook();
      save();
    }),
    el('div', 'zg-tb-hint', '正文字下面那层深色影子：越往左越浅，0 是没有阴影'),
  );

  // saved colour schemes
  body.append(el('div', 'zg-tb-sec', '我的配色方案'));
  const saveRow = el('div', 'zg-tb-saverow');
  const nameIn = el('input', 'zg-tb-input');
  nameIn.placeholder = '给现在的配色起个名字';
  saveRow.append(
    nameIn,
    textButton('保存', () => {
      const name = nameIn.value.trim() || `方案${s.schemes.length + 1}`;
      s.schemes.unshift({ name, mode: c.mode, g1: c.g1, g2: c.g2, g3: c.g3, s: c.s, glow: c.glow, strength: c.strength });
      save();
      renderDialogueTab(body);
      toastr.success(`已保存「${name}」`, '', { timeOut: 1200 });
    }, 'is-primary'),
  );
  body.append(saveRow);
  const list = el('div', 'zg-tb-schemes');
  if (!s.schemes.length) list.append(el('div', 'zg-tb-hint', '还没有保存的方案'));
  s.schemes.forEach((scheme, i) => {
    const b = el('button', 'zg-tb-scheme');
    b.type = 'button';
    b.innerHTML = `<span class="zg-tb-scheme-bar"></span><span class="zg-tb-scheme-name">${esc(scheme.name)}</span><span class="zg-tb-font-sub">${scheme.mode === 'solid' ? '纯色' : '三色渐变'}</span>`;
    b.querySelector('.zg-tb-scheme-bar').style.background = gradient(scheme);
    b.addEventListener('click', () => {
      Object.assign(c, { mode: scheme.mode, g1: scheme.g1, g2: scheme.g2, g3: scheme.g3, s: scheme.s });
      if (scheme.glow !== undefined) Object.assign(c, { glow: scheme.glow, strength: scheme.strength });
      save();
      applyLook();
      renderDialogueTab(body);
      toastr.success(`已换成「${scheme.name}」`, '', { timeOut: 1200 });
    });
    onLongPress(b, () =>
      actionMenu(scheme.name, [
        [
          i === 0 ? '已经在最前面' : '置顶',
          () => {
            if (i === 0) return;
            s.schemes.splice(i, 1);
            s.schemes.unshift(scheme);
            save();
            renderDialogueTab(body);
          },
        ],
        [
          '改名',
          async () => {
            const name = await askName('给这个方案改名', scheme.name);
            if (!name) return;
            scheme.name = name;
            save();
            renderDialogueTab(body);
          },
        ],
        [
          '删除',
          async () => {
            const ok = await ctx().Popup.show.confirm('删除这个方案？', `「${scheme.name}」会被删掉。`);
            if (!ok) return;
            s.schemes.splice(s.schemes.indexOf(scheme), 1);
            save();
            renderDialogueTab(body);
          },
          true,
        ],
      ]),
    );
    list.append(b);
  });
  body.append(list, el('div', 'zg-tb-hint', '点一下套用 · 长按可以置顶、改名、删除'));
}

function renderOsTab(body) {
  const os = settings().os;
  body.replaceChildren();
  const preview = previewBlock(
    '<p>　　她把杯子推过去，<em>他今天怎么这么安静。</em>然后笑了，<span class="zg-os">（其实我早就想问了）</span>又低头喝了口茶。</p>',
  );
  body.append(preview, el('div', 'zg-tb-sec', '哪些算 OS'));
  const refresh = () => {
    save();
    applyLook();
    wrapAllOs();
  };
  body.append(
    check('*星号包起来的*（酒馆会显示成斜体）', os.star, (on) => {
      os.star = on;
      refresh();
    }),
    check('（全角括号里的）', os.paren, (on) => {
      os.paren = on;
      refresh();
    }),
    el('div', 'zg-tb-sec', 'OS 的颜色'),
    colorPicker(
      () => os.color,
      (hex) => {
        os.color = hex;
        applyLook();
        save();
      },
    ),
    check('斜体', os.italic, (on) => {
      os.italic = on;
      refresh();
    }),
    slider('浓淡', 30, 100, 1, os.opacity, '%', (v) => {
      os.opacity = v;
      applyLook();
      save();
    }),
  );
}

function buildSheet() {
  sheet = el('div');
  sheet.id = 'zg-tb-sheet';
  sheet.hidden = true;
  sheet.innerHTML = `
    <div class="zg-tb-sheet-head">
      <div class="zg-tb-tabs"><button type="button" data-tab="bg" class="is-on">背景</button><button type="button" data-tab="font">字体</button><button type="button" data-tab="dlg">对话</button><button type="button" data-tab="os">OS</button></div>
      <button type="button" class="zg-tb-close" title="关闭"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="zg-tb-sheet-body"></div>`;
  document.body.append(sheet);
  const body = sheet.querySelector('.zg-tb-sheet-body');
  const show = (tab) => {
    sheet.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('is-on', b.dataset.tab === tab));
    if (tab === 'bg') renderBackgroundTab(body);
    else if (tab === 'font') renderFontTab(body);
    else if (tab === 'dlg') renderDialogueTab(body);
    else renderOsTab(body);
  };
  sheet.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => show(b.dataset.tab)));
  sheet.querySelector('.zg-tb-close').addEventListener('click', () => (sheet.hidden = true));
  sheet.addEventListener('click', (event) => event.stopPropagation());
  document.addEventListener('click', (event) => {
    if (!sheet.hidden && !root.contains(event.target)) sheet.hidden = true;
  });
  sheet.show = show;
}
function toggleSheet() {
  if (sheet.hidden) {
    sheet.hidden = false;
    sheet.show(sheet.querySelector('[data-tab].is-on')?.dataset.tab || 'bg');
  } else {
    sheet.hidden = true;
  }
}

/* ───────── start ───────── */
let mounted = false;
let bound = false;
function mount() {
  if (mounted) return;
  mounted = true;
  document.body.classList.add('zg-tb-on');
  dynamicStyle = el('style');
  dynamicStyle.id = 'zg-tb-dynamic';
  document.head.append(dynamicStyle);
  buildBackgroundLayers();
  buildHeader();
  buildSheet();
  placeBar();
  applyFilters();
  applyStage();
  applyLook();
  syncHeader();

  if (bound) return; // listeners below survive an unmount/remount
  bound = true;
  const { eventSource, eventTypes } = ctx();
  for (const type of ['CHAT_CHANGED', 'CHARACTER_EDITED', 'CHARACTER_PAGE_LOADED', 'SETTINGS_UPDATED', 'GROUP_UPDATED']) {
    if (eventTypes[type]) eventSource.on(eventTypes[type], () => setTimeout(syncHeader, 120));
  }
  for (const type of ['CHAT_CHANGED', 'CHARACTER_MESSAGE_RENDERED', 'USER_MESSAGE_RENDERED', 'MESSAGE_UPDATED', 'MESSAGE_SWIPED', 'MESSAGE_EDITED', 'MORE_MESSAGES_LOADED']) {
    if (eventTypes[type]) eventSource.on(eventTypes[type], wrapAllOs);
  }
  wrapAllOs();
  const fav = document.getElementById('favorite_button');
  if (fav) new MutationObserver(syncHeader).observe(fav, { attributes: true, attributeFilter: ['class'] });
  watchAvatarChanges();
  const native = document.getElementById('top-settings-holder');
  if (native) new ResizeObserver(placeBar).observe(native);
  addEventListener('resize', () => {
    placeBar();
    applyStage();
  });
  for (const id of ['bg1', 'bg_custom']) {
    const node = document.getElementById(id);
    if (node) new MutationObserver(scheduleStatusColor).observe(node, { attributes: true, attributeFilter: ['style', 'class'] });
  }
}

function unmount() {
  if (!mounted) return;
  mounted = false;
  document.body.classList.remove('zg-tb-on');
  for (const node of [root, dimmer, stage, sheet, dynamicStyle]) node?.remove();
  const bg = document.getElementById('bg1') || document.getElementById('bg_custom');
  if (bg) bg.style.filter = '';
}

// the old rb top bar does the same job: never show two bars
function watchForRb() {
  let warned = false;
  const check = () => {
    if (document.getElementById('mufy_custom_topbar_root')) {
      unmount();
      if (!warned) {
        warned = true;
        toastr.info('rb顶栏还开着：先在酒馆助手里关掉它，醉梦顶栏就会出来', '', { timeOut: 6000 });
      }
    } else if (!mounted) {
      mount();
    }
  };
  check();
  new MutationObserver(check).observe(document.body, { childList: true });
}

jQuery(() => watchForRb());
