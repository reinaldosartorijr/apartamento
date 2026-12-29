# Research: Aspirador robô com torre no catálogo

## Tipo e fixação

**Decision**: Tipo novo `aspirador-robo`, rótulo **Aspirador robô**, grupo **Cozinha e serviço**, fixação de piso.

**Rationale**: O grupo é o do pedido. O identificador fica gravado nos arranjos, por isso é definitivo, e os outros são em português. A primeira versão desta especificação usava `robot-vacuum`, que nunca chegou a funcionar nem à `main`; nenhum arranjo salvo depende dele.

**Alternatives considered**:
- Manter `robot-vacuum`. Rejeitado: seria o único identificador em inglês, e depois não poderia mais ser trocado.
- Fixação de parede, para a torre virar sozinha para dentro do cômodo. Rejeitado: a fixação de parede é para itens pendurados, e a torre também pode ficar ao lado de um móvel.

## Forma da referência

**Decision**: Torre com o robô encaixado, em um item só.

**Rationale**: O dono confirmou que a referência é um robô com torre. O aparelho passa quase todo o tempo na base, e é ela que ocupa espaço fixo.

**Alternatives considered**:
- Só o disco de 35 × 35 × 9,5 cm, como na primeira versão. Rejeitado: não é a referência, e quem caminha passaria por cima, porque a caminhada só considera móveis com mais de 15 cm.
- Torre e robô como dois itens. Rejeitado: obrigaria a mover os dois e não ajuda a decidir onde a base cabe.

## Medida de referência

**Decision**: 0,35 m de largura, 0,50 m de profundidade e 0,50 m de altura, com o robô encaixado. Cor `#f4f4f2`.

**Rationale**: Sem marca nem modelo, a medida arredonda aparelhos à venda, consultados em 29/12/2026:

| Aparelho | Base (cm) | Robô (cm) |
|---|---|---|
| [Roborock Qrevo S](https://roborockstore.com.au/products/qrevo-s) | 34 × 48,7 × 52,1 | 35 × 35,3 × 9,65 |
| [Xiaomi X20+](https://www.mi.com/sa-en/support/faq/details/KA-226748/) | 42,7 × 34 × 58,6 | 35 × 35 × 9,7 |

Os fabricantes não dizem qual número é largura e qual é profundidade. A ordem acima é a mais provável. O branco `#f4f4f2` já é usado no tanque.

**Alternatives considered**:
- Copiar um dos dois aparelhos. Rejeitado: o dono não escolheu um modelo.
- Branco puro `#ffffff`. Rejeitado: nenhum móvel usa, e ele perde o relevo na luz do modelo.

## Espaço ocupado

**Decision**: Sólido e sem a permissão de encaixar sob mesas (`tucks`). Nenhuma regra muda.

**Rationale**: Com 50 cm de altura, o aspirador já bloqueia a caminhada e gera aviso pelas regras atuais. O modelo trata como "mesa" também móveis fechados, como o balcão com portas e a lava e seca. Com `tucks`, o aspirador poderia entrar escondido dentro de um deles, sem aviso.

**Alternatives considered**:
- `tucks`, como no gabinete gamer. Rejeitado pelo motivo acima. O custo é um aviso a mais embaixo de uma mesa aberta.

## Desenho

**Decision**: Um desenho em `B`, em `modelo3d/src/scene/furniture.ts`, com `k.box`, `k.soft` e `k.cyl`, sem peça que abre e sem material novo.

**Rationale**: Nas três funções, `y` é a base da peça, não o centro. A primeira tentativa somou meia altura e o robô flutuava. Os materiais são compartilhados e guardados em cache: `materials.ts` não precisa mudar.

**Alternatives considered**:
- Modelo 3D pronto, em arquivo. Rejeitado: todos os móveis são desenhados por código a partir das medidas, e o arquivo aumentaria o entregável.

## Conforto e arranjos prontos

**Decision**: Sem entrada em `HEAT`, `COOLERS`, `JETS`, `SHADES` ou `AIR_BLOCK`. Fora de `CURRENT_ITEMS` e das ideias prontas.

**Rationale**: O aparelho não refrigera, não sopra no ambiente e não sombreia janela, e não há medida do calor dele. Sem entrada em `AIR_BLOCK`, a altura toda conta como barreira para o ar, o que é certo para uma torre fechada. Com 50 cm, ele fica abaixo dos 70 cm a partir dos quais o diagnóstico procura gargalos.

## O que deu errado na primeira tentativa

**Decision**: As tarefas citam o ponto exato de cada acréscimo e conferem que nenhuma linha existente foi removida.

**Rationale**: A primeira implementação reescreveu `furniture.ts` inteiro, apagou o desenho de quase todos os móveis e mudou cores, nomes e comportamento de outros itens. As tarefas repetiam o mesmo trabalho, citavam um nome que não existe no código e não pediam teste.
