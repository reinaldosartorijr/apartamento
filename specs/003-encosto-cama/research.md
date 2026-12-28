# Research: Encosto de cama de parede no catálogo

As decisões abaixo foram conferidas no código atual e em um teste temporário, que não ficou no repositório. O teste usou um item de parede que já existe, com as medidas do encosto.

## Tipo e fixação

**Decision**: Tipo novo `encosto-cama`, rótulo **Encosto de cama**, grupo **Quarto**, fixação de parede.

**Rationale**: A fixação de parede já escolhe a parede mais próxima, encosta as costas a 2 mm dela e vira a frente para dentro do cômodo. No teste, isso funcionou nas quatro paredes dos dois quartos. O identificador fica gravado nos arranjos, por isso é definitivo.

**Alternatives considered**:
- Usar o **Móvel sob medida** com outra cor. Rejeitado: é de piso e não se prende à parede.
- Trocar a cabeceira das camas que já existem. Rejeitado: o pedido é um item separado, preso à parede, e as camas não devem mudar.

## Medida de referência

**Decision**: 1,40 m de largura, 0,06 m de espessura, 0,60 m de altura e base a 0,60 m do piso.

**Rationale**: A largura acompanha a cama de casal (1,38 m). A base a 60 cm fica acima do box e da cama infantil (60 cm) e do colchão das outras camas. São referências, não medições; a pessoa corrige na tela.

**Alternatives considered**:
- Painel do piso até 1,20 m. Rejeitado: ocuparia o lugar de qualquer cama encostada na parede e sempre geraria aviso.
- Base a 40 cm, com o topo a 1,00 m, para caber embaixo da janela. Rejeitado: o box de 60 cm geraria aviso. A pessoa ainda pode reduzir a altura para 40 cm.

## Espaço ocupado e combinação com a cama

**Decision**: O encosto é sólido. A sobreposição usa a regra atual, que compara a faixa de altura e o contorno no piso. Nenhuma regra muda.

**Rationale**: No teste, a cama de casal a 60 cm, encostada na parede embaixo do encosto, não gerou aviso. A 115 cm, gerou nos dois itens. Afastada 6,5 cm, deixou de gerar.

**Alternatives considered**:
- Item sem colisão, como o quadro. Rejeitado: esconderia que a cama com cabeceira não cabe no mesmo lugar.
- Fazer a cama encostar sozinha no encosto ao ser arrastada. Rejeitado nesta entrega: muda o encaixe de todos os móveis de piso. As setas com `Shift` já ajustam de 1 em 1 cm.

## Desenho

**Decision**: Uma placa fina no fundo e uma fileira de gomos verticais estofados na frente, com cerca de 20 cm cada. O número de gomos acompanha a largura, com mínimo de um. O desenho não passa das medidas do item. Cor inicial `#9a8c7c`, tom de tecido, sem brilho.

**Rationale**: Os gomos distinguem o encosto de uma prateleira ou de um armário, na miniatura e no modelo. As peças arredondadas que as camas já usam bastam. A cor se separa do branco dos armários e do cinza-escuro da cama de casal, e pode ser trocada na tela.

**Alternatives considered**:
- Painel liso. Rejeitado: a especificação pede divisões visíveis.
- Capitonê com botões. Rejeitado: muitas peças pequenas para pouco ganho visual.
- Textura de tecido em imagem. Rejeitado: aumenta o arquivo sem mudar a decisão sobre o móvel.

A placa e os gomos DEVEM ter espessura proporcional à do item. Com valores fixos, um encosto de 1 cm ficaria com medida negativa.

## Conforto térmico

**Decision**: Nenhuma entrada nas tabelas de calor, vento, sombra ou passagem de ar. `climate.ts` não muda.

**Rationale**: O encosto não aquece, não sopra e não é cortina. O cálculo já considera a faixa de altura que ele ocupa, como faz com a TV de parede. No teste com o arranjo atual e a cama a 60 cm, o pico dos quartos não mudou com o encosto atrás da cama nem na parede da TV. Embaixo da janela do dormitório 1, mudou 0,05 °C, efeito da malha de 10 cm. Nenhum gargalo novo apareceu.

**Alternatives considered**:
- Declarar que ele não barra o ar. Rejeitado: tiraria a diferença de 0,05 °C, mas criaria uma exceção que os outros itens de parede não têm e valeria mesmo para um encosto que a pessoa deixasse grosso.

## Manual

**Decision**: Um parágrafo em `modelo3d/README.md`, depois do **Cofre**, com a medida de referência, a combinação com cama que tem cabeceira e o cuidado embaixo da janela.

**Rationale**: É onde o manual já fala dos itens do grupo **Quarto** com medida de referência.

**Alternatives considered**:
- Aviso novo na tela quando o encosto cobre a janela ou uma tomada. Rejeitado: nenhum item de parede tem esse aviso, e seria outro pedido.
