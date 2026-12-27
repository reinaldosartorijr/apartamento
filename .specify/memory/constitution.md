# Apartamento Constitution

## Core Principles

### I. Apartamento real
O modelo representa o apartamento real de 42 m² do dono. As posições de paredes,
cômodos, elétrica e hidráulica DEVEM vir da planta em `Planta/`. As posições dos
móveis e os acabamentos vêm do vídeo de referência, que está fora do repositório
e pode faltar. Valores ainda não medidos no local DEVEM permanecer marcados como
estimativa até o dono confirmá-los. Os testes DEVEM manter os cômodos a até 3 cm
da planta.

### II. Restrições do imóvel e do dono
As paredes NÃO DEVEM ser abertas, removidas nem editadas de qualquer outra forma.
O projeto NÃO DEVE oferecer ar-condicionado fixo ou split, película de janela nem
persiana externa. Os únicos aparelhos de refrigeração permitidos são os portáteis
que o dono pediu: `ar-portatil` com `duto-janela` ou `duto-janela-direita`, e
`ar-portatil-12` com `duto-area-servico` ou `duto-porta-terraco`. O duto da área
de serviço NÃO DEVE cobrir a grade fixa de gás. Ventiladores de teto são
permitidos. O piso inteiro é cerâmico. O texto de orientação, inclusive conversa
que não seja alteração de código, DEVE seguir as mesmas restrições.

### III. Tudo local
O aplicativo DEVE rodar no navegador, sem servidor. Ele NÃO DEVE acrescentar
chamadas de rede, medição de uso nem arquivos de CDN. O PDF da planta e o vídeo de
referência NÃO DEVEM entrar no arquivo entregável. Os papéis de parede enviados
ficam no navegador; a importação DEVE aceitar somente imagens `data:`, para um
arquivo de arranjo não disparar pedido de rede.

### IV. Dados, regras e cena
Toda medida DEVE ficar em `modelo3d/src/data/`. Geometria, colisões, análise de
conforto e testes DEVEM derivar desses dados. Uma cota se fixa nos dados, nunca
por caso especial no código da cena. As regras que não precisam da cena DEVEM
permanecer puras. Os identificadores de tipo de item gravados em arranjos salvos
e em arquivos exportados NÃO DEVEM ser renomeados nem removidos.

### V. Testes e arquivo entregável
Uma alteração em `modelo3d/src/` só está pronta quando `npm --prefix modelo3d test`
e `npm --prefix modelo3d run check` passam, e `npm --prefix modelo3d run build`
atualiza `apartamento-3d.html`. Textos da interface, comentários e nomes de teste
DEVEM permanecer em português do Brasil. `CURRENT_ITEMS` DEVE ficar sem avisos e
DEVE deixar todo cômodo alcançável a pé a partir da entrada.

### VI. Linguagem do dono
Os dois READMEs DEVEM permanecer em português do Brasil e escritos para o dono.
O README da raiz é a visão geral. Os controles e a lista de medidas ainda por
conferir ficam em `modelo3d/README.md` e NÃO DEVEM ser repetidos no arquivo da
raiz.

### VII. Idioma dos documentos do Spec Kit
A constituição, a especificação, o plano, as tarefas e os checklists DEVEM ser
escritos em português do Brasil. Nos cenários, o texto DEVE usar Dado / Quando /
Então, com a concordância correta ("Dada uma pessoa", "Dadas 4 falhas"). Nas
regras e nos requisitos, o texto DEVE usar DEVE / NÃO DEVE, com plural quando
necessário (DEVEM / NÃO DEVEM). Os títulos das seções, os rótulos fixos (como
"Independent Test" e "Acceptance Scenarios") e os códigos (FR-001, SC-001) DEVEM
permanecer em inglês, como no modelo, porque as etapas seguintes se orientam por
eles. Ao terminar cada documento, a redação DEVE procurar palavras-chave que
tenham ficado em inglês e corrigi-las antes de mostrar o documento. Estas regras
valem em todas as etapas do Spec Kit.

## Restrições do produto

O aplicativo é Three.js, TypeScript e Vite, sem arcabouço de interface. As
coordenadas estão em metros: origem no canto interno da área de serviço, `+x` à
direita, `+z` para baixo na planta, `y` para cima, fachada para `-z`. A geometria
oculta DEVE continuar projetando sombra. As constantes de conforto DEVEM mudar
somente por motivo físico ou por medição, nunca para coincidir com uma ordem
esperada dos cômodos. Campos novos de `Item` DEVEM ser opcionais e listados em
`importLayout`; senão, arranjos salvos mais antigos são recusados.

## Fluxo de desenvolvimento

Mudanças de comportamento seguem o Spec Kit: `/speckit-specify`, `/speckit-plan`,
`/speckit-tasks`, `/speckit-implement` e `/speckit-converge`. Use
`/speckit-clarify`, `/speckit-checklist` e `/speckit-analyze` quando a mudança
for ambígua ou atravessar várias partes do modelo. Não escreva especificação
retroativa do apartamento inteiro já existente; a próxima especificação descreve
a mudança delimitada. Os documentos de cada etapa DEVEM seguir o princípio VII.

Nenhuma alteração é feita diretamente na `main`. O trabalho começa a partir de
uma `main` atualizada, em branch `feat/` ou `fix/`. Cada solicitação termina com
um pull request contra `main`. O commit e o push fazem parte do fechamento dessa
solicitação.

## Governance

Esta constituição prevalece sobre prática informal conflitante. `CLAUDE.md` e
`modelo3d/CLAUDE.md` continuam sendo a orientação de execução para arquitetura e
comandos, e DEVEM permanecer coerentes com estes princípios. Um pull request
DEVE ser conferido contra as restrições do dono, a regra de tudo local, os
testes e o `apartamento-3d.html` reconstruído quando o código-fonte tiver
mudado.

As emendas são feitas editando este arquivo em um pull request, com a versão e a
data de `Last Amended` atualizadas. A versão segue regras semânticas: MAJOR para
princípio removido ou redefinido, MINOR para princípio novo ou orientação
materialmente ampliada, PATCH para redação que não muda a regra.

**Version**: 1.1.0 | **Ratified**: 2026-12-27 | **Last Amended**: 2026-12-27
