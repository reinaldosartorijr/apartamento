/** Roda a análise fora da tela, para a câmera e os móveis não travarem. */
import { analyzeSteps, type ComfortInput } from './index';

const port = self as unknown as { postMessage(m: unknown): void; onmessage: ((e: MessageEvent<ComfortInput>) => void) | null };
port.onmessage = (e) => {
  const job = analyzeSteps(e.data); let last = 0;
  for (;;) {
    const r = job.next();
    if (r.done) { port.postMessage({ result: r.value }); return; }
    if (r.value - last > 0.03) { last = r.value; port.postMessage({ progress: r.value }); }
  }
};
