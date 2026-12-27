# Research: Cofre no catálogo

## Tipo de cofre

**Decision**: Cofre de piso, grupo **Quarto**, identificador `cofre`.

**Rationale**: A escolha confirmada foi cofre de pé no chão. O grupo **Quarto** é o lugar pedido no catálogo. O identificador segue o padrão dos outros móveis e fica estável nos arranjos salvos.

**Alternatives considered**:
- Cofre de parede. Rejeitado: a escolha foi cofre de piso.
- Cofre pequeno de apoio. Rejeitado: a escolha foi cofre de piso.
- Colocar o cofre já no arranjo atual. Rejeitado: o pedido é incluir no catálogo, e o apartamento de hoje não tem cofre.

## Medida de referência

**Decision**: 40 cm de largura, 35 cm de profundidade e 40 cm de altura. Cor escura de metal, `#3a3e44`.

**Rationale**: Sem medida de um modelo específico, essa proporção representa um cofre residencial de piso e cabe ao lado de um criado-mudo. A pessoa corrige na tela. A cor escura distingue o cofre dos armários claros.

**Alternatives considered**:
- Deixar a medida para a pessoa informar antes de criar o item. Rejeitado: o catálogo já trabalha com medida padrão editável.
- Usar a cor clara dos armários. Rejeitado: o cofre ficaria parecido com um criado-mudo.

## Porta

**Decision**: Uma porta de abrir, no mesmo mecanismo dos armários. Disco ou teclado e puxador ficam na folha. O estado aberto não é gravado e não muda a colisão.

**Rationale**: A escolha pediu porta que abre. O modelo já abre armários e gavetas assim, e o manual já explica que a porta aberta não segura quem caminha.

**Alternatives considered**:
- Cofre fechado, sem porta móvel. Rejeitado: a escolha pediu porta que abre.
- Gravar a porta aberta no arranjo. Rejeitado: as outras portas de móvel voltam fechadas ao recarregar.

## Conforto e arranjos prontos

**Decision**: Sem entrada nas tabelas de calor, ventilação, sombra ou passagem de ar. Fora de `CURRENT_ITEMS` e das ideias prontas.

**Rationale**: O cofre não aquece, não sopra, não sombreia janela e não deixa ar passar por baixo. Com 40 cm de altura, também não entra na busca de gargalos, que considera móveis acima de 50 cm.

**Alternatives considered**:
- Marcar o cofre como bloqueio de ar. Desnecessário: a ausência já trata o móvel como volume cheio, e a altura fica abaixo do corte dos gargalos.
