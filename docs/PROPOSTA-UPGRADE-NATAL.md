# JRPV BRASIL — auditoria do site no ar e proposta de upgrade + Natal

Levantado em 08/12/2026, andando tela por tela em `https://jrpvbrasil.com.br` a 1440px e a 375px.
Nada aqui foi publicado. É proposta.

---

## 1. O que o site é hoje, tela por tela

### Home — 3.154px de altura, 6 blocos

| Ordem | Bloco | Altura | O que tem |
|---|---|---|---|
| 1 | Cabeçalho branco grudado | 81px | logo, 6 links, 2 botões |
| 2 | Herói azul | 628px | título, texto, 2 botões, vídeo em pixel art, onda branca |
| 3 | Números (azul-marinho) | 272px | 30.000+ / 210 / R$ 30M+ |
| 4 | **Chamada "Pronto para Proteger Seu Veículo?"** | 372px | 2 botões |
| 5 | Consulta de Boletos | 649px | explicação + botão |
| 6 | Onde Estamos | 680px | endereço da matriz |
| 7 | Rodapé cinza-900 | 472px | |

**O problema de conversão está na ordem.** A pessoa chega, lê três números e, 981px depois, já leva
um "Pronto para Proteger Seu Veículo?" — antes de saber **o que a JRPV cobre**, **quanto custa**,
**o que acontece quando bate** ou **quem já é associado**. A home não tem seção de serviços, não tem
planos, não tem depoimento, não tem FAQ, não tem a rede de parceiros. Tudo isso está escondido em
páginas internas que a maioria não vai abrir. A home pede o casamento no primeiro encontro.

### Páginas internas — todas com a mesma batida

Sobre (4.621px), Serviços (3.237px), Contatos (3.166px), Seja Nosso Parceiro (2.585px),
Regulamento (4.252px). Todas seguem **exatamente** o mesmo ritmo:

> capa azul de 308px → bloco branco `py-20` → bloco cinza-50 `py-20` → bloco branco `py-20` → chamada azul

Cinco páginas, um só compasso. Rolar o site é rolar a mesma página com texto trocado. Nenhuma tem um
momento próprio, uma foto grande, um número que conta, um corte de respiração.

### Clube de Benefícios (`/parceiros/`) — é outro site colado no mesmo endereço

Essa página **não é o mesmo front**: é HTML estático em `public/`, com o cabeçalho copiado à mão.
Resultado, dois defeitos reais que eu confirmei:

- **No desktop**, os botões "Consulta de Boletos" e "FAÇA UMA COTAÇÃO" quebram em três linhas dentro
  de caixinhas apertadas. Nas outras páginas são pílulas de uma linha.
- **No celular, essa página não tem navegação nenhuma.** Todos os 7 links do menu estão escondidos
  (`display:none`) e **não existe botão de sanduíche**. Quem abre o Clube de Benefícios no celular
  fica preso: só o logo leva de volta.

Os 18 parceiros aparecem como quadrados coloridos com as iniciais (AS, BE, CC, CT) — sem logo de
verdade, sem foto da loja, sem o desconto em destaque.

### Cotação — o formulário pede duas coisas

O botão principal do site inteiro abre uma janelinha com **nome e telefone**, e avisa
"Você será redirecionado para o WhatsApp". Não pergunta cidade, nem veículo, nem ano, nem placa.
Então o lead chega no WhatsApp cru e alguém tem que fazer a cotação do zero, na mão. O CRM não
recebe nada estruturado.

### Consulta de Boletos

É a melhor tela do site — direta, com as instruções certas. Mas o campo de CPF é um retângulo
simples, a espera não tem estado nenhum (nem esqueleto, nem contador), e o resultado aparece seco.
É a tela que mais gente usa e a que menos cuidado recebeu.

---

## 2. Os defeitos que eu encontrei (medidos, não achismo)

**Movimento: não existe.** Nenhuma biblioteca de animação carregada. Zero `canvas`. Só 31 elementos
com `transition`/`hover` padrão do Tailwind. O único movimento do site é o `animacao-hero.mp4`
rodando em laço. Nada entra ao rolar, nada reage, nada conta. É um PDF azul com links.

**No celular o herói morre.** O vídeo da cidade em pixel art fica numa faixa de 343×102px e o botão
flutuante do WhatsApp **fica por cima dele**, tapando o canto direito. A melhor peça visual da marca
é invisível justamente onde está a maior parte do tráfego.

**SEO e compartilhamento: um só cartão para o site inteiro.** As 7 rotas servem o mesmo HTML de
956 bytes. Isso quer dizer:
- `<title>` e `<meta description>` iguais em todas as páginas;
- **nenhuma tag `og:`** — quando alguém manda `jrpvbrasil.com.br/servicos` no WhatsApp, não aparece
  imagem, nem título da página, nem descrição. Para uma empresa que vende por WhatsApp, isso é
  dinheiro no chão todo dia;
- sem favicon declarado, sem `theme-color`.

**A descrição que o Google lê contradiz o site.** O `<meta description>` diz
*"para os sergipanos. Mais de 10 anos de experiência"*. O corpo do site diz **6 anos** e
**3 estados**. O que aparece na busca está errado e menor do que a empresa é hoje.

**52 MB em `public/`, quase tudo desperdício:**

| Arquivo | Tamanho | Situação |
|---|---|---|
| `video-institucional.mp4` | 33 MB | citado no pacote, mas não aparece em nenhuma tela que eu andei |
| `video-institucional-novo.mp4` | 8,2 MB | **nenhuma referência em lugar nenhum** |
| `sede-escritorio.png` | 2,3 MB | |
| `JRPV_SEDE.png` | 2,3 MB | **mesmo arquivo** (md5 idêntico) |
| `sede-atual.png` | 2,3 MB | **mesmo arquivo de novo, e sem referência** |

A mesma foto está guardada três vezes. Só limpando o que não é usado e reencodando o resto,
`public/` cai de 52 MB para menos de 5 MB.

**Um remendo que denuncia o problema de fundo:** o site carrega `boleto-enhancer.js`, um script que
entra depois e injeta linha digitável, PIX e veículo **por cima** do app já compilado. Ou seja: a
funcionalidade nova não pôde ser feita no código, teve que ser colada por fora.

---

## 3. Dá para fazer sobre o site atual? **Não dá. E não é opinião.**

O repositório tem só o **pacote compilado** — `public/assets/index-Dv1oJsf3.js`, 248 KB de JavaScript
minificado. **O código-fonte React não existe.** Não dá para abrir um componente e mexer.

Duas provas de que esse caminho já estourou:

1. O `boleto-enhancer.js` existe porque não deu para mexer no componente dos boletos.
2. O Clube de Benefícios teve que nascer como página estática separada — e é justamente a página
   com o cabeçalho quebrado e sem menu no celular.

Fazer animação 3D, rolagem com peças se encaixando e uma camada de Natal **em cima de um pacote
minificado** significaria escrever mais três ou quatro scripts remendo que procuram elementos por
classe gerada pelo compilador. Qualquer rebuild do pacote quebra tudo. É dívida em cima de dívida.

### O que eu proponho em vez de refazer do zero

**Terminar o `/v2` e promover para a raiz.** Ele já existe, já está no ar em
`jrpvbrasil.com.br/v2`, e já resolve a origem do problema:

- tem fonte de verdade (HTML/CSS/JS que dá para ler e editar);
- a identidade foi extraída do site no ar, não inventada: `#0052CC`, a escala `primary-50` a
  `primary-900`, Inter, cabeçalho branco, raio de 12px, a mesma onda;
- GSAP + ScrollTrigger já ligados, com a regra de que nada nasce escondido se a animação não puder
  rodar;
- as 6 páginas internas saem de um gerador (`_gerar.mjs`), então o cabeçalho e o rodapé **não têm
  como divergir** — o defeito do Clube de Benefícios fica impossível por construção;
- a consulta de boletos já puxa a Hinova de verdade (testei com CPF real: 5 boletos, PDF abrindo);
- 3,2 MB contra 52 MB.

Faltam duas páginas no v2: **Regulamento** e **Clube de Benefícios**. São as duas únicas coisas
novas a construir. O resto é acabamento.

---

## 4. O que muda em cada seção

### Home — nova ordem (o ponto central da proposta)

| # | Seção | É novo? | O que acontece |
|---|---|---|---|
| 1 | **Herói** | existe | mantém a cidade em pixel art, mas ela vira **cena viva** (ver §5). Título sobe de dentro do recorte. No celular ela ganha a largura toda e o WhatsApp sai de cima dela |
| 2 | **Faixa de confiança** | existe | 30.000+ / 210 / R$ 30M+ contando de zero quando entra na tela |
| 3 | **O que a JRPV cobre** | **NOVO** | 6 cartões (roubo e furto, colisão, incêndio, fenômenos da natureza, assistência 24h, carro reserva) que se montam ao rolar. Hoje isso só existe em `/servicos` |
| 4 | **"Bateu. E agora?"** | **NOVO** | a batida que se conserta ao rolar — a peça de assinatura (ver §5) |
| 5 | **Quanto custa** | **NOVO** | faixa de mensalidade por tipo de veículo + o que entra. Hoje o site **não fala de preço em lugar nenhum** |
| 6 | **Clube de Benefícios** | **NOVO na home** | prateleira dos 18 parceiros passando devagar, com o desconto em destaque. É um argumento de venda forte escondido numa página interna |
| 7 | **Quem já é protegido** | **NOVO** | 3 depoimentos de associados com cidade. O site não tem **uma única prova social** hoje |
| 8 | **Onde estamos** | existe | mapa dos 210 municípios acendendo, em vez do endereço solto |
| 9 | **Dúvidas** | **NOVO** | 6 perguntas (carência, vistoria, franquia, como aciona, pode cancelar, aceita carro antigo) |
| 10 | **Chamada final** | existe, **move** | sai do topo e vai para o fim, onde a pessoa já tem motivo |
| 11 | **Rodapé** | existe | mantém |

### Páginas internas

- **Capas**: hoje 308px todas iguais. Passam a ter cada uma a sua imagem e a sua entrada.
- **Quebra do ritmo**: cada página ganha **um** momento próprio (uma linha do tempo que se desenha
  em Sobre; os tipos de veículo em 3D leve em Serviços; o mapa em Contatos).
- **Regulamento**: índice lateral que acompanha a rolagem, em vez de 2.402px de texto corrido.

### Cotação — de 2 campos para um fluxo curto

Quatro passos, um por tela, com barra de progresso: **(1)** veículo e ano, **(2)** cidade,
**(3)** nome e WhatsApp, **(4)** resultado com a faixa de valor na hora. Vai para o Power CRM
estruturado **e** abre o WhatsApp já com o resumo escrito. Assim o atendente recebe a cotação
pronta, não um "oi".

### Consulta de Boletos

Campo de CPF com máscara e foco automático, esqueleto durante a espera, boletos entrando em cascata,
"copiar linha digitável" com confirmação na tecla, e o boleto vencido em destaque com o botão de
segunda via do lado.

### Clube de Benefícios

Reconstruído dentro do gerador (resolve o cabeçalho quebrado e o menu sumido no celular). Cartão de
parceiro com logo real, foto da loja, desconto grande e o botão "como usar".

---

## 5. O movimento — o que vem de cada referência

Cada efeito abaixo está amarrado a uma das referências que você mandou, e ao lugar exato onde entra.

| Onde no site | Efeito | Referência | Como se faz |
|---|---|---|---|
| **Herói** | a cidade em pixel art vira **maquete isométrica da JRPV**: a sede, as ruas de Itabaiana, o guincho, os carros protegidos. A câmera desliza por ela conforme você rola | **@weblance.studios** (`DeyE7HxgOs_`) — a legenda dá a receita: *"modele o negócio como uma miniatura; peça uma câmera isométrica que desliza conforme rola; pinte todo veículo na cor da marca"* | Three.js com câmera isométrica presa ao ScrollTrigger. Todo carro protegido em `#0052CC` |
| **"Bateu. E agora?"** | o carro bate e **se conserta peça por peça** quando você rola de volta | sequência de quadros rolada (técnica da Apple) — já tem 65 quadros prontos em `v2/seq/` | canvas com `pin` + `scrub` |
| **Cartões de cobertura** | sobem e acendem o ícone; o ícone é um desenho que se completa | **@ui.iliasmiah000** (`DfcVmDjB58e`) — microdetalhe | GSAP stagger + `stroke-dashoffset` |
| **Mapa dos 210 municípios** | os pontos acendem um a um, igual aos cômodos da casa acendendo | **@buildindex.dev** (`DgkyNhItrab`) | SVG + stagger, sem 3D |
| **Prateleira de parceiros** | rolagem contínua que para quando o dedo encosta | **@liveairprod** (`DggOLN2xLrD`) | GSAP infinito |
| **Números** | contam de zero quando entram | — | já está feito no v2 |
| **Transição entre páginas** | a onda branca varre a tela | — | GSAP + View Transitions |
| **Cartões e botões** | pressionam ao clique, levantam 2px no hover, vidro leve no menu grudado | **@ofelipemart** (`DfLA66NRaLV`) — o vidro da Apple | CSS puro |
| **Página inteira** | rolagem suave | Lenis | 8 KB |

**O que eu NÃO vou fazer**, apesar de estar nas referências: nuvem de pontos da sede
(`@thepriyankab`) e passeio em primeira pessoa (`@lumen_studio.dev`). São lindos e pesados, e não
vendem proteção veicular — vendem imóvel. Ficam de fora.

**E o aviso do @thearseniodev (`Dd9nhiOyrZU`, 727 mil plays):** não adianta pedir "deixa premium".
O que funciona é partir de peças reais e de uma direção decidida. É por isso que esta proposta
amarra cada efeito a um lugar e a um motivo, em vez de listar efeitos bonitos.

---

## 6. O Natal — uma camada, com interruptor

**Regra 60/30/10 do @falandocomdaniel (`Dgiuq90q6Sh`):** 60% azul da marca, 30% branco/cinza,
**10% e só 10% de vermelho e dourado**. O Natal não pode encostar no `#0052CC`, no cabeçalho branco
nem na Inter. Ele entra como **enfeite**, não como tema.

**Um interruptor só.** `<html data-natal>` ligado por data (01/12 a 06/01) com possibilidade de
forçar. Tirar em janeiro é apagar um atributo — nenhum CSS de marca é tocado.

Onde o Natal aparece:

1. **Neve no herói** — canvas leve, ~60 flocos no desktop, 25 no celular, **desligada em
   `prefers-reduced-motion`** e em tela pequena com bateria fraca.
2. **Pisca-pisca na cidade em pixel art** — as janelinhas da maquete piscam em quente; uma guirlanda
   na fachada da sede. Como a cidade é nossa, é só trocar os materiais.
3. **Selo de fim de ano** no topo: *"Protegido nas festas — central 24h no Natal e no Ano-Novo"*,
   levando para o WhatsApp. Esse é o argumento real: fim de ano é quando mais se roda e mais se bate.
4. **Fita vermelha** no canto dos cartões de cobertura — 4px, só isso.
5. **Rodapé** com uma linha de horário especial das festas.
6. **Favicon e `theme-color`** de Natal enquanto durar.

O que **não** muda: cor da marca, logo, fonte, cabeçalho, botões. Sem Papai Noel, sem rena, sem
serifa de cartão de Natal. A JRPV continua sendo a JRPV, de gorro.

---

## 7. Peso — o compromisso

| | Hoje | Depois |
|---|---|---|
| `public/` | 52 MB | **< 5 MB** (apaga 10,5 MB sem referência, reencoda o vídeo de 33 MB, uma cópia só da foto) |
| Biblioteca de animação | 0 | GSAP+ScrollTrigger ~70 KB |
| 3D do herói | 0 | Three.js enxuto ~150 KB + modelo < 400 KB, **carregado só depois da primeira pintura e só se a máquina aguentar** |
| Primeira tela no 4G | — | **meta: abrir em menos de 2,5 s** |

No celular ou com `prefers-reduced-motion`, o 3D **não carrega**: entra uma imagem estática da
maquete. O site tem que abrir rápido em Itabaiana, não só na minha máquina.

---

## 8. Ordem que eu sugiro

| Etapa | O que | Por quê primeiro |
|---|---|---|
| **1** | Nova ordem da home + cobertura, preço, depoimentos, FAQ | é onde está a conversão |
| **2** | `og:` por página, título/descrição certos, corrigir "10 anos"→"6 anos" | o link no WhatsApp passa a ter cara, e é barato |
| **3** | Limpeza dos 52 MB | o site inteiro fica mais rápido de graça |
| **4** | Cotação em 4 passos ligada ao Power CRM | o lead chega pronto |
| **5** | Camada de Natal | **essa tem prazo: só serve até 06/01** |
| **6** | Maquete 3D do herói | é a peça mais cara; com imagem estática de reserva |
| **7** | Regulamento e Clube de Benefícios no v2 | fecha as duas páginas que faltam |
| **8** | Trocar `/v2` pela raiz | só com o seu OK |

Se o Natal é para pegar este ano, **5 sobe na frente de 4 e 6**.

---

## 9. O que eu preciso de você

1. **`POWERCRM_TOKEN` no Render** — sem ele a cotação cai no WhatsApp e não entra no CRM.
2. **Trocar a senha do SGA Hinova** — o repositório é público e ainda tem credencial literal no
   `server.js`. Depois que você trocar e puser nas variáveis do Render, eu apago os literais.
3. **Preço**: posso publicar faixa de mensalidade? É o que mais faz o visitante decidir, e hoje o
   site não fala nada.
4. **Depoimentos**: tem 3 associados que topam aparecer com nome e cidade?
5. **Logos dos 18 parceiros** do Clube de Benefícios.
6. **O selo de Natal** — "central 24h no Natal e no Ano-Novo" é verdade? Se for, é o melhor gancho
   do ano. Se não for, eu troco por outro.
7. **O vídeo institucional de 33 MB** — é para usar em algum lugar ou pode sair?

---

## 10. O custo até aqui

10 das 15 referências já tinham ficha escrita em `marketing-jean/referencias/lote-0512/` — li de
graça. As outras 5 vieram do cache do ScrapeCreators: **US$ 0,00 cobrado**.
