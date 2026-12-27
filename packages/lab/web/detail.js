import { eligible, run, suggestRefs } from '@takazudo/zudo-pgen-tool';
import { source } from './catalog.js';
import { compactStroke, date, encode, parseGesture, replay, shapes } from './model.js';
import { button, category, choice, el, gesture, listen, main, named, paint, t, title } from './ui.js';

const fieldName = field => t(field.labelEn || field.id, field.label);
const section = label => el('section', {}, el('h2', {}, label));
const geometry = key => ({
  paths: t('paths', 'パス'), closed: t('closed paths', '閉じたパス'), bounds: t('bounds', '境界枠'),
})[key];

const englishOptions = new Map([
  ['ミックス', 'Mixed'], ['星', 'Star'], ['丸', 'Circle'], ['短線', 'Short line'],
  ['内転', 'Inside'], ['外転', 'Outside'], ['リング', 'Ring'], ['円盤', 'Disc'],
]);

function coordinateEditor(kind, call, execute) {
  const count = { point: '1', drag: '2', stroke: '2–256' }[kind];
  const [w, h] = call.frame;
  const instructions = t(
    'Enter ' + count + (kind === 'point' ? ' pair' : ' pairs') +
      ' (x, y), one per line. X ranges from 0 to ' + w + ' and Y from 0 to ' + h + '.',
    '1行に x, y の形式で' + count + '行入力してください。X は 0〜' + w + '、Y は 0〜' + h + ' です。');
  const field = el('textarea', { id: 'points', rows: kind === 'stroke' ? 5 : 2, spellcheck: false });
  field.setAttribute('aria-describedby', 'point-help point-error');
  const error = el('div', { id: 'point-error', role: 'alert', className: 'error', hidden: true });
  function sync() {
    field.value = call.gesture.map(pair => pair.join(', ')).join('\n');
    field.removeAttribute('aria-invalid');
    error.hidden = true;
    error.textContent = '';
  }
  const apply = button(t('Apply coordinates', '座標を適用'), () => {
    const points = parseGesture(field.value, kind, call.frame);
    if (!points) {
      error.textContent = t('Invalid coordinates. ', '座標が無効です。') + instructions;
      error.hidden = false;
      field.setAttribute('aria-invalid', 'true');
      field.focus();
      return;
    }
    call.gesture = points;
    sync();
    execute();
  });
  apply.type = 'button';
  sync();
  const panel = el('details', { className: 'coordinates' },
    el('summary', {}, t('Enter coordinates', '座標を入力')),
    el('label', { htmlFor: field.id }, gesture(kind) + ' (x, y)'),
    el('small', { id: 'point-help' }, instructions), field, error, apply);
  return { panel, sync };
}

function parameter(field, params) {
  const { id, type, min, max, step } = field;
  const label = fieldName(field);
  const row = el('div', { className: 'parameter' });
  let control;
  if (type === 'number') {
    control = el('input', { type: 'number', min, max, step, required: true, value: params[id] });
    const range = named(el('input', { type: 'range', min, max, step, value: params[id] }), label);
    range.oninput = () => {
      control.value = range.value;
      params[id] = range.valueAsNumber;
    };
    control.oninput = () => {
      if (control.validity.valid) {
        range.value = control.value;
        params[id] = control.valueAsNumber;
      }
    };
    row.append(range);
  } else if (type === 'boolean') {
    control = el('input', { type: 'checkbox', checked: params[id] });
    control.oninput = () => { params[id] = control.checked; };
  } else {
    control = choice(label, field.options.map(option =>
      [option, t(englishOptions.get(option) ?? option, option)]), params[id]);
    control.oninput = () => { params[id] = control.value; };
  }
  row.prepend(el('label', {}, label, control));
  return row;
}

function references(manifest, state, update) {
  const panel = section(t('Reference layers', '参照レイヤー'));
  const slots = [];
  function refresh() {
    const used = Object.values(state.call.refs).flat();
    for (const { box, slot, layer } of slots) {
      const ids = state.call.refs[slot.id];
      box.checked = ids.includes(layer.id);
      box.disabled = !box.checked && (ids.length >= slot.max || used.includes(layer.id));
    }
  }
  for (const slot of manifest.inputs) {
    const ids = state.call.refs[slot.id];
    const label = fieldName(slot);
    const group = el('fieldset', {}, el('legend', {}, label.toLowerCase() === slot.id ? label : label + ' · ' + slot.id),
      el('small', {}, geometry(slot.geometry), ' · ', slot.min, '–', slot.max));
    for (const layer of state.layers.filter(layer => eligible(layer, slot))) {
      const box = el('input', { type: 'checkbox', value: layer.id, name: slot.id });
      slots.push({ box, slot, layer });
      box.onchange = () => {
        if (box.checked) ids.push(layer.id);
        else ids.splice(ids.indexOf(layer.id), 1);
        refresh();
        update();
      };
      group.append(el('label', { className: 'layer' }, box, layer.id));
    }
    if (!group.querySelector('input')) {
      group.append(el('p', {}, t('No compatible layers. Create an example below.',
        '対応するレイヤーがありません。下のボタンで作成できます。')));
    }
    panel.append(group);
  }
  refresh();
  return panel;
}

function inspect(tool, state, output) {
  const code = el('details', {}, el('summary', {}, t('Source code', 'ソースコード')));
  code.ontoggle = async () => {
    if (!code.open || code.childElementCount > 1) return;
    const pre = el('pre', { tabIndex: 0 }, t('Loading…', '読み込み中…'));
    code.append(pre);
    try { pre.textContent = await source(tool.manifest.id); }
    catch { pre.textContent = t('Source unavailable', 'ソースを取得できません'); }
  };
  const invocation = el('details', {}, el('summary', {}, t('Execution', '実行コード')));
  const result = el('details', {}, el('summary', {}, t('Output', '出力')));
  function show() {
    if (invocation.open) {
      const pre = el('pre', { tabIndex: 0 },
        "import { run } from '@takazudo/zudo-pgen-tool';\n" +
        "import { loadTool } from '@takazudo/zudo-pgen-tool/loaders';\n\n" +
        'const call = ' + JSON.stringify(state.call, null, 2) + ';\n' +
        'const layers = ' + JSON.stringify(state.layers) + ';\n' +
        'const tool = await loadTool(call.tool);\nconst group = run(tool, layers, call);');
      invocation.replaceChildren(invocation.firstChild, pre);
    }
    if (result.open) {
      const group = output();
      result.replaceChildren(result.firstChild);
      if (!group) return result.append(el('p', {}, t('No result', '結果なし')));
      result.append(button(t('Download JSON', 'JSON を保存'), () => {
        const href = URL.createObjectURL(new Blob([JSON.stringify(group)], { type: 'application/json' }));
        el('a', { href, download: tool.manifest.id + '.json' }).click();
        setTimeout(() => URL.revokeObjectURL(href), 1000);
      }), el('pre', { tabIndex: 0 }, JSON.stringify(group, null, 2)));
    }
  }
  invocation.ontoggle = result.ontoggle = show;
  return { panels: [code, invocation, result], show };
}

export function detail(tool, example, encoded) {
  const row = tool.manifest;
  let state;
  const warning = el('p', { className: 'error', role: 'alert', hidden: true });
  try { state = replay(row, example, encoded); }
  catch {
    state = replay(row, example);
    warning.hidden = false;
    warning.textContent = t('Invalid shared settings. Showing the original example.',
      '共有設定が無効です。元の例を表示しています。');
  }
  const { call } = state;
  const { frame, params } = call;
  const label = title(row);
  const hint = {
    run: t('Select Run to draw.', '実行ボタンで描画します。'),
    point: t('Tap a point on the canvas.', 'キャンバス上の点をタップしてください。'),
    drag: t('Drag from start to end.', '始点から終点までドラッグしてください。'),
    stroke: t('Draw a stroke on the canvas.', 'キャンバス上で線を描いてください。'),
  }[row.gesture];
  const canvas = named(el('canvas', {}), label + ' · ' + hint);
  canvas.dataset.kind = row.gesture;
  const guides = el('input', { type: 'checkbox', checked: true });
  const status = el('p', { role: 'status', className: 'status' });
  const controls = el('form', { className: 'controls' });
  const stage = el('div', { className: 'stage' }, canvas);
  const errors = el('div', { className: 'error', role: 'alert', hidden: true });
  let result;
  const inspector = inspect(tool, state, () => result);
  const share = button(t('Copy link', 'リンクをコピー'), async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      share.textContent = t('Copied', 'コピーしました');
    } catch {
      window.prompt(t('Copy link', 'リンクをコピー'), location.href);
    }
  });
  const preview = el('div', { className: 'preview' },
    el('div', { className: 'tools' }, el('span', {}, hint), share),
    stage, errors, status, ...inspector.panels);
  const meta = el('div', { className: 'meta' }, el('code', {}, row.id, ' · v', row.version),
    category(row.category), ' · ', gesture(row.gesture),
    el('span', {}, t('Created ', '作成 '), date(row.createdDate) || '—'),
    el('span', {}, t('Updated ', '更新 '), date(row.updatedDate) || '—'));
  main.replaceChildren(el('div', { className: 'crumb' },
    el('a', { href: '#/' }, t('All tools', 'すべてのツール')), ' / ', label),
    el('h1', {}, label), el('p', {}, t(row.descriptionEn, row.description)), meta, warning,
    el('div', { className: 'workbench' }, preview, controls));

  function redraw() { paint(canvas, state, result, guides.checked && row.inputs); }
  function execute() {
    result = null;
    status.textContent = '';
    share.disabled = true;
    errors.hidden = true;
    errors.textContent = '';
    const missing = row.inputs.filter(slot => call.refs[slot.id].length < slot.min);
    try {
      if (!controls.checkValidity()) throw Error(t('Check the highlighted number and its range.',
        '数値と範囲を確認してください。'));
      if (missing.length) throw Error(missing.map(slot =>
        t('Select at least ' + slot.min + ' layer(s) with ' + geometry(slot.geometry) + ' for ' + fieldName(slot) + '.',
          fieldName(slot) + 'に' + geometry(slot.geometry) + 'を持つレイヤーを' + slot.min + '件以上選んでください。')).join(' '));
      const start = performance.now();
      result = run(tool, state.layers, call);
      const ms = (performance.now() - start).toFixed(1);
      const vertices = result.paths.reduce((sum, path) => sum + path.points.length, 0);
      status.textContent = [frame.join(' × '), result.paths.length + t(' paths', ' パス'),
        vertices + t(' vertices', ' 頂点'), ms + ' ms'].join(' · ');
      share.disabled = false;
      share.textContent = t('Copy link', 'リンクをコピー');
      const path = '#/tools/' + row.id;
      const settings = encode(state);
      const hash = settings === encode(example) ? path : path + '?' + new URLSearchParams({ state: settings });
      if (location.hash !== hash) history.replaceState(null, '', hash);
    } catch (error) {
      errors.textContent = (error.code ? error.code + ' · ' : '') + error.message;
      errors.hidden = false;
    }
    redraw();
    inspector.show();
  }

  const editor = row.gesture === 'run' ? null : coordinateEditor(row.gesture, call, execute);
  listen(canvas, row.gesture, frame, points => {
    call.gesture = compactStroke(points);
    editor.sync();
    execute();
  }, redraw);
  guides.onchange = redraw;
  controls.onsubmit = event => { event.preventDefault(); execute(); };
  const reset = button(t('Reset example', '元の例に戻す'), () => {
    detail(tool, example);
    main.querySelector('.primary').focus();
  });
  reset.type = 'button';
  controls.append(el('div', { className: 'tools' }, el('button', { className: 'primary' },
    t('Run', '実行')), reset));
  if (editor) controls.append(editor.panel);
  const panel = section(t('Parameters', 'パラメーター'));
  const seed = el('input', { type: 'number', min: 0, max: 4294967295, step: 1,
    value: call.seed, required: true, disabled: !row.seeded });
  seed.oninput = () => { if (seed.validity.valid) call.seed = seed.valueAsNumber; };
  const roll = button(t('New seed', 'シードを変更'), () => {
    seed.value = call.seed = crypto.getRandomValues(new Uint32Array(1))[0];
    execute();
  });
  roll.type = 'button';
  panel.append(el('label', {}, t('Seed', 'シード'), seed),
    row.seeded ? roll : el('small', {}, t('This tool ignores seed.', 'シードを使用しません。')),
    ...row.params.map(field => parameter(field, params)));
  panel.oninput = execute;
  controls.append(panel);
  if (row.inputs.length) {
    const refs = references(row, state, execute);
    const create = button(t('Create example layers', 'サンプルレイヤーを作成'), () => {
      state.synthetic = true;
      state.layers = shapes(frame);
      call.refs = suggestRefs(row, state.layers);
      detail(tool, example, encode(state));
      main.querySelector('fieldset input:enabled')?.focus();
    });
    create.type = 'button';
    refs.append(create, el('label', { className: 'layer' }, guides, t('Show guides', 'ガイドを表示')));
    controls.append(refs);
  }
  execute();
}
