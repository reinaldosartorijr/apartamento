# Quickstart: Altura na caminhada

## Pré-requisitos

- Node.js 22.12+ ou 24
- Dependências de `modelo3d` instaladas

## Testes automáticos

```bash
npm --prefix modelo3d test -- -t "altura"
npm --prefix modelo3d test
npm --prefix modelo3d run check
npm --prefix modelo3d run build
```

Esperado: a regra recusa alturas fora de 0,90 m a 2,10 m; sem altura a câmera fica a 1,65 m; com 1,70 m a câmera fica a 1,58 m; `apartamento-3d.html` é atualizado.

## Conferência no modelo

1. Abrir o modelo e entrar em **Caminhar**.
2. Sem altura, olhar um peitoril ou uma bancada e notar a perspectiva padrão.
3. Informar `1,20` em **Sua altura**. A vista desce na hora.
4. Informar `1,90`. A vista sobe na hora, acima da anterior.
5. Informar `3`. O modelo avisa o intervalo e a vista não muda.
6. Apagar o campo. A vista volta à perspectiva padrão.
7. Informar `170`, recarregar a página e voltar a **Caminhar**. O valor e a perspectiva continuam.
8. Voltar à **Vista do alto**. A vista do alto não mudou.
9. Abrir **Ajustes**. Não há mais **Altura dos olhos**.

Detalhes do campo: [contracts/altura-caminhada.md](./contracts/altura-caminhada.md). Regras do valor: [data-model.md](./data-model.md).
