# Quickstart: Aspirador robô com torre no catálogo

## Pré-requisitos

- Node.js 22.12+ ou 24
- Dependências de `modelo3d` instaladas

## Testes automáticos

```bash
npm --prefix modelo3d test -- -t "aspirador"
npm --prefix modelo3d test
npm --prefix modelo3d run check
npm --prefix modelo3d run build
git diff --numstat main -- modelo3d/src
```

Esperado: todos passam, e `apartamento-3d.html` é atualizado. O último comando lista só `catalog.ts` e `furniture.ts`, com zero na segunda coluna, a de linhas removidas.

## Conferência no modelo

Use **Nova ideia** antes de começar, para não mexer no arranjo **Atual**.

1. Abrir o catálogo no grupo **Cozinha e serviço** e conferir o cartão **Aspirador robô**, com a miniatura da torre e do robô.
2. Conferir que as miniaturas dos outros grupos continuam com os desenhos de sempre.
3. Escolher o aspirador. Ele entra no chão, sem sobrepor outro móvel, com 35 × 50 × 50 cm. Se cair na área de uma porta, o aviso aparece.
4. Olhar de frente e de lado: torre atrás, vão embaixo, robô redondo à frente, sobre a rampa. Nada flutua.
5. Arrastá-lo até uma parede. Ele encosta sem atravessar.
6. Arrastá-lo para cima de outro móvel. O aviso de sobreposição aparece.
7. Mudar largura, profundidade, altura e cor. O desenho acompanha, e o robô continua redondo.
8. Digitar as menores medidas que a tela aceita. O desenho continua inteiro.
9. Entrar em **Caminhar** e conferir que não se atravessa o aspirador.
10. Recarregar a página. O aspirador volta igual.
11. Abrir **Atual** e as ideias prontas. Nenhum traz o aspirador.

Medidas e regras: [data-model.md](./data-model.md). Comportamento esperado: [contracts/aspirador-robo.md](./contracts/aspirador-robo.md).
