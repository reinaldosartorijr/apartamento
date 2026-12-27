# Research: Altura na caminhada

## Altura informada versus altura dos olhos

**Decision**: O campo pede a altura da pessoa em pé. A câmera fica 12 cm abaixo dessa altura. Sem valor, a câmera permanece em 1,65 m.

**Rationale**: O pedido fala em "sua altura" e em "perspectiva da altura informada". A vista em primeira pessoa é a dos olhos, um pouco abaixo do topo da cabeça. Com 12 cm, 1,77 m reproduz a perspectiva padrão atual.

**Alternatives considered**:
- Pedir a altura dos olhos, como o ajuste antigo em **Ajustes**. Rejeitado: a pessoa conhece a própria altura, não a dos olhos, e o pedido diz "sua altura".
- Usar a altura informada como altura da câmera. Rejeitado: a vista ficaria no topo da cabeça, acima do olhar real.
- Manter o controle de olhos e acrescentar o de altura. Rejeitado: duas medidas para a mesma câmera confundem.

## Intervalo aceito

**Decision**: Aceitar de 0,90 m a 2,10 m, inclusive.

**Rationale**: Cobre uma criança e um adulto alto. No limite superior, os olhos ficam a 1,98 m, abaixo do forro do banho (2,24 m) e das sancas (2,33 m).

**Alternatives considered**:
- Manter o intervalo antigo dos olhos (1,00 m a 1,95 m). Rejeitado: é altura de olhos, não de pessoa, e deixa de fora criança e adulto mais alto.
- Aceitar qualquer valor positivo abaixo do teto. Rejeitado: valores absurdos atravessariam o piso ou o forro.

## Entrada em centímetros

**Decision**: Aceitar metros com vírgula ou ponto (`1,70`, `1.70`) e centímetros inteiros de 90 a 210 (`170`).

**Rationale**: No Brasil a altura costuma ser dita em centímetros. A especificação assume essa leitura.

**Alternatives considered**:
- Aceitar só metros. Rejeitado: `170` seria recusado, embora seja a forma mais comum de falar a altura.
- Um seletor de unidade. Rejeitado: um campo só, com as duas leituras óbvias, basta.

## Onde fica o campo

**Decision**: Um campo **Sua altura** aparece na visão **Caminhar**, junto da barra de cômodos. O ajuste **Altura dos olhos** sai de **Ajustes**.

**Rationale**: O pedido coloca a opção na visão Caminhar. Em **Ajustes** o controle antigo quase não aparece, e a vista do alto esconde parte da barra inferior.

**Alternatives considered**:
- Deixar o campo em **Ajustes**. Rejeitado: não fica na visão Caminhar.
- Mostrar o campo também na vista do alto. Rejeitado: a altura só muda a caminhada.

## Persistência

**Decision**: Gravar a altura no armazenamento local do navegador, chave `apartamento-3d:altura`, como a fachada. Campo vazio remove a chave.

**Rationale**: É preferência da pessoa, não do arranjo. O modelo já grava preferências assim, sem servidor.

**Alternatives considered**:
- Gravar no arranjo exportado. Rejeitado: a altura é de quem olha, não da disposição dos móveis.
- Não gravar. Rejeitado: a pessoa teria de informar de novo a cada abertura.

## Campo de visão

**Decision**: Só a altura da câmera muda. O campo de visão de 72° permanece.

**Rationale**: A perspectiva pedida é a da altura. Mudar o campo de visão alteraria a sensação de espaço sem ter sido pedido.
