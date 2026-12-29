# Data model: Aspirador robô com torre no catálogo

## Aspirador robô

Tipo novo do catálogo, em `modelo3d/src/data/catalog.ts`.

| Campo | Valor | Regra |
|---|---|---|
| identificador | `aspirador-robo` | Estável. Arranjos salvos e exportados passam a aceitá-lo. |
| rótulo | Aspirador robô | Texto do cartão no catálogo. |
| grupo | Cozinha e serviço | Só organiza o catálogo. Não prende o item a um cômodo. |
| largura | 0,35 m | Editável na tela. |
| profundidade | 0,50 m | Editável na tela. Vai das costas da torre à ponta da rampa. |
| altura | 0,50 m | Editável na tela. É a da torre. |
| cor | `#f4f4f2` | Editável na tela. Vale para a torre e o robô. |
| fixação | piso | Fica no chão e encosta na parede sem girar, como os outros móveis de piso. |

Não é macio, não é mesa, não é item de apoio, não se encaixa embaixo de mesa e não abre. Por isso ocupa espaço, gera aviso e bloqueia a caminhada.

A linha do catálogo é exatamente esta:

```ts
'aspirador-robo': t('Aspirador robô', 'Cozinha e serviço', 0.35, 0.5, 0.5, '#f4f4f2'),
```

## Desenho

Origem no centro da base, frente em `+z`. Todas as medidas são frações de `w`, `d` e `h`.

| Peça | Regra |
|---|---|
| rampa | Ocupa toda a largura e toda a profundidade, no piso. Altura de 3% de `h`. |
| torre | Encostada no fundo, com 45% de `d`. Vai do alto do vão até o topo do item, em toda a largura. |
| vão | Embaixo da torre, entre duas laterais finas e um fundo escuro. O alto fica a 33% de `h`. |
| robô | Cilindro na frente, sobre a rampa. O diâmetro é o menor valor entre 96% de `w` e 68% de `d`, para continuar redondo. |
| sensor | Disco pequeno e escuro no topo do robô, mais baixo que o vão. |
| detalhes | Friso escuro em volta do robô, linha da tampa e visor na torre. Não mudam de cor. |

As peças NÃO DEVEM passar da largura, da profundidade nem da altura do item. O robô NÃO DEVE atravessar as laterais nem o fundo do vão.

## O que não muda

- `CURRENT_ITEMS` e as ideias prontas continuam sem aspirador.
- Os outros tipos do catálogo e os outros desenhos continuam iguais.
- As regras de encaixe e de aviso, os materiais compartilhados e as tabelas de conforto continuam iguais.
- Nenhum campo novo de item. A importação já copia os campos conhecidos.
