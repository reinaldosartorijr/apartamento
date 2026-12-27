# Contrato da visão Caminhar: altura

## Campo

- Visível somente na visão **Caminhar**.
- Rótulo: **Sua altura**.
- Valor vazio: texto de exemplo ou texto equivalente a "opcional".
- Unidade visível: metros. A pessoa também pode digitar centímetros, como `170`.
- O ajuste **Altura dos olhos** não aparece mais em **Ajustes**.

## Comportamento

| Ação | Resultado |
|---|---|
| Abrir **Caminhar** sem altura gravada | Câmera a 1,65 m. Campo vazio. |
| Informar `1,70` ou `170` | Câmera a 1,58 m. Valor gravado. |
| Informar `1,20` | Câmera a 1,08 m. |
| Informar `0,80`, `2,20`, `abc` ou `0` | Aviso pedindo altura de 0,90 m a 2,10 m. Câmera e valor anterior intactos. |
| Apagar o campo | Câmera volta a 1,65 m. Valor gravado removido. |
| Recarregar a página com altura gravada | Campo preenchido e câmera na perspectiva dessa altura. |
| Informar a altura na vista do alto e depois entrar em **Caminhar** | A caminhada já começa na perspectiva da altura. Se o campo só existe em Caminhar, informar acontece nessa visão; a altura gravada vale ao entrar. |
| Vista do alto | Câmera do alto inalterada, qualquer que seja a altura. |

## Aviso

Texto em português, com o intervalo em metros e vírgula decimal, no mesmo aviso curto já usado pelo modelo.
