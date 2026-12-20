/** Criação de elementos. Textos entram sempre como texto, nunca como HTML. */
export type Attrs = Record<string, unknown>;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: (Node | string | null)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') e.className = String(v); else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, String(v));
  }
  e.append(...kids.filter((k): k is Node | string => k !== null)); return e;
}
export const btn = (label: string, on: () => void, a: Attrs = {}) => h('button', { type: 'button', onclick: on, ...a }, label);
