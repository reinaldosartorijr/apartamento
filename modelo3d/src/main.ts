import './ui/style.css';
import { App } from './app';
import { mountUI } from './ui/ui';

const root = document.getElementById('app')!;
try {
  const stage = document.createElement('div'); stage.className = 'stage'; root.append(stage);
  const app = new App(stage);
  mountUI(root, app);
  if (import.meta.env.DEV) (window as any).app = app;
} catch (e) {
  console.error(e);
  root.innerHTML = '<p class="fatal">Não foi possível iniciar o 3D. Ative a aceleração gráfica (WebGL 2) do navegador e recarregue a página.</p>';
}
