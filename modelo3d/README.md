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
| Abrir ou fechar porta ou janela | clicar nela |

| Caminhar | |
|---|---|
| Andar / correr | `WASD` ou setas / `Shift` |
| Olhar | arrastar, ou clicar para prender o mouse (`Esc` solta) |
| Porta ou janela | `E` |

As mudanças são gravadas no navegador. Use **Nova ideia** para experimentar sem mexer no layout "Atual" e **Layout > Exportar arquivo** para guardar uma cópia.

## Conforto térmico

O botão **Conforto** calcula o dia inteiro e mostra, para a hora escolhida na barra do sol:

- **Mapa de calor** no piso: azul é confortável, cinza é o limite de conforto do dia, vermelho é quente demais.
- **Vento**: setas que seguem o ar. Setas claras e pequenas são ar quase parado; onde não há setas, ele está parado.
- **Bolsões**: regiões mais quentes que a média da casa e com ar parado. Em vermelho quando passam do limite de conforto, em âmbar quando não.
- **Marcadores**: números dos itens do **Diagnóstico** (gargalos, sol pelo vidro, ventilador mal apontado). Clique em um item para ir até ele.

Em **Cenário** você muda o dia, as janelas, as persianas, o vento, os ventiladores e o exaustor do banho (começa desligado). Janelas dos quartos, janela da cozinha, porta do terraço e persianas têm cada uma a sua linha, com três opções: aberta o dia todo, fechada o dia todo e **Personalizado**, em que você escolhe o horário e quanto abre ou desce. Horários iguais valem o dia todo.

Clique em uma janela ou na porta do terraço (ou tecla **E** ao caminhar) para abrir ou fechar. Com **Conforto** desligado, só o clique vale, como nas outras portas. Com ele ligado, as folhas seguem o cenário e a hora, e o clique fecha só aquela; clique de novo, ou troque a opção da linha dela, para ela voltar a seguir o cenário. As persianas seguem o cenário sempre. A planta não mostra qual folha de cada janela corre: o modelo move a de dentro.

**Restaurar cenário padrão** desfaz tudo isso sem mexer em móveis, nas outras portas ou na data. O ar dos ventiladores de teto passa pelas portas abertas. Mova um móvel ou abra uma porta e a conta é refeita em alguns segundos. Aperte ▶ na barra do sol para ver o calor andar pela casa.

Para simular o dia de hoje, escolha a data de hoje na barra do sol e, em **Cenário > Temperatura**, use **Informada por mim** para digitar a mínima e a máxima. Em outras datas a opção fica bloqueada e a conta volta à temperatura estimada. Os valores digitados valem só no próprio dia.

É uma **estimativa para comparar ideias**, não uma medição. O que ela não vê:

- calor que sobe e fica junto ao teto (a conta é vista de cima);
- prédios vizinhos, umidade e o calor dos apartamentos de cima, de baixo e do lado;
- ar de fora puxado por um ventilador encostado na janela;
- o hall do prédio, que é só aproximado quando a porta de entrada está aberta.

Temperatura do dia, vento, vazão do exaustor, alcance do ventilador pelas portas, potência e horário dos aparelhos são **estimados** e ficam em `src/data/climate.ts`. Não encontrei dado confirmado do vento da região. Para conferir, deixe um termômetro na escrivaninha e outro no dormitório 1 por alguns dias e compare os horários de pico.

### Ideia pronta: mais fresco

**Layout > Ideia pronta: mais fresco** cria o layout "Mais fresco" (o "Atual" não muda), liga o Conforto e troca o cenário. Em **Conforto > Cenário**, **Usar o plano mais fresco** troca só o cenário, sem mexer nos móveis. Dia, vento e temperatura informada ficam como estavam.

O plano:

- janelas e porta do terraço abertas só das 20h às 10h;
- persianas dos quartos descidas das 5h às 18h;
- ventiladores ligados e exaustor desligado.

Os móveis são os de hoje, mais:

- 8 ventiladores de teto compactos, um em cada ponto de luz menos o do banho (no banho o forro deixaria as pás baixas demais);
- 4 climatizadores evaporativos: escrivaninha, estar, dormitório 1 e dormitório 2;
- um circulador na escrivaninha e um ventilador de parede na cabeceira da cama;
- uma cortina blackout cobrindo toda a porta do terraço, no lugar das duas cortinas finas.

Na simulação do 21 de dezembro, num dia típico, a média dos cômodos cai de 27,7 °C para 23,6 °C e o pico cai de 31,1 °C para 25,3 °C. Num dia muito quente, a média cai de 32,4 °C para 27,7 °C. Os climatizadores são o que mais esfria, seguidos dos ventiladores de teto. Os dois valores são estimados, e o climatizador também deixa o ar mais úmido. Fechar as janelas de dia só ajuda com tudo isso instalado: sem os aparelhos, é melhor deixar tudo aberto e só descer as persianas de manhã. Testei e descartei rolô na janela da área de serviço e blackout nos quartos, porque seguram o ar. A cortina do terraço o modelo trata como sempre fechada: na prática, feche-a nas horas de sol.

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
- [ ] Potência e horário de uso dos aparelhos, usados em **Conforto**
- [ ] Vazão do exaustor do banho (estimada em 80 m³/h): veja a etiqueta e corrija `EXHAUST` em `src/data/climate.ts`

A cidade vista da janela é genérica, e prédios vizinhos não fazem sombra no modelo.

## Para alterar o projeto

- `src/data/apartment.ts`: medidas do apartamento (pé-direito em `CEILING`)
- `src/data/currentLayout.ts`: móveis atuais
- `src/data/catalog.ts`: catálogo
- `src/data/climate.ts`: clima, vento e calor dos aparelhos

```bash
npm install
npm run dev     # desenvolvimento
npm test        # confere medidas, móveis, circulação, sol e conforto
npm run build   # gera apartamento-3d.html
```
