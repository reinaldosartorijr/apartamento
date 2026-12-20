# Apartamento 3D

Modelo do apartamento (Torre 2, final 10) feito a partir da planta em PDF, com acabamentos e móveis baseados no vídeo. Tudo roda no seu computador; nada é enviado para a internet.

**Para usar:** abra `apartamento-3d.html` com dois cliques.

## Controles

| Vista do alto | |
|---|---|
| Girar / deslocar / aproximar | arrastar / botão direito / roda do mouse |
| Mover móvel | arrastar (encosta sozinho na parede) |
| Girar | `R` (90°), `Shift + R` (15°) |
| Ajuste fino | setas (5 cm), `Shift` + setas (1 cm) |
| Duplicar / remover | `Ctrl/Cmd + D` / `Delete` |
| Desfazer / refazer | `Ctrl/Cmd + Z` / `Ctrl/Cmd + Shift + Z` |
| Abrir ou fechar porta | clicar na porta |

| Caminhar | |
|---|---|
| Andar / correr | `WASD` ou setas / `Shift` |
| Olhar | arrastar, ou clicar para prender o mouse (`Esc` solta) |
| Porta | `E` |

As mudanças são gravadas no navegador. Use **Nova ideia** para experimentar sem mexer no layout "Atual" e **Layout > Exportar arquivo** para guardar uma cópia.

## Móveis do quarto infantil

No catálogo, em **Quarto**, com as medidas que você informou:

| Móvel | Largura × profundidade × altura |
|---|---|
| Box de solteiro com grade | 188 × 88 × 60 cm (altura a definir) |
| Cama infantil com grade | 194 × 95 × 60 cm |
| Guarda-roupa de palhinha, 6 portas | 178,5 × 45 × 200 cm |
| Estante de aço vermelha | 77 × 25 × 77 cm |

Mesa e cadeira infantil, caminhão porta-carrinhos e cesto têm medidas de referência: confira antes de comprar.

## O que conferir com trena

As paredes seguem as cotas da planta. O que segue é **estimativa**:

- [ ] Pé-direito (usado: 2,50 m) e altura do forro do banho (2,24 m)
- [ ] Altura e peitoril das janelas (quartos: 1,00 a 2,20 m; área de serviço: 1,10 a 2,20 m) e da porta do terraço (2,15 m)
- [ ] Medidas de todos os móveis: cada um mostra "Medida estimada" até você corrigir ou clicar em **Conferi**
- [ ] Região do jantar e porta de entrada, que quase não aparecem no vídeo
- [ ] Altura das tomadas: a planta só diz baixa, média ou alta
- [ ] Direção exata da fachada (140°): botão **Ajustes**

A cidade vista da janela é genérica, e prédios vizinhos não fazem sombra no modelo.

## Para alterar o projeto

- `src/data/apartment.ts`: medidas do apartamento (pé-direito em `CEILING`)
- `src/data/currentLayout.ts`: móveis atuais
- `src/data/catalog.ts`: catálogo

```bash
npm install
npm run dev     # desenvolvimento
npm test        # confere medidas, móveis, circulação e sol
npm run build   # gera apartamento-3d.html
```
