// 菜单收纳 — the wand menu (🪄) shows only the items you use; the rest sit
// behind "更多", and "选择常用" lets you tick which ones stay visible.
//
// Nothing is removed or rewired: hidden items are only display:none, and a
// normal tap still reaches each extension's own click handler. Only in
// 选择常用 mode are taps caught here, to tick or untick an item.

const KEY = 'zmjMenuTidy';
const DEFAULT_PINS = /隐藏|柏宝书|百宝书|柏宝绘|百宝绘/;

const ctx = () => SillyTavern.getContext();

function store() {
  const all = ctx().extensionSettings;
  if (!all[KEY] || !Array.isArray(all[KEY].pinned)) all[KEY] = { pinned: null };
  return all[KEY];
}

let expanded = false;
let picking = false;
let draft = null; // pins being edited in 选择常用 mode

// textContent, not innerText: innerText changes when a row is hidden, which
// would make a saved pin stop matching its row. Spaces are dropped too, so
// pins saved by the first version still match.
const normalize = (text) => String(text || '').replace(/\s+/g, '');
const labelOf = (item) => normalize(item.textContent);

// Every row an extension put into the menu, whether it sits in one of the
// built-in *_wand_container slots or was appended to the menu directly.
function menuItems(menu) {
  const rows = [];
  for (const child of menu.children) {
    if (child.classList.contains('zg-tidy-bar')) continue;
    if (child.classList.contains('extension_container') || child.classList.contains('zg-tidy-options')) rows.push(...child.children);
    else rows.push(child);
  }
  return rows.filter((row) => labelOf(row));
}

// The ☰ menu's entries (新开聊天、管理聊天文件…) are mirrored into the box,
// and the ☰ button itself is hidden. Each mirror row just clicks the
// original entry, so the tavern's own handler does the work.
function syncOptionRows(menu) {
  let box = menu.querySelector(':scope > .zg-tidy-options');
  if (!box) {
    box = document.createElement('div');
    box.className = 'zg-tidy-options';
  }
  const bar = menu.querySelector(':scope > .zg-tidy-bar');
  menu.insertBefore(box, bar && bar.parentElement === menu ? bar : null);
  box.replaceChildren();
  for (const entry of document.querySelectorAll('#options .options-content > a[id]')) {
    if (entry.classList.contains('displayNone') || entry.style.display === 'none') continue;
    const text = (entry.querySelector('span')?.textContent || entry.textContent || '').trim();
    if (!text) continue;
    const row = document.createElement('div');
    row.className = 'list-group-item flex-container flexGap5 zg-tidy-proxy';
    const icon = document.createElement('div');
    const iconClass = entry.querySelector('i')?.className.replace(/\bfa-lg\b/, '').trim() || 'fa-solid fa-circle';
    icon.className = `${iconClass} extensionsMenuExtensionButton`;
    const label = document.createElement('span');
    label.textContent = text;
    row.append(icon, label);
    row.addEventListener('click', () => {
      if (picking) return;
      document.getElementById(entry.id)?.click();
    });
    box.append(row);
  }
}

function pinnedLabels(items) {
  const saved = store().pinned;
  if (Array.isArray(saved)) return new Set(saved.map(normalize));
  // first run: the three the user named
  return new Set(items.map(labelOf).filter((label) => DEFAULT_PINS.test(label)));
}

function button(className, html, onClick) {
  const el = document.createElement('div');
  el.className = `zg-tidy-btn ${className}`;
  el.innerHTML = html;
  el.addEventListener('click', (event) => {
    // keep the menu open: the tavern closes it on any click outside its own ids
    event.stopPropagation();
    onClick();
  });
  return el;
}

function apply() {
  const menu = document.getElementById('extensionsMenu');
  if (!menu) return;
  syncOptionRows(menu);
  const items = menuItems(menu);
  const pins = picking ? draft : pinnedLabels(items);
  let hiddenCount = 0;

  for (const item of items) {
    const label = labelOf(item);
    const pinned = pins.has(label);
    item.dataset.zgTidyLabel = label;
    item.classList.toggle('zg-tidy-pick', picking);
    item.classList.toggle('is-pinned', picking && pinned);
    const hide = !picking && !expanded && !pinned;
    item.classList.toggle('zg-tidy-hidden', hide);
    if (!pinned) hiddenCount++;
  }

  let bar = menu.querySelector(':scope > .zg-tidy-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.className = 'zg-tidy-bar';
  }
  menu.append(bar); // always last
  bar.replaceChildren();
  if (picking) {
    bar.append(
      button('zg-tidy-hint', '勾上的平时显示', () => {}),
      button('zg-tidy-done', '<i class="fa-solid fa-check"></i> 完成', finishPicking),
    );
  } else {
    if (hiddenCount) {
      bar.append(
        button(
          'zg-tidy-more',
          expanded ? '<i class="fa-solid fa-chevron-up"></i> 收起' : `<i class="fa-solid fa-ellipsis"></i> 更多（${hiddenCount}）`,
          () => {
            expanded = !expanded;
            apply();
          },
        ),
      );
    }
    bar.append(button('zg-tidy-gear', '<i class="fa-solid fa-gear"></i> 选择常用', startPicking));
  }
}

function startPicking() {
  const menu = document.getElementById('extensionsMenu');
  draft = new Set(pinnedLabels(menuItems(menu)));
  picking = true;
  apply();
}

function finishPicking() {
  store().pinned = [...draft];
  ctx().saveSettingsDebounced();
  picking = false;
  expanded = false;
  draft = null;
  apply();
  toastr.success('常用项已保存', '', { timeOut: 1500 });
}

function onPickClick(event) {
  if (!picking) return;
  const item = event.target.closest('.zg-tidy-pick');
  if (!item) return;
  // in 选择常用 mode a tap ticks the row instead of opening the extension
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();
  const label = item.dataset.zgTidyLabel;
  if (draft.has(label)) draft.delete(label);
  else draft.add(label);
  apply();
}

function start() {
  const ready = () => document.getElementById('extensionsMenu');
  const hook = () => {
    const menu = ready();
    menu.addEventListener('click', onPickClick, true);
    // re-tidy every time the menu opens (extensions add rows at different times)
    new MutationObserver(() => {
      const open = menu.style.display !== 'none';
      document.getElementById('extensionsMenuButton')?.classList.toggle('zg-box-open', open);
      if (open) apply();
      else if (picking || expanded) {
        picking = false;
        expanded = false;
        draft = null;
      }
    }).observe(menu, { attributes: true, attributeFilter: ['style'] });
    apply();
  };
  if (ready()) hook();
  else {
    const observer = new MutationObserver(() => {
      if (!ready()) return;
      observer.disconnect();
      hook();
    });
    observer.observe(document.body, { childList: true });
  }
}

jQuery(() => start());
