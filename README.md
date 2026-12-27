# Apartamento

Modelo 3D interativo de um apartamento real de 42 m², feito para testar móveis e melhorias de conforto térmico antes de comprar ou mudar qualquer coisa. As paredes seguem as cotas da planta; os móveis e acabamentos foram posicionados a partir de um vídeo.

## Como usar

Baixe o repositório e abra [`modelo3d/apartamento-3d.html`](modelo3d/apartamento-3d.html) com dois cliques. Não precisa instalar nada nem ter internet, só um navegador com WebGL 2.

## O que dá para fazer

- **Ver do alto ou caminhar** pelos cômodos em primeira pessoa, abrindo e fechando portas.
- **Mover, girar, redimensionar e trocar móveis**, com aviso quando algo atravessa a parede, se sobrepõe a outro móvel ou atrapalha uma porta.
- **Comparar ideias** em layouts separados, sem mexer no atual, e exportar ou importar cada um como arquivo.
- **Acompanhar o sol** em qualquer data e hora, com os horários em que ele bate na fachada.
- **Consultar a planta** em camadas: medidas, elétrica, hidráulica e estrutura, incluindo onde não perfurar.

Os controles e a lista do que ainda precisa ser conferido com trena estão no [README do modelo](modelo3d/README.md).

> Pé-direito, janelas, altura das tomadas e medidas dos móveis ainda são estimativas. Confira no local antes de comprar ou furar.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| [`modelo3d/`](modelo3d/) | Código do modelo (Three.js, TypeScript e Vite) e o arquivo pronto para abrir |
| [`Planta/`](Planta/) | Planta original em PDF. O vídeo usado como referência não é versionado |

## Desenvolvimento

Requer Node.js 22 (a partir da 22.12) ou 24 em diante.

```bash
cd modelo3d
npm install
npm run dev     # servidor local
npm test        # testes
npm run build   # gera apartamento-3d.html
```

Depois de mudar algo em `modelo3d/src/`, rode `npm run build` para atualizar o `apartamento-3d.html`. A arquitetura e as convenções do código estão em [`modelo3d/CLAUDE.md`](modelo3d/CLAUDE.md).

Mudanças de comportamento seguem o Spec Kit: a constituição do projeto está em [`.specify/memory/constitution.md`](.specify/memory/constitution.md). Cada solicitação termina com um pull request.
