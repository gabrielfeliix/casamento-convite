# Convite digital: o livro que se levanta

Ideia única do site: **um livro pop-up**. O convite chega como um livro de capa de linho vinho, com o nome de quem foi convidado. A pessoa toca, a capa gira, e o cenário inteiro do casamento se levanta do papel em 3D, com os dois no altar.
Daí para baixo, cada parte é uma página do livro em que alguma coisa se ergue. É o mais solene e o mais rico dos três sites, e os personagens estão de noivos.

## Material pronto (olhe cada arquivo antes de usar)
- `public/arte/noivos/*.webp` (medidas em `src/quadros.json`): `puxar` (ela o puxa pela gravata, vão para a direita), `altar` (6 momentos: mãos dadas, aliança nela, aliança nele, quase beijo, beijo, festa com os braços para cima), `dancar`, `brindar` (4: brindam, comem, riem), `caneta` (com uma caneta-tinteiro gigante: apresentam, espiam, se espantam, se curvam para ler, se emocionam, comemoram), `carregar` (ele a leva no colo, vão para a direita), `acenar`.
- `public/arte/livro/*.webp` e as versões `-m` para celular (medidas em `src/camadas.json`): `ceu` (retrato, o alto é claro e vazio, para os nomes), `ceularga` (paisagem), `mar` (dunas e mar), `restaurante`, `arco` (florido, vazio por dentro), `corredor` (cadeiras dos dois lados, vazio no meio), `frente` (flores nos dois cantos de baixo), `chao` (areia com a passadeira no meio, para deitar no chão), `capa` (capa do livro em retrato) e `capalarga`.
- Da lista: texturas, `monograma*.webp`, `icone.png`, motor WebGL (`src/cena/gl.ts`, aceita matriz 4x4), a caneta que escreve os nomes (`src/cena/escrita.ts` e `letras.ts`, Great Vibes, "Gabriel", "&", "Dayseanne"), `src/comum/*`, `laco-vinho.webp`, `ramalhete.webp`, `linho*.webp`. Copie o que usar.
- Letras: Great Vibes para os nomes, Cormorant Infant (itálico para o versículo e a data), Quicksand para o resto.

## As cenas

**1. O livro.** WebGL2 em tela cheia, 3D de verdade com perspectiva. O livro fechado, visto quase de cima, sobre linho claro, com luz rasante, sombra macia e espessura (miolo de papel aparecendo na borda). Na capa, o monograma em fio dourado no centro e, embaixo, "Para Fulano" quando o endereço traz `?para=` (limpar, limitar a 40 letras, só texto; também aceita família: "Família Souza"); sem nome, "Você está convidado". Respiro lento, brilho do fio andando com o dedo, o mouse ou a inclinação. Dica "Toque para abrir". No celular o livro é em retrato; no computador, a `capalarga`.
Ao tocar: a capa gira na lombada com peso (e mostra o verso em papel), a câmera desce do alto para a frente, e as camadas se levantam das dobras, de trás para a frente, cada uma com sua mola de papel (passa um pouco do ponto e assenta, com atrito, sem borracha): céu, dunas e mar, restaurante com as luzes acendendo, arco, cadeiras, flores da frente. O chão fica deitado. Por último os dois saltam no meio do arco, acenam (`acenar`) e caem pétalas. A câmera avança um pouco e a cena enche a tela, sem borda sobrando.
Os nomes se escrevem no céu com a caneta (Great Vibes, vinho), depois "09 de outubro de 2027" em Cormorant itálico. Dica "Role para baixo" igual à da lista.
Depois de aberta: paralaxe leve entre as camadas com o mouse ou a rolagem, luzes piscando devagar, pétalas ocasionais. O papel tem espessura (borda clara recortada, sombra de uma camada na outra). Tudo em até uns 5 s; tocar de novo acelera. Recarregou nesta visita: já abre aberto. A volta ao topo mostra a cena pronta.

**2. O texto do convite.** Uma página de papel de algodão com moldura bordada discreta. Exatamente como no impresso: o versículo; "Com a bênção de Deus e de seus pais"; os quatro nomes dos pais em duas colunas; "Gabriel e Dayseanne" em Great Vibes grande; "convidam para a cerimônia de seu casamento"; "09 de outubro de 2027, às 15h20"; "Restaurante Tábua de Carne"; endereço; "Após a cerimônia, receberemos os convidados no mesmo local". O texto se assenta com calma, uma linha depois da outra.

**3. O dia.** Título "Como vai ser o dia". Só dois momentos, porque só dois são certos: "15h20, a cerimônia" e "Em seguida, a festa, no mesmo lugar". Um fio de passadeira liga os dois, e `puxar` atravessa a tela por cima dele com a rolagem, ela puxando ele. Nota: "Chegue um pouquinho antes, a gente vai estar ansioso". "Colocar na agenda" (Google e `.ics`, 15h20 às 21h).

**4. O sim, página por página.** O palco pequeno de papel (arco, com o mar atrás, em camadas CSS 3D que se erguem quando entram na tela) e `altar` avançando com a rolagem: mãos, alianças, quase, beijo, festa. No beijo, pétalas e um coração de papel que salta. Legendas curtas que trocam: "As mãos", "As alianças", "O sim". Rolar de volta desfaz: a graça é a pessoa brincar.

**5. O lugar.** `restaurante` que se levanta da dobra como cartão pop-up (CSS 3D, `rotateX` a partir da base, com sombra crescendo). "Restaurante Tábua de Carne", endereço completo, "Abrir no Google Maps" e "Abrir no Waze".

**6. A adesão.** Um cardápio de verdade (papel vinho com letras douradas, que abre como cardápio), com `brindar` na mesa logo abaixo ou ao lado, animado. Título "Um casamento por adesão". "Cada convidado paga o próprio rodízio." Linha de cardápio com pontinhos: "Rodízio por pessoa ........ R$ 119". "Todo o valor é repassado ao Restaurante Tábua de Carne. A gente não fica com nada." Menor: "O restaurante pode reajustar o valor até a data." e "Você confirma agora e escolhe: paga já ou passa o valor depois" (conforme as formas ligadas na API).

**7. A presença.** Título "O seu lugar está guardado?" ou, com nome no endereço, "Fulano, a gente conta com você?". Texto: "Cada lugar é contado e reservado no restaurante com o nome da pessoa. Por isso a gente pede a sua assinatura." Botão grande "Confirmar presença" (o nome do `?para=` já vem preenchido no campo).
**O gesto deste site:** assinar. Um marcador de lugar de papel grosso, com o nome da pessoa impresso pequeno, uma linha e o chamado "Assine com o dedo". A caneta-tinteiro deixa traço de tinta de verdade (grosso e fino pela velocidade, brilho molhado que seca). `caneta` reage: apresentam, espiam quando ela começa, se espantam, se curvam para ler, e ao tocar em "Selar" se emocionam. "Selar" derrete a cera vinho e carimba o monograma, com peso e som nenhum, vibração curta; aí eles comemoram. "Assinar de novo" sempre à mão. Quem não puder desenhar toca em "Escrever o meu nome" e ele sai em Great Vibes. O traço vai em `assinatura` (só `M`, `L`, números, vírgula e espaço, até 24 KB: simplificar os pontos).
**A lembrança:** o marcador de lugar com a assinatura e o selo (canvas 1080x1350, com o arco florido e os dois), "Guardar a lembrança" e agenda.

**8. Presentes.** Uma linha só, com `laco-vinho`: "Quem quiser nos presentear encontra a nossa lista aqui", ligação "Ver a lista de presentes" para https://casamento-presentes-gd.vercel.app (endereço num arquivo de constantes). `carregar` atravessa a tela com a rolagem.

**9. O fim.** `dancar` no meio, a passo lento, com pétalas no chão; o livro se fecha embaixo como última imagem (a contracapa vinho com o monograma), "Nosso sim, para sempre", "09 . 10 . 2027".

Entre as partes, a passagem é uma dobra de papel (sombra e luz da folha), nunca uma linha reta sem nada.
Barra fina de confirmar: depois da cena 2, um botão discreto "Confirmar presença" fica disponível no canto de baixo (respeitando a área segura do celular), some na cena 7 e quando há janela aberta.
