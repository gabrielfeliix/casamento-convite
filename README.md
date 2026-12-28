# Convite digital de Gabriel e Dayseanne

Um livro de papel que se abre e se levanta. Para o nome sair escrito na capa, mande o link com `?para=Nome da Pessoa`. O painel monta esse link na aba **Convite**.

O casamento é por adesão: cada convidado paga o próprio rodízio, e o valor é repassado ao restaurante. O site mostra o valor do dia, guarda a presença e pergunta como a pessoa quer acertar.

Este site e o Save the Date dividem o mesmo banco e o mesmo painel. O painel abre em `/painel` nos dois endereços, com a mesma senha, e diz por qual deles cada pessoa confirmou.

## Pôr no ar

1. Na Vercel, em **Add New** e **Project**, importe `casamento-convite`. Não precisa mudar nada na tela de importação.
2. Em **Storage**, conecte o banco **Neon que já existe**, o da lista de presentes. Marque só **Production** e não marque nada em **Create database branch for deployment**.
3. Em **Settings** e **Environment Variables**, crie `PAINEL_SENHA`, só em Production. Use a mesma nos dois sites.
4. Para o Pix confirmar sozinho e para o cartão, crie também `ASAAS_API_KEY` e `MP_ACCESS_TOKEN`, com os mesmos valores da lista de presentes. Sem elas, o Pix sai direto na chave escolhida em **Ajustes**.
5. Em **Deployments**, no mais novo, toque em **Redeploy**.
6. Abra `/painel`, vá em **Ajustes** e confira o valor por pessoa e as formas de acerto.

As tabelas se criam sozinhas na primeira visita e não mexem nas da lista de presentes. Sem o banco, o site funciona em demonstração: mostra o caminho inteiro e não guarda nada. **Não mande o link antes de ligar o banco.**

Antes de mandar, faça uma confirmação de teste e marque como teste no painel. Ela não entra nas somas.

## Trabalhar no código

```
npm install
npm run final    monta e abre o site com a API daqui mesmo, num banco de mentira
npm run tipos
npm run teste
```

A senha do painel no computador é `casamento-teste`.

A confirmação, o pagamento e o painel ficam em `nucleo/`, e a API em `api/`. **Só se mexe neles aqui.** Depois, `npm run nucleo` copia tudo para `../casamento-save-the-date`. Se as duas cópias ficarem diferentes, um teste avisa.

- `docs/experiencia.md`: a história e as cenas deste site
- `docs/nucleo.md`: regras do dinheiro, tabelas e API
- `docs/regras-dos-sites.md`: o que vale para os dois sites
