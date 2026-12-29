# Feature Specification: Aspirador robô com torre no catálogo

**Feature Branch**: `feat/add-robot-vacuum-catalog`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "Adicionar ao catálogo em Cozinha e Serviço um aspirador robô, como o da referência da imagem." Escolha posterior: a referência é um robô com torre, a base alta que recolhe a sujeira. A imagem não está no repositório.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Colocar o aspirador robô a partir do catálogo (Priority: P1)

Quem usa o modelo abre o catálogo, no grupo **Cozinha e serviço**, e encontra um **Aspirador robô**: a torre com o robô encaixado, como o aparelho fica quando não está limpando. Ao escolhê-lo, ele entra no apartamento, de pé no chão, com a medida de referência. A pessoa o arrasta, gira e corrige largura, profundidade, altura e cor, como nos outros móveis de piso, e descobre onde a torre cabe.

**Why this priority**: É o pedido. Sem o item no catálogo, não há como experimentar o lugar do aparelho.

**Independent Test**: Abrir o catálogo em **Cozinha e serviço**, acrescentar o aspirador, conferir a medida, encostá-lo em uma parede, pô-lo sobre outro móvel para ver o aviso e caminhar até ele.

**Acceptance Scenarios**:

1. **Dado** o catálogo aberto, **Quando** a pessoa abre o grupo **Cozinha e serviço**, **Então** encontra o item **Aspirador robô**, com a miniatura do mesmo desenho que aparece no modelo.
2. **Dado** o item **Aspirador robô** no catálogo, **Quando** a pessoa o escolhe, **Então** ele entra no chão, sem sobrepor outro móvel, com 35 cm de largura, 50 cm de profundidade e 50 cm de altura, em branco.
3. **Dado** um aspirador colocado, **Quando** a pessoa o arrasta para perto de uma parede, **Então** ele encosta nela sem atravessá-la, como os outros móveis de piso.
4. **Dado** um aspirador no mesmo lugar de outro móvel, ou na área que a folha de uma porta varre, **Quando** a pessoa o seleciona, **Então** o modelo mostra o aviso correspondente.
5. **Dado** um aspirador no caminho, **Quando** a pessoa caminha em direção a ele, **Então** não o atravessa.

---

### User Story 2 - Reconhecer a torre e o robô no desenho (Priority: P2)

A pessoa olha o item e reconhece o aparelho: uma torre branca com um vão embaixo e, à frente, o robô redondo e baixo encaixado nela, sobre uma rampa. Ao corrigir as medidas para as de um modelo de loja, o desenho acompanha e continua reconhecível.

**Why this priority**: O volume já responde se o aparelho cabe. O desenho ajuda a entender o que é e para que lado fica a frente, por onde o robô sai.

**Independent Test**: Colocar o aspirador, olhá-lo de frente e de lado, mudar as três medidas e a cor e conferir que torre, vão, rampa e robô continuam dentro das medidas.

**Acceptance Scenarios**:

1. **Dado** um aspirador colocado, **Quando** a pessoa o olha de frente, **Então** vê a torre atrás, o vão embaixo dela e o robô redondo à frente, apoiado na rampa.
2. **Dado** um aspirador colocado, **Quando** a pessoa altera largura, profundidade ou altura, **Então** o desenho ocupa as novas medidas, sem passar delas, e o robô continua redondo.
3. **Dado** um aspirador colocado, **Quando** a pessoa altera a cor, **Então** a torre e o robô mudam juntos, e os detalhes escuros permanecem.

---

### Edge Cases

- **Embaixo de mesa ou bancada:** o modelo avisa que os dois se sobrepõem, mesmo que na vida real a torre caiba no vão. A pessoa decide se ignora o aviso.
- **Espaço à frente:** o robô precisa de piso livre para sair da base, e cada fabricante pede uma distância. O modelo não confere isso; o manual avisa.
- **Tomada:** a base fica ligada o tempo todo. O modelo não avisa se não há tomada por perto. A pessoa confere pela visualização dos pontos elétricos.
- **Medidas mínimas:** com 1 cm em cada medida, o menor valor que o modelo aceita, o desenho continua inteiro e dentro delas.
- **Fora da cozinha:** o grupo **Cozinha e serviço** só organiza o catálogo. O aspirador pode ir para qualquer cômodo.
- **Fora desta entrega:** robô sem torre, robô andando pelo apartamento, trajeto de limpeza, áreas que ele alcança embaixo dos móveis, e gaveta ou tampa que abre.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O catálogo DEVE oferecer um item **Aspirador robô** no grupo **Cozinha e serviço**.
- **FR-002**: O aspirador DEVE ser um item de piso e entrar com a medida de referência de 35 cm de largura, 50 cm de profundidade e 50 cm de altura, em branco. A medida inclui a torre e o robô encaixado.
- **FR-003**: A pessoa DEVE poder mover, girar, redimensionar, recolorir, duplicar e remover o aspirador, como nos outros móveis de piso.
- **FR-004**: O aspirador DEVE ocupar espaço: o modelo DEVE avisar quando ele se sobrepõe a outro móvel, atravessa uma parede ou atrapalha uma porta, e DEVE impedir que quem caminha passe por ele.
- **FR-005**: O desenho DEVE mostrar uma torre com um vão embaixo, uma rampa e um robô redondo encaixado à frente, e a miniatura do catálogo DEVE usar o mesmo desenho.
- **FR-006**: O desenho DEVE acompanhar as medidas do item e NÃO DEVE passar delas, inclusive com 1 cm em cada medida.
- **FR-007**: O aspirador, com as alterações feitas pela pessoa, DEVE ser mantido ao recarregar a página e ao exportar e importar um arranjo.
- **FR-008**: O aspirador NÃO DEVE ser incluído no arranjo atual nem nas ideias prontas.
- **FR-009**: O aspirador NÃO DEVE ser tratado como fonte de calor, de vento ou de sombra na análise de conforto.
- **FR-010**: Os outros itens do catálogo NÃO DEVEM mudar de nome, medida, cor, comportamento nem desenho.
- **FR-011**: O manual do modelo DEVE informar que a medida é de referência e precisa ser conferida antes de comprar, e DEVE lembrar da tomada e do espaço livre à frente.
- **FR-012**: Os textos da interface, do manual e dos testes DEVEM permanecer em português do Brasil.
- **FR-013**: A medida de referência, o espaço ocupado, a gravação e os limites do desenho DEVEM ter teste automático.

### Key Entities

- **Aspirador robô**: móvel de piso do catálogo, no grupo **Cozinha e serviço**. Atributos: largura, profundidade, altura e cor. A torre e o robô são um item só e se movem juntos.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A pessoa encontra o **Aspirador robô** no grupo **Cozinha e serviço** e o coloca no modelo em menos de 1 minuto, sem recarregar a página.
- **SC-002**: O aspirador recém-colocado mede 35 × 50 × 50 cm e fica apoiado no chão.
- **SC-003**: Encostado em cada uma das quatro paredes de um cômodo, o aspirador fica a menos de 1 cm dela, sem aviso de parede.
- **SC-004**: O desenho ocupa exatamente a largura, a profundidade e a altura do item, com diferença menor que 1 mm, na medida de referência, com 1 cm em cada medida e com 2 m de largura.
- **SC-005**: Depois de recarregar a página, o aspirador reaparece com a mesma posição, as mesmas medidas e a mesma cor.
- **SC-006**: O arranjo atual e as ideias prontas continuam sem aspirador, até a pessoa acrescentá-lo.
- **SC-007**: Todos os itens que já existiam no catálogo continuam com o mesmo nome, medida, cor e desenho.

## Assumptions

- A imagem de referência não está no repositório. O dono confirmou que ela mostra um robô com torre; cor branca e formato redondo vêm da primeira versão desta especificação.
- O pedido não trouxe marca nem medida. Os 35 × 50 × 50 cm arredondam aparelhos à venda e podem ser corrigidos na tela.
- "Adicionar ao catálogo" quer dizer só o catálogo, como no cofre e no encosto de cama. O apartamento de hoje não tem o aparelho.
- A torre e o robô formam um item só, porque a pergunta que o modelo responde é onde a base cabe.
- O calor da base e do robô é pequeno perto do dos aparelhos que o modelo já conta, e não há medida dele.
