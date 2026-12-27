# Feature Specification: Cofre no catálogo

**Feature Branch**: `feat/cofre-catalogo`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Adicionar ao catálogo, no quarto, um cofre." Escolha posterior: cofre de piso, de pé no chão, cerca de 40 × 35 × 40 cm, com porta que abre.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Colocar um cofre de piso a partir do catálogo (Priority: P1)

Quem usa o modelo abre o catálogo, no grupo **Quarto**, e encontra um **Cofre**. Ao escolhê-lo, o cofre entra no apartamento, de pé no chão, com a aparência de um cofre e a medida de referência. A pessoa pode movê-lo, girá-lo e corrigir largura, profundidade, altura e cor, como os outros móveis. O cofre ocupa espaço: não atravessa parede nem outro móvel, e quem caminha não passa por dentro dele.

**Why this priority**: É o pedido. Sem o item no catálogo, não há como experimentar o cofre no quarto.

**Independent Test**: Abrir o catálogo em **Quarto**, acrescentar o cofre e conferir que ele aparece no modelo, no chão, com 40 cm de largura, 35 cm de profundidade e 40 cm de altura, e que pode ser movido e redimensionado.

**Acceptance Scenarios**:

1. **Dado** o catálogo aberto, **Quando** a pessoa abre o grupo **Quarto**, **Então** encontra o item **Cofre**, com a miniatura do mesmo desenho que aparece no modelo.
2. **Dado** o item **Cofre** no catálogo, **Quando** a pessoa o escolhe, **Então** um cofre de piso entra no apartamento, com 40 × 35 × 40 cm e cor escura de metal, e pode ser movido e girado.
3. **Dado** um cofre colocado, **Quando** a pessoa altera largura, profundidade, altura ou cor, **Então** o desenho acompanha as novas medidas.
4. **Dado** um cofre no caminho, **Quando** a pessoa caminha em direção a ele, **Então** não atravessa o cofre.

---

### User Story 2 - Abrir e fechar a porta do cofre (Priority: P2)

Depois de colocar o cofre, a pessoa clica nele e abre a porta, ou aponta para a porta e usa a tecla de abrir, como nos armários. A porta abre para a frente. Aberta, ela serve só para ver o interior: não impede a caminhada e não fica gravada no arranjo. Ao recarregar, o cofre volta com a porta fechada.

**Why this priority**: A porta que abre foi pedida junto com o cofre de piso. O item no catálogo já entrega o volume; a porta completa o uso.

**Independent Test**: Colocar o cofre, abrir a porta, conferir que ela avança para a frente, fechar e conferir que volta ao lugar. Recarregar e conferir que a porta está fechada.

**Acceptance Scenarios**:

1. **Dado** um cofre selecionado, **Quando** a pessoa clica na porta, **Então** a porta abre para a frente, sem passar dos lados nem do topo do cofre.
2. **Dada** a porta aberta, **Quando** a pessoa a fecha, **Então** a porta volta ao mesmo lugar em que estava fechada.
3. **Dada** a porta aberta, **Quando** a página é recarregada, **Então** o cofre reaparece com a porta fechada.

---

### Edge Cases

- O cofre NÃO DEVE aparecer já colocado no arranjo atual nem nas ideias prontas. Ele só entra quando a pessoa o escolhe no catálogo.
- O grupo **Quarto** só organiza o catálogo. Depois de colocado, o cofre pode ser levado a qualquer cômodo, como os outros móveis.
- A medida de 40 × 35 × 40 cm é de referência, não uma medição no local. O manual do modelo DEVE dizer que ela precisa ser conferida antes de comprar.
- O cofre NÃO DEVE ser tratado como fonte de calor, ventilação ou sombra, nem como móvel sob o qual o ar passa.
- Cofre de parede e cofre de apoio ficam fora desta entrega.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O catálogo DEVE oferecer um item **Cofre** no grupo **Quarto**.
- **FR-002**: O cofre DEVE ser de piso, de pé no chão, com medida de referência de 40 cm de largura, 35 cm de profundidade e 40 cm de altura, e cor escura de metal.
- **FR-003**: A pessoa DEVE poder mover, girar, redimensionar e recolorir o cofre como os outros móveis de piso.
- **FR-004**: O cofre DEVE ocupar espaço: não atravessa parede nem outro móvel sólido, e impede a passagem a pé.
- **FR-005**: A porta do cofre DEVE abrir para a frente e fechar no mesmo lugar, pelos mesmos gestos usados nos armários.
- **FR-006**: A porta aberta NÃO DEVE alterar a colisão nem ser gravada no arranjo. Ao recarregar, o cofre DEVE reaparecer com a porta fechada.
- **FR-007**: O cofre NÃO DEVE ser incluído no arranjo atual nem nas ideias prontas.
- **FR-008**: O desenho do cofre e a miniatura do catálogo DEVEM usar a mesma forma, com corpo, porta, disco ou teclado e puxador.
- **FR-009**: O manual do modelo DEVE informar que a medida do cofre é de referência e precisa ser conferida antes de comprar.
- **FR-010**: Textos da interface, do manual e dos testes DEVEM permanecer em português do Brasil.
- **FR-011**: A medida de referência e a porta que abre DEVEM ter teste automático.

### Key Entities

- **Cofre**: móvel de piso do catálogo, no grupo **Quarto**. Atributos de referência: 40 cm de largura, 35 cm de profundidade, 40 cm de altura, cor escura de metal. Tem uma porta que abre para a frente.
- **Porta do cofre**: folha que a pessoa abre e fecha. O estado aberto ou fechado vale só enquanto a página está aberta.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: No catálogo, grupo **Quarto**, a pessoa encontra o **Cofre** e o coloca no modelo em menos de 1 minuto, sem recarregar a página.
- **SC-002**: O cofre recém-colocado mede 40 cm de largura, 35 cm de profundidade e 40 cm de altura, e fica apoiado no chão.
- **SC-003**: A porta aberta avança para a frente do cofre, e ao fechar volta à posição fechada.
- **SC-004**: Depois de recarregar a página, um cofre que estava com a porta aberta reaparece com a porta fechada.
- **SC-005**: O arranjo atual e as ideias prontas continuam sem cofre, até a pessoa acrescentá-lo.
- **SC-006**: O manual do modelo diz, em português, que a medida do cofre é de referência.

## Assumptions

- O cofre pedido é o de piso, não o de parede nem o pequeno de apoio. Essa escolha foi confirmada antes do planejamento.
- 40 × 35 × 40 cm é uma medida de referência de cofre residencial de piso, porque o pedido não trouxe a medida de um modelo específico. A pessoa pode corrigir na tela.
- A cor escura de metal distingue o cofre dos armários claros do quarto. A cor também pode ser alterada.
- A porta abre para a frente, como a dos armários de abrir. Não há segredo, senha nem conteúdo guardado no modelo.
- O cofre não faz parte do apartamento de hoje: o vídeo e o arranjo atual não o mostram.
