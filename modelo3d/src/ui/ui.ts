/** Interface em HTML. Textos vindos de arquivos entram sempre por textContent. */
import { ROOMS, roomAt } from '../data/apartment';
import { CATALOG, CATEGORIES, typeOf, type TypeId } from '../data/catalog';
import type { Item } from '../data/currentLayout';
import { COOL_ITEMS, COOL_SCENARIO, OFFICE_ITEMS, OFFICE_SCENARIO, SERVICE_AC_ITEMS, SOCIAL_AC_SCENARIO, TERRACE_AC_ITEMS, type ScenarioPlan } from '../data/ideas';
import { SITE } from '../data/site';
import { WALKER, loadStature, readStature, saveStature } from '../data/walker';
import { warnings } from '../editor/rules';
import { BASE } from '../editor/store';
import { partName } from '../scene/parts';
import { ICONS } from '../scene/overlays';
import { fmtHour, sunDay } from '../sun/sun';
import type { App, WallMode } from '../app';
import { comfortLegend, comfortPanel } from './comfort';
import { btn, h } from './dom';
import { wallsPanel } from './walls';

const cm = (v: number) => Math.round(v * 1000) / 10;
const labelOf = (i: Item) => i.name ?? typeOf(i.type).label;

export function mountUI(root: HTMLElement, app: App) {
  const S = app.store;
  const toast = h('div', { class: 'toast', role: 'status' }); let tt = 0;
  const say = (m: string) => { toast.textContent = m; toast.classList.add('on'); clearTimeout(tt); tt = window.setTimeout(() => toast.classList.remove('on'), 3200); };

  app.onNotice = say;

  // ---------- Cabeçalho ----------
  const select = h('select', { 'aria-label': 'Layout', onchange: () => S.switchTo(select.value) });
  const undo = btn('Desfazer', () => S.undo(), { title: 'Ctrl/Cmd + Z' }), redo = btn('Refazer', () => S.redo(), { title: 'Ctrl/Cmd + Shift + Z' });
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
    const f = file.files?.[0]; file.value = ''; if (!f) return;
    try { say(`Layout "${S.import(await f.text())}" importado.`); } catch (e) { say((e as Error).message); }
  } });
  const save = () => {
    const a = h('a', { href: URL.createObjectURL(new Blob([S.export()], { type: 'application/json' })), download: `${S.active.normalize('NFD').replace(/[^\w-]+/g, '-').toLowerCase()}.json` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  /** Cria o layout da ideia, aplica o cenário dela e abre o Conforto. */
  const useIdea = (name: string, items: Item[], plan: ScenarioPlan, what: string) => {
    const n = S.addIdea(name, items); app.applyScenario(plan); if (!app.comfort.on) app.comfort.toggle(true); tab(2); refresh(); menu.open = false;
    say(`Layout "${n}" criado e cenário trocado: ${what}. Volte em Conforto > Restaurar cenário padrão.`);
  };
  const SOCIAL = 'janela da cozinha e porta do terraço fechadas das 11h às 23h, persianas descidas das 5h às 9h';
  const menu = h('details', { class: 'menu' }, h('summary', {}, 'Layout'), h('div', { class: 'pop' },
    btn('Exportar arquivo', save), btn('Importar arquivo', () => file.click()),
    btn('Restaurar móveis originais', () => { S.restore(); say('Móveis e paredes originais de volta. Use Desfazer para voltar atrás.'); }, { title: 'Também devolve as paredes ao acabamento original' }),
    btn('Voltar paredes ao original', () => { S.resetWalls(); say('Paredes originais de volta. Use Desfazer para voltar atrás.'); }),
    btn('Ideia pronta: mais fresco', () => useIdea('Mais fresco', COOL_ITEMS, COOL_SCENARIO, 'janelas das 20h às 10h, persianas das 5h às 18h'), { title: 'Ventiladores de teto, climatizadores e blackout, mais o plano de janelas e persianas que deixou a casa mais fresca na simulação' }),
    btn('Ideia pronta: quarto e escritório', () => useIdea('Quarto e escritório', OFFICE_ITEMS, OFFICE_SCENARIO, 'janelas abertas, persianas descidas das 5h às 9h'), { title: 'Dormitório 1 para o casal dormir e uma pessoa trabalhar, dormitório 2 para uma criança pequena, canto alemão no jantar e um ar-condicionado portátil em cada quarto' }),
    btn('Ideia pronta: ar na área de serviço', () => useIdea('Ar na área de serviço', SERVICE_AC_ITEMS, SOCIAL_AC_SCENARIO, SOCIAL), { title: 'Quarto e escritório, mais um ar portátil de 12.000 BTU/h junto à janela da área de serviço: esfria a cozinha e o jantar' }),
    btn('Ideia pronta: ar na porta do terraço', () => useIdea('Ar na porta do terraço', TERRACE_AC_ITEMS, SOCIAL_AC_SCENARIO, SOCIAL), { title: 'Quarto e escritório, mais um ar portátil de 12.000 BTU/h no canto da porta do terraço: esfria mais o sofá' }),
  ));
  let armed = 0;
  const del = btn('Excluir este layout', () => {
    if (!armed) { armed = window.setTimeout(() => { armed = 0; del.textContent = 'Excluir este layout'; }, 3500); del.textContent = 'Confirmar exclusão'; return; }
    clearTimeout(armed); armed = 0; del.textContent = 'Excluir este layout'; const n = S.active; S.deleteActive(); say(`Layout "${n}" excluído.`);
  }, { class: 'danger' });
  menu.querySelector('.pop')!.append(del);
  const naming = h('form', { class: 'naming', hidden: true, onsubmit: (e: Event) => { e.preventDefault(); const n = S.saveAs(nameIn.value); naming.hidden = true; say(`Layout "${n}" criado. O original não muda.`); } });
  const nameIn = h('input', { 'aria-label': 'Nome do novo layout', maxlength: 60, required: true }); naming.append(nameIn, h('button', { type: 'submit', class: 'primary' }, 'Criar'));
  const fresh = btn('Nova ideia', () => { naming.hidden = !naming.hidden; if (!naming.hidden) { nameIn.value = S.freeName('Ideia'); nameIn.select(); nameIn.focus(); } }, { title: 'Copia o layout atual para experimentar' });
  const head = h('header', { class: 'bar head' }, h('strong', {}, 'Apartamento 3D'), select, fresh, naming, undo, redo, menu, file);

  // ---------- Modo ----------
  const mTop = btn('Vista do alto', () => app.setMode('topo')), mWalk = btn('Caminhar', () => { app.setMode('caminhar'); });
  const modes = h('nav', { class: 'bar modes seg', 'aria-label': 'Modo de visualização' }, mTop, mWalk);

  // ---------- Painel esquerdo ----------
  const cat = h('div', { class: 'scroll' }), list = h('div', { class: 'scroll', hidden: true }), comfort = comfortPanel(app), walls = wallsPanel(app, say);
  const tCat = btn('Catálogo', () => { tab(0); refresh(); }), tList = btn('No local', () => { tab(1); refresh(); }, { title: 'Móveis no apartamento' }), tHeat = btn('Conforto', () => { if (!app.comfort.on) app.comfort.toggle(true); tab(2); refresh(); });
  const tWalls = btn('Paredes', () => { tab(3); refresh(); }, { title: 'Pintura, papel de parede e revestimentos' });
  const tab = (n: number) => {
    walls.el.hidden = n !== 3; tWalls.setAttribute('aria-pressed', String(n === 3)); root.dataset.painting = String(n === 3); if (app.painting !== (n === 3)) app.setPainting(n === 3); else walls.draw();
    cat.hidden = n !== 0; list.hidden = n !== 1; comfort.hidden = n !== 2; tCat.setAttribute('aria-pressed', String(n === 0)); tList.setAttribute('aria-pressed', String(n === 1)); tHeat.setAttribute('aria-pressed', String(n === 2)); };
  const side = h('aside', { class: 'panel side' }, h('div', { class: 'seg' }, tCat, tList, tWalls, tHeat), cat, list, walls.el, comfort); tab(0);
  const thumbs = new Map<TypeId, HTMLImageElement>();
  for (const c of CATEGORIES) {
    const grid = h('div', { class: 'grid' });
    for (const [id, t] of Object.entries(CATALOG) as [TypeId, (typeof CATALOG)[TypeId]][]) if (t.cat === c) {
      const img = h('img', { alt: '', width: 64, height: 64 }); thumbs.set(id, img);
      grid.append(h('button', { type: 'button', class: 'card', title: `${cm(t.w)} × ${cm(t.d)} × ${cm(t.h)} cm`, onclick: () => { app.addType(id); if (app.mode === 'caminhar') say(`${t.label} adicionado à sua frente.`); } }, img, h('span', {}, t.label)));
    }
    cat.append(h('details', { open: c === 'Conforto térmico' || c === 'Sala' }, h('summary', {}, c), grid));
  }
  setTimeout(() => { try { for (const [id, url] of app.thumbnails()) thumbs.get(id)!.src = url; } catch (e) { console.warn('Miniaturas indisponíveis', e); } }, 300);

  const drawList = () => {
    list.replaceChildren();
    const groups = new Map<string, Item[]>(); for (const i of S.items) { const r = roomAt(i.x, i.z)?.label ?? 'Fora dos cômodos'; groups.set(r, [...(groups.get(r) ?? []), i]); }
    for (const r of [...ROOMS.map((r) => r.label), 'Fora dos cômodos']) {
      const g = groups.get(r); if (!g) continue; list.append(h('h3', {}, r));
      for (const i of g) { const w = warnings(i, S.items).length; list.append(h('button', { type: 'button', class: 'row', 'aria-pressed': S.selected === i.id, onclick: () => { if (app.mode !== 'topo') app.setMode('topo'); S.select(i.id); } }, h('span', {}, labelOf(i)), w ? h('i', { class: 'warn', title: 'Tem aviso' }, '!') : null)); }
    }
    if (!S.items.length) list.append(h('p', { class: 'hint' }, 'Nenhum móvel neste layout. Adicione pelo catálogo.'));
  };

  // ---------- Inspetor ----------
  const insp = h('aside', { class: 'panel insp', 'aria-label': 'Móvel selecionado' });
  const field = (label: string, value: number, set: (m: number) => void, min = 1, max = 400) => {
    const i = h('input', { type: 'number', value: cm(value), min, max, step: 1, onchange: () => { const v = Number(i.value); if (i.value === '' || !Number.isFinite(v) || v < min || v > max) { say(`${label}: use de ${min} a ${max} cm.`); i.value = String(cm(value)); return; } if (Math.abs(v / 100 - value) > 1e-4) set(v / 100); } });
    return h('label', { class: 'num' }, label, i);
  };
  /** Campos de cor em uso e o que estava desenhado junto deles. */
  let drawn: { key: string; color: HTMLInputElement; cushion: HTMLInputElement | null; was: string } | null = null;
  const drawInsp = () => {
    const i = S.current; insp.hidden = !i || app.mode !== 'topo'; if (!i) { drawn = null; return; }
    const t = typeOf(i.type), w = warnings(i, S.items), parts = app.partsState(i.id);
    // O Safari avisa a cada cor tocada, com o seletor ainda aberto; recriar o campo o desligaria. Se só a cor mudou, o campo fica.
    const key = JSON.stringify([{ ...i, color: 0, cushion: 0 }, w, parts]), cushionNow = i.cushion ?? t.cushion ?? '', was = `${i.color} ${cushionNow}`;
    if (drawn?.key === key && drawn.was !== was) { drawn.was = was; drawn.color.value = i.color; if (drawn.cushion) drawn.cushion.value = cushionNow; return; }
    const name = h('input', { class: 'name', value: labelOf(i), 'aria-label': 'Nome', maxlength: 80, onchange: () => S.patch(i.id, { name: name.value.trim() || undefined }) });
    const color = h('input', { type: 'color', value: i.color, onchange: () => S.patch(i.id, { color: color.value }) });
    const cushion = t.cushion ? h('input', { type: 'color', value: i.cushion ?? t.cushion, onchange: () => S.patch(i.id, { cushion: cushion!.value }) }) : null;
    drawn = { key, color, cushion, was };
    insp.replaceChildren(
      h('div', { class: 'title' }, name, btn('×', () => S.select(null), { class: 'x', 'aria-label': 'Fechar' })),
      i.estimated ? h('p', { class: 'est' }, h('span', {}, 'Medida estimada pelo vídeo. Confira com trena.'), btn('Conferi', () => S.patch(i.id, { estimated: undefined }))) : h('span', { class: 'hint' }, t.cat),
      h('div', { class: 'nums' }, field('Largura', i.w, (v) => app.resize3({ w: v })), field('Profund.', i.d, (v) => app.resize3({ d: v })), field('Altura', i.h, (v) => app.resize3({ h: v }), 1, 250),
        t.mount === 'parede' || t.mount === 'apoio' ? field('Do piso', i.y, (v) => app.resize3({ y: v }), 0, 240) : null),
      h('label', { class: 'color' }, cushion ? 'Cor da madeira' : 'Cor', color),
      ...(cushion ? [h('label', { class: 'color' }, 'Cor da almofada', cushion)] : []),
      t.mount === 'teto' ? h('p', { class: 'hint' }, 'Preso a um ponto de luz do teto. Arraste para trocar de ponto.')
        : t.mount === 'parede' ? h('p', { class: 'hint' }, 'Arraste: encosta e gira na parede mais próxima.')
        : h('div', { class: 'btns' }, btn('Girar 90°', () => app.rotate(90), { title: 'R' }), btn('Girar 15°', () => app.rotate(15), { title: 'Shift + R' })),
      ...(parts ? [h('div', { class: 'btns' }, btn(parts.open ? 'Fechar portas e gavetas' : 'Abrir portas e gavetas', () => app.toggleParts(i.id), { title: 'E. Para abrir uma só, clique nela' }))] : []),
      h('div', { class: 'btns' }, btn('Duplicar', () => app.duplicate(), { title: 'Ctrl/Cmd + D' }), btn('Remover', () => S.remove(i.id), { class: 'danger', title: 'Delete' })),
      w.length ? h('ul', { class: 'warns' }, ...w.map((x) => h('li', {}, x))) : h('p', { class: 'ok' }, 'Cabe no lugar, sem conflitos.'),
    );
  };

  app.onParts = drawInsp;

  // ---------- Exibição ----------
  const toggle = (label: string, get: () => boolean, set: (v: boolean) => void, title = '') => { const b = btn(label, () => { set(!get()); refresh(); }, { title }); refreshers.push(() => b.setAttribute('aria-pressed', String(get()))); return b; };
  const refreshers: (() => void)[] = []; const refresh = () => refreshers.forEach((f) => f());
  const wallSeg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Altura das paredes' });
  for (const [id, l] of [['altas', 'Paredes altas'], ['auto', 'Automáticas'], ['baixas', 'Baixas']] as [WallMode, string][]) { const b = btn(l, () => { app.wallMode = id; app.applyWalls(true); app.dirty(); refresh(); }); refreshers.push(() => b.setAttribute('aria-pressed', String(app.wallMode === id))); wallSeg.append(b); }
  const L = app.layers; let structure = false;
  const legend = h('div', { class: 'legend panel', hidden: true });
  const drawLegend = () => {
    const dot = (c: string, t: string) => h('span', { class: 'k' }, h('i', { style: `background:${c}` }), t), k: Node[] = [];
    if (L.electric.visible) k.push(...Object.values(ICONS).map((i) => dot(i.color, i.label)));
    if (L.hydraulic.visible) k.push(dot('#ffe100', 'Não perfurar o piso'), dot('#39d353', 'Shaft: não perfurar'), dot('#3b1fff', 'Água fria'), dot('#0a9a0a', 'Esgoto'), dot('#ff8800', 'Gás'));
    if (structure) k.push(dot('#7dbcff', 'Parede estrutural: não abrir nem retirar'), dot('#f4f07a', 'Bloco acústico'), dot('#f46bf0', 'Gesso acartonado'), dot('#9ddf8f', 'Shaft'));
    if (app.comfort.on) k.push(comfortLegend(app));
    legend.hidden = !k.length; legend.replaceChildren(...k);
  };
  refreshers.push(drawLegend);
  let limit = NaN; app.comfort.onResult = () => { const l = app.comfort.result?.limit ?? NaN; if (l !== limit) { limit = l; drawLegend(); } };
  const view = h('section', { class: 'bar view', 'aria-label': 'Exibição' }, wallSeg,
    toggle('Móveis', () => app.showItems, (v) => { app.showItems = v; app.sync(); }),
    toggle('Medidas', () => L.labels.visible, (v) => { L.labels.visible = v; }, 'Nome e medidas dos cômodos'),
    toggle('Trena', () => app.measuring, (v) => { if (v && app.painting) tab(0); app.measuring = v; if (v) { if (app.mode !== 'topo') app.setMode('topo'); app.measuring = true; say('Clique em dois pontos para medir.'); } else L.clearTape(); }),
    toggle('Paredes', () => app.painting, (v) => tab(v ? 3 : 0), 'Pintar e revestir paredes'),
    toggle('Elétrica', () => L.electric.visible, (v) => { L.electric.visible = v; }),
    toggle('Hidráulica', () => L.hydraulic.visible, (v) => { L.hydraulic.visible = v; }),
    toggle('Estrutura', () => structure, (v) => { structure = v; if (v && app.painting) tab(0); app.house.setHighlight(v); }),
    toggle('Persianas', () => app.comfort.scenario.shutters !== 'abertas', (v) => app.comfort.setScenario({ shutters: v ? 'fechadas' : 'abertas' }), 'Persianas de enrolar dos quartos. Mais opções em Conforto > Cenário'),
    toggle('Conforto', () => app.comfort.on, (v) => { app.comfort.toggle(v); tab(v ? 2 : 0); }, 'Calor, vento e gargalos ao longo do dia'),
    btn('De cima', () => { app.topView(); }, { class: 'top-only' }), btn('Centralizar', () => app.homeView(), { class: 'top-only' }));

  // ---------- Sol ----------
  const pad = (n: number) => String(n).padStart(2, '0');
  const dIn = h('input', { type: 'date', 'aria-label': 'Data', onchange: () => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(dIn.value); if (m) { app.date = { y: +m[1], m: +m[2], d: +m[3] }; app.setSun(); } } });
  const tIn = h('input', { type: 'range', min: 0, max: 1439, step: 5, 'aria-label': 'Hora', oninput: () => { app.hour = Number(tIn.value) / 60; app.setSun(); } });
  const clock = h('output', { class: 'clock' }), info = h('span', { class: 'hint sun-info' });
  const play = btn('▶', () => { app.playing = !app.playing; play.textContent = app.playing ? '❚❚' : '▶'; }, { 'aria-label': 'Animar o dia', title: 'Animar o dia' });
  const day = (m: number, d: number) => () => { app.date = { y: app.date.y, m, d }; app.setSun(); };
  const lights = btn('Luzes: auto', () => { app.lights = app.lights === 'auto' ? 'on' : app.lights === 'on' ? 'off' : 'auto'; lights.textContent = `Luzes: ${{ auto: 'auto', on: 'acesas', off: 'apagadas' }[app.lights]}`; app.setSun(); });
  const az = h('input', { type: 'range', min: 100, max: 180, step: 1, value: app.facade, 'aria-label': 'Direção da fachada', oninput: () => { app.facade = Number(az.value); azOut.textContent = `${az.value}°`; app.setSun(); try { localStorage.setItem('apartamento-3d:fachada', az.value); } catch { /* segue sem gravar */ } } });
  const azOut = h('output', {}, `${app.facade}°`);
  try { const v = Number(localStorage.getItem('apartamento-3d:fachada')); if (v >= 100 && v <= 180) { app.facade = v; az.value = String(v); azOut.textContent = `${v}°`; } } catch { /* usa o padrão */ }
  const adjust = h('details', { class: 'menu up' }, h('summary', {}, 'Ajustes'), h('div', { class: 'pop' },
    h('label', {}, 'Fachada ', azOut, az), h('p', { class: 'hint' }, '135° é sudeste exato. Ajuste até o sol do modelo bater com o real.')));
  const sun = h('section', { class: 'bar sun', 'aria-label': 'Sol' }, play, clock, tIn, dIn, btn('Verão', day(12, 21)), btn('Inverno', day(6, 21)), lights, adjust, info);
  let key = '', sd = sunDay(app.date, SITE, app.facade);
  app.onSun = () => {
    const k = JSON.stringify([app.date, app.facade]); if (k !== key) { key = k; sd = sunDay(app.date, SITE, app.facade); dIn.value = `${app.date.y}-${pad(app.date.m)}-${pad(app.date.d)}`; app.comfort.onChange(); }
    clock.textContent = fmtHour(Math.floor(app.hour * 60 + 1e-6) / 60); tIn.value = String(Math.round(app.hour * 60));
    info.textContent = `Sol na fachada: ${sd.facade.map(([a, b]) => `${fmtHour(a)} às ${fmtHour(b)}`).join(', ') || 'nenhum'} · nasce ${fmtHour(sd.rise)}, põe ${fmtHour(sd.set)}`;
  };

  // ---------- Bússola, dicas, caminhada ----------
  const compass = h('div', { class: 'compass', title: 'Norte', 'aria-hidden': true }); compass.innerHTML = '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22"/><path d="M24 6l6 18H18z" class="n"/><path d="M24 42l-6-18h12z" class="s"/></svg><b>N</b>';
  const needle = compass.querySelector('svg')!, north = compass.querySelector('b')!;
  const tip = h('div', { class: 'tip', hidden: true }); app.onTip = (t, x, y) => { tip.hidden = !t; if (t) { tip.textContent = t; tip.style.transform = `translate(${Math.min(x + 14, innerWidth - 230)}px, ${y + 16}px)`; } };
  const cross = h('div', { class: 'cross', 'aria-hidden': true }), prompt = h('div', { class: 'prompt', role: 'status' });
  const rooms = h('nav', { class: 'bar rooms', 'aria-label': 'Ir para o cômodo' }, ...ROOMS.map((r) => btn(r.label.split(' /')[0], () => app.goTo(r.id))));
  const fmtHeight = (m: number) => m.toFixed(2).replace('.', ',');
  const heightIn = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'opcional', 'aria-label': 'Sua altura', autocomplete: 'off' });
  const showHeight = () => { heightIn.value = app.stature == null ? '' : fmtHeight(app.stature); };
  const applyHeight = () => {
    const read = readStature(heightIn.value);
    if (!read.ok) { say(`Sua altura: use de ${fmtHeight(WALKER.min)} m a ${fmtHeight(WALKER.max)} m.`); showHeight(); return; }
    app.setStature(read.stature); saveStature(localStorage, read.stature); showHeight();
  };
  heightIn.addEventListener('change', applyHeight);
  heightIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyHeight(); heightIn.blur(); } });
  const heightBar = h('div', { class: 'bar walk-height' }, h('label', {}, 'Sua altura ', heightIn, ' m'), h('span', { class: 'hint' }, 'Opcional. A caminhada usa essa altura.'));
  app.setStature(loadStature(localStorage)); showHeight();
  // Procurar o móvel na mira percorre a cena: algumas vezes por segundo bastam.
  let aimed: ReturnType<App['aim']> = null, aimAt = 0;
  app.onFrame = () => {
    const look = app.mode === 'topo' ? app.orbit.target.clone().sub(app.topCam.position) : null;
    const lx = look ? look.x : -Math.sin(app.walk.yaw), lz = look ? look.z : -Math.cos(app.walk.yaw);
    const head = app.facade + (Math.atan2(lx, -lz) * 180) / Math.PI; needle.style.transform = `rotate(${-head}deg)`;
    const a = (-head * Math.PI) / 180; north.style.transform = `translate(${Math.sin(a) * 30}px, ${-Math.cos(a) * 30}px)`;
    if (app.mode === 'caminhar') {
      if (performance.now() - aimAt > 120) { aimAt = performance.now(); aimed = app.aim(); }
      const d = aimed ? null : app.doorNear(), door = d ? app.house.doors.get(d)! : null, locked = document.pointerLockElement === app.renderer.domElement;
      const t = app.painting ? 'WASD ou setas andam · arraste para olhar · clique em uma parede para mudar o acabamento' : aimed ? `E: ${aimed.part.open ? 'fechar' : 'abrir'} ${partName(aimed.part.kind)} · ${labelOf(aimed.item)}` : door?.slide && !door.plan ? `${door.label}: fechada pelo cenário neste horário` : door ? `E: ${door.open ? 'fechar' : 'abrir'} ${door.label.charAt(0).toLowerCase()}${door.label.slice(1)}` : locked ? '' : 'WASD ou setas andam · arraste para olhar · clique para prender o mouse (Esc solta)';
      if (prompt.textContent !== t) prompt.textContent = t;
    }
  };
  app.onMode = () => { const t = app.mode === 'topo'; root.dataset.mode = app.mode; mTop.setAttribute('aria-pressed', String(t)); mWalk.setAttribute('aria-pressed', String(!t)); drawInsp(); refresh(); if (!t) { tip.hidden = true; app.renderer.domElement.focus({ preventScroll: true }); } };

  // ---------- Teclado ----------
  const typing = () => { const a = document.activeElement; return a instanceof HTMLInputElement || a instanceof HTMLSelectElement || a instanceof HTMLTextAreaElement; };
  addEventListener('keydown', (e) => {
    if (typing()) { if (e.key === 'Escape') (document.activeElement as HTMLElement).blur(); return; }
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? S.redo() : S.undo(); return; }
    if (mod && e.code === 'KeyY') { e.preventDefault(); S.redo(); return; }
    if (e.key === 'Escape' && app.painting) { tab(0); refresh(); return; }
    if (app.mode === 'caminhar') {
      if (mod) return; if (/^(Key[WASD]|Arrow|Shift)/.test(e.code)) { app.walk.keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); }
      if (e.code === 'KeyE' && !e.repeat) app.use(); return;
    }
    if (e.key === 'Escape') { if (app.measuring) { app.measuring = false; L.clearTape(); refresh(); } else S.select(null); return; }
    if (!S.current) return;
    if (mod && e.code === 'KeyD') { e.preventDefault(); app.duplicate(); } else if (mod) return;
    else if (e.code === 'KeyE') { if (!e.repeat) app.toggleParts(S.current.id); }
    else if (e.code === 'KeyR') app.rotate(e.shiftKey ? 15 : 90);
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); S.remove(S.current.id); }
    else if (e.key.startsWith('Arrow')) { e.preventDefault(); const s = e.shiftKey ? 0.01 : 0.05; app.nudge(e.key === 'ArrowLeft' ? -s : e.key === 'ArrowRight' ? s : 0, e.key === 'ArrowUp' ? -s : e.key === 'ArrowDown' ? s : 0); }
  });
  addEventListener('keyup', (e) => app.walk.keys.delete(e.code)); addEventListener('blur', () => app.walk.keys.clear());
  addEventListener('pointerdown', (e) => { for (const d of root.querySelectorAll<HTMLDetailsElement>('details.menu[open]')) if (!d.contains(e.target as Node)) d.open = false; });

  let warned = false;
  const sync = () => {
    select.replaceChildren(...S.names.map((n) => h('option', { value: n, selected: n === S.active }, n))); undo.disabled = !S.canUndo; redo.disabled = !S.canRedo; del.hidden = S.active === BASE;
    drawList(); drawInsp(); walls.draw(); if (!S.persistent && !warned) { warned = true; say('O navegador bloqueou a gravação. Use Exportar para guardar o layout.'); }
  };
  S.on(sync);
  // As persianas também mudam pelo cenário: o botão da barra acompanha.
  const paint = app.comfort.onChange; app.comfort.onChange = () => { paint(); refresh(); };
  root.append(head, modes, side, insp, legend, h('div', { class: 'foot' }, heightBar, rooms, view, sun), compass, cross, prompt, tip, toast);
  // O painel acompanha a largura do cabeçalho, que muda com a fonte do navegador; o campo de Nova ideia não conta.
  const align = () => { if (naming.hidden) root.style.setProperty('--side', `${head.getBoundingClientRect().width}px`); if (side.offsetWidth) app.setSide(side.offsetWidth); };
  const watch = new ResizeObserver(align); watch.observe(head); watch.observe(side);
  sync(); app.onMode(); app.setSun(); align();
}
