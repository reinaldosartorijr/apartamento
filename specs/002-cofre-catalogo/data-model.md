# Data model: Cofre no catálogo

## Cofre

Tipo novo do catálogo, em `modelo3d/src/data/catalog.ts`.

| Campo | Valor | Regra |
|---|---|---|
| identificador | `cofre` | Estável. Arranjos salvos e exportados passam a aceitá-lo. |
| rótulo | Cofre | Texto do cartão no catálogo. |
| grupo | Quarto | Só organiza o catálogo. Não prende o móvel a um cômodo. |
| largura | 0,40 m | Editável na tela. |
| profundidade | 0,35 m | Editável na tela. |
| altura | 0,40 m | Editável na tela. |
| cor | `#3a3e44` | Editável na tela. |
| apoio | piso | Fica no chão e encosta na parede como os outros móveis de piso. |

Não é macio, não é mesa e não é item de apoio. Por isso ocupa espaço e bloqueia a caminhada.

## PortaDoCofre

| Campo | Regra |
|---|---|
| peça | uma porta |
| movimento | abre para a frente, em torno da dobradiça |
| gravação | o estado aberto ou fechado não entra no arranjo |
| colisão | a porta aberta não altera o volume do cofre |

Ao recarregar a página, a porta volta fechada.

## O que não muda

- `CURRENT_ITEMS` e as ideias prontas continuam sem cofre.
- As tabelas de conforto não ganham o tipo `cofre`.
- Nenhum campo novo de item. A importação já copia os campos conhecidos do catálogo.
