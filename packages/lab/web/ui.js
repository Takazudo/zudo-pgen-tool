import { renderCanvas } from '@takazudo/zudo-pgen-paper';
import { toDrawing } from '@takazudo/zudo-pgen-tool';
import { categories, gestures } from './model.js';

export function el(tag, props, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

export function named(node, name) {
  node.setAttribute('aria-label', name);
  return node;
}

export const button = (text, onclick, className = '') => el('button', { onclick, className }, text);
export const choice = (name, options, selected) => {
  const select = named(el('select', {}, ...options.map(([value, text]) => new Option(text, value))), name);
  select.value = selected;
  return select;
};

export const t = (en, ja) => document.documentElement.lang === 'ja' ? ja : en;
export const title = row => t(row.title, row.ja);
export const category = key => t(key, categories[key] || key);
export const gesture = key => t(key[0].toUpperCase() + key.slice(1), gestures[key]);
export const main = document.querySelector('main');

export function paint(canvas, { call, background, layers }, result, slots, width = call.frame[0]) {
  const [w, h] = call.frame;
  canvas.width = width;
  canvas.height = Math.round(width * h / w);
  canvas.style.backgroundColor = background;
  const ctx = canvas.getContext('2d');
  ctx.scale(width / w, canvas.height / h);
  if (slots) {
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = call.ink[0];
    ctx.globalAlpha = .48;
    for (const layer of layers) {
      const slot = slots.find(slot => call.refs[slot.id].includes(layer.id));
      if (!slot) continue;
      if (slot.geometry === 'bounds') {
        const [l, top, r, b] = layer.box;
        ctx.strokeRect(l, top, r-l, b-top);
      } else {
        for (const path of layer.paths) {
          if (slot.geometry === 'closed' && !path.closed) continue;
          ctx.beginPath();
          for (const [x, y] of path.points) ctx.lineTo(x, y);
          if (path.closed) ctx.closePath();
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  if (result) renderCanvas(ctx, toDrawing(result));
}

// Capture keeps drags continuous beyond the canvas. Never submit a cancelled gesture.
export function listen(canvas, kind, frame, commit, redraw) {
  if (kind === 'run') return;
  let pointer, points, snapshot;
  function point(event) {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    return [(event.clientX-left)/width, (event.clientY-top)/height].map((n, i) =>
      Math.round(Math.max(0, Math.min(1, n)) * frame[i] * 100) / 100);
  }
  canvas.onpointerdown = event => {
    if (pointer != null || event.button !== 0) return;
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    points = [point(event)];
    snapshot = el('canvas', { width: canvas.width, height: canvas.height });
    snapshot.getContext('2d').drawImage(canvas, 0, 0);
  };
  canvas.onpointermove = event => {
    if (event.pointerId !== pointer || kind === 'point') return;
    if (kind === 'drag') points.length = 1;
    points.push(point(event));
    if (points.length > 2048) points = points.filter((_, i) => i % 2 === 0);
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(snapshot, 0, 0);
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    for (const [color, width] of [['white', 4], ['black', 2]]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    ctx.restore();
  };
  canvas.onlostpointercapture = event => {
    if (event.pointerId !== pointer) return;
    pointer = snapshot = null;
    redraw();
  };
  canvas.onpointerup = event => {
    if (event.pointerId !== pointer) return;
    pointer = snapshot = null;
    if (kind === 'drag') points.length = 1;
    if (kind !== 'point') points.push(point(event));
    commit(points);
  };
}
