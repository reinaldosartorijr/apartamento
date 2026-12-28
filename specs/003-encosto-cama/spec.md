# Feature Specification: Encosto de cama de parede no catálogo

**Feature Branch**: `feat/encosto-cama-parede`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Adicione ao catálogo do quarto encosto de cama, que é adicionado nas paredes."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Colocar um encosto de cama na parede (Priority: P1)

Quem usa o modelo abre o catálogo, no grupo **Quarto**, e encontra um **Encosto de cama**: um painel estofado, preso à parede, separado da cama. Ao escolhê-lo, o encosto entra no apartamento já encostado em uma parede, virado para dentro do cômodo e na altura de quem se senta na cama. A pessoa o arrasta de uma parede para outra e corrige largura, espessura, altura, distância do piso e cor, como nos outros itens de parede.

**Why this priority**: É o pedido. Sem o item no catálogo, não há como experimentar um encosto de parede no quarto.

**Independent Test**: Abrir o catálogo em **Quarto**, acrescentar o encosto, conferir a medida e a posição na parede, arrastá-lo para outra parede e mudar a largura e a cor.

**Acceptance Scenarios**:

1. **Dado** o catálogo aberto, **Quando** a pessoa abre o grupo **Quarto**, **Então** encontra o item **Encosto de cama**, com a miniatura do mesmo desenho que aparece no modelo.
2. **Dado** o item **Encosto de cama** no catálogo, **Quando** a pessoa o escolhe, **Então** ele entra encostado em uma parede, com 140 cm de largura, 6 cm de espessura e 60 cm de altura, com a base a 60 cm do piso e o lado estofado virado para dentro do cômodo.
3. **Dado** um encosto em uma parede, **Quando** a pessoa o arrasta para perto de outra parede, **Então** ele passa para essa parede e se vira para dentro do cômodo, sem ser preciso girá-lo.
4. **Dado** um encosto colocado, **Quando** a pessoa altera largura, espessura, altura, distância do piso ou cor, **Então** o desenho acompanha a mudança e as costas continuam encostadas na parede.
5. **Dado** um encosto colocado e alterado, **Quando** a página é recarregada, **Então** ele reaparece na mesma parede, com as mesmas medidas e a mesma cor.

---

### User Story 2 - Combinar o encosto com a cama (Priority: P2)

A pessoa quer ver a cama com o encosto atrás. Com a base do encosto a 60 cm do piso, uma cama de até 60 cm de altura encosta na parede, embaixo do painel, sem aviso. As camas que já têm cabeceira são mais altas e disputam o mesmo lugar: o modelo avisa que os dois se sobrepõem. A pessoa então diminui a altura da cama até a base do encosto, o que, em 60 cm, tira a cabeceira do desenho, ou afasta a cama da parede.

**Why this priority**: É para isso que o encosto serve, mas o item já pode ser colocado e avaliado na parede sem a cama.

**Independent Test**: Pôr o encosto na parede, encostar nela uma cama de casal com 60 cm de altura e conferir que não há aviso. Voltar a cama para 115 cm e conferir que o aviso de sobreposição aparece.

**Acceptance Scenarios**:

1. **Dado** um encosto na parede com a base a 60 cm do piso, **Quando** a pessoa encosta na mesma parede, embaixo dele, uma cama de até 60 cm de altura, **Então** nenhum dos dois recebe aviso de sobreposição.
2. **Dado** um encosto na parede, **Quando** a pessoa põe no mesmo lugar uma cama com cabeceira mais alta que a base do encosto, **Então** o modelo avisa que os dois se sobrepõem.
3. **Dada** uma cama com aviso de sobreposição com o encosto, **Quando** a pessoa diminui a altura da cama até a base do encosto ou a afasta da parede mais que a espessura do encosto, **Então** o aviso desaparece.

---

### Edge Cases

- **Embaixo da janela:** o peitoril dos quartos está estimado em 100 cm, e o encosto na medida de referência chega a 120 cm. Se for posto ali, cobre 20 cm da janela, e o modelo não avisa, como já acontece com os outros itens de parede. Com 40 cm de altura, ele cabe embaixo do peitoril.
- **Parede mais estreita que o encosto:** vale o que já vale para os outros itens de parede. O encosto fica centralizado no trecho, e o modelo avisa se ele atravessar outra parede.
- **Porta:** o encosto posto na área que a folha da porta varre recebe o aviso de que atrapalha a abertura.
- **Fora do quarto:** o grupo **Quarto** só organiza o catálogo. O encosto pode ir para a parede de qualquer cômodo.
- **Tomadas e interruptores:** o modelo não avisa quando o encosto cobre um deles. A pessoa confere pela visualização dos pontos elétricos.
- **Fora desta entrega:** encosto apoiado no piso ou preso à cama, almofadas soltas, iluminação embutida e mudança no desenho das camas que já existem.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O catálogo DEVE oferecer um item **Encosto de cama** no grupo **Quarto**.
- **FR-002**: O encosto DEVE ser um item de parede: ao ser colocado ou arrastado, DEVE encostar as costas na parede mais próxima e virar o lado estofado para dentro do cômodo.
- **FR-003**: O encosto DEVE entrar com a medida de referência de 140 cm de largura, 6 cm de espessura e 60 cm de altura, com a base a 60 cm do piso.
- **FR-004**: A pessoa DEVE poder alterar largura, espessura, altura, distância do piso e cor do encosto, e movê-lo, duplicá-lo e removê-lo, como nos outros itens de parede.
- **FR-005**: O encosto DEVE ocupar espaço: o modelo DEVE avisar quando ele se sobrepõe a outro móvel, atravessa uma parede ou atrapalha uma porta.
- **FR-006**: Uma cama cuja altura não passa da base do encosto DEVE poder ficar encostada na mesma parede, embaixo dele, sem aviso.
- **FR-007**: O encosto DEVE parecer um painel estofado, em cor de tecido e com divisões visíveis, e a miniatura do catálogo DEVE usar o mesmo desenho.
- **FR-008**: O encosto, com as alterações feitas pela pessoa, DEVE ser mantido ao recarregar a página e ao exportar e importar um arranjo.
- **FR-009**: O encosto NÃO DEVE ser incluído no arranjo atual nem nas ideias prontas, e as camas que já existem NÃO DEVEM mudar.
- **FR-010**: O encosto NÃO DEVE ser tratado como fonte de calor, de vento ou de sombra na análise de conforto.
- **FR-011**: O manual do modelo DEVE informar que a medida do encosto é de referência e precisa ser conferida antes de comprar, e DEVE explicar como combiná-lo com uma cama que já tem cabeceira.
- **FR-012**: Os textos da interface, do manual e dos testes DEVEM permanecer em português do Brasil.
- **FR-013**: A medida de referência, o encaixe na parede e a combinação com a cama DEVEM ter teste automático.

### Key Entities

- **Encosto de cama**: item de parede do catálogo, no grupo **Quarto**. Atributos: largura, espessura, altura, distância do piso e cor. É independente da cama: mover um não move o outro.
- **Cama**: móvel de piso que já existe no catálogo. A altura dela, comparada com a base do encosto, define se os dois cabem na mesma parede.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A pessoa encontra o **Encosto de cama** no grupo **Quarto** e o coloca em uma parede em menos de 1 minuto, sem recarregar a página.
- **SC-002**: O encosto recém-colocado mede 140 × 6 × 60 cm, tem a base a 60 cm do piso e fica a menos de 1 cm da parede.
- **SC-003**: Levado a cada uma das quatro paredes de um quarto, o encosto fica virado para dentro do cômodo em todas, sem giro manual.
- **SC-004**: Com a base do encosto a 60 cm do piso, uma cama de casal com 60 cm de altura, encostada na mesma parede, não gera aviso; com 115 cm, gera.
- **SC-005**: Depois de recarregar a página, o encosto reaparece com a mesma posição, as mesmas medidas e a mesma cor.
- **SC-006**: O arranjo atual e as ideias prontas continuam sem encosto, até a pessoa acrescentá-lo.

## Assumptions

- "Encosto de cama" é o painel estofado preso à parede, também vendido como cabeceira de parede. O nome na tela segue o do pedido.
- O pedido não trouxe medidas. Os 140 cm de largura acompanham a cama de casal do modelo, que tem 138 cm. A espessura, a altura e a distância do piso são referências de painel estofado, não medições no local, e podem ser corrigidas na tela.
- A base a 60 cm deixa o painel logo acima do colchão. As camas de casal e de solteiro do modelo aceitam 60 cm de altura, e com isso a cabeceira some atrás dos travesseiros.
- O encosto conta no espaço ocupado, em vez de ser só decorativo, porque em um quarto pequeno a espessura faz diferença quando a cama fica à frente dele.
- O encosto não faz parte do apartamento de hoje nem da ideia "Quarto e escritório". Incluí-lo nela seria outro pedido.
- A fixação real, com parafuso, trilho ou cola, não é representada. O encosto não exige abrir, remover nem alterar paredes.
