# Quickstart: Encosto de cama de parede no catálogo

## Pré-requisitos

- Node.js 22.12+ ou 24
- Dependências de `modelo3d` instaladas

## Testes automáticos

```bash
npm --prefix modelo3d test -- -t "encosto"
npm --prefix modelo3d test
npm --prefix modelo3d run check
npm --prefix modelo3d run build
```

Esperado: todos passam, e `apartamento-3d.html` é atualizado.

## Conferência no modelo

Use **Nova ideia** antes de começar, para não mexer no arranjo **Atual**.

1. Abrir o catálogo no grupo **Quarto** e conferir o cartão **Encosto de cama**, com a miniatura do painel estofado.
2. Escolher o encosto. Ele entra encostado em uma parede, com os gomos virados para dentro do cômodo.
3. Conferir 140 × 6 × 60 cm e **Do piso** em 60 cm.
4. Arrastar o encosto pelas quatro paredes do dormitório 1. Ele se vira sozinho em cada uma.
5. Levar o encosto para a parede da cama de casal. O aviso de sobreposição aparece.
6. Mudar a altura da cama para 60 cm. O aviso some, a cabeceira some atrás dos travesseiros e o encosto aparece acima deles.
7. Mudar largura, altura, espessura e cor do encosto. O desenho acompanha, e as costas continuam na parede.
8. Digitar as menores medidas que a tela aceita. O desenho continua inteiro.
9. Entrar em **Caminhar** e olhar o encosto de perto.
10. Recarregar a página. O encosto volta igual.
11. Abrir **Atual** e as ideias prontas. Nenhum traz o encosto.

Medidas e regras: [data-model.md](./data-model.md). Comportamento esperado: [contracts/encosto-cama.md](./contracts/encosto-cama.md).
