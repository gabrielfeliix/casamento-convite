# Núcleo comum: confirmação de presença, acerto do rodízio e painel

Dois sites do mesmo casamento (Gabriel e Dayseanne, 09/10/2027 às 15h20, Restaurante Tábua de Carne, Via Costeira, Natal/RN):
`casamento-save-the-date` e `casamento-convite`. Cada um tem a sua experiência, mas a confirmação, o pagamento, o banco e o painel são um só.
A pasta `nucleo/` (e os arquivos finos de `api/`, `meu.html` e `painel.html`) é igual nos dois repositórios. A fonte é a do convite;
`npm run nucleo` copia para o outro, e um teste acusa se as cópias ficarem diferentes (pula se o vizinho não estiver no disco).

Modelo de tudo: `C:\dev\casamento-presentes` (só leitura, nunca mexer lá). Mesmo jeito de escrever código (português, denso, comentário só do porquê),
mesmas proteções, mesma aparência do painel. Reaproveite os arquivos dela adaptando, não reinvente.

## Banco

O mesmo Neon da lista de presentes (`DATABASE_URL`). As tabelas são outras, com prefixo `presenca_`, criadas na primeira visita, com versão própria
(chave `versao` em `presenca_ajustes`) e trava própria (`pg_advisory_xact_lock(9102028)`). Nunca alterar nem apagar as tabelas da lista (`pedidos`, `ajustes`, `tentativas`, `fotos`).
Única leitura permitida nelas: `select valor from ajustes where chave = 'geral'`, para aproveitar a chave Pix que o casal já cadastrou (a tabela pode não existir: tratar).

- `presenca_convidados`: codigo (12 letras do alfabeto sem 0, 1, I e O; é o link secreto da pessoa), segredo, tentativa (única), ip (hash), criado_em, mudou_em, apagado_em,
  resposta `vou` | `nao`, nome, whatsapp (obrigatório para quem vai, com 55), recado, pessoas jsonb `[{ nome, crianca }]` (a primeira é quem confirmou),
  assinatura (só das primeiras presenças, de quando o convite pedia uma: ninguém mais assina e nada conta com ela; texto, traço vetorial feito com o dedo, até 24 KB, só `M`, `L`, números, vírgula e espaço), origem (`save-the-date` | `convite`, onde confirmou primeiro),
  no_save_the_date timestamptz, no_convite timestamptz, acerto (`agora` | `depois` | `dia` | null), acerto_mes `AAAA-MM` | null, reconfirmou_em, pediram_em (último pedido de confirmação ou cobrança feito pelo painel), nota (do casal), teste.
- `presenca_pagamentos`: codigo, segredo, tentativa, convidado, criado_em, mudou_em, adultos, criancas, valor_adulto, valor_crianca (centavos), valor, total (com a taxa do cartão), meio (`pix` | `pix_asaas` | `cartao` | `fora`),
  estado (`aberto` | `avisado` | `pago` | `cancelado` | `devolvido`), avisou_em, pago_em, recebido, pagou e as colunas de operadora que a lista já usa (pix_codigo, pix_id, mp_*).
- `presenca_historico`: convidado, quando, texto curto. Uma linha por acontecimento (confirmou pelo Save the Date com 3 pessoas; confirmou de novo pelo convite; mudou de 3 para 2 pessoas; pagou R$ 238 no Pix; avisou que não vai...).
- `presenca_ajustes` e `presenca_tentativas`.

## Dinheiro

- Casamento por adesão: cada convidado paga o próprio rodízio e **todo o valor é repassado ao restaurante**. O casal não fica com nada. Quem explica isso é a seção da adesão, em cada site; na confirmação e em `/meu` a frase não se repete (pedido do dono, 28/12/2026).
- Ajustes (padrão): `valor` 11900 centavos por pessoa; `crianca` `{ ate: 0, valor: 0 }` (ate 0 = a pergunta de criança não aparece; quando ligada: "Criança até N anos" paga `valor`, que pode ser 0);
  `formas` `{ agora: true, depois: true, dia: false }` (pagar agora pelo site; pagar depois, no mês que a pessoa escolher; pagar no dia, direto no restaurante): pelo menos uma ligada;
  `prazo` (AAAA-MM-DD ou vazio: até quando passar o valor); `ate` (AAAA-MM-DD ou vazio: até quando confirmar); `aberta` true; `maximo` 8 pessoas por confirmação;
  `pix` `{ ligado: true, modo: 'chave' | 'asaas', mesma: true (usa a chave da lista de presentes), tipo, chave, nome, cidade }`, `cartao` `{ ligado: false, taxa: 498, parcelas: 1 }`.
- Quem já pagou está quitado para as pessoas que pagou, mesmo que o valor suba. Falta = (adultos − adultos pagos) × valor de hoje + o mesmo para crianças, nunca negativo.
  O painel mostra, só como informação, quanto o reajuste custaria ("Quem pagou com o valor antigo: 3 pessoas, diferença de R$ 60").
- Quem confirmou para pagar depois paga o valor do dia em que pagar. Quem avisa que o restaurante pode reajustar é a seção da adesão.
- "Pago" só quando o dinheiro chegou: pela operadora (Asaas ou Mercado Pago) ou pela mão do casal no painel. Pix na chave do casal fica "avisado" quando a pessoa toca em "Já fiz o Pix".
- Sem forma de pagamento configurada (nem Pix nem cartão), "pagar agora" some e fica só "Pagar depois"; nada de tela quebrada.
- Sem `DATABASE_URL` o site abre e mostra tudo, mas o botão de confirmar avisa que a confirmação abre em breve.

## A mesma pessoa nos dois sites

Quem confirmou no Save the Date e depois confirma no convite não vira duas pessoas. Mesmo aparelho (código guardado no `localStorage`): edita a confirmação.
Outro aparelho: mesmo WhatsApp e mesmo primeiro nome (sem acento, sem maiúscula) = a mesma confirmação, atualizada, com `no_convite` preenchido e os pagamentos preservados.
Mesmo WhatsApp e nome diferente = confirmação nova, e o painel mostra "mesmo número de Fulano". A resposta nunca devolve dados que a pessoa não acabou de digitar além da situação do acerto dela.

## API (`api/*.js`, só repassa para `nucleo/servidor`)

- `GET /api/casamento`: `{ aberta, ate, valor, crianca, formas: { agora, depois, dia }, pix: boolean, cartao: { taxa } | null, prazo, maximo, recebe: boolean }`.
- `POST /api/presenca`: `{ acao, ... }`. `confirmar` (tentativa, origem, codigo?, nome, whatsapp, pessoas, recado, assinatura?), `recusar` (tentativa, origem, codigo?, nome, whatsapp?, recado),
  `acertar` (codigo, acerto, mes?) grava a escolha, `pagar` (codigo, forma, esperado, tentativa) cria a cobrança só do que falta, `avisei` (codigo, pagamento), `mudar` (codigo, pessoas, recado), `desistir` (codigo, recado), `reconfirmar` (codigo).
  Todas devolvem a presença: `{ codigo, resposta, nome, pessoas, recado, origem, acerto, mes, reconfirmou, assinatura, conta: { total, pago, falta, adultos, criancas }, pagamento: { codigo, meio, estado, total, valor, taxa, pix, ir } | null }`.
- `GET /api/presenca?c=CODIGO`: a mesma presença, conferindo a operadora no máximo a cada poucos segundos.
- `POST /api/asaas`, `POST /api/aviso` (avisos das operadoras), `GET /api/ronda` (confere os que ficaram sem aviso), `/api/painel` (como na lista: entrar, sair, dados, ações).
- O aviso do Asaas é outro webhook na mesma conta (`name: 'Presença <site>'`), com o segredo guardado em `presenca_ajustes`. Cobrança que não é daqui é ignorada com 200. O da lista não pode ser tocado nem reaproveitado.
- `externalReference` começa com `P-` para não confundir com os presentes.

## Cliente (`nucleo/cliente`)

- `api.ts`: chamadas com o mesmo cuidado da lista (tentativa sorteada e guardada, nada em dobro, mensagem de erro clara no campo certo).
- `confirmar.ts`: `abrirConfirmacao(opcoes)`. Tela inteira (`<dialog>`), uma pergunta por vez, com volta. Os passos (`passos.ts`): **Seu nome**, **Seu WhatsApp** (com máscara), **Quem vai** (um campo por acompanhante, somar e tirar; se criança estiver ligada, marcar), **o gesto** (só no site que tem um, com o nome que ele der), **O rodízio** e **Pronto**.
  ```ts
  interface OpcoesConfirmacao {
    origem: 'save-the-date' | 'convite';
    /** O gesto que marca a presença neste site, se ele tiver um: vira mais um passo. Resolve quando a pessoa termina. */
    gesto?(palco: HTMLElement, quem: { nome: string; pessoas: Pessoa[] }, fim: AbortSignal): Promise<{ assinatura?: string }>;
    /** Desenha a lembrança no último passo, no meio da página e na largura dela. */
    lembranca(palco: HTMLElement, presenca: Presenca): void | Promise<void>;
    /** Para o site mostrar os personagens em cada passo, na toalha ao lado. Só aparece na tela grande. */
    aoPasso?(passo: 'nome' | 'whatsapp' | 'junto' | 'gesto' | 'acerto' | 'pronto', palco: HTMLElement): void;
    textos?: Partial<Textos>;
  }
  ```
  O alto (`fluxo.ts`) é uma barra baixa: voltar, "Passo 2 de 5" com o nome da etapa, fechar, e uma fita em partes que vai enchendo. No celular o resto da tela é todo da pergunta; o teclado aberto chega como `--alto` e as classes `baixa` e `apertada`. Não há marcador de lugar com nome nem data ali.
  Quem vai junto aparece em `roda.ts`, selos de cera com a inicial e o primeiro nome, só quando são dois ou mais.
  A confirmação é gravada quando o gesto termina (não antes) ou, sem gesto, no botão de "Quem vai", com acerto vazio; a escolha do acerto vem em seguida e é gravada à parte: se a pessoa fechar no meio, o casal já sabe que ela vai.
  "Pagar agora": Pix com QR Code primeiro e copia e cola, sem nome de quem recebe, e confirmação sozinha na tela (Asaas) ou "Já fiz o Pix" (chave); cartão se estiver ligado.
  As duas escolhas têm o mesmo peso na tela: "Pagar agora" ou "Pagar depois".
  "Pagar depois": pergunta em que mês fica bom (do mês atual até setembro de 2027, ou até o prazo) e avisa que o casal vai chamar no WhatsApp.
  "Pagar no dia": avisa que o pagamento é direto no restaurante.
  Também existe "Não vou conseguir ir", discreto, que pede só o nome e um recado.
- `andamento.ts`: em que pé está o rodízio, em palavras (sem tela, com teste de unidade).
- `comum/pena.ts`: `assinar()` escreve um nome na letra de mão com um traço de pena embaixo, num canvas. É a assinatura da lembrança nos dois sites.
- `lugar.ts` + `meu.html` (`/meu?c=CODIGO`): o lugar da pessoa. Mostra a situação, muda quem vai, paga o que falta, confirma de novo ("Continua de pé?") e avisa que não vai mais. É o link que o casal manda no WhatsApp.
- `painel.ts` + `painel.html` + `painel.css`: o painel, com a mesma aparência e os mesmos cuidados do painel da lista (senha `PAINEL_SENHA`, a mesma; sessão; continua de onde parou).
- Estilo: `nucleo/cliente/base.css` com as cores, texturas e peças comuns copiadas de `estilo.css` da lista (tokens, `.botao`, folha, campos, cartões de escolha, recibo, Pix). Cada site pode trocar as fontes por variáveis (`--letra-titulo`, `--letra-data`).

## Painel

- **Resumo**: quantas pessoas vão (número grande) e quantas confirmações; pelo Save the Date e pelo convite; já pagaram, vão passar depois, pagam no dia, ainda não escolheram; não vão. Dinheiro: já chegou, falta receber, valor de hoje por pessoa e quanto passar ao restaurante. "A receber por mês" para quem escolheu um mês.
- **Convidados**: busca por nome, filtros (todos, falta pagar, pagos, pagam no dia, não vão, pelo Save the Date, pelo convite). Cada linha: nome, quantas pessoas, de onde veio (Save the Date, convite ou os dois), situação do acerto em palavras e o mês combinado, quando confirmou. Tocar abre os detalhes: pessoas, recado, assinatura (de quem tem uma antiga), histórico, pagamentos, nota do casal e ações.
- **Ações**: chamar no WhatsApp com mensagem pronta que muda com a situação (cobrar com o link `/meu?c=`, agradecer, pedir para confirmar de novo), marcar como pago (Pix, dinheiro, no restaurante; quantas pessoas), desfazer, mudar quem vai, tirar da lista (com "desfazer" por alguns segundos), marcar como teste.
- **Adicionar**: o casal registra quem confirmou por telefone ou pessoalmente (origem fica em branco: "pelo casal").
- **Convite com nome**: campo que monta o link `/?para=Nome` do convite e a mensagem para mandar no WhatsApp.
- **Planilha**: baixar CSV (com `;` e BOM, abre certo no Excel) com todas as pessoas, uma por linha, para levar ao restaurante.
- **Ajustes**: valor por pessoa, formas de acerto, criança, prazos, abrir ou fechar, Pix e cartão (como na lista).
- Mostra de que site é cada número sem jargão. Abre igual nos dois endereços, com os mesmos dados.

## Texto

Português do Brasil simples e caloroso, como duas pessoas falando com a família. Sem travessão, sem ponto final em título e botão, sem palavra de sistema ("pedido", "status", "erro 409").
Fuso `America/Fortaleza`. Nome dos noivos: Gabriel e Dayseanne.

## Verificação

`npm run tipos`, `npm run teste` (unidade + servidor com PGlite, Asaas e Mercado Pago de mentira, como na lista) e `npm run final` (site montado como na Vercel). Senha local do painel nos testes: `casamento-teste`.
Portas: convite 5310 (final) e 5311 (estúdio); save the date 5320 e 5321; CDP 9343 e 9344. `node nucleo/testes/visual/confirmar.mjs <pasta>` percorre a confirmação e `/meu` numa página de prova; `node nucleo/testes/visual/site.mjs <pasta>` faz o mesmo dentro do site, com o gesto e a lembrança dele (`MOTOR=webkit` usa o motor do iPhone).
Nunca usar o banco de verdade nem o site publicado para testar.

## Depois da revisão que tentou quebrar o dinheiro (28/12/2026)

- **Banco:** `presenca_pagamentos` tem também `a_mais` e `devolvido` (integer, padrão 0). A versão das tabelas continua 1; se algum banco já tiver as tabelas antigas, subir a versão com `alter table`.
- **Painel (`/api/painel`):** ação `devolvi { codigo, valor }`, em que `valor` tem de ser a sobra atual, senão responde 409. `pagou` aceita `esperado`. `mudar` aceita `era` e `eram` (o que a tela mostrava) e responde 409 se a pessoa mudou no meio. `desfazer` desfaz primeiro a devolução anotada. Cada pagamento vem com `diferenca`, `devolvido` e `teste`.
- **Convidado (`/api/presenca`):** `pagamento.direto` é verdadeiro quando foi pago no restaurante.
- **Pix com código antigo:** quem paga depois de um reajuste, com o código gerado antes, fica quitado, e a diferença aparece no painel.
