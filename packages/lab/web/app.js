import { run } from '@takazudo/zudo-pgen-tool';
import { catalog, fixtures, loadTool } from './catalog.js';
import { gestures, modes, search } from './model.js';
import { button, category, choice, el, gesture, main, named, paint, t, title } from './ui.js';
import { detail } from './detail.js';

const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const drawer = $('#drawer');
const menu = $('#menu');
const families = [...new Set(catalog.map(row => row.category))];
let revision = 0, observer, layout;
const filters = { order: 'default', category: '', gesture: '', query: '' };
let size = 380;
let current = '';
let theme = 'dark';
try {
  root.lang = localStorage.getItem('tool-lang') === 'ja' ? 'ja' : 'en';
  theme = localStorage.getItem('tool-theme') || theme;
} catch { /* Storage can be unavailable on a private device. */ }

function setTheme(value) {
  theme = value;
  root.dataset.theme = value;
  for (const option of $('#themes').children) option.setAttribute('aria-pressed', option.value === value);
  try { localStorage.setItem('tool-theme', value); } catch {}
}

function chrome() {
  $('#locale').textContent = t('日本語', 'EN');
  $('#fixture').hidden = !fixtures;
  $('#fixture').textContent = t('Fixtures', 'テスト用');
  $('.skip').textContent = t('Skip to content', '本文へ');
  named($('#themes'), t('Theme', 'テーマ')).replaceChildren(
    ...[['system', t('System', '自動')], ['light', t('Light', 'ライト')], ['dark', t('Dark', 'ダーク')]]
      .map(([value, label]) => Object.assign(button(label, () => setTheme(value)), { value })));
  setTheme(theme);
  named(menu, t('Menu', 'メニュー'));
  named(drawer, t('Tools', 'ツール'));
  const nav = el('nav', {});
  const home = el('a', { href: '#/' }, '▦  ' + t('All tools', 'すべてのツール'), el('small', {}, catalog.length));
  if (!current) home.setAttribute('aria-current', 'page');
  nav.append(home);
  const input = named(el('input', { type: 'search', placeholder: t('Filter tools…', '絞り込み…') }),
    t('Filter tools', '絞り込み'));
  const list = el('div', {});
  function show() {
    list.replaceChildren(...search(catalog, { query: input.value }).map(row => {
      const a = el('a', { href: '#/tools/' + row.id }, title(row));
      if (current === row.id) a.setAttribute('aria-current', 'page');
      return a;
    }));
    if (!list.childElementCount) list.append(t('No tools', '該当なし'));
  }
  input.oninput = show;
  show();
  nav.append(input, list);
  nav.onclick = e => { if (e.target.closest('a')) drawer.close(); };
  $('#sidebar').replaceChildren(nav);
}

menu.onclick = () => {
  drawer.replaceChildren(button(t('Close', '閉じる'), () => drawer.close()), $('nav'));
  menu.setAttribute('aria-expanded', 'true');
  drawer.showModal();
};
drawer.onclose = () => {
  if (drawer.open) return;
  menu.setAttribute('aria-expanded', 'false');
  if (drawer.querySelector('nav')) $('#sidebar').append(drawer.querySelector('nav'));
};
matchMedia('(min-width: 901px)').onchange = event => { if (event.matches) drawer.close(); };
$('.skip').onclick = event => { event.preventDefault(); main.focus(); };
$('#locale').onclick = () => {
  root.lang = t('ja', 'en');
  try { localStorage.setItem('tool-lang', root.lang); } catch {}
  route();
};
document.addEventListener('keydown', event => {
  if (event.key !== '/' || event.ctrlKey || event.altKey || event.metaKey ||
      event.target.matches('input,select,textarea')) return;
  event.preventDefault();
  if (!$('#query') && !$('aside').offsetWidth && !drawer.open) menu.click();
  (drawer.querySelector('input') || $('#query') || $('aside input')).focus();
});

function gallery() {
  const query = named(el('input', { type: 'search', id: 'query', value: filters.query,
    placeholder: t('Search tools…', 'ツールを検索…') }), t('Search tools', 'ツールを検索'));
  const family = choice(t('Category', 'カテゴリ'),
    [['', t('All categories', '全カテゴリ')], ...families.map(k => [k, category(k)])], filters.category);
  const kind = choice(t('Gesture', '操作'),
    [['', t('All gestures', '全操作')], ...Object.keys(gestures).map(k => [k, gesture(k)])], filters.gesture);
  const order = choice(t('Sort tools', '並び順'),
    Object.entries(modes).map(([k, labels]) => [k, t(...labels)]), filters.order);
  const scale = el('input', { type: 'range', min: 165, max: 520, value: size });
  const count = el('small', { role: 'status' });
  const grid = el('div', { className: 'grid' });
  const toolbar = el('div', { className: 'toolbar' }, query, count, family, kind, order,
    el('label', {}, t('Size', 'サイズ'), scale));
  main.append(el('h1', {}, t('All tools', 'すべてのツール')), toolbar, grid);

  function columns() {
    size = scale.valueAsNumber;
    grid.style.gridTemplateColumns = 'repeat(' + Math.max(1, Math.round(grid.clientWidth / size)) + ', minmax(0,1fr))';
  }
  layout = new ResizeObserver(columns);
  layout.observe(grid);
  scale.oninput = columns;
  observer = new IntersectionObserver((entries, queue) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || !target.isConnected) continue;
      queue.unobserve(target);
      thumbnail(target);
    }
  }, { rootMargin: '160px' });

  function update() {
    Object.assign(filters, { query: query.value, category: family.value, gesture: kind.value, order: order.value });
    const rows = search(catalog, filters);
    count.textContent = rows.length + ' / ' + catalog.length + t(' tools', ' 件');
    observer.disconnect();
    grid.replaceChildren();
    if (!rows.length) {
      const reset = button(t('Clear filters', '条件をクリア'), () => {
        query.value = family.value = kind.value = '';
        order.value = 'default';
        update();
        query.focus();
      });
      grid.append(catalog.length ? el('div', {}, el('p', {}, t('No matching tools.', '一致するツールがありません。')), reset)
        : el('p', {}, t('No tools in this build.', 'このビルドにはツールがありません。')));
    }
    for (const row of rows) {
      const picture = el('div', { className: 'picture' });
      picture.dataset.id = row.id;
      grid.append(el('a', { className: 'card', href: '#/tools/' + row.id, title: t(row.descriptionEn, row.description) },
        picture, el('strong', {}, title(row)), el('small', {}, category(row.category), ' · ', gesture(row.gesture))));
      observer.observe(picture);
    }
    columns();
  }
  query.oninput = family.onchange = kind.onchange = order.onchange = () => { update(); scrollTo(0, 0); };
  update();
}

async function thumbnail(picture) {
  try {
    const tool = await loadTool(picture.dataset.id);
    const example = await tool.loadExample();
    if (!picture.isConnected) return;
    const canvas = el('canvas', {});
    paint(canvas, example, run(tool, example.layers, example.call), tool.manifest.inputs, 640);
    picture.append(canvas);
  } catch {
    picture.textContent = t('Preview unavailable', 'プレビューを表示できません');
    picture.classList.add('error');
  }
}

async function route() {
  const id = ++revision;
  observer?.disconnect();
  layout?.disconnect();
  // A close event can land after navigation. Discard the old tool list first.
  drawer.querySelector('nav')?.remove();
  drawer.close();
  const previous = current;
  const [path, params] = location.hash.split('?');
  current = path && path !== '#/' ? path.split('/')[2] || '?' : '';
  chrome();
  document.title = 'zudo-pgen-tool';
  main.replaceChildren();
  if (revision > 1) main.focus();
  scrollTo(0, 0);
  if (!current) {
    gallery();
    const card = [...main.querySelectorAll('.card')].find(a => a.hash === '#/tools/' + previous);
    if (card) {
      card.focus({ preventScroll: true });
      card.scrollIntoView({ block: 'nearest' });
    }
    return;
  }
  const row = catalog.find(m => path === '#/tools/' + m.id);
  if (row) {
    main.textContent = t('Loading…', '読み込み中…');
    try {
      const tool = await loadTool(row.id);
      const example = await tool.loadExample();
      if (id !== revision) return;
      document.title = title(row) + ' · zudo-pgen-tool';
      detail(tool, example, new URLSearchParams(params).get('state'));
      return;
    } catch (error) {
      if (id !== revision) return;
      console.error(error);
    }
  }
  main.replaceChildren(el('h1', {}, row ? t('Unable to load tool', '読み込みに失敗しました') :
    t('Tool not found', 'ツールが見つかりません')), el('a', { href: '#/' }, t('All tools', 'すべてのツール')));
}
window.onhashchange = route;
route();
