# Apartamento 3D

Modelo do apartamento (Torre 2, final 10) feito a partir da planta em PDF, com acabamentos e móveis baseados no vídeo. Tudo roda no seu computador; nada é enviado para a internet.

**Para usar:** abra `apartamento-3d.html` com dois cliques.

## Controles

| Vista do alto | |
|---|---|
| Girar / deslocar / aproximar | arrastar / botão direito / roda do mouse |
| Mover móvel | arrastar (encosta sozinho na parede) |
| Girar | `R` (90°), `Shift + R` (15°) |
| Ajuste fino | setas (5 cm), `Shift` + setas (1 cm) |
| Duplicar / remover | `Ctrl/Cmd + D` / `Delete` |
| Desfazer / refazer | `Ctrl/Cmd + Z` / `Ctrl/Cmd + Shift + Z` |
| Abrir ou fechar porta ou janela | clicar nela |
| Abrir ou fechar armário ou gaveta | clicar no móvel e depois na porta ou gaveta; `E` abre ou fecha todas |
| Pintar ou revestir parede | aba **Paredes** e clicar na parede; `Esc` sai |

| Caminhar | |
|---|---|
| Andar / correr | `WASD` ou setas / `Shift` |
| Olhar | arrastar, ou clicar para prender o mouse (`Esc` solta) |
| Porta ou janela | `E` |
| Armário ou gaveta | apontar para a peça, a até 2 m, e `E` |

Portas e gavetas de móveis servem para ver o interior e o espaço que ocupam abertas. O modelo não avisa se batem em outro móvel ou na parede, elas não seguram quem caminha e voltam fechadas quando a página é recarregada. Nas portas de correr, abrir uma folha fecha a outra.

As mudanças são gravadas no navegador. Use **Nova ideia** para experimentar sem mexer no layout "Atual" e **Layout > Exportar arquivo** para guardar uma cópia.

## Paredes

Na aba **Paredes**, clique em uma parede ou escolha na lista. Funciona na vista do alto e em **Caminhar**, e cada mudança aparece na hora. Com as paredes em **Automáticas**, a escolhida fica em pé quando a vista está de frente para ela.

- **Acabamentos:** pintura, papel de parede, shiplap (horizontal, vertical e com friso em V), ripado, lambri, ripa e sarrafo, boiserie, tijolo, tijolinho, pedra e cimento queimado. Dá para mudar a cor e, nos painéis, a largura das peças.
- **Dividir na altura:** um acabamento embaixo e outro em cima, por exemplo lambri até 1,10 m e papel acima.
- **Papel de parede próprio:** escolha **Papel de parede > Enviar imagem** (JPG, PNG ou WebP). **Repetir** usa a largura da repetição, que vem na etiqueta do rolo; **Mural** estica uma imagem só, sem deformar, e corta o que sobrar.
- **Original** devolve a pintura, o azulejo ou o papel que existe hoje. **Layout > Voltar paredes ao original** faz isso em todas, e **Layout > Restaurar móveis originais** devolve móveis e paredes juntos.

Cada layout tem as próprias paredes. As imagens ficam gravadas no navegador e vão junto no arquivo exportado. O terraço fica de fora porque é fachada. Os acabamentos são só visuais: não mudam o cálculo de conforto nem as medidas dos cômodos.

## Conforto térmico

O botão **Conforto** calcula o dia inteiro e mostra, para a hora escolhida na barra do sol:

- **Mapa de calor** no piso: azul é confortável, cinza é o limite de conforto do dia, vermelho é quente demais.
- **Vento**: setas que seguem o ar. Setas claras e pequenas são ar quase parado; onde não há setas, ele está parado.
- **Bolsões**: regiões mais quentes que a média da casa e com ar parado. Em vermelho quando passam do limite de conforto, em âmbar quando não.
- **Marcadores**: números dos itens do **Diagnóstico** (gargalos, sol pelo vidro, ventilador mal apontado). Clique em um item para ir até ele.

Em **Cenário** você muda o dia, as janelas, as persianas, o vento, os ventiladores e o exaustor do banho (começa desligado). Janelas dos quartos, janela da cozinha, porta do terraço e persianas têm cada uma a sua linha, com três opções: aberta o dia todo, fechada o dia todo e **Personalizado**, em que você escolhe o horário e quanto abre ou desce. Horários iguais valem o dia todo.

Clique em uma janela ou na porta do terraço (ou tecla **E** ao caminhar) para abrir ou fechar. Com **Conforto** desligado, só o clique vale, como nas outras portas. Com ele ligado, as folhas seguem o cenário e a hora, e o clique fecha só aquela; clique de novo, ou troque a opção da linha dela, para ela voltar a seguir o cenário. As persianas seguem o cenário sempre. A planta não mostra qual folha de cada janela corre: o modelo move a de dentro.

**Restaurar cenário padrão** desfaz tudo isso sem mexer em móveis, nas outras portas ou na data. O ar dos ventiladores de teto passa pelas portas abertas. Mova um móvel ou abra uma porta e a conta é refeita em alguns segundos. Aperte ▶ na barra do sol para ver o calor andar pela casa.

Para simular o dia de hoje, escolha a data de hoje na barra do sol e, em **Cenário > Temperatura**, use **Informada por mim** para digitar a mínima e a máxima. Em outras datas a opção fica bloqueada e a conta volta à temperatura estimada. Os valores digitados valem só no próprio dia.

É uma **estimativa para comparar ideias**, não uma medição. O que ela não vê:

- calor que sobe e fica junto ao teto (a conta é vista de cima);
- prédios vizinhos, umidade e o calor dos apartamentos de cima, de baixo e do lado;
- ar de fora puxado por um ventilador encostado na janela;
- o hall do prédio, que é só aproximado quando a porta de entrada está aberta.

Temperatura do dia, vento, vazão do exaustor, alcance do ventilador pelas portas, potência e horário dos aparelhos são **estimados** e ficam em `src/data/climate.ts`. Não encontrei dado confirmado do vento da região. Para conferir, deixe um termômetro na escrivaninha e outro no dormitório 1 por alguns dias e compare os horários de pico.

### Ideia pronta: mais fresco

**Layout > Ideia pronta: mais fresco** cria o layout "Mais fresco" (o "Atual" não muda), liga o Conforto e troca o cenário. Em **Conforto > Cenário**, **Usar o plano mais fresco** troca só o cenário, sem mexer nos móveis. Dia, vento e temperatura informada ficam como estavam.

O plano:

- janelas e porta do terraço abertas só das 20h às 10h;
- persianas dos quartos descidas das 5h às 18h;
- ventiladores ligados e exaustor desligado.

Os móveis são os de hoje, mais:

- 8 ventiladores de teto compactos, um em cada ponto de luz menos o do banho (no banho o forro deixaria as pás baixas demais);
- 4 climatizadores evaporativos: escrivaninha, estar, dormitório 1 e dormitório 2;
- um circulador na escrivaninha e um ventilador de parede na cabeceira da cama;
- uma cortina blackout cobrindo toda a porta do terraço, no lugar das duas cortinas finas.

Na simulação do 21 de dezembro, num dia típico, a média dos cômodos cai de 27,7 °C para 23,6 °C e o pico cai de 31,1 °C para 25,3 °C. Num dia muito quente, a média cai de 32,4 °C para 27,7 °C. Os climatizadores são o que mais esfria, seguidos dos ventiladores de teto. Os dois valores são estimados, e o climatizador também deixa o ar mais úmido. Fechar as janelas de dia só ajuda com tudo isso instalado: sem os aparelhos, é melhor deixar tudo aberto e só descer as persianas de manhã. Testei e descartei rolô na janela da área de serviço e blackout nos quartos, porque seguram o ar. A cortina do terraço o modelo trata como sempre fechada: na prática, feche-a nas horas de sol.

### Ideia pronta: quarto e escritório

**Layout > Ideia pronta: quarto e escritório** cria o layout "Quarto e escritório" (o "Atual" não muda), liga o Conforto e deixa as persianas dos quartos descidas das 5h às 9h. O dormitório 1 vira quarto de casal e escritório para uma pessoa, o dormitório 2 fica para uma criança pequena, e um canto alemão entra no lugar da escrivaninha do jantar. O resto da casa fica como está. É a versão oficial: as anteriores foram retiradas do menu.

**Canto alemão:** banco em L com baú (140 × 130 cm) e mesa redonda de pé central (90 cm de diâmetro), para 3 ou 4 pessoas. Clique no banco para trocar a cor da madeira e a da almofada. Combine com o marceneiro as duas tomadas baixas que ficam atrás dele: recorte no banco ou tomada nova acima do encosto.

#### Dormitório 1: casal e escritório

- saem o guarda-roupa, os criados-mudos, a TV e o ventilador de coluna;
- mesa com regulagem de altura elétrica sob a janela, a 15 cm do ar portátil, com as medidas da GenioDesk PRO: tampo de 120 × 70 cm, altura de 66 a 129 cm;
- um computador, um monitor em braço, um notebook e uma cadeira; o gabinete fica no piso, embaixo da mesa, junto do pé esquerdo;
- cama com baú encostada à direita, com prateleira na cabeceira e armários em ponte por cima;
- roupeiro até o teto (96 × 55 × 246 cm) ao lado da cama, com maleiro e nicho lateral na altura do travesseiro;
- armários por toda a parede esquerda, a da TV, da janela até a passagem, com 175 cm de largura e 35 de profundidade:
  - no alto, a 175 cm do piso, os aéreos (105 + 70 cm de largura, 71 de altura);
  - embaixo, na passagem, um armário de portas com prateleiras, do piso até os aéreos (105 × 175 cm);
  - junto da janela, um armário baixo do piso até 85 cm (70 cm de largura), com portas de correr, porque a mesa fica a 22 cm dele e uma porta de abrir bateria nela;
  - sobre o baixo, um armário de 70 × 90 cm com portas que abrem por cima do tampo, com a mesa na altura de sentar;
- ar-condicionado portátil de 9.000 BTU/h no canto direito, com duto curto até uma vedação na borda da janela, e nenhum ventilador.

**O preço de aproximar a mesa do ar portátil:** a cadeira fica diante da cama, e não mais ao lado dela. Entre o tampo e a cama há 46 cm. Dá para sentar com a cadeira um pouco embaixo do tampo e para trabalhar em pé, mas não para recuar: sai-se pela esquerda. Para voltar a ter piso livre atrás da cadeira, a mesa precisa encostar na parede esquerda, sem os dois armários junto da janela. Entre os armários e a cama sobram 61 cm de passagem.

O armário baixo se alcança bem pela metade da passagem; a metade da janela fica atrás da mesa e serve para o que se usa pouco.

Os armários têm 35 cm de profundidade: servem para roupa dobrada, livros e caixas, não para cabides. Com 55 cm, a passagem cairia para 41 cm.

**Tomadas do dormitório 1**, todas de 10 A na planta:

| Tomada | Onde fica | Uso |
|---|---|---|
| Baixa, na parede da janela | atrás do ar portátil | só o ar portátil |
| Duas altas, na parede da TV, a 126 cm da janela | atrás do armário aéreo | mesa, monitor, notebook e gabinete, com o cabo descendo por dentro do armário de portas e saindo no rodapé do armário baixo |
| Baixa, na parede direita | atrás da cama | sem acesso com a cama no lugar |

Para ver a mesa em pé, clique nela e mude **Altura** (por exemplo, para 110 cm): o monitor e o notebook sobem junto. Testei de 66 a 129 cm e nada bate no armário aéreo.

O calor vem quase todo do computador gamer. Simulação do dormitório 1 em 21 de dezembro, dia típico, com um gabinete a 400 W das 9h às 18h e 100 W no resto do tempo, como servidor. O ar portátil do dormitório 2 está ligado em todas as linhas da ideia:

| Situação | Média 9h às 18h | Pico | Acima do limite |
|---|---|---|---|
| Como está hoje | 27,9 °C | 28,3 °C | 0 h |
| Ideia sem o ar portátil deste quarto nem persiana | 30,6 °C | 31,7 °C | 16,5 h |
| Ideia sem o ar portátil deste quarto, com persiana | 30,0 °C | 31,3 °C | 14,5 h |
| Os dois ares portáteis só das 9h às 18h | 25,5 °C | 27,0 °C | 0 h |
| **Ideia completa** (ar o dia todo, termostato em 24 °C) | 25,0 °C | 25,1 °C | 0 h |
| Completa, com a janela e a porta do quarto fechadas | 25,0 °C | 25,2 °C | 0 h |

A temperatura da tabela é a sentida, média entre o ar e as paredes, por isso fica acima dos 24 °C do termostato. Num dia muito quente, a média das 9h às 18h cai de 33,5 °C (sem o ar portátil deste quarto) para 25,3 °C. Com um computador só, ligar o aparelho apenas no expediente já basta num dia típico; à noite o quarto fica perto de 27 °C.

O aparelho fica no canto direito, com 12 cm livres atrás e uma tomada baixa nesse vão; o duto sobe até a borda da janela. Potência, vazão e horário são estimados e ficam em `COOLERS`, em `src/data/climate.ts`. A conta não inclui o ruído nem o consumo de energia. Para testar outra potência, mude `gabinete-gamer` em `src/data/climate.ts`.

Antes de encomendar os móveis do dormitório 1:

- [ ] Medir o quarto, o peitoril da janela e o colchão
- [ ] Medir na tomada o consumo do computador
- [ ] Gabinete embaixo da mesa: sobram uns 67 cm para as pernas entre ele e o pé direito. Conferir a altura da travessa da mesa e a do gabinete
- [ ] Mesa: deixar folga nos cabos do gabinete, que fica no piso, para os 63 cm que o tampo sobe, e conferir se ela não bate no trinco ou no puxador da janela
- [ ] Pedir a um eletricista que avalie o circuito: as tomadas do quarto na planta são de 10 A
- [ ] Combinar com o marceneiro as duas tomadas altas da parede da TV, a 126 cm da janela: recorte no fundo do armário aéreo, passagem de cabo para o armário de portas logo abaixo, furo na lateral para o armário baixo e saída no rodapé, junto da mesa. O ponto de TV alto, a 88 cm da janela, também fica atrás do aéreo
- [ ] Pedir ao eletricista o preço de uma tomada baixa nova na parede da TV, com recorte no fundo do armário baixo: dispensa a descida do cabo por dentro do armário
- [ ] Conferir onde ficam de verdade as tomadas da parede da TV antes de cortar o armário: a planta só diz "alta", e o modelo supõe 210 cm do piso
- [ ] Sentar no espaço antes de comprar: marcar no piso a mesa (120 × 70 cm) a 57 cm da parede esquerda e testar a cadeira nos 46 cm até a cama
- [ ] Ar portátil: confirmar o comprimento do duto. No modelo ele percorre cerca de 1,1 m, e muitos aparelhos trazem 1,5 m
- [ ] Ar portátil: usar só para ele a tomada baixa do canto direito, sem o computador. Um de 9.000 BTU/h consome perto de 1 kW (8 A em 127 V), e o computador, mais 3 A. Inclua isso na avaliação do eletricista
- [ ] Ar portátil: ver com o condomínio se a vedação na janela é aceita, e onde vai a água, se o modelo tiver dreno
- [ ] Pensar no ruído e na luz do servidor à noite, a menos de 2 m da cama

#### Dormitório 2: criança pequena

- saem o berço, a cômoda, as estantes e os armários atuais;
- cama de solteiro (92 × 196 cm) encostada à direita, com a cabeceira na parede da janela. A cabeceira tem 90 cm de altura e fica 10 cm abaixo do peitoril;
- mesa de estudo de 120 × 50 cm na parede esquerda, a 53 cm do piso, com cadeira de assento a 31 cm; cabe uma segunda cadeira. Com o tampo em trilhos, ela sobe até 75 cm conforme a criança cresce: clique na mesa e mude **Altura** para ver;
- dois roupeiros até o teto, um de cada lado da mesa: 44 × 45 cm junto da janela e 60 × 55 cm junto da porta. Embaixo, duas gavetas e barra a 1,15 m, ao alcance da criança; em cima, portas e prateleiras para os adultos;
- sobre a mesa, prateleira a 1,10 m para a criança e armário aéreo a 1,75 m para os adultos, os dois com 120 cm;
- armário sobre a porta, de 149 × 35 × 30 cm, a 216 cm do piso. É preciso escada: serve para o que se usa pouco;
- ar-condicionado portátil de 9.000 BTU/h sob a janela, com duto curto até a vedação.

Entre a mesa e a cama ficam 83 cm livres. O roupeiro da porta só abre bem com a porta do quarto fechada.

**Beliche no futuro:** no catálogo, em **Quarto**, há um simples (92 × 198 × 160 cm) e um com dois gavetões embaixo (198 × 92 × 170 cm), que abrem sem bater no ar portátil. Exclua a cama e ponha o beliche no lugar, encostado na janela e na parede direita. A porta limita a medida por fora: com 2,00 m de comprimento, a largura máxima é 92 cm. Muitos beliches prontos têm de 94 a 100 cm e travariam a porta, então o provável é fazer sob medida.

Simulação do dormitório 2 em 21 de dezembro, com os dois ares portáteis ligados na ideia completa:

| Situação | Pico, dia típico | Pico, dia muito quente | Acima do limite, dia muito quente |
|---|---|---|---|
| Como está hoje | 28,2 °C | 33,4 °C | 22 h |
| Ideia sem o ar portátil deste quarto | 27,4 °C | 31,8 °C | 12 h |
| **Ideia completa** | 24,8 °C | 25,4 °C | 0 h |
| Completa, com a janela e a porta do quarto fechadas | 24,7 °C | 25,4 °C | 0 h |
| Completa, com beliche e duas crianças | 24,8 °C | 25,4 °C | 0 h |

Antes de encomendar os móveis do dormitório 2:

- [ ] **Janela:** conferir a rede de proteção e a trava antes de tudo. O travesseiro fica logo abaixo dela, e tanto a cabeceira quanto o ar portátil (72 cm de altura) servem de apoio para a criança subir
- [ ] Fixar os roupeiros na parede, para não tombarem se a criança subir nas gavetas
- [ ] Medir o quarto, o peitoril, o colchão e o quanto a porta avança
- [ ] Medir a altura da criança e acertar com ela a mesa, a cadeira e a barra
- [ ] Combinar com o marceneiro a tomada baixa que fica atrás do roupeiro da janela: recorte no fundo, para servir à mesa
- [ ] Armário sobre a porta: conferir a altura do batente e a tomada alta e o ponto de TV à direita da porta, que ficam logo abaixo dele
- [ ] Pedir a um eletricista que avalie os circuitos: as tomadas do quarto são de 10 A, e agora são dois aparelhos de perto de 1 kW cada
- [ ] Ar portátil: usar a tomada baixa da direita, sem extensão. Ela fica atrás da cabeceira: deixar acesso para o plugue. Ver com o condomínio se a vedação é aceita e onde vai a água
- [ ] Ar portátil: fica ao lado do travesseiro. Ver o ruído do aparelho antes de comprar
- [ ] Beliche: grade na cama de cima e a idade mínima indicada pelo fabricante. A cama de cima fica ao lado da janela

### Ideias prontas: ar portátil na sala e cozinha

**Layout > Ideia pronta: ar na área de serviço** e **Ideia pronta: ar na porta do terraço** partem de "Quarto e escritório" e acrescentam um ar-condicionado portátil de 12.000 BTU/h, ligado das 11h às 23h. Nesse horário, a janela da cozinha e a porta do terraço ficam fechadas; no resto do dia, abertas. O aparelho aparece na posição de uso.

- **Área de serviço:** no corredor, entre os balcões, com o duto por cima da lava e seca até a janela. Ligado, ele fecha a passagem até o tanque e a lava e seca. A fruteira sai, e o lugar dela serve para guardá-lo: ali o jato bateria na bancada de apoio.
- **Porta do terraço:** no canto direito, um pouco virado para a sala. O rack e a TV andam 10 cm, a cortina direita sai, e sobram 45 cm entre o aparelho e a chaise. A vedação ocupa 20 cm da porta: a passagem cai de 80 para 60 cm.

Simulação de 21 de dezembro, dia muito quente, média das 13h às 22h, com os aparelhos dos quartos ligados e as portas internas abertas:

| Situação | Sofá | Mesa de jantar | Pia e cooktop | Acima do limite (sala / cozinha) |
|---|---|---|---|---|
| "Quarto e escritório", sem ar na sala | 31,1 °C | 30,3 °C | 31,7 °C | 11 h / 17,5 h |
| **Ar na área de serviço** | 26,9 °C | 25,8 °C | 25,0 °C | 0 h / 0 h |
| **Ar na porta do terraço** | 25,2 °C | 24,7 °C | 27,8 °C | 0 h / 0 h |

A conta é vista de cima e não percebe bem o que barra o jato por ser mais alto que a saída de ar. Potência, vazão e horário ficam em `ar-portatil-12`, em `COOLERS`, em `src/data/climate.ts`.

Antes de comprar:

- [ ] **Gás:** não cobrir a veneziana fixa no alto da janela da área de serviço. A vedação do modelo para embaixo dela. Se o cooktop for a gás, evitar o jato sobre a chama
- [ ] Pedir a um eletricista que avalie o circuito. Na área de serviço há uma tomada de 20 A na parede ao lado; no canto do terraço, a tomada é de 10 A, e um aparelho desses costuma puxar perto disso ou mais em 127 V
- [ ] Conferir no manual a folga pedida em volta do aparelho: no modelo há 12 cm atrás na área de serviço e cerca de 7 cm no canto do terraço
- [ ] Conferir o comprimento do duto, e se há vedação para porta de 2 m de altura (os kits comuns são para janela)
- [ ] Ver com o condomínio se a vedação é aceita, e onde vai a água

## Móveis do quarto infantil

No catálogo, em **Quarto**, com as medidas que você informou:

| Móvel | Largura × profundidade × altura |
|---|---|
| Box de solteiro com grade | 188 × 88 × 60 cm (altura a definir) |
| Cama infantil com grade | 194 × 95 × 60 cm |
| Guarda-roupa de palhinha, 6 portas | 178,5 × 45 × 200 cm |
| Estante de aço vermelha | 77 × 25 × 77 cm |

Mesa e cadeira infantil, caminhão porta-carrinhos e cesto têm medidas de referência: confira antes de comprar.

O **Cofre**, também em **Quarto**, é de piso e tem medida de referência de 40 × 35 × 40 cm. Confira antes de comprar. A porta abre como a dos armários.

O **Encosto de cama**, também em **Quarto**, é um painel estofado que se prende à parede mais próxima. A medida é de referência: 140 × 6 × 60 cm, com a base a 60 cm do piso. Confira antes de comprar. Uma cama de até 60 cm de altura cabe embaixo dele; se você mudar **Do piso**, esse limite muda junto. As camas que já têm cabeceira ocupam o mesmo lugar, e o modelo avisa que os dois se sobrepõem: diminua a altura da cama para 60 cm, o que tira a cabeceira do desenho, ou afaste a cama da parede. Embaixo da janela, use até 40 cm de altura para não cobrir o vidro.

## Aspirador robô

O **Aspirador robô**, no catálogo em **Cozinha e serviço**, é a torre com o robô encaixado. A medida é de referência, 35 × 50 × 50 cm, e inclui os dois. Confira antes de comprar: as torres variam bastante de um modelo para outro. Ao escolher o lugar, veja se há uma tomada por perto, porque a base fica ligada, e deixe livre à frente o espaço que o manual do aparelho pedir para o robô sair. O modelo não confere nenhum dos dois. Embaixo de mesa ou bancada, ele avisa que os móveis se sobrepõem, mesmo que a torre caiba no vão.

## O que conferir com trena

As paredes seguem as cotas da planta. O que segue é **estimativa**:

- [ ] Pé-direito (usado: 2,50 m) e altura do forro do banho (2,24 m)
- [ ] Altura e peitoril das janelas (quartos: 1,00 a 2,20 m; área de serviço: 1,10 a 2,20 m) e da porta do terraço (2,15 m)
- [ ] Medidas de todos os móveis: cada um mostra "Medida estimada" até você corrigir ou clicar em **Conferi**
- [ ] Região do jantar e porta de entrada, que quase não aparecem no vídeo
- [ ] Altura das tomadas: a planta só diz baixa, média ou alta
- [ ] Direção exata da fachada (140°): botão **Ajustes**
- [ ] Potência e horário de uso dos aparelhos, usados em **Conforto**
- [ ] Vazão do exaustor do banho (estimada em 80 m³/h): veja a etiqueta e corrija `EXHAUST` em `src/data/climate.ts`

A cidade vista da janela é genérica, e prédios vizinhos não fazem sombra no modelo.

## Para alterar o projeto

- `src/data/apartment.ts`: medidas do apartamento (pé-direito em `CEILING`)
- `src/data/currentLayout.ts`: móveis atuais
- `src/data/catalog.ts`: catálogo
- `src/data/finishes.ts`: acabamentos e cores das paredes
- `src/data/climate.ts`: clima, vento e calor dos aparelhos

```bash
npm install
npm run dev     # desenvolvimento
npm test        # confere medidas, móveis, circulação, sol e conforto
npm run build   # gera apartamento-3d.html
```
