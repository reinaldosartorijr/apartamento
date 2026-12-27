# Data model: Altura na caminhada

## AlturaDaPessoa

Preferência opcional de quem caminha. Não pertence ao arranjo.

| Campo | Tipo | Regras |
|---|---|---|
| `altura` | número em metros, ou ausente | Ausente: perspectiva padrão. Presente: de `AlturaDaPessoa.min` a `AlturaDaPessoa.max`, inclusive. |

Constantes em `modelo3d/src/data/walker.ts`:

| Nome | Valor | Uso |
|---|---|---|
| `AlturaDaPessoa.min` | 0,90 m | Menor altura aceita |
| `AlturaDaPessoa.max` | 2,10 m | Maior altura aceita |
| `AlturaDaPessoa.olhosAbaixo` | 0,12 m | Distância do topo da cabeça até os olhos |
| `AlturaDaPessoa.olhosPadrao` | 1,65 m | Altura da câmera sem valor informado |

### Validação

- Entrada vazia ou só com espaços: `altura` ausente.
- Número com vírgula ou ponto entre 0,90 e 2,10: metros.
- Inteiro de 90 a 210: centímetros, convertido para metros.
- Qualquer outro texto, ou número fora desses intervalos: inválido. A altura anterior não muda.

### Transições

1. Sem valor → valor válido: grava `altura` e a câmera passa a `altura - olhosAbaixo`.
2. Valor válido → outro valor válido: substitui `altura` e atualiza a câmera.
3. Valor válido → campo apagado: remove `altura` e a câmera volta a `olhosPadrao`.
4. Qualquer estado → valor inválido: estado e câmera permanecem; a interface avisa o intervalo.

## PerspectivaDaCaminhada

| Campo | Origem |
|---|---|
| `eye` | `olhosPadrao` se `altura` estiver ausente; senão `altura - olhosAbaixo` |

`eye` é a coordenada `y` da câmera de caminhada, em metros, acima do piso. O balanço curto do passo continua somado a essa altura.
