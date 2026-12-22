/** Aba Paredes: escolha da face, do acabamento e das opções dele. */
import { ROOMS } from '../data/apartment';
import { FINISHES, PAINTS, SPLIT, finishOf, type FaceFinish, type Finish, type FinishGroup, type FinishId, type Part } from '../data/finishes';
import { bandOf, faceArea, faceById, facesOf } from '../editor/faces';
import { finishSwatch } from '../scene/finishes';
import type { App } from '../app';
import { btn, h } from './dom';

const WOOD: [string, string][] = [['Pinus', '#d9b98a'], ['Carvalho', '#b98a5a'], ['Freijó', '#a27447'], ['Nogueira', '#6b4a33'], ['Preto', '#2e2c2a']];
const num1 = (v: number) => v.toFixed(1).replace('.', ',');
const cm = (v: number) => Math.round(v * 1000) / 10;

export function wallsPanel(app: App, say: (m: string) => void): { el: HTMLElement; draw: () => void } {
  const S = app.store, face = () => faceById(app.face), value = (): FaceFinish => (app.face && S.walls[app.face]) || {};
  const current = (): Finish | undefined => value()[app.facePart];
  const set = (f: Finish | undefined) => { if (!app.face) return; const v = { ...value() }; if (f) v[app.facePart] = f; else delete v[app.facePart]; S.setFace(app.face, v); };
  const patch = (p: Partial<Finish>) => { const f = current(); if (f) set({ ...f, ...p }); };
  const press = (b: HTMLElement, on: boolean) => b.setAttribute('aria-pressed', String(on));

  // ---------- Face ----------
  const pickFace = h('select', { 'aria-label': 'Parede', onchange: () => app.selectFace(pickFace.value || null, 'high', true) }, h('option', { value: '' }, 'Escolha uma parede'),
    ...ROOMS.filter((r) => facesOf(r.id).length).map((r) => h('optgroup', { label: r.label }, ...facesOf(r.id).sort((a, b) => b.b - b.a - (a.b - a.a)).map((f) => h('option', { value: f.id }, `${r.label.split(' /')[0]}: ${f.label.charAt(0).toLowerCase()}${f.label.slice(1)}`)))));
  const intro = h('p', { class: 'hint' }, 'Clique em uma parede do modelo ou escolha na lista. Se ela estiver escondida, gire a vista.');

  // ---------- Divisão ----------
  const whole = btn('Inteira', () => { const v = value(); if (!app.face || !v.split) return; const keep = v.high ?? v.low; app.facePart = 'high'; S.setFace(app.face, keep ? { high: keep } : {}); });
  const cut = btn('Dividir na altura', () => { const v = value(); if (app.face && !v.split) S.setFace(app.face, { ...v, split: SPLIT.value }); });
  const height = h('input', { type: 'number', min: SPLIT.min * 100, max: SPLIT.max * 100, step: 1, onchange: () => {
    const n = Number(height.value) / 100; if (!app.face || !(n >= SPLIT.min && n <= SPLIT.max)) { say(`Altura: use de ${SPLIT.min * 100} a ${SPLIT.max * 100} cm.`); draw(); return; }
    S.setFace(app.face, { ...value(), split: n });
  } });
  const part = (p: Part) => { app.selectFace(app.face, p); }, up = btn('Em cima', () => part('high')), down = btn('Embaixo', () => part('low'));
  const split = h('div', { class: 'split' }, h('label', { class: 'pick' }, 'Altura (cm)', height), h('div', { class: 'seg', role: 'group', 'aria-label': 'Parte da parede' }, up, down));

  // ---------- Acabamento ----------
  const cards = new Map<FinishId | null, HTMLButtonElement>(), thumbs = new Map<FinishId, HTMLImageElement>(), groups = h('div');
  const card = (id: FinishId | null, label: string, pic: HTMLElement) => { const b = h('button', { type: 'button', class: 'card', onclick: () => { if (current()?.type !== (id ?? undefined)) set(id ? { type: id } : undefined); } }, pic, h('span', {}, label)); cards.set(id, b); return b; };
  let grid: HTMLElement | null = null, last: FinishGroup | null = null;
  for (const id of Object.keys(FINISHES) as FinishId[]) {
    const t = finishOf(id); if (t.group !== last) { last = t.group; grid = h('div', { class: 'grid' }); groups.append(h('h3', {}, t.group), grid); if (cards.size === 0) grid.append(card(null, 'Original', h('i', { class: 'none', 'aria-hidden': true }))); }
    const img = h('img', { alt: '', width: 58, height: 58 }); thumbs.set(id, img); grid!.append(card(id, t.label, img));
  }

  // ---------- Opções ----------
  const color = h('input', { type: 'color', oninput: () => { const f = current(); if (f) app.previewFace({ ...value(), [app.facePart]: { ...f, color: color.value } }); }, onchange: () => patch({ color: color.value }) });
  const dots = h('div', { class: 'dots' }), colors = h('div', {}, dots, h('label', { class: 'color' }, 'Outra cor', color)); let palette = '';
  const size = h('input', { type: 'number', step: 0.5, onchange: () => {
    const f = current(), s = f && finishOf(f.type).size, n = Number(size.value) / 100; if (!f || !s) return;
    if (!(n >= s.min - 1e-9 && n <= s.max + 1e-9)) { say(`${s.label}: use de ${cm(s.min)} a ${cm(s.max)} cm.`); draw(); return; } patch({ size: n });
  } });
  const sizeName = h('span'), sizeRow = h('label', { class: 'pick' }, sizeName, size);
  const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
    const f = file.files?.[0]; file.value = ''; if (!f) return; const at = app.face, p = app.facePart; upload.disabled = true;
    try {
      const id = await S.images.upload(f), v = at ? { ...S.walls[at] } : null, old = v?.[p];
      // A parede escolhida pode ter mudado durante a leitura: a imagem vai para a do momento do envio.
      if (at && v) S.setFace(at, { ...v, [p]: { ...(old?.type === 'papel' ? old : { type: 'papel' as const }), image: id } });
      say(S.images.persistent ? 'Papel de parede aplicado.' : 'O navegador não gravou a imagem: ela vale até fechar a página. Exporte o layout para guardar.');
    } catch (e) { say((e as Error).message); } finally { upload.disabled = false; draw(); }
  } });
  const upload = btn('Enviar imagem', () => file.click(), { class: 'primary' }), gallery = h('div', { class: 'grid' });
  const tile = btn('Repetir', () => { const f = current(); if (f?.fit) { const { fit: _, ...rest } = f; set(rest); } }), mural = btn('Mural', () => { if (!current()?.fit) patch({ fit: 'mural' }); }, { title: 'Uma imagem só cobre toda a área, cortando o que sobrar' });
  const fit = h('div', { class: 'seg', role: 'group', 'aria-label': 'Encaixe da imagem' }, tile, mural);
  const drop = btn('Excluir esta imagem', () => {
    const id = current()?.image; if (!id) return; const others = S.usesOf(id).filter((n) => n !== S.active), here = Object.entries(S.walls).some(([k, v]) => (['low', 'high'] as const).some((p) => v[p]?.image === id && !(k === app.face && p === app.facePart)));
    if (others.length || here) { say(others.length ? `A imagem também está no layout "${others[0]}".` : 'A imagem também está em outra parede deste layout.'); return; }
    const { image: _, fit: __, ...rest } = current()!; set(rest); app.removeImage(id);
  }, { class: 'danger' });
  const lost = h('p', { class: 'hint' }, 'A imagem deste papel não está neste navegador, por isso a parede aparece como a original. Envie de novo ou importe o arquivo do layout.');
  const paper = h('div', { class: 'paper' }, lost, upload, file, gallery, fit);
  const wet = h('p', { class: 'hint' }, 'No box e junto à pia, papel comum, MDF e madeira não aguentam água.');
  const options = h('div', { class: 'options' }, h('h3', {}, 'Ajustes'), paper, sizeRow, colors, wet, drop);

  // ---------- Ações ----------
  const area = h('p', { class: 'hint' });
  const room = btn('Aplicar ao cômodo todo', () => { const f = face(); if (f) { S.setRoom(f.room, S.walls[f.id]); say(`Acabamento repetido em ${ROOMS.find((r) => r.id === f.room)!.label}. Use Desfazer para voltar atrás.`); } });
  const reset = btn('Voltar ao original', () => { if (app.face && S.walls[app.face]) S.setFace(app.face, {}); });
  const body = h('div', {}, h('div', { class: 'seg', role: 'group', 'aria-label': 'Área coberta' }, whole, cut), split, area, options, groups, h('div', { class: 'btns' }, room, reset));
  const el = h('div', { class: 'scroll walls', hidden: true }, pickFace, intro, body);

  let shown = false, pics = '';
  const draw = () => {
    if (el.hidden) return;
    if (!shown) { shown = true; for (const [id, img] of thumbs) img.src = finishSwatch(id, finishOf(id).color); }
    const f = face(), v = value(), c = current(), t = c && finishOf(c.type); pickFace.value = f?.id ?? ''; body.hidden = !f; intro.hidden = !!f; if (!f) return;
    press(whole, !v.split); press(cut, !!v.split); split.hidden = !v.split; height.value = String(cm(v.split ?? SPLIT.value)); press(up, app.facePart === 'high'); press(down, app.facePart === 'low');
    const [y0, y1] = bandOf(f, v, app.facePart); area.textContent = `Área ${v.split ? 'desta parte' : 'da parede'}: ${num1(faceArea(f, y0, y1))} m², sem portas e janelas.`;
    for (const [id, b] of cards) press(b, (c?.type ?? null) === id);
    options.hidden = !c; reset.disabled = !S.walls[f.id]; if (!c || !t) return;
    const isPaper = c.type === 'papel'; colors.hidden = isPaper; paper.hidden = !isPaper; drop.hidden = !isPaper || !c.image; fit.hidden = !c.image; lost.hidden = !c.image || !!S.images.get(c.image); wet.hidden = f.room !== 'banho' && f.room !== 'cozinha';
    sizeRow.hidden = !t.size || c.fit === 'mural';
    if (t.size) { sizeName.textContent = `${t.size.label} (cm)`; size.min = String(cm(t.size.min)); size.max = String(cm(t.size.max)); size.value = String(cm(c.size ?? t.size.value)); }
    if (isPaper) {
      press(tile, !c.fit); press(mural, !!c.fit); const all = S.images.all, k = all.map(([id]) => id).join();
      if (k !== pics || !gallery.childElementCount) {
        pics = k; const pic = (id: string | undefined, name: string, src: string) => h('button', { type: 'button', class: 'card', title: name, 'data-id': id ?? '', onclick: () => { const f = current(); if (!f || f.image === id) return; const { image: _, ...rest } = f; set(id ? { ...rest, image: id } : { type: 'papel', ...(rest.size ? { size: rest.size } : {}) }); } }, h('img', { alt: '', src, width: 58, height: 58 }), h('span', {}, name));
        gallery.replaceChildren(pic(undefined, 'Folhas', thumbs.get('papel')!.src), ...all.map(([id, i]) => pic(id, i.name, i.data)));
      }
      for (const b of gallery.children) press(b as HTMLElement, ((b as HTMLElement).dataset.id || undefined) === c.image);
    } else {
      const now = c.color ?? t.color; color.value = now; const list = c.type === 'ripado' ? [...WOOD, ...PAINTS.slice(0, 1)] : PAINTS, k = c.type === 'ripado' ? 'madeira' : 'tinta';
      if (k !== palette) { palette = k; dots.replaceChildren(...list.map(([n, x]) => h('button', { type: 'button', class: 'dot', title: n, 'aria-label': n, 'data-c': x, style: `background:${x}`, onclick: () => patch({ color: x }) }))); }
      for (const b of dots.children) press(b as HTMLElement, (b as HTMLElement).dataset.c === now);
    }
  };
  app.onFace = draw; S.images.on(draw);
  return { el, draw };
}
