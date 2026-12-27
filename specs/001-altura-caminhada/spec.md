# Feature Specification: Altura na caminhada

**Feature Branch**: `feat/altura-caminhada`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Na visão Caminhar, vamos dar a opção do usuário informar a sua altura. Caso a altura seja informada, a visão da caminhada tem que ter a perspectiva da altura informada."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Informar a altura e caminhar nessa perspectiva (Priority: P1)

Quem usa o modelo entra em **Caminhar** e informa a própria altura. A partir daí, a vista em primeira pessoa passa a ser a de uma pessoa em pé com essa altura: prateleiras, peitoris, bancadas e o teto aparecem na relação de altura correspondente.

**Why this priority**: É o pedido. Sem isso, a caminhada continua numa altura de olhos fixa, que pode não ser a de quem está avaliando o apartamento.

**Independent Test**: Abrir **Caminhar**, informar uma altura válida e conferir que a vista sobe ou desce de acordo. Informar outra altura e conferir que a vista acompanha na hora.

**Acceptance Scenarios**:

1. **Dada** a visão **Caminhar** sem altura informada, **Quando** a pessoa informa uma altura válida, **Então** a caminhada passa a mostrar o apartamento da altura dos olhos de quem tem essa altura em pé.
2. **Dada** uma altura já informada, **Quando** a pessoa informa outra altura válida, **Então** a perspectiva da caminhada muda na hora para a nova altura.
3. **Dado** que a pessoa informou a altura, **Quando** ela anda, olha, abre portas ou troca de cômodo, **Então** a altura da vista permanece a da altura informada.

---

### User Story 2 - Caminhar sem informar a altura (Priority: P2)

A altura é opcional. Quem não quiser informar continua caminhando com a perspectiva padrão atual.

**Why this priority**: O pedido condiciona a mudança de perspectiva ao caso em que a altura é informada. Quem não informa NÃO DEVE perder a caminhada que já conhece.

**Independent Test**: Entrar em **Caminhar** sem preencher a altura e conferir que a vista permanece na perspectiva padrão. Depois de informar uma altura, limpar o campo e conferir o retorno à perspectiva padrão.

**Acceptance Scenarios**:

1. **Dado** que nenhuma altura foi informada, **Quando** a pessoa entra em **Caminhar**, **Então** a vista usa a perspectiva padrão já existente, equivalente a olhos a 1,65 m do piso.
2. **Dada** uma altura informada, **Quando** a pessoa apaga o valor, **Então** a caminhada volta à perspectiva padrão.

---

### User Story 3 - Lembrar a altura na próxima visita (Priority: P3)

A altura informada fica gravada no navegador, como as outras preferências do modelo, e reaparece na próxima vez que a página for aberta.

**Why this priority**: Sem lembrar, a pessoa teria de informar a altura de novo a cada abertura. Não é necessário para a primeira caminhada.

**Independent Test**: Informar uma altura, recarregar a página, entrar em **Caminhar** e conferir que o valor e a perspectiva voltaram.

**Acceptance Scenarios**:

1. **Dada** uma altura válida informada, **Quando** a página é recarregada, **Então** o valor continua preenchido e a caminhada usa essa perspectiva.
2. **Dado** que a altura foi apagada, **Quando** a página é recarregada, **Então** o campo continua vazio e a caminhada usa a perspectiva padrão.

---

### Edge Cases

- Valor vazio, só espaços, texto ou número que não seja uma altura: a perspectiva não muda e a pessoa é avisada de que DEVE usar uma altura entre 0,90 m e 2,10 m.
- Altura abaixo de 0,90 m ou acima de 2,10 m: o valor é recusado, a perspectiva anterior permanece e o aviso indica o intervalo aceito.
- Altura no limite inferior ou superior do intervalo: é aceita e a perspectiva acompanha.
- A pessoa informa a altura na vista do alto e só depois entra em **Caminhar**: a caminhada já começa na perspectiva dessa altura.
- No banho e na passagem com forro rebaixado (2,24 m), a maior altura aceita ainda deixa os olhos abaixo do forro.
- A vista do alto não muda com a altura informada.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Na visão **Caminhar**, o sistema DEVE oferecer um campo para a pessoa informar a própria altura, em metros.
- **FR-002**: A altura DEVE ser opcional. Sem valor informado, a caminhada DEVE manter a perspectiva padrão atual, com olhos a 1,65 m do piso.
- **FR-003**: Quando uma altura válida for informada, a visão da caminhada DEVE usar a perspectiva de uma pessoa em pé com essa altura, com os olhos um pouco abaixo do topo da cabeça.
- **FR-004**: A mudança de perspectiva DEVE valer imediatamente, inclusive se a altura for informada ou alterada enquanto a pessoa já estiver caminhando.
- **FR-005**: O sistema DEVE aceitar alturas de 0,90 m a 2,10 m, inclusive, e DEVE recusar valores fora desse intervalo, vazios inválidos ou que não sejam número, avisando o intervalo aceito e mantendo a perspectiva anterior.
- **FR-006**: A pessoa DEVE poder apagar a altura informada. Ao apagar, a caminhada DEVE voltar à perspectiva padrão.
- **FR-007**: A altura informada DEVE permanecer no navegador entre visitas. Apagar a altura DEVE também apagar o valor gravado.
- **FR-008**: O campo de altura DEVE aparecer na visão **Caminhar**. A vista do alto DEVE continuar independente da altura.
- **FR-009**: O ajuste antigo de "altura dos olhos" DEVE deixar de existir como controle separado, para a pessoa informar uma só medida: a própria altura.
- **FR-010**: Textos da interface e do manual do modelo DEVEM ficar em português do Brasil e explicar que a altura é opcional e que a caminhada usa essa perspectiva quando o valor é informado.
- **FR-011**: A regra que transforma a altura informada na altura dos olhos DEVE ter teste automático.

### Key Entities

- **Altura da pessoa**: medida opcional, em metros, da pessoa em pé. Vazia significa perspectiva padrão. Quando preenchida, determina a altura dos olhos na caminhada.
- **Perspectiva da caminhada**: altura da vista em primeira pessoa em relação ao piso. Padrão: 1,65 m. Com altura informada: altura dos olhos correspondente a essa medida.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Depois de informar uma altura válida, a pessoa vê a caminhada na perspectiva dessa altura em menos de 1 segundo, sem recarregar a página.
- **SC-002**: Sem altura informada, 100% das sessões novas começam a caminhada na perspectiva padrão de 1,65 m.
- **SC-003**: Uma altura de 1,20 m e outra de 1,90 m produzem vistas claramente diferentes: a mais baixa fica abaixo de peitoris e prateleiras que a mais alta alcança com o olhar.
- **SC-004**: Valores fora de 0,90 m a 2,10 m são recusados em 100% das tentativas e a perspectiva anterior não muda.
- **SC-005**: Depois de recarregar a página, a altura válida informada na visita anterior continua aplicada na caminhada.
- **SC-006**: Quem já usava **Caminhar** encontra o campo de altura na própria visão, sem precisar procurar o ajuste antigo de altura dos olhos.

## Assumptions

- A altura pedida é a da pessoa em pé, não a altura dos olhos. Os olhos ficam 12 cm abaixo da altura informada, relação usual entre estatura e altura dos olhos em pé. Assim, 1,77 m corresponde à perspectiva padrão atual de 1,65 m.
- O intervalo de 0,90 m a 2,10 m cobre uma criança e um adulto alto, e mantém os olhos abaixo do forro do banho (2,24 m).
- A altura vale para a caminhada inteira, em todos os cômodos. Não há altura diferente por arranjo.
- A perspectiva muda só pela altura da vista. O campo de visão da câmera permanece o mesmo.
- A altura é preferência da pessoa, gravada no navegador como a direção da fachada, e não faz parte do arquivo de arranjo exportado.
- O controle antigo de altura dos olhos, hoje em **Ajustes**, é substituído pelo campo de altura da pessoa na visão **Caminhar**.
- Centímetros digitados como 170 também são aceitos e lidos como 1,70 m, porque é comum informar a altura assim.
- Agachar, sentar e mudar o campo de visão ficam fora desta entrega.
