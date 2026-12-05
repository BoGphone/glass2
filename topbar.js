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
  color: { mode: 'gradient', g1: '#F8D748', g2: '#9EE684', g3: '#75FBFD', s: '#9EE684', glow: true, strength: 25, italic: false, bold: false, line: 'none', lineColor: null, hl: '#ffe066', hlOpacity: 0, hlKind: 'half', glowColor: null },
  // OS (inner monologue): which marks count, and how it looks
  os: { star: true, paren: false, color: '#c9d2e3', italic: true, opacity: 85, bold: false, glow: true, strength: 0, line: 'none', lineColor: null, hl: '#ffe066', hlOpacity: 0, hlKind: 'half', glowColor: null },
  // 正文: colour (null = the theme's white) and size in px (0 = the tavern's own font scale)
  // shade: the shadow under it — 'dark' (a dark shadow), 'light' (a pale glow), 'none'
  // auto: pick dark or white text from how bright the background is
  body: { color: null, opacity: 95, size: 0, shade: 'dark', auto: false },
  // UI 配色: the icons and words of the bars (tavern top icons, this bar,
  // the input bar, message buttons). color null = the theme's white.
  ui: { color: null },
  // 我的整套方案: saved sets of font + 正文 + 对话 + OS + 整体画面 / 局部模糊
  looks: [],
  // the settings in use the first time this version ran were saved as 默认方案1
  looksSeeded: false,
  // 局部模糊: blur only the background along the top and/or bottom edge
  edge: { pos: 'none', height: 18, strength: 12, soft: 70 },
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
  for (const key of ['color', 'os', 'body', 'edge', 'ui']) {
    if (!s[key] || typeof s[key] !== 'object') s[key] = {};
    for (const [k, v] of Object.entries(DEFAULTS[key])) if (s[key][k] === undefined) s[key][k] = v;
  }
  let moved = glowOff(s.color) | glowOff(s.os);
  for (const o of Array.isArray(s.schemes) ? s.schemes : []) moved |= glowOff(o);
  // per-card copies are gone: drop any that were saved
  for (const k of ['bodyChar', 'bgChar', 'colorChar', 'osChar']) {
    if (k in s) {
      delete s[k];
      moved = 1;
    }
  }
  if (moved) ctx().saveSettingsDebounced();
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
let edgeBlur;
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
const charKey = () => currentChar()?.avatar || null;
// The 正文 / 背景 / 对话 / OS settings in use. (Per-card copies were tried
// and dropped: one shared set is simpler.)
function bodyLook() {
  const s = settings();
  return { color: s.body.color, opacity: s.body.opacity, shade: s.body.shade, shadow: s.shadow, auto: s.body.auto };
}
function setLook(key, value) {
  const s = settings();
  if (key === 'shadow') s.shadow = value;
  else s.body[key] = value;
}
const bgLook = () => settings();
const dlgLook = () => settings().color;
const osLook = () => settings().os;
// 自动: whether the background behind the chat is light (null = not known yet)
let bgLight = null;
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
  // sits between the pictures and the dimmer, so it blurs only the background
  edgeBlur = el('div');
  edgeBlur.id = 'zg-tb-edgeblur';
  edgeBlur.innerHTML = '<div class="zg-eb-top"></div><div class="zg-eb-bottom"></div>';
  const form = document.getElementById('form_sheld');
  if (form?.parentNode) {
    form.parentNode.insertBefore(stage, form);
    form.parentNode.insertBefore(edgeBlur, form);
    form.parentNode.insertBefore(dimmer, form);
  } else {
    document.body.prepend(dimmer);
    document.body.prepend(edgeBlur);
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
// A small radius and a gentle curve keep it from looking hard: low values
// only lift fine detail, and the strongest is about half the old push.
const SHARPEN_RADIUS = 1.1; // px on screen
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
  const a = 1.3 * Math.pow(Math.min(20, Math.abs(amount)) / 20, 1.3); // gentle at first, up to 1.3× the difference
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
  const look = bgLook();
  dimmer.style.opacity = String((1 - look.bright / 100).toFixed(2));
  const blur = clarityFilter(look.blur);
  stage.style.filter = blur;
  const bg = document.getElementById('bg1') || document.getElementById('bg_custom');
  if (bg) bg.style.filter = blur;
  paintEdgeBlur(edgeBlur, 1);
  scheduleStatusColor();
  updatePreview();
}

// 局部模糊: two strips with a backdrop blur, faded out toward the middle.
// scale shrinks the blur for the small preview frame.
function paintEdgeBlur(host, scale) {
  if (!host) return;
  const e = bgLook().edge;
  const on = { top: e.pos === 'top' || e.pos === 'both', bottom: e.pos === 'bottom' || e.pos === 'both' };
  for (const side of ['top', 'bottom']) {
    const strip = host.querySelector(`.zg-eb-${side}`);
    if (!strip) continue;
    strip.hidden = !on[side];
    if (!on[side]) continue;
    const blur = `blur(${(e.strength * scale).toFixed(2)}px)`;
    strip.style.height = `${e.height}%`;
    strip.style.webkitBackdropFilter = blur;
    strip.style.backdropFilter = blur;
    // solid near the edge, fading to nothing toward the middle
    const solid = 100 - e.soft;
    const mask = `linear-gradient(${side === 'top' ? 'to bottom' : 'to top'}, #000 ${solid}%, transparent 100%)`;
    strip.style.webkitMaskImage = mask;
    strip.style.maskImage = mask;
  }
}

/* A small frame in the 背景 tab, shaped like this screen, that mirrors what
   the background currently looks like: the tavern's own background, the card
   on top of it (position, zoom, 完整显示), brightness and blur. */
let previewFrame = null;
function buildPreview() {
  const frame = el('div', 'zg-tb-frame');
  frame.style.aspectRatio = `${innerWidth} / ${innerHeight}`;
  frame.innerHTML = '<div class="zg-tb-frame-native"></div><div class="zg-tb-frame-pic"></div><div class="zg-eb-top"></div><div class="zg-eb-bottom"></div><div class="zg-tb-frame-dim"></div><i class="zg-tb-rline zg-tb-rline-top"></i><i class="zg-tb-rline zg-tb-rline-bottom"></i>';
  previewFrame = frame;
  setTimeout(updatePreview, 0);
  const wrap = el('div', 'zg-tb-frame-wrap');
  wrap.append(frame, el('div', 'zg-tb-hint', '预览 · 按你现在的屏幕比例'));
  return wrap;
}
// 我的整套方案: the font, 正文, 对话, OS and 整体画面 / 局部模糊 saved together
// under a name, put back in one tap. (Card background positions stay per card.)
function snapshotLook(name) {
  const s = settings();
  return {
    name,
    font: s.activeFont,
    // name and family too: on another tavern the same font may have a different id
    fontName: allFonts().find((f) => f.id === s.activeFont)?.name || null,
    fontFamily: allFonts().find((f) => f.id === s.activeFont)?.family || null,
    body: { ...s.body },
    shadow: s.shadow,
    color: structuredClone(s.color),
    os: structuredClone(s.os),
    bright: s.bright,
    blur: s.blur,
    edge: { ...s.edge },
    ui: { ...s.ui },
  };
}
function findLookFont(look) {
  const fonts = allFonts();
  const fam = (v) => String(v || '').split(',')[0].replace(/["']/g, '').trim().toLowerCase();
  return (
    fonts.find((f) => f.id === look.font) ||
    (look.fontName && fonts.find((f) => f.id === `paws:${look.fontName}` || f.name === look.fontName)) ||
    (look.fontFamily && fonts.find((f) => fam(f.family) === fam(look.fontFamily))) ||
    null
  );
}
function applySavedLook(look) {
  const s = settings();
  // copy into the live objects: the panels hold references to them
  // the font by id, else by name or family; if this tavern doesn't have it, keep the current one
  const font = findLookFont(look);
  if (look.font === null) s.activeFont = null;
  else if (font) s.activeFont = font.id;
  Object.assign(s.body, look.body);
  s.shadow = look.shadow;
  Object.assign(s.color, look.color);
  Object.assign(s.os, look.os);
  s.bright = look.bright;
  s.blur = look.blur;
  Object.assign(s.edge, look.edge);
  // older 方案 have no UI 配色: those leave the current one as it is
  if (look.ui) Object.assign(s.ui, look.ui);
  save();
  applyFilters();
  applyLook();
  wrapAllOs();
}
function looksBox(redo) {
  const s = settings();
  const box = el('div', 'zg-tb-group');
  const saveRow = el('div', 'zg-tb-saverow');
  const nameIn = el('input', 'zg-tb-input');
  nameIn.placeholder = '给现在这一套起个名字';
  saveRow.append(
    nameIn,
    textButton('保存', () => {
      const name = nameIn.value.trim() || `方案${s.looks.length + 1}`;
      s.looks.unshift(snapshotLook(name));
      save();
      redo();
      toastr.success(`已保存「${name}」`, '', { timeOut: 1200 });
    }, 'is-primary'),
  );
  box.append(el('div', 'zg-tb-hint', '把字体、正文、对话、OS 和整体画面、局部模糊一起存下来，点一下全部换回去'), saveRow);
  const list = el('div', 'zg-tb-schemes');
  if (!s.looks.length) list.append(el('div', 'zg-tb-hint', '还没有保存的方案'));
  s.looks.forEach((look, i) => {
    const b = el('button', 'zg-tb-scheme');
    b.type = 'button';
    const font = findLookFont(look);
    b.innerHTML = `<span class="zg-tb-scheme-bar"></span><span class="zg-tb-scheme-name">${esc(look.name)}</span><span class="zg-tb-font-sub">${esc(font ? font.name : '不改字体')}</span>`;
    b.querySelector('.zg-tb-scheme-bar').style.background = gradient(look.color);
    b.addEventListener('click', () => {
      applySavedLook(look);
      redo();
      toastr.success(`已换成「${look.name}」`, '', { timeOut: 1200 });
    });
    onLongPress(b, () =>
      actionMenu(look.name, [
        [
          '用现在的设置覆盖',
          async () => {
            const ok = await ctx().Popup.show.confirm('覆盖这个方案？', `「${look.name}」会换成现在的字体、颜色和画面设置。`);
            if (!ok) return;
            s.looks[s.looks.indexOf(look)] = snapshotLook(look.name);
            save();
            redo();
          },
        ],
        [
          i === 0 ? '已经在最前面' : '置顶',
          () => {
            if (i === 0) return;
            s.looks.splice(s.looks.indexOf(look), 1);
            s.looks.unshift(look);
            save();
            redo();
          },
        ],
        ['复制分享码', () => shareLook(look)],
        [
          '改名',
          async () => {
            const name = await askName('给这个方案改名', look.name);
            if (!name) return;
            look.name = name;
            save();
            redo();
          },
        ],
        [
          '删除',
          async () => {
            const ok = await ctx().Popup.show.confirm('删除这个方案？', `「${look.name}」会被删掉。`);
            if (!ok) return;
            s.looks.splice(s.looks.indexOf(look), 1);
            save();
            redo();
          },
          true,
        ],
      ]),
    );
    list.append(b);
  });
  box.append(list, el('div', 'zg-tb-hint', '点一下套用 · 长按可以覆盖、置顶、改名、删除'));
  return box;
}
function renderLooksTab(body) {
  body.replaceChildren();
  const redo = () => renderLooksTab(body);
  const s = settings();
  body.append(previewBlock(UI_PREVIEW + PREVIEW_TEXT_OS));
  const u = s.ui;
  const uiSum = isHex(u.color) ? u.color.toUpperCase() : '默认';
  body.append(
    fold('UI 配色', uiSum, uiBox(redo), 'looks'),
    fold('我的方案', `${s.looks.length} 套`, looksBox(redo), 'looks'),
    fold('分享码', '', shareBox(redo), 'looks'),
  );
}

// a strip of the bars' icons on top of the 方案 preview, painted by UI 配色
const UI_PREVIEW = `<div class="zg-tb-uiprev">
  <span class="zg-tb-uiprev-row"><i class="fa-solid fa-sliders"></i><i class="fa-solid fa-plug"></i><i class="fa-solid fa-font is-open"></i><i class="fa-solid fa-book-atlas"></i><i class="fa-solid fa-user-gear"></i><i class="fa-solid fa-image"></i><i class="fa-solid fa-cubes"></i><i class="fa-solid fa-face-smile"></i></span>
  <span class="zg-tb-uiprev-row"><span>角色名</span><b><i class="fa-solid fa-plus"></i></b><i class="fa-solid fa-bars"></i><i class="fa-solid fa-paper-plane"></i></span>
</div>`;
const UI_SWATCHES = [['#ffffff', '纯白'], ['#f3ead8', '米白'], ['#c9b8f0', '淡紫'], ['#8a6d5a', '可可'], ['#4a3426', '深棕'], ['#1c1c1c', '墨黑']];
function uiBox(redo) {
  const u = settings().ui;
  const box = el('div', 'zg-tb-group');
  const done = (hex) => {
    u.color = hex;
    applyLook();
    save();
  };
  const swatches = el('div', 'zg-tb-swatchrow');
  const paintSwatches = () => swatches.querySelectorAll('button').forEach((x) => x.classList.toggle('is-on', (u.color || '').toLowerCase() === x.dataset.hex));
  for (const [hex, name] of UI_SWATCHES) {
    const sw = el('button', 'zg-tb-sw');
    sw.type = 'button';
    sw.title = name;
    sw.dataset.hex = hex;
    sw.style.background = hex;
    sw.addEventListener('click', () => {
      done(hex);
      redo();
    });
    swatches.append(sw);
  }
  paintSwatches();
  const picker = colorPicker(
    () => u.color || '#ffffff',
    (hex) => {
      done(hex);
      paintSwatches();
      const sum = box.closest('.zg-tb-fold')?.querySelector('.zg-tb-fold-sum');
      if (sum) sum.textContent = hex.toUpperCase();
    },
  );
  box.append(
    el('div', 'zg-tb-hint', '酒馆顶上的图标、醉梦顶栏和这个设置面板、输入栏按钮、名字和时间、思考过程、消息下面的小按钮，统一换成一个颜色'),
    swatches,
    picker,
    textButton('默认配色', () => {
      Object.assign(u, structuredClone(DEFAULTS.ui));
      applyLook();
      save();
      redo();
    }),
  );
  return box;
}

/* ── 分享码: a 方案 as one line of text. Only colours, sizes and names go in;
   a code from someone else is checked field by field before it is kept. ── */
const LOOK_ENUMS = {
  mode: ['gradient', 'solid'],
  line: ['none', 'solid', 'wavy', 'dashed', 'dotted', 'double'],
  hlKind: ['half', 'full'],
  shade: ['dark', 'light', 'none'],
  pos: ['none', 'top', 'bottom', 'both'],
};
function cleanPart(raw, def) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const [k, d] of Object.entries(def)) {
    const v = src[k];
    if (LOOK_ENUMS[k]) out[k] = LOOK_ENUMS[k].includes(v) ? v : d;
    // every number in these parts is a 0–100 slider (正文字号 is kept under 40 below)
    else if (typeof d === 'number') out[k] = Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.max(0, Math.min(100, Number(v))) : d;
    else if (typeof d === 'boolean') out[k] = typeof v === 'boolean' ? v : d;
    else out[k] = isHex(v) ? v : v === null ? null : d; // the rest are colours
  }
  return out;
}
function cleanLook(raw) {
  if (!raw || typeof raw !== 'object' || !raw.color) throw new Error('里面没有方案');
  const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : null);
  const num = (v, lo, hi, d) => (Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Number(v))) : d);
  const look = {
    name: (str(raw.name, 40) || '').trim() || '分享的方案',
    font: str(raw.font, 200),
    fontName: str(raw.fontName, 200),
    fontFamily: str(raw.fontFamily, 300),
    body: cleanPart(raw.body, DEFAULTS.body),
    shadow: num(raw.shadow, 0, 100, DEFAULTS.shadow),
    color: cleanPart(raw.color, DEFAULTS.color),
    os: cleanPart(raw.os, DEFAULTS.os),
    bright: num(raw.bright, 0, 200, 100),
    blur: num(raw.blur, 0, 60, 0),
    edge: cleanPart(raw.edge, DEFAULTS.edge),
  };
  if (raw.ui) look.ui = cleanPart(raw.ui, DEFAULTS.ui);
  if (look.body.size > 40) look.body.size = 40;
  return look;
}
const b64url = (bytes) => {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function lookCode(look) {
  const bytes = new TextEncoder().encode(JSON.stringify(look));
  // shorter when the browser can squeeze it; ZMJ1 is the plain kind
  if (typeof CompressionStream === 'function') {
    try {
      return `ZMJ1Z:${b64url(await pipe(bytes, new CompressionStream('deflate-raw')))}`;
    } catch {
      /* fall through */
    }
  }
  return `ZMJ1:${b64url(bytes)}`;
}
async function readCode(text) {
  const m = String(text || '').match(/ZMJ1(Z?):([A-Za-z0-9_-]+)/);
  if (!m) throw new Error('没找到分享码（应该是 ZMJ1 开头的一串）');
  let bytes;
  try {
    bytes = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  } catch {
    throw new Error('分享码不完整，可能复制少了一截');
  }
  if (m[1]) {
    if (typeof DecompressionStream !== 'function') throw new Error('这个浏览器太旧，打不开这种分享码');
    try {
      bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    } catch {
      throw new Error('分享码不完整，可能复制少了一截');
    }
  }
  let raw;
  try {
    raw = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error('分享码不完整，可能复制少了一截');
  }
  return cleanLook(raw);
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* not allowed here (plain http on a phone): try the old way */
  }
  try {
    const ta = el('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
async function shareLook(look) {
  const code = await lookCode(look);
  if (await copyText(code)) {
    toastr.success(`「${look.name}」的分享码已复制，发给朋友就行`, '', { timeOut: 2000 });
    return;
  }
  await ctx().Popup.show.input('分享码', '没能自动复制：点进框里全选，再复制', code);
}
function shareBox(redo) {
  const s = settings();
  const box = el('div', 'zg-tb-group');
  box.append(
    el('div', 'zg-tb-hint', '把一套方案变成一串字，发给朋友，她粘贴进来就有同样的颜色和画面。字体本身发不过去：她那边有同名字体才会换上，没有就用她自己现在的'),
    textButton('复制现在这一套的分享码', () => shareLook(snapshotLook('朋友分享的方案'))),
    el('div', 'zg-tb-hint', '想分享存好的方案：在「我的方案」里长按它 → 复制分享码'),
  );
  const row = el('div', 'zg-tb-saverow');
  const input = el('input', 'zg-tb-input');
  input.placeholder = '粘贴朋友发的分享码';
  input.spellcheck = false;
  input.autocapitalize = 'off';
  input.setAttribute('autocomplete', 'off');
  row.append(
    input,
    textButton('导入', async () => {
      let look;
      try {
        look = await readCode(input.value);
      } catch (e) {
        toastr.warning(e.message, '这串分享码读不出来', { timeOut: 4000 });
        return;
      }
      let name = look.name;
      while (s.looks.some((l) => l.name === name)) name += '·导入';
      look.name = name;
      s.looks.unshift(look);
      save();
      foldOpen.looks = '我的方案';
      redo();
      toastr.success(`已导入「${name}」，在「我的方案」里点一下就能换上`, '', { timeOut: 2500 });
    }, 'is-primary'),
  );
  box.append(row);
  return box;
}
// presets that come with a release (empty here; the public pack fills it in)
const BUILT_IN_LOOKS = [
  {
    "name": "啵叽·仿阅读方案",
    "font": "bj-309",
    "body": {
      "color": "#1c1c1c",
      "opacity": 100,
      "size": 14.5,
      "shade": "dark",
      "auto": false
    },
    "shadow": 0,
    "color": {
      "mode": "solid",
      "g1": "#ffa8cb",
      "g2": "#ffffff",
      "g3": "#b0f4ff",
      "s": "#000000",
      "glow": true,
      "strength": 0,
      "italic": false,
      "bold": false,
      "line": "none",
      "lineColor": null,
      "hl": "#ffffff",
      "hlOpacity": 0,
      "hlKind": "full",
      "glowColor": "#000000"
    },
    "os": {
      "star": true,
      "paren": false,
      "color": "#000000",
      "italic": true,
      "opacity": 53,
      "bold": false,
      "glow": true,
      "strength": 0,
      "line": "none",
      "lineColor": null,
      "hl": "#ffe066",
      "hlOpacity": 0,
      "hlKind": "half",
      "glowColor": null
    },
    "bright": 82,
    "blur": 0,
    "edge": {
      "pos": "bottom",
      "height": 42,
      "strength": 9,
      "soft": 14
    },
    "fontName": "京華老宋体",
    "fontFamily": "KingHwaOldSong"
  },
  {
    "name": "啵叽·默认方案",
    "font": "bj-546",
    "body": {
      "color": "#ffffff",
      "opacity": 100,
      "size": 14.5,
      "shade": "dark",
      "auto": false
    },
    "shadow": 40,
    "color": {
      "mode": "gradient",
      "g1": "#ffa8cb",
      "g2": "#ffffff",
      "g3": "#b0f4ff",
      "s": "#e6aeae",
      "glow": true,
      "strength": 30,
      "italic": false,
      "bold": true,
      "line": "none",
      "lineColor": null,
      "hl": "#ffffff",
      "hlOpacity": 0,
      "hlKind": "full",
      "glowColor": null
    },
    "os": {
      "star": true,
      "paren": false,
      "color": "#ffedb5",
      "italic": true,
      "opacity": 100,
      "bold": false,
      "glow": true,
      "strength": 0,
      "line": "none",
      "lineColor": null,
      "hl": "#ffe066",
      "hlOpacity": 0,
      "hlKind": "half",
      "glowColor": null
    },
    "bright": 40,
    "blur": -10,
    "edge": {
      "pos": "bottom",
      "height": 42,
      "strength": 9,
      "soft": 14
    },
    "fontName": "昭源宋體",
    "fontFamily": "Chiron Sung HK VF"
  }
];
// the first time this version runs, what's set now becomes 默认方案1; then
// any built-in presets not added before join the end of the list (each once,
// so a deleted one stays deleted). Fonts and colour schemes are not touched.
function seedLooks() {
  const s = settings();
  let changed = false;
  if (!s.looksSeeded) {
    if (!s.looks.length) s.looks.push(snapshotLook('默认方案1'));
    s.looksSeeded = true;
    changed = true;
  }
  if (!Array.isArray(s.looksAdded)) s.looksAdded = [];
  for (const look of BUILT_IN_LOOKS) {
    if (s.looksAdded.includes(look.name)) continue;
    s.looksAdded.push(look.name);
    if (!s.looks.some((l) => l.name === look.name)) s.looks.push(structuredClone(look));
    changed = true;
  }
  if (changed) save();
}

// While 局部模糊's 范围 is being dragged: dashed lines in the preview frame
// where the blur stops, gone a moment after letting go.
let rangeTimer;
function flashRange() {
  const frame = previewFrame;
  if (!frame?.isConnected) return;
  const e = bgLook().edge;
  const top = frame.querySelector('.zg-tb-rline-top');
  const bottom = frame.querySelector('.zg-tb-rline-bottom');
  top.style.top = `${e.height}%`;
  bottom.style.top = `${100 - e.height}%`;
  top.hidden = !(e.pos === 'top' || e.pos === 'both');
  bottom.hidden = !(e.pos === 'bottom' || e.pos === 'both');
  frame.classList.add('show-range');
  clearTimeout(rangeTimer);
  rangeTimer = setTimeout(() => frame.classList.remove('show-range'), 1200);
}
function updatePreview() {
  paintFrame(previewFrame);
  paintWindow();
}
// Draws the background (tavern picture, card, edge blur, brightness) into a
// frame. The 背景 tab's small frame is scaled down; the text previews use a
// full-screen one shifted so it lines up with the real background behind.
function paintFrame(frame) {
  if (!frame?.isConnected) return;
  const s = settings();
  const W = frame.clientWidth;
  const H = frame.clientHeight;
  if (!W || !H) return;
  const scale = W / innerWidth;
  const native = frame.querySelector('.zg-tb-frame-native');
  const pic = frame.querySelector('.zg-tb-frame-pic');
  const look = bgLook();
  frame.querySelector('.zg-tb-frame-dim').style.opacity = String((1 - look.bright / 100).toFixed(2));
  const blur = clarityFilter(look.blur, scale);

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
  paintEdgeBlur(frame, scale);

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
  const bright = bgLook().bright / 100;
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
      // the whole picture, for 正文「自动」: light or dark behind the text?
      g.clearRect(0, 0, 16, 2);
      g.drawImage(img, 0, 0, 16, 2);
      const all = g.getImageData(0, 0, 16, 2).data;
      let lum = 0;
      for (let i = 0; i < all.length; i += 4) lum += 0.2126 * all[i] + 0.7152 * all[i + 1] + 0.0722 * all[i + 2];
      const light = (lum / (all.length / 4) / 255) * bright > 0.55;
      if (light !== bgLight) {
        bgLight = light;
        if (bodyLook().auto) {
          applyLook();
          const body = sheet?.querySelector('.zg-tb-sheet-body');
          if (body && !sheet.hidden && sheet.querySelector('[data-tab="body"].is-on')) renderBodyTab(body);
        }
      }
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
// 光晕 has no on/off any more: strength 0 is off. Old settings that had it
// switched off are turned into strength 0 the first time they're read.
function glowOff(o) {
  if (!o || o.glow !== false) return false;
  o.glow = true;
  o.strength = 0;
  return true;
}
// 光晕: one soft glow ([x, y, blur, opacity %] per layer). Other kinds
// (霓虹, 描边) were tried and dropped.
function glowLayers(p) {
  const pct = (v) => Math.max(0, Math.min(100, Math.round(v)));
  return [[0, 0, 3, pct(p * 1.3)], [0, 0, 8, pct(p)], [0, 0, 14, pct(p * 0.5)]];
}
const mix = (color, pct) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;
// the colour of a dialogue / OS style's glow: its own, or the text's
const dlgGlowColor = (c) => c.glowColor || (c.mode === 'solid' ? c.s : c.g2);
function glowFilter(c, color = dlgGlowColor(c)) {
  if (!(Number(c.strength) > 0)) return 'none';
  return glowLayers(c.strength)
    .map(([x, y, b, a]) => `drop-shadow(${x}px ${y}px ${b}px ${mix(color, a)})`)
    .join(' ');
}
function glowShadow(t, color) {
  if (!(Number(t.strength) > 0)) return 'none';
  return glowLayers(t.strength)
    .map(([x, y, b, a]) => `${x}px ${y}px ${b}px ${mix(color, a)}`)
    .join(', ');
}
// underline kinds offered for 对话 / OS
const LINES = [['none', '无'], ['solid', '直线'], ['wavy', '波浪'], ['dashed', '虚线'], ['dotted', '点点'], ['double', '双线']];
function lineCss(line, color) {
  if (!line || line === 'none' || !LINES.some(([k]) => k === line)) return 'text-decoration: none !important;';
  return `text-decoration: underline ${line} ${color} !important; -webkit-text-decoration: underline ${line} ${color} !important;
    text-decoration-thickness: ${line === 'double' ? '1px' : '1.5px'} !important; text-underline-offset: 0.25em !important;
    text-decoration-skip-ink: none !important;`;
}
// 高光: a marker-pen band behind the text — the lower half, or the whole line
function hlCss(t) {
  const op = Number(t.hlOpacity) || 0;
  if (op <= 0) return 'box-shadow: none !important;';
  const band = t.hlKind === 'full' ? '1.4em' : '0.45em';
  return `box-shadow: inset 0 -${band} 0 color-mix(in srgb, ${t.hl || '#ffe066'} ${op}%, transparent) !important;
    -webkit-box-decoration-break: clone; box-decoration-break: clone;${t.hlKind === 'full' ? ' border-radius: 3px; padding: 0 2px;' : ''}`;
}
function applyLook() {
  const s = settings();
  const c = dlgLook();
  const rules = [];
  // 正文 colour and shadow: this card's own or the shared ones, or picked
  // from the background in 自动. The 醉梦·玻璃 theme reads --zg-text / --zg-text-shadow.
  const look = bodyLook();
  let textColor = look.color;
  let kind = look.shade || 'dark';
  if (look.auto) {
    textColor = bgLight ? '#1c1c1c' : '#ffffff';
    kind = bgLight ? 'light' : 'dark';
  }
  const shade = Math.max(0, Math.min(100, Number(look.shadow) || 0)) / 100;
  let shadow = 'none';
  if (shade && kind === 'dark') shadow = `0 1px 3px rgba(0, 0, 0, ${shade.toFixed(2)})`;
  if (shade && kind === 'light') shadow = `0 0 2px rgba(255, 255, 255, ${shade.toFixed(2)}), 0 0 7px rgba(255, 255, 255, ${(shade * 0.7).toFixed(2)})`;
  rules.push(`html:root { --zg-text-shadow: ${shadow}; }`);
  rules.push(`#zg-tb-sheet .zg-tb-preview p { text-shadow: var(--zg-text-shadow) !important; }`);
  // dialogue: the <q> the tavern wraps quotes in, plus the old regex spans
  rules.push(`#chat .mes_text q, #chat .mes_text :is(.dlg-glow, .custom-dlg-glow), #zg-tb-sheet .zg-tb-preview q {
    background: ${gradient(c)} !important;
    -webkit-background-clip: text !important; background-clip: text !important;
    color: transparent !important; -webkit-text-fill-color: transparent !important;
    filter: ${glowFilter(c)} !important; text-shadow: none !important;
    ${c.italic ? 'font-style: italic !important;' : ''}${c.bold ? 'font-weight: 700 !important;' : ''}
    ${lineCss(c.line, c.lineColor || (c.mode === 'solid' ? c.s : c.g2))}
    ${hlCss(c)}
  }`);
  // once a quote has its inner <span class="zg-q">, the colours and glow move there
  rules.push(`#chat .mes_text q:has(> .zg-q), #zg-tb-sheet .zg-tb-preview q:has(> .zg-q) { background: none !important; filter: none !important; }
  #chat .mes_text q > .zg-q, #zg-tb-sheet .zg-tb-preview q > .zg-q {
    background: ${gradient(c)} !important;
    -webkit-background-clip: text !important; background-clip: text !important;
    color: transparent !important; -webkit-text-fill-color: transparent !important;
    filter: ${glowFilter(c)} !important; text-shadow: none !important;
  }`);
  // 正文: colour and size, for the chat text and the previews in this panel
  const b = s.body;
  const bodySel = '#chat .mes_text, #zg-tb-sheet .zg-tb-preview-text';
  if (textColor) rules.push(`html:root { --zg-text: color-mix(in srgb, ${textColor} ${look.opacity}%, transparent); } #zg-tb-sheet .zg-tb-preview-text { color: var(--zg-text) !important; }`);
  if (b.size > 0) rules.push(`${bodySel} { font-size: ${b.size}px !important; }`);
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
  const os = osLook();
  const osTargets = [];
  if (os.star) osTargets.push('html body #chat .mes .mes_text em:not(q *):not(#zg-none)', '#zg-tb-sheet .zg-tb-preview em');
  if (os.paren) osTargets.push('html body #chat .mes .mes_text .zg-os:not(#zg-none)', '#zg-tb-sheet .zg-tb-preview .zg-os');
  if (osTargets.length) {
    rules.push(`${osTargets.join(', ')} {
      color: ${os.color} !important; -webkit-text-fill-color: ${os.color} !important;
      font-style: ${os.italic ? 'italic' : 'normal'} !important;
      ${os.bold ? 'font-weight: 700 !important;' : ''}
      opacity: ${os.opacity / 100} !important;
      filter: none !important; text-shadow: ${glowShadow(os, os.glowColor || os.color)} !important;
      border: none !important; ${lineCss(os.line, os.lineColor || os.color)}
      ${hlCss(os)}
    }`);
  }
  rules.push(uiCss());
  dynamicStyle.textContent = rules.join('\n');
  updateFontPreview();
}

// UI 配色 → CSS. Nothing when it's off (color null and not 自动), so the
// theme's own white stays exactly as it was.
const UI_ICONS = [
  '#top-settings-holder .drawer-icon',
  '#send_form .interactable',
  '#send_form #options_button',
  '#send_form #extensionsMenuButton',
  '#send_but',
  '#mes_continue',
  '#mes_impersonate',
  '#chat .mes_buttons .mes_button',
  '#chat .mes_buttons .extraMesButtonsHint',
  '#chat .swipe_left',
  '#chat .swipe_right',
  '#chat .swipes-counter',
  '#zg-tb-sheet .zg-tb-uiprev-row > i',
  // the words around each message: names, time / floor / tokens, the thinking block
  '#chat .mes .ch_name .name_text',
  '#chat .mes .timestamp',
  '#chat .mes .mesIDDisplay',
  '#chat .mes .mes_timer',
  '#chat .mes .tokenCounterDisplay',
  '#chat .mes_reasoning_header',
  '#chat .mes_reasoning_header *',
  '#chat .mes_reasoning_header_title::before',
  '#chat .mes_reasoning',
  '#chat .mes_reasoning *',
];
const isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
function hexLum(hex) {
  const x = hex.replace('#', '');
  const ch = (i) => parseInt(x.slice(i, i + 2), 16) / 255;
  return 0.2126 * ch(0) + 0.7152 * ch(2) + 0.0722 * ch(4);
}
// one colour, nothing else to set: off (null) = the theme's own white
function uiCss() {
  const color = settings().ui.color;
  if (!isHex(color)) return '';
  const ink = `color-mix(in srgb, ${color} 88%, transparent)`;
  // the + on the follow button sits on a disc of the UI colour: dark or white mark, whichever reads
  const mark = hexLum(color) > 0.55 ? '#1c1c1c' : '#ffffff';
  const icons = UI_ICONS.map((x) => `html body ${x}`).join(', ');
  return `${icons} { color: ${ink} !important; }
  html body #top-settings-holder .drawer-icon.openIcon, html body #zg-tb-sheet .zg-tb-uiprev-row > i.is-open { color: ${color} !important; }
  html body #zg-topbar, html body #zg-tb-sheet .zg-tb-uiprev { color: ${ink} !important; }
  html body #zg-topbar .zg-tb-follow:not(.is-on), html body #zg-tb-sheet .zg-tb-uiprev b { background: ${color} !important; color: ${mark} !important; }
  ${panelCss(color, mark)}`;
}
// this settings panel follows the same colour: words, selected pills
// (filled with the colour, mark-coloured text), ticks, swatch rings, sliders
function panelCss(color, mark) {
  const P = 'html body #zg-tb-sheet';
  const mix = (n) => `color-mix(in srgb, ${color} ${n}%, transparent)`;
  return `${P} { color: ${color} !important; }
  ${P} .zg-tb-input { color: ${color} !important; }
  ${P} .zg-tb-input::placeholder { color: ${mix(50)} !important; }
  ${P} :is(.zg-tb-tabs button.is-on, .zg-tb-seg button.is-on, .zg-tb-textbtn.is-primary, .zg-tb-tag.is-on) { background: ${color} !important; color: ${mark} !important; }
  ${P} .zg-tb-tick { border-color: ${mix(55)} !important; }
  ${P} .zg-tb-font.is-on .zg-tb-tick { background: ${color} !important; border-color: ${color} !important; }
  ${P} .zg-tb-sw { border-color: ${mix(55)} !important; }
  ${P} :is(.zg-tb-sw.is-on, .zg-tb-slot.is-on .zg-tb-slot-sw) { outline-color: ${color} !important; }
  ${P} .zg-tb-slider input[type='range'] { background: ${mix(28)} !important; }
  ${P} .zg-tb-slider.is-centered input[type='range'] { background: linear-gradient(90deg, transparent calc(50% - 1px), ${mix(85)} calc(50% - 1px), ${mix(85)} calc(50% + 1px), transparent calc(50% + 1px)) center / 100% 10px no-repeat, ${mix(28)} !important; }
  ${P} .zg-tb-slider input[type='range']::-webkit-slider-thumb { background: ${color} !important; }
  ${P} .zg-tb-slider input[type='range']::-moz-range-thumb { background: ${color} !important; }
  ${P} .zg-tb-preview-text { color: var(--zg-text) !important; }
  ${P} .zg-tb-action-card { color: #fff !important; }`;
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
// Each quote gets its words wrapped in <span class="zg-q">: the dialogue colour
// and glow go on that span, the 高光 band on the <q>, so the glow never
// outlines the band.
function wrapQuotes(container) {
  for (const q of container.querySelectorAll('q')) {
    if (q.childNodes.length === 1 && q.firstElementChild?.classList.contains('zg-q')) continue;
    const span = document.createElement('span');
    span.className = 'zg-q';
    span.append(...q.childNodes);
    q.append(span);
  }
}
let osTimer;
function wrapAllOs() {
  clearTimeout(osTimer);
  osTimer = setTimeout(() => {
    const paren = osLook().paren;
    document.querySelectorAll('#chat .mes_text').forEach((m) => {
      wrapQuotes(m);
      if (paren) wrapOs(m);
    });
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
  hex.spellcheck = false;
  hex.autocapitalize = 'off';
  hex.setAttribute('autocomplete', 'off');
  hex.enterKeyHint = 'done';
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
  // the colour as typed; sliders clear it
  let exact = null;
  const paint = () => {
    const cur = exact || hsvToHex(hsv);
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
    exact = null;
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
  // A typed or pasted colour applies as soon as it is complete, exactly as
  // typed (not rounded through the sliders). Tapping the box selects it, so
  // typing replaces the old colour instead of being cut off at 7 characters.
  // If the old code wasn't replaced, the newest six digits win.
  const digits = () => hex.value.replace(/[^0-9a-f]/gi, '').toLowerCase();
  const take = (x) => {
    exact = `#${x}`;
    hsv = hexToHsv(exact);
    set(exact);
  };
  hex.addEventListener('focus', () => setTimeout(() => hex.select(), 0));
  hex.addEventListener('input', () => {
    const d = digits();
    if (d.length !== 6) return;
    take(d);
    paint();
  });
  hex.addEventListener('change', () => {
    const d = digits();
    if (d.length >= 6) take(d.slice(-6));
    else if (d.length === 3) take(d.split('').map((c) => c + c).join(''));
    hex.blur();
    paint();
  });
  wrap.append(head, H.r, S.r, V.r);
  wrap.refresh = () => {
    const g = String(get() || '');
    exact = /^#[0-9a-f]{6}$/i.test(g) ? g.toLowerCase() : null;
    hsv = hexToHsv(get());
    paint();
  };
  wrap.refresh();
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
  const redo = () => renderBackgroundTab(body);

  // 1. preview: sits above the scrolling part, so it never scrolls away
  const slot = sheet.querySelector('.zg-tb-sheet-pin');
  slot.replaceChildren(buildPreview());

  const t = s;

  // 2. the whole picture
  const look = el('div', 'zg-tb-group');
  look.append(
    slider('空间亮度', 0, 100, 1, t.bright, '%', (v) => {
      t.bright = v;
      applyFilters();
      save();
    }),
    centered(slider('整体模糊 / 锐化', -20, 20, 1, t.blur, clarityLabel, (v) => {
      t.blur = v;
      applyFilters();
      save();
    })),
  );
  body.append(fold('整体画面', `亮度 ${t.bright}% · ${clarityLabel(t.blur)}`, look));

  // 3. 局部模糊: only the background, along the top / bottom edge
  const e = t.edge;
  const seg = el('div', 'zg-tb-seg');
  for (const [pos, label] of [['none', '关'], ['top', '上'], ['bottom', '下'], ['both', '上下']]) {
    const btn = el('button', e.pos === pos ? 'is-on' : '', label);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      e.pos = pos;
      save();
      applyFilters();
      redo();
      if (pos !== 'none') setTimeout(flashRange, 50);
    });
    seg.append(btn);
  }
  const edgeBox = el('div', 'zg-tb-group');
  edgeBox.append(seg);
  if (e.pos !== 'none') {
    const edge = el('div', 'zg-tb-group');
    const set = (key) => (v) => {
      e[key] = v;
      applyFilters();
      save();
    };
    edge.append(
      slider('范围', 5, 50, 1, e.height, '%', (v) => {
        set('height')(v);
        flashRange();
      }),
      slider('强度', 1, 30, 1, e.strength, 'px', set('strength')),
      slider('过渡', 0, 100, 1, e.soft, '%', set('soft')),
      el('div', 'zg-tb-hint', '范围：从屏幕边缘往里糊多高 · 过渡：越往右，模糊和清楚的交界越柔和'),
    );
    edgeBox.append(...edge.childNodes);
  }
  edgeBox.append(el('div', 'zg-tb-hint', '只糊背景图，聊天文字不受影响'));
  const edgeName = { none: '关', top: '上', bottom: '下', both: '上下' }[e.pos] || '关';
  body.append(fold('局部模糊', edgeName, edgeBox));

  // 4. the character card as the background
  const cardBox = el('div', 'zg-tb-group');
  cardBox.append(
    check('用角色卡面做背景', s.stageOn, (on) => {
      s.stageOn = on;
      save();
      applyStage();
      redo();
    }),
  );
  body.append(fold('角色卡面背景', s.stageOn ? '开' : '关', cardBox));
  if (!s.stageOn) return;
  const key = stageKey();
  const tune = Object.assign({}, STAGE_DEFAULT, s.stages[key]);
  const put = (patch) => {
    s.stages[key] = Object.assign({}, tune, patch);
    Object.assign(tune, patch);
    save();
    applyStage();
  };
  const head = el('div', 'zg-tb-group-head');
  const reset = el('button', 'zg-tb-linkbtn', '重置');
  reset.type = 'button';
  reset.addEventListener('click', () => {
    delete s.stages[key];
    save();
    applyStage();
    redo();
  });
  head.append(el('div', 'zg-tb-hint', `${currentChar() ? '当前角色' : '默认'} · ${key.endsWith(':land') ? '横屏' : '竖屏'}`), reset);
  cardBox.append(
    head,
    check('宽度铺满整个屏幕', tune.full, (on) => put({ full: on })),
    check('完整显示整张图（空出来的地方模糊填充）', tune.contain, (on) => put({ contain: on })),
    slider('缩放', 100, 300, 1, tune.zoom, '%', (v) => put({ zoom: v })),
    slider('左右位置', 0, 100, 1, tune.x, '%', (v) => put({ x: v })),
    slider('上下位置', 0, 100, 1, tune.y, '%', (v) => put({ y: v })),
  );
}

// A section that folds: tap the title to open it. One is open at a time in
// each tab, so things fit under the pinned preview. Which one is open is
// remembered per tab while the panel is in use.
const foldOpen = { bg: '整体画面', body: '正文颜色', font: '', dlg: '颜色', os: '颜色', looks: '我的方案' };
function fold(title, summary, content, tab = 'bg') {
  const wrap = el('div', `zg-tb-fold${foldOpen[tab] === title ? ' is-open' : ''}`);
  const head = el('button', 'zg-tb-fold-head');
  head.type = 'button';
  head.innerHTML = `<span class="zg-tb-fold-title">${esc(title)}</span><span class="zg-tb-fold-sum">${esc(summary)}</span><i class="fa-solid fa-chevron-down zg-tb-fold-chev"></i>`;
  head.addEventListener('click', () => {
    const open = !wrap.classList.contains('is-open');
    foldOpen[tab] = open ? title : '';
    wrap.parentElement?.querySelectorAll(':scope > .zg-tb-fold').forEach((f) => f.classList.toggle('is-open', f === wrap && open));
  });
  const inner = el('div', 'zg-tb-fold-body');
  inner.append(content);
  wrap.append(head, inner);
  return wrap;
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
  body.append(previewBlock(PREVIEW_TEXT));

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
  body.append(fold('添加自己的字体', '', form, 'font'));
}

// a small piece of chat at the real size, used by the 字体 / 对话 / OS tabs
// the same few lines in every text preview; the OS one marks a sentence as OS
const PREVIEW_TEXT = '<p>　　我想成为你的归宿，你永不离开的地方。但爱并非一个地点，而是一个方向。它是一个动词，而非名词。<q><span class="zg-q">“那是一场无尽的生成之旅”</span></q></p>';
const PREVIEW_TEXT_OS = '<p>　　我想成为你的归宿，你永不离开的地方。但爱并非一个地点，而是一个方向。<em>它是一个动词，而非名词。</em><q><span class="zg-q">“那是一场无尽的生成之旅”</span></q></p>';
// It sits above the scrolling part of the panel, on plain glass.
let previewWindow = null;
function previewBlock(html) {
  const preview = el('div', 'zg-tb-preview');
  preview.innerHTML = `<div class="zg-tb-preview-name">${esc(ctx().name2 || '角色')}</div><div class="zg-tb-preview-text">${html}</div>`;
  previewWindow = preview.querySelector('.zg-tb-window');
  const slot = sheet?.querySelector('.zg-tb-sheet-pin');
  if (slot) slot.replaceChildren(preview);
  setTimeout(() => {
    updateFontPreview();
    paintWindow();
  }, 0);
  // the panel opens with a slide: line the window up again once it has settled
  setTimeout(paintWindow, 400);
  return slot ? document.createDocumentFragment() : preview;
}
function paintWindow() {
  const win = previewWindow;
  if (!win?.isConnected) return;
  const r = win.parentElement.getBoundingClientRect();
  win.style.left = `${-r.left}px`;
  win.style.top = `${-r.top}px`;
  win.style.width = `${innerWidth}px`;
  win.style.height = `${innerHeight}px`;
  paintFrame(win);
}

let dialogueSlot = 'g1';
const lineName = (k) => (LINES.find(([x]) => x === k) || LINES[0])[1];
function styleSum(t) {
  return [t.italic ? '斜体' : '正体', t.bold ? '加粗' : '', t.line && t.line !== 'none' ? `${lineName(t.line)}线` : '', t.hlOpacity > 0 ? '高光' : ''].filter(Boolean).join(' · ');
}

function renderDialogueTab(body) {
  const s = settings();
  const c = s.color;
  const redo = () => renderDialogueTab(body);
  body.replaceChildren();
  body.append(previewBlock(PREVIEW_TEXT));

  // 颜色
  const colorBox = el('div', 'zg-tb-group');
  const seg = el('div', 'zg-tb-seg');
  for (const [mode, label] of [['gradient', '三色渐变'], ['solid', '纯色']]) {
    const btn = el('button', c.mode === mode ? 'is-on' : '', label);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      c.mode = mode;
      dialogueSlot = mode === 'solid' ? 's' : 'g1';
      save();
      applyLook();
      redo();
    });
    seg.append(btn);
  }
  // which colour the picker edits
  const slots = c.mode === 'solid' ? [['s', '颜色']] : [['g1', '起点'], ['g2', '中间'], ['g3', '终点']];
  if (!slots.some(([k]) => k === dialogueSlot)) dialogueSlot = slots[0][0];
  const slotRow = el('div', 'zg-tb-slots');
  const bar = el('span', 'zg-tb-fold-bar');
  const paintSlots = () => {
    slotRow.querySelectorAll('.zg-tb-slot').forEach((b) => (b.querySelector('.zg-tb-slot-sw').style.background = c[b.dataset.k]));
    bar.style.background = gradient(c);
  };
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
  colorBox.append(seg, slotRow, picker);
  const colorFold = fold('颜色', (c.mode === 'solid' ? '纯色' : '三色渐变'), colorBox, 'dlg');
  colorFold.querySelector('.zg-tb-fold-sum').before(bar); // a little strip of the colours on the title
  body.append(colorFold);

  // 光晕
  const glowBox = el('div', 'zg-tb-group');
  glowBox.append(
    slider('光晕强度', 0, 100, 1, c.strength, '', (v) => {
      const was = c.strength > 0;
      c.strength = v;
      applyLook();
      save();
      if (was !== v > 0) return redo();
      const sum = glowBox.closest('.zg-tb-fold')?.querySelector('.zg-tb-fold-sum');
      if (sum) sum.textContent = v > 0 ? String(v) : '关';
    }),
    el('div', 'zg-tb-hint', '拉到 0 就是不发光'),
  );
  if (c.strength > 0) {
    glowBox.append(
      check('光晕和文字同色', !c.glowColor, (on) => {
        c.glowColor = on ? null : (c.mode === "solid" ? c.s : c.g2);
        save();
        applyLook();
        redo();
      }),
    );
    if (c.glowColor) {
      glowBox.append(
        colorPicker(
          () => c.glowColor,
          (hex) => {
            c.glowColor = hex;
            applyLook();
            save();
          },
        ),
      );
    }
  }
  body.append(fold('光晕', c.strength > 0 ? String(c.strength) : '关', glowBox, 'dlg'));

  // 字形与下划线
  const styleBox = el('div', 'zg-tb-group');
  styleBox.append(...styleControls(c, redo, () => (c.mode === 'solid' ? c.s : c.g2)));
  body.append(fold('样式', styleSum(c), styleBox, 'dlg'));

  // saved colour schemes
  const schemeBox = el('div', 'zg-tb-group');
  const saveRow = el('div', 'zg-tb-saverow');
  const nameIn = el('input', 'zg-tb-input');
  nameIn.placeholder = '给现在的配色起个名字';
  saveRow.append(
    nameIn,
    textButton('保存', () => {
      const name = nameIn.value.trim() || `方案${s.schemes.length + 1}`;
      s.schemes.unshift({ name, mode: c.mode, g1: c.g1, g2: c.g2, g3: c.g3, s: c.s, glow: true, strength: c.strength, glowColor: c.glowColor });
      save();
      redo();
      toastr.success(`已保存「${name}」`, '', { timeOut: 1200 });
    }, 'is-primary'),
  );
  schemeBox.append(saveRow);
  const list = el('div', 'zg-tb-schemes');
  if (!s.schemes.length) list.append(el('div', 'zg-tb-hint', '还没有保存的方案'));
  s.schemes.forEach((scheme, i) => {
    const b = el('button', 'zg-tb-scheme');
    b.type = 'button';
    b.innerHTML = `<span class="zg-tb-scheme-bar"></span><span class="zg-tb-scheme-name">${esc(scheme.name)}</span><span class="zg-tb-font-sub">${scheme.mode === 'solid' ? '纯色' : '三色渐变'}</span>`;
    b.querySelector('.zg-tb-scheme-bar').style.background = gradient(scheme);
    b.addEventListener('click', () => {
      Object.assign(c, { mode: scheme.mode, g1: scheme.g1, g2: scheme.g2, g3: scheme.g3, s: scheme.s });
      if (scheme.strength !== undefined) Object.assign(c, { glow: true, strength: scheme.glow === false ? 0 : scheme.strength });
      if ('glowColor' in scheme) c.glowColor = scheme.glowColor ?? null;
      save();
      applyLook();
      redo();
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
            redo();
          },
        ],
        [
          '改名',
          async () => {
            const name = await askName('给这个方案改名', scheme.name);
            if (!name) return;
            scheme.name = name;
            save();
            redo();
          },
        ],
        [
          '删除',
          async () => {
            const ok = await ctx().Popup.show.confirm('删除这个方案？', `「${scheme.name}」会被删掉。`);
            if (!ok) return;
            s.schemes.splice(s.schemes.indexOf(scheme), 1);
            save();
            redo();
          },
          true,
        ],
      ]),
    );
    list.append(b);
  });
  schemeBox.append(list, el('div', 'zg-tb-hint', '点一下套用 · 长按可以置顶、改名、删除'));
  body.append(fold('我的配色方案', `${s.schemes.length} 个`, schemeBox, 'dlg'));
}

// one-tap colours for OS
const OS_SWATCHES = [['#c9d2e3', '雾蓝'], ['#d9c8f0', '淡紫'], ['#f3c7d3', '淡粉'], ['#f0dfae', '浅金'], ['#bdbdbd', '灰']];
function renderOsTab(body) {
  const s = settings();
  const os = s.os;
  const redo = () => renderOsTab(body);
  body.replaceChildren();
  body.append(previewBlock(PREVIEW_TEXT_OS));
  const refresh = () => {
    save();
    applyLook();
    wrapAllOs();
  };

  // 哪些算 OS
  const whichBox = el('div', 'zg-tb-group');
  whichBox.append(
    check('*星号包起来的*（酒馆会显示成斜体）', os.star, (on) => {
      os.star = on;
      refresh();
      redo();
    }),
    check('（全角括号里的）', os.paren, (on) => {
      os.paren = on;
      refresh();
      redo();
    }),
  );
  const which = [os.star ? '星号' : '', os.paren ? '括号' : ''].filter(Boolean).join(' · ') || '都不算';
  body.append(fold('哪些算 OS', which, whichBox, 'os'));

  // 颜色
  const colorBox = el('div', 'zg-tb-group');
  const swatches = el('div', 'zg-tb-swatchrow');
  for (const [hex, name] of OS_SWATCHES) {
    const sw = el('button', `zg-tb-sw${(os.color || '').toLowerCase() === hex ? ' is-on' : ''}`);
    sw.type = 'button';
    sw.title = name;
    sw.style.background = hex;
    sw.addEventListener('click', () => {
      os.color = hex;
      save();
      applyLook();
      redo();
    });
    swatches.append(sw);
  }
  colorBox.append(
    swatches,
    colorPicker(
      () => os.color,
      (hex) => {
        os.color = hex;
        applyLook();
        save();
        const sum = colorBox.closest('.zg-tb-fold')?.querySelector('.zg-tb-fold-sum');
        if (sum) sum.textContent = hex.toUpperCase();
        swatches.querySelectorAll('.zg-tb-sw').forEach((x) => x.classList.remove('is-on'));
      },
    ),
    slider('浓淡', 30, 100, 1, os.opacity, '%', (v) => {
      os.opacity = v;
      applyLook();
      save();
    }),
  );
  body.append(fold('颜色', String(os.color).toUpperCase(), colorBox, 'os'));

  // 光晕
  const glowBox = el('div', 'zg-tb-group');
  glowBox.append(
    slider('光晕强度', 0, 100, 1, os.strength, '', (v) => {
      const was = os.strength > 0;
      os.strength = v;
      applyLook();
      save();
      if (was !== v > 0) return redo();
      const sum = glowBox.closest('.zg-tb-fold')?.querySelector('.zg-tb-fold-sum');
      if (sum) sum.textContent = v > 0 ? String(v) : '关';
    }),
    el('div', 'zg-tb-hint', '拉到 0 就是不发光'),
  );
  if (os.strength > 0) {
    glowBox.append(
      check('光晕和文字同色', !os.glowColor, (on) => {
        os.glowColor = on ? null : os.color;
        save();
        applyLook();
        redo();
      }),
    );
    if (os.glowColor) {
      glowBox.append(
        colorPicker(
          () => os.glowColor,
          (hex) => {
            os.glowColor = hex;
            applyLook();
            save();
          },
        ),
      );
    }
  }
  body.append(fold('光晕', os.strength > 0 ? String(os.strength) : '关', glowBox, 'os'));

  // 字形与下划线
  const styleBox = el('div', 'zg-tb-group');
  styleBox.append(...styleControls(os, redo, () => os.color));
  body.append(fold('样式', styleSum(os), styleBox, 'os'));
}

const HL_SWATCHES = [['#ffe066', '柠檬黄'], ['#ffb3c7', '樱花粉'], ['#a8d8ff', '天空蓝'], ['#b8f0c0', '薄荷绿'], ['#d6c2ff', '薰衣草']];
// 斜体 / 加粗 / 下划线 / 高光, shared by the 对话 and OS tabs
function styleControls(target, redo = () => {}, textColor = () => '#ffffff') {
  const lines = el('div', 'zg-tb-seg zg-tb-seg-wrap');
  for (const [k, label] of LINES) {
    const btn = el('button', (target.line || 'none') === k ? 'is-on' : '', label);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      target.line = k;
      save();
      applyLook();
      redo();
    });
    lines.append(btn);
  }
  const flip = (key) => (on) => {
    target[key] = on;
    save();
    applyLook();
    redo();
  };
  const out = [
    el('div', 'zg-tb-sec', '字形'),
    check('斜体（不勾就是正体）', !!target.italic, flip('italic')),
    check('加粗', !!target.bold, flip('bold')),
    el('div', 'zg-tb-sec', '下划线'),
    lines,
  ];
  // the underline's own colour (null = the same as the text)
  if (target.line && target.line !== 'none') {
    out.push(
      check('下划线和文字同色', !target.lineColor, (on) => {
        target.lineColor = on ? null : textColor();
        save();
        applyLook();
        redo();
      }),
    );
    if (target.lineColor) {
      out.push(
        colorPicker(
          () => target.lineColor,
          (hex) => {
            target.lineColor = hex;
            applyLook();
            save();
          },
        ),
      );
    }
  }

  // 高光: 0 is none; the kind and colour show once it's on
  out.push(
    el('div', 'zg-tb-sec', '高光'),
    slider('浓淡', 0, 100, 1, Number(target.hlOpacity) || 0, '%', (v) => {
      const was = Number(target.hlOpacity) > 0;
      target.hlOpacity = v;
      applyLook();
      save();
      if (was !== v > 0) redo();
    }),
  );
  if (Number(target.hlOpacity) > 0) {
    const kind = el('div', 'zg-tb-seg');
    for (const [k, label] of [['half', '下半截（像荧光笔）'], ['full', '整块']]) {
      const btn = el('button', (target.hlKind || 'half') === k ? 'is-on' : '', label);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        target.hlKind = k;
        save();
        applyLook();
        redo();
      });
      kind.append(btn);
    }
    const swatches = el('div', 'zg-tb-swatchrow');
    for (const [hex, name] of HL_SWATCHES) {
      const sw = el('button', `zg-tb-sw${(target.hl || '').toLowerCase() === hex ? ' is-on' : ''}`);
      sw.type = 'button';
      sw.title = name;
      sw.style.background = hex;
      sw.addEventListener('click', () => {
        target.hl = hex;
        save();
        applyLook();
        redo();
      });
      swatches.append(sw);
    }
    out.push(
      kind,
      swatches,
      colorPicker(
        () => target.hl || '#ffe066',
        (hex) => {
          target.hl = hex;
          swatches.querySelectorAll('.zg-tb-sw').forEach((x) => x.classList.remove('is-on'));
          applyLook();
          save();
        },
      ),
    );
  }
  out.push(el('div', 'zg-tb-hint', '高光浓淡拉到 0 就是没有'));
  return out;
}

// one-tap colours for 正文
const BODY_SWATCHES = [['#ffffff', '纯白'], ['#f3ead8', '米白'], ['#d4d4d4', '浅灰'], ['#4a3426', '深棕'], ['#1c1c1c', '墨黑']];
function renderBodyTab(body) {
  const s = settings();
  const b = s.body;
  body.replaceChildren();
  const redo = () => renderBodyTab(body);
  body.append(previewBlock(PREVIEW_TEXT_OS));

  // 正文颜色
  const look = bodyLook();
  const colorBox = el('div', 'zg-tb-group');
  colorBox.append(
    check('自动：背景亮就用深色字，背景暗就用白字', !!look.auto, (on) => {
      setLook('auto', on);
      save();
      applyLook();
      redo();
    }),
  );
  if (look.auto) {
    colorBox.append(
      el('div', 'zg-tb-hint', bgLight === null ? '还没读到背景的明暗，先用白字' : bgLight ? '现在背景偏亮：用深色字 + 浅色光晕' : '现在背景偏暗：用白字 + 深色影子'),
    );
  } else {
    const picker = colorPicker(
      () => bodyLook().color || '#ffffff',
      (hex) => {
        setLook('color', hex);
        paintSwatches();
        applyLook();
        save();
        const sum = colorBox.closest('.zg-tb-fold')?.querySelector('.zg-tb-fold-sum');
        if (sum) sum.textContent = hex.toUpperCase();
      },
    );
    const swatches = el('div', 'zg-tb-swatchrow');
    const paintSwatches = () =>
      swatches.querySelectorAll('button').forEach((x) => x.classList.toggle('is-on', (bodyLook().color || '').toLowerCase() === x.dataset.hex));
    for (const [hex, name] of BODY_SWATCHES) {
      const sw = el('button', 'zg-tb-sw');
      sw.type = 'button';
      sw.title = name;
      sw.dataset.hex = hex;
      sw.style.background = hex;
      sw.addEventListener('click', () => {
        setLook('color', hex);
        save();
        applyLook();
        redo();
      });
      swatches.append(sw);
    }
    paintSwatches();
    colorBox.append(swatches, picker);
  }
  colorBox.append(
    slider('浓淡', 40, 100, 1, look.opacity, '%', (v) => {
      setLook('opacity', v);
      applyLook();
      save();
    }),
  );
  if (!look.auto) {
    colorBox.append(
      textButton('颜色恢复主题默认（白色）', () => {
        setLook('color', null);
        setLook('opacity', 95);
        save();
        applyLook();
        redo();
      }),
    );
  }
  const colorSum = look.auto ? '自动' : look.color ? look.color.toUpperCase() : '主题默认';
  body.append(fold('正文颜色', colorSum, colorBox, 'body'));

  // 正文字号
  const sizeBox = el('div', 'zg-tb-group');
  sizeBox.append(
    check('单独设置正文字号（不跟酒馆的字体大小走）', b.size > 0, (on) => {
      b.size = on ? Math.round(parseFloat(getComputedStyle(document.querySelector('#chat .mes_text') || document.body).fontSize) || 16) : 0;
      save();
      applyLook();
      redo();
    }),
  );
  if (b.size > 0) {
    sizeBox.append(
      slider('字号', 11, 28, 0.5, b.size, 'px', (v) => {
        b.size = v;
        applyLook();
        save();
      }),
    );
  }
  sizeBox.append(el('div', 'zg-tb-hint', '不勾的时候，正文跟着酒馆设置里的字体大小走；勾上以后，酒馆的字体大小就只管菜单和按钮这些系统字'));
  body.append(fold('正文字号', b.size > 0 ? `${b.size}px` : '跟酒馆', sizeBox, 'body'));

  // 正文阴影
  const shadeBox = el('div', 'zg-tb-group');
  const KINDS = [['dark', '深色影子'], ['light', '浅色光晕'], ['none', '无']];
  if (look.auto) {
    shadeBox.append(el('div', 'zg-tb-hint', '「自动」开着：影子跟着字色自动选，白字配深色影子，深色字配浅色光晕'));
  } else {
    const seg = el('div', 'zg-tb-seg');
    for (const [k, label] of KINDS) {
      const btn = el('button', (look.shade || 'dark') === k ? 'is-on' : '', label);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        setLook('shade', k);
        save();
        applyLook();
        redo();
      });
      seg.append(btn);
    }
    shadeBox.append(seg);
  }
  shadeBox.append(
    slider('浓淡', 0, 100, 1, look.shadow, '%', (v) => {
      setLook('shadow', v);
      applyLook();
      save();
    }),
    el('div', 'zg-tb-hint', '白字配深色影子，浅色背景上的深色字配浅色光晕，字会更清楚'),
  );
  const kindName = look.auto ? '自动' : KINDS.find(([k]) => k === (look.shade || 'dark'))[1];
  body.append(fold('正文阴影', `${kindName} · ${look.shadow}%`, shadeBox, 'body'));
}

function buildSheet() {
  sheet = el('div');
  sheet.id = 'zg-tb-sheet';
  sheet.hidden = true;
  sheet.innerHTML = `
    <div class="zg-tb-sheet-head">
      <div class="zg-tb-tabs"><button type="button" data-tab="bg" class="is-on">背景</button><button type="button" data-tab="font">字体</button><button type="button" data-tab="body">正文</button><button type="button" data-tab="dlg">对话</button><button type="button" data-tab="os">OS</button><button type="button" data-tab="looks">方案</button></div>
      <button type="button" class="zg-tb-close" title="关闭"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="zg-tb-sheet-pin"></div>
    <div class="zg-tb-sheet-body"></div>`;
  document.body.append(sheet);
  const body = sheet.querySelector('.zg-tb-sheet-body');
  const show = (tab) => {
    sheet.querySelector('.zg-tb-sheet-pin').replaceChildren();
    sheet.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('is-on', b.dataset.tab === tab));
    if (tab === 'bg') renderBackgroundTab(body);
    else if (tab === 'font') renderFontTab(body);
    else if (tab === 'body') renderBodyTab(body);
    else if (tab === 'dlg') renderDialogueTab(body);
    else if (tab === 'looks') renderLooksTab(body);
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
  seedLooks();
  placeBar();
  applyFilters();
  applyStage();
  applyLook();
  syncHeader();

  if (bound) return; // listeners below survive an unmount/remount
  bound = true;
  const { eventSource, eventTypes } = ctx();
  for (const type of ['CHAT_CHANGED', 'CHARACTER_EDITED', 'CHARACTER_PAGE_LOADED', 'SETTINGS_UPDATED', 'GROUP_UPDATED']) {
    if (eventTypes[type])
      eventSource.on(eventTypes[type], () =>
        setTimeout(() => {
          syncHeader();
          applyLook(); // a card may have its own 正文 colour
          applyFilters(); // … and its own 整体画面 / 局部模糊
        }, 120),
      );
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
    paintWindow();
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
  for (const node of [root, dimmer, stage, edgeBlur, sheet, dynamicStyle]) node?.remove();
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
