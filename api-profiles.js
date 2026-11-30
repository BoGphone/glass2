// API 方案 — shows the tavern's own connection profiles as cards at the top of
// the API panel and folds the long settings form away behind a gear.
//
// Everything goes through the built-in Connection Profiles extension: a tap
// changes its <select>, "+" and "save" press its own buttons, so switching,
// creating and updating (keys included, by their saved secret id) behave
// exactly as they do there. Only deleting is done here, so a profile can be
// removed without first switching to it.

const COLLAPSE_KEY = 'zg-api-profiles-collapsed';
const LONG_PRESS_MS = 600;

const ctx = () => SillyTavern.getContext();
const manager = () => ctx().extensionSettings.connectionManager || { profiles: [], selectedProfile: null };

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) !== '0';
  } catch {
    return true;
  }
}
function writeCollapsed(value) {
  try {
    localStorage.setItem(COLLAPSE_KEY, value ? '1' : '0');
  } catch {
    /* private mode: just don't remember */
  }
}

// "[满血B]gemini-3.1-pro-preview" → tag "[满血B]", model "gemini-3.1-pro-preview"
function splitModel(model) {
  const text = String(model || '').trim();
  const match = text.match(/^([\[【「(（][^\]】」)）]*[\]】」)）])\s*(.*)$/);
  return match ? { tag: match[1], name: match[2] || text } : { tag: '', name: text };
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function iconButton(icon, title, onClick) {
  const button = el('button', 'zg-icon-btn');
  button.type = 'button';
  button.title = title;
  button.setAttribute('aria-label', title);
  button.append(el('i', `fa-solid ${icon}`));
  button.addEventListener('click', onClick);
  return button;
}

let root = null;

function render() {
  const block = document.getElementById('rm_api_block');
  if (!block || !root) return;
  const { profiles = [], selectedProfile } = manager();
  const collapsed = readCollapsed();
  block.classList.toggle('zg-collapsed', collapsed);

  const list = root.querySelector('.zg-profile-list');
  list.replaceChildren();
  if (!profiles.length) {
    list.append(el('div', 'zg-profile-empty', '还没有方案。点齿轮填好站点、钥匙和模型，再点 ＋ 存成一套。'));
  }
  for (const profile of profiles) {
    const { tag, name } = splitModel(profile.model);
    const card = el('button', `zg-profile${profile.id === selectedProfile ? ' is-active' : ''}`);
    card.type = 'button';
    card.dataset.id = profile.id;
    const title = el('span', 'zg-profile-name');
    title.append(el('i', 'zg-profile-dot'), el('span', '', profile.name));
    card.append(title, el('span', 'zg-profile-model', name || '没填模型'));
    if (tag) card.append(el('span', 'zg-profile-tag', tag));
    bindCard(card, profile);
    list.append(card);
  }

  const current = profiles.find((p) => p.id === selectedProfile);
  const status = root.querySelector('.zg-profile-status');
  status.replaceChildren(el('i', 'fa-solid fa-circle'), document.createTextNode(current ? `正在用：${current.name}` : '没有选方案'));
  status.classList.toggle('is-none', !current);

  root.querySelector('.zg-gear').classList.toggle('is-on', !collapsed);
  root.querySelector('.zg-save').hidden = collapsed || !current;
}

function bindCard(card, profile) {
  let timer = null;
  let longPressed = false;
  const cancel = () => {
    clearTimeout(timer);
    timer = null;
  };
  card.addEventListener('pointerdown', () => {
    longPressed = false;
    timer = setTimeout(() => {
      longPressed = true;
      deleteProfile(profile.id);
    }, LONG_PRESS_MS);
  });
  card.addEventListener('pointerup', cancel);
  card.addEventListener('pointerleave', cancel);
  card.addEventListener('pointercancel', cancel);
  card.addEventListener('contextmenu', (event) => event.preventDefault());
  card.addEventListener('click', () => {
    if (longPressed) return;
    switchTo(profile.id);
  });
}

function switchTo(id) {
  const select = document.getElementById('connection_profiles');
  if (!select) return toastr.error('没找到酒馆自带的「连接配置」，它可能被关掉了');
  if (manager().selectedProfile === id) return;
  select.value = id;
  select.dispatchEvent(new Event('change'));
  render(); // light up the card right away; the profile finishes loading after
}

async function deleteProfile(id) {
  const settings = manager();
  const profile = settings.profiles.find((p) => p.id === id);
  if (!profile) return;
  const { Popup } = ctx();
  const ok = await Popup.show.confirm('删除这套方案？', `「${profile.name}」会从方案里删掉。存好的钥匙不会删，以后还能用。`);
  if (!ok) return;
  const index = settings.profiles.findIndex((p) => p.id === id);
  if (index === -1) return;
  settings.profiles.splice(index, 1);
  const wasSelected = settings.selectedProfile === id;
  if (wasSelected) settings.selectedProfile = null;
  const select = document.getElementById('connection_profiles');
  select?.querySelector(`option[value="${CSS.escape(id)}"]`)?.remove();
  if (wasSelected && select) select.value = '';
  ctx().saveSettingsDebounced();
  await ctx().eventSource.emit(ctx().eventTypes.CONNECTION_PROFILE_DELETED, profile);
  render();
  toastr.success(`已删除「${profile.name}」`, '', { timeOut: 1500 });
}

function pressNative(id) {
  const button = document.getElementById(id);
  if (!button) return toastr.error('没找到酒馆自带的「连接配置」，它可能被关掉了');
  if (button.classList.contains('disabled')) return toastr.info('先点一张方案卡片，再保存到它');
  button.click();
}

function build() {
  const block = document.getElementById('rm_api_block');
  if (!block || document.getElementById('zg-profiles')) return;

  root = el('div');
  root.id = 'zg-profiles';
  const head = el('div', 'zg-profiles-head');
  const actions = el('div', 'zg-profiles-actions');
  const save = el('button', 'zg-save-btn zg-save');
  save.type = 'button';
  save.append(el('i', 'fa-solid fa-floppy-disk'), document.createTextNode(' 保存到当前方案'));
  save.addEventListener('click', () => pressNative('update_connection_profile'));
  const gear = iconButton('fa-gear', '展开 / 收起详细设置', () => {
    writeCollapsed(!readCollapsed());
    render();
  });
  gear.classList.add('zg-gear');
  actions.append(save, iconButton('fa-plus', '用现在填的新建一套方案', () => pressNative('create_connection_profile')), gear);
  head.append(el('span', 'zg-profiles-title', 'API 方案'), actions);
  root.append(head, el('div', 'zg-profile-list'), el('div', 'zg-profile-status'));
  block.prepend(root);
  render();
}

// A 方案 only carries 站点 / 钥匙 / 模型: the chat preset is never part of it,
// so switching 方案 leaves the preset alone. The built-in profiles skip any
// setting listed in `exclude`, both when applying and when saving.
function unlinkPresets() {
  let unlinked = 0;
  let dirty = false;
  for (const profile of manager().profiles || []) {
    if (!Array.isArray(profile.exclude)) {
      profile.exclude = [];
      dirty = true;
    }
    if ('preset' in profile) {
      delete profile.preset;
      unlinked++;
      dirty = true;
    }
    if (!profile.exclude.includes('preset')) {
      profile.exclude.push('preset');
      dirty = true;
    }
  }
  if (dirty) ctx().saveSettingsDebounced();
  return unlinked;
}

function start() {
  const unlinked = unlinkPresets();
  if (unlinked) toastr.info(`已把 ${unlinked} 套 API 方案和预设分开：切换方案不会再换预设`, '', { timeOut: 4000 });

  // the built-in Connection Profiles block is added to the panel after load
  const ready = () => document.getElementById('connection_profiles');
  if (ready()) {
    build();
  } else {
    const observer = new MutationObserver(() => {
      if (!ready()) return;
      observer.disconnect();
      build();
    });
    observer.observe(document.getElementById('rm_api_block') || document.body, { childList: true, subtree: true });
  }
  const { eventSource, eventTypes } = ctx();
  for (const type of ['CONNECTION_PROFILE_LOADED', 'CONNECTION_PROFILE_DELETED']) {
    if (eventTypes[type]) eventSource.on(eventTypes[type], () => render());
  }
  // a new or re-saved 方案 may have picked up the preset: drop it again
  for (const type of ['CONNECTION_PROFILE_CREATED', 'CONNECTION_PROFILE_UPDATED']) {
    if (eventTypes[type]) eventSource.on(eventTypes[type], () => {
      unlinkPresets();
      render();
    });
  }
}

jQuery(() => start());
