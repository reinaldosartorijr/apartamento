# Data model: Encosto de cama de parede no catálogo

## Encosto de cama

Tipo novo do catálogo, em `modelo3d/src/data/catalog.ts`.

| Campo | Valor | Regra |
|---|---|---|
| identificador | `encosto-cama` | Estável. Arranjos salvos e exportados passam a aceitá-lo. |
| rótulo | Encosto de cama | Texto do cartão no catálogo. |
| grupo | Quarto | Só organiza o catálogo. Não prende o item a um cômodo. |
| largura | 1,40 m | Editável na tela. |
| espessura (campo de profundidade) | 0,06 m | Editável na tela. As costas continuam na parede. |
| altura | 0,60 m | Editável na tela. |
| distância do piso | 0,60 m | Editável na tela, de 0 a 2,40 m. |
| cor | `#9a8c7c` | Editável na tela. |
| fixação | parede | Encosta na parede mais próxima e vira para dentro do cômodo. |

Não é macio, não é mesa e não abre. Por isso ocupa espaço e pode gerar aviso de sobreposição.

## Relação com a cama

Os dois itens são independentes. Mover um não move o outro. O aviso depende só das medidas:

| Situação | Aviso |
|---|---|
| Topo da cama até a base do encosto | Não, mesmo no mesmo lugar da parede. |
| Topo da cama acima da base do encosto, no mesmo lugar | Sim, nos dois itens. |
| Cama afastada da parede mais que a espessura do encosto | Não. |

A comparação usa a tolerância de 1,5 cm que já vale para todos os móveis.

## Desenho

| Peça | Regra |
|---|---|
| placa do fundo | Largura e altura do item. Espessura proporcional à do item. |
| gomos | Verticais, lado a lado, com cerca de 20 cm cada e no mínimo um. Ocupam o resto da espessura. |

As peças NÃO DEVEM passar da largura, da espessura nem da altura do item, inclusive com as medidas mínimas da tela.

## O que não muda

- `CURRENT_ITEMS` e as ideias prontas continuam sem encosto.
- As camas do catálogo mantêm medida e desenho.
- As regras de encaixe e de aviso, e as tabelas de conforto, continuam iguais.
- Nenhum campo novo de item. A importação já copia os campos conhecidos.
