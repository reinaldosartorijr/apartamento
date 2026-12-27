# Quickstart: Cofre no catálogo

## Pré-requisitos

- Node.js 22.12+ ou 24
- Dependências de `modelo3d` instaladas

## Testes automáticos

```bash
npm --prefix modelo3d test -- -t "cofre"
npm --prefix modelo3d test
npm --prefix modelo3d run check
npm --prefix modelo3d run build
```

Esperado: o catálogo traz o cofre em **Quarto** com 40 × 35 × 40 cm; a porta abre para a frente e fecha no mesmo lugar; `apartamento-3d.html` é atualizado.

## Conferência no modelo

1. Abrir o modelo e o catálogo.
2. Abrir o grupo **Quarto** e conferir o cartão **Cofre**, com a miniatura do cofre.
3. Escolher o cofre. Ele entra no modelo, no chão.
4. Selecionar o cofre e conferir 40 × 35 × 40 cm.
5. Clicar na porta e conferir que ela abre para a frente. Fechar e conferir que volta ao lugar.
6. Entrar em **Caminhar** e conferir que não se atravessa o cofre.
7. Recarregar a página. Se o cofre continuar no arranjo salvo, a porta está fechada.
8. Abrir o arranjo **Atual** depois de restaurar os móveis originais, se ele tiver sido alterado na conferência. O arranjo de hoje continua sem cofre.

Medidas e grupo: [data-model.md](./data-model.md). Comportamento do cartão e da porta: [contracts/cofre-catalogo.md](./contracts/cofre-catalogo.md).
