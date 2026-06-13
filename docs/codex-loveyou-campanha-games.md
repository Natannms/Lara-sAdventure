# Documento para Codex — Campanha de Mini-games do projeto `loveyou`

## 1. Contexto geral

Este projeto faz parte do projeto principal chamado **`loveyou`**.

O `loveyou` é um presente digital romântico, mobile-first, feito para surpreender minha namorada. O projeto principal já tem a proposta de uma experiência final com fotos, galeria, música, contador de tempo juntos, mensagens, timeline sem datas e uma mensagem final dizendo o quanto eu a amo.

Agora, antes de liberar o acesso/recompensa final, quero criar uma **campanha de mini-games**.

A ideia é que a pessoa acesse uma página de jogo, passe por níveis em sequência e, somente depois de concluir todos os níveis, receba a recompensa final, que será um **QR Code** levando para o site principal do projeto `loveyou`.

Importante: durante os jogos, não revelar explicitamente que o QR Code leva para um presente romântico, carta ou site final. O QR Code deve ser tratado como uma “recompensa desbloqueada”.

---

## 2. Objetivo da campanha

Criar uma experiência simples, rápida de desenvolver, mas bonita e desafiadora.

A campanha deve ter:

- Tela inicial da campanha.
- Menu de níveis.
- Níveis bloqueados e desbloqueados em sequência.
- Progresso salvo em estado local.
- Botão de teste para pular fase durante desenvolvimento.
- Nível 1: jogo da memória chamado **Cartas Mágicas do Diamante**.
- Nível 2: jogo da forca chamado **Palavras do Diamante**.
- QR Code liberado somente depois que todos os níveis forem concluídos.

---

## 3. Stack desejada

Usar:

- React
- TypeScript
- Vite
- CSS puro, CSS Modules ou TailwindCSS
- LocalStorage opcional para persistir progresso

Não usar neste momento:

- Phaser
- Unity
- Backend
- Login
- Banco de dados
- Mapa RPG
- NPC andando
- Sistema complexo de cenas

A ideia atual é abandonar o jogo estilo RPG e focar em mini-games simples, bem feitos e com boa experiência visual.

---

## 4. Estrutura sugerida de pastas

```txt
src/
  components/
    CampaignStart.tsx
    LevelMenu.tsx
    DialogModal.tsx
    BigToast.tsx
    RewardScreen.tsx
    DevSkipButton.tsx

  games/
    memory/
      MagicMemoryGame.tsx
      MemoryCard.tsx
      useMagicMemoryGame.ts
      memoryCards.ts

    hangman/
      DiamondHangmanGame.tsx
      HangmanKeyboard.tsx
      HangmanWord.tsx
      useDiamondHangman.ts
      hangmanWords.ts

  data/
    campaignLevels.ts
    storyTexts.ts

  hooks/
    useCampaignProgress.ts

  styles/
    globals.css

  App.tsx
  main.tsx
```

---

## 5. Fluxo da aplicação

A aplicação deve funcionar assim:

```txt
1. Usuária abre a página
2. Vê a tela inicial da campanha
3. Clica em “Começar jornada”
4. Vai para o menu de níveis
5. Nível 1 está liberado
6. Nível 2 aparece bloqueado
7. Usuária conclui o Nível 1
8. Volta ao menu e o Nível 2 é liberado
9. Usuária conclui o Nível 2
10. Se todos os níveis estiverem concluídos, liberar a tela final
11. A tela final mostra o QR Code como recompensa desbloqueada
```

---

## 6. Menu de níveis

O menu deve mostrar os níveis da campanha.

### Nível 1

Nome:

**Cartas Mágicas do Diamante**

Descrição:

**Encontre os pares escondidos e resista à magia que embaralha as cartas.**

Status inicial:

**Liberado**

### Nível 2

Nome:

**Palavras do Diamante**

Descrição:

**Descubra palavras especiais e revele mensagens sobre essa história.**

Status inicial:

**Bloqueado até concluir o Nível 1**

### Recompensa final

Nome:

**Recompensa desbloqueada**

Status inicial:

**Bloqueado até concluir todos os níveis**

---

## 7. Estado da campanha

Criar um estado central para controlar progresso.

Exemplo:

```ts
type LevelId = 'magic-memory' | 'diamond-words';

type CampaignProgress = {
  completedLevels: LevelId[];
  unlockedLevels: LevelId[];
  rewardUnlocked: boolean;
};
```

Estado inicial:

```ts
const initialProgress: CampaignProgress = {
  completedLevels: [],
  unlockedLevels: ['magic-memory'],
  rewardUnlocked: false,
};
```

Quando o Nível 1 for concluído:

```ts
completedLevels: ['magic-memory'];
unlockedLevels: ['magic-memory', 'diamond-words'];
rewardUnlocked: false;
```

Quando o Nível 2 for concluído:

```ts
completedLevels: ['magic-memory', 'diamond-words'];
unlockedLevels: ['magic-memory', 'diamond-words'];
rewardUnlocked: true;
```

---

## 8. Nível 1 — Cartas Mágicas do Diamante

### Conceito

O primeiro nível é um jogo da memória grande e desafiador.

A narrativa é que existem cartas mágicas ligadas ao diamante. A jogadora precisa encontrar os pares, mas o próprio mapa/diamante lança uma maldição de tempos em tempos, embaralhando as cartas ainda não descobertas.

### Tela antes do jogo

Antes do tabuleiro aparecer, exibir um diálogo introdutório com a personagem guia **Lumi**.

Texto sugerido:

```txt
Lumi:
Bem-vinda à primeira missão.

Estas são as Cartas Mágicas do Diamante.

Cada par encontrado revela uma pequena parte do caminho.

Mas cuidado: o diamante é antigo, e sua magia às vezes muda aquilo que ainda não foi descoberto.

Encontre todos os pares para liberar a próxima missão.
```

Botão:

```txt
Começar missão
```

### Regras do jogo

- O jogo deve ter muitas cartas.
- Usar preferencialmente **40 cartas / 20 pares**.
- Cada carta tem um símbolo/emoji/ícone relacionado ao tema do projeto.
- A jogadora vira duas cartas por vez.
- Se forem iguais, o par fica descoberto.
- Se forem diferentes, as cartas viram de volta.
- O progresso total deve contar quantos pares já foram encontrados.

### Cartas sugeridas

Usar temas ligados ao projeto `loveyou`, como:

```txt
💎 Diamante
💖 Coração
🎵 Música
📸 Foto
🌹 Flor
✨ Brilho
🌙 Lua
☀️ Sol
🫶 Cuidado
🏡 Lar
💌 Mensagem
🔐 Segredo
🌊 Água
🤍 Amor
🕊️ Paz
⭐ Estrela
🎁 Recompensa
🧭 Caminho
🪄 Magia
∞ Sempre
```

### Dificultador: Maldição do Diamante

Esta é a principal diferença em relação ao jogo da memória tradicional.

A cada **3 pares encontrados**, ativar uma maldição.

A maldição deve:

1. Exibir um aviso grande e visível na tela.
2. Tocar uma animação/efeito visual de magia.
3. Embaralhar apenas as cartas **ainda não encontradas**.
4. Manter os pares já encontrados no lugar e descobertos.
5. Resetar apenas o contador da maldição.
6. Não resetar o progresso total da jogadora.

### Contadores separados

É obrigatório separar:

1. **Pares encontrados no total**
2. **Pares encontrados desde a última maldição**

Exemplo:

```ts
const [totalPairsFound, setTotalPairsFound] = useState(0);
const [curseCounter, setCurseCounter] = useState(0);
```

Quando a jogadora encontra um par:

```ts
setTotalPairsFound(prev => prev + 1);
setCurseCounter(prev => prev + 1);
```

Quando `curseCounter` chega a 3:

```ts
activateCurse();
setCurseCounter(0);
```

Não fazer:

```txt
Não zerar totalPairsFound.
Não virar cartas já descobertas.
Não perder pares encontrados.
```

### Texto da maldição

Aviso grande:

```txt
OPS!
A Maldição do Diamante foi ativada.
As cartas escondidas trocaram de lugar.
```

### Efeito visual da maldição

Durante a maldição, criar um efeito visual charmoso:

- overlay com brilho roxo/rosa/dourado;
- partículas mágicas;
- cartas não descobertas tremendo;
- cartas não descobertas simulando troca de posição;
- animação rápida antes do novo layout ser aplicado;
- aviso grande no centro da tela.

As cartas devem parecer que foram embaralhadas por magia, não apenas trocadas secamente.

### Final do Nível 1

Quando todos os pares forem encontrados:

```txt
Missão concluída.
As Cartas Mágicas do Diamante foram restauradas.
Uma nova missão foi desbloqueada.
```

Depois disso:

- Marcar Nível 1 como concluído.
- Liberar Nível 2.
- Voltar para o menu de níveis.
- Não exibir QR Code ainda.

---

## 9. Nível 2 — Palavras do Diamante

### Conceito

O segundo nível será um jogo da forca temático, chamado **Palavras do Diamante**.

A jogadora precisa descobrir palavras relacionadas ao projeto `loveyou`: amor, fotos, música, lembranças, presença, abraço, diamante, futuro e outros elementos que fazem sentido com o presente digital principal.

A cada palavra acertada, o jogo deve mostrar uma mensagem bonita explicando o significado daquela palavra dentro da história.

### Tela antes do jogo

Exibir diálogo com Lumi:

```txt
Lumi:
Você restaurou as cartas.

Agora o diamante quer testar se você consegue reconhecer palavras importantes.

Algumas palavras guardam lembranças.
Outras guardam sentimentos.
E algumas guardam promessas silenciosas.

Descubra as palavras e revele o que elas significam.
```

Botão:

```txt
Começar missão
```

### Regras do jogo

- O jogo deve ter uma lista de pelo menos **20 palavras**.
- Pode misturar palavras em português e inglês.
- As palavras podem ser curtas e longas.
- A jogadora deve tentar acertar letra por letra.
- Usar teclado na tela para mobile.
- Também permitir teclado físico no desktop.
- Cada palavra pode ter limite de erros.
- Em vez de desenho clássico de forca, usar algo mais temático, como um **cristal de energia** que perde brilho a cada erro.
- Ao acertar a palavra, mostrar uma mensagem bonita.
- Ao errar uma palavra, avançar para a próxima, mas registrar o erro.
- Para concluir o nível, a jogadora precisa ir bem.

### Critério de conclusão

Sugestão:

- Total: 20 palavras.
- Mínimo para passar: 14 acertos.

Exemplo:

```ts
const TOTAL_WORDS = 20;
const MIN_CORRECT_TO_PASS = 14;
```

Se acertar pelo menos 14:

```txt
Missão concluída.
Você revelou palavras suficientes para abrir o próximo caminho.
```

Se não alcançar 14:

```txt
A energia ainda não foi suficiente.
Tente novamente para revelar mais palavras.
```

### Lista de palavras sugeridas

Cada palavra deve ter uma mensagem associada.

```ts
export const hangmanWords = [
  {
    word: 'AMOR',
    language: 'pt',
    message: 'Amor é a palavra que atravessa toda essa história, mesmo quando nenhuma outra consegue explicar tudo.',
  },
  {
    word: 'DIAMANTE',
    language: 'pt',
    message: 'Diamante representa aquilo que é raro, precioso e impossível de confundir com algo comum.',
  },
  {
    word: 'ABRACO',
    language: 'pt',
    message: 'Abraço lembra o começo de algo que talvez parecesse simples, mas ficou marcado para sempre.',
  },
  {
    word: 'MUSICA',
    language: 'pt',
    message: 'Música guarda sentimentos que às vezes o coração entende antes das palavras.',
  },
  {
    word: 'FOTO',
    language: 'pt',
    message: 'Foto é uma forma de prender no tempo aquilo que a memória nunca quis perder.',
  },
  {
    word: 'GALERIA',
    language: 'pt',
    message: 'Galeria é um pequeno museu de momentos que contam uma história só de vocês.',
  },
  {
    word: 'SORRISO',
    language: 'pt',
    message: 'Sorriso é um detalhe capaz de mudar o dia inteiro sem pedir licença.',
  },
  {
    word: 'PRESENCA',
    language: 'pt',
    message: 'Presença é quando alguém não apenas está perto, mas faz o mundo parecer melhor.',
  },
  {
    word: 'HISTORIA',
    language: 'pt',
    message: 'História é tudo aquilo que vocês viveram, superaram, construíram e ainda vão viver.',
  },
  {
    word: 'LEMBRANCA',
    language: 'pt',
    message: 'Lembrança é quando o passado continua vivo de um jeito bonito dentro da gente.',
  },
  {
    word: 'FUTURO',
    language: 'pt',
    message: 'Futuro é o nome de tudo que ainda pode ser vivido lado a lado.',
  },
  {
    word: 'CUIDADO',
    language: 'pt',
    message: 'Cuidado é uma das formas mais silenciosas e verdadeiras de dizer eu te amo.',
  },
  {
    word: 'SEMPRE',
    language: 'pt',
    message: 'Sempre é uma palavra pequena para um desejo muito grande.',
  },
  {
    word: 'LUZ',
    language: 'pt',
    message: 'Luz é aquilo que aparece quando alguém especial torna tudo menos pesado.',
  },
  {
    word: 'CASA',
    language: 'pt',
    message: 'Casa nem sempre é um lugar. Às vezes é uma pessoa.',
  },
  {
    word: 'LOVE',
    language: 'en',
    message: 'Love is the word that stays even when the heart has too much to say.',
  },
  {
    word: 'FOREVER',
    language: 'en',
    message: 'Forever is not only about time. It is about choosing the same heart again and again.',
  },
  {
    word: 'MEMORY',
    language: 'en',
    message: 'Memory is what turns ordinary days into pieces of a beautiful story.',
  },
  {
    word: 'HEART',
    language: 'en',
    message: 'Heart is where the most precious things are kept, even when they are not spoken aloud.',
  },
  {
    word: 'DIAMOND',
    language: 'en',
    message: 'Diamond means rare, strong and precious — just like what this journey is trying to protect.',
  },
];
```

Observação técnica: remover acentos das palavras para facilitar a digitação no teclado virtual. Exemplo: `ABRACO`, `MUSICA`, `PRESENCA`, `HISTORIA`, `LEMBRANCA`.

### UI do jogo da forca

Elementos esperados:

- Título do nível.
- Progresso: palavra X de 20.
- Acertos: X/20.
- Erros na palavra atual.
- Cristal de energia ou coração de energia.
- Palavra mascarada com underlines.
- Teclado virtual.
- Modal de mensagem bonita ao acertar a palavra.
- Botão para avançar para próxima palavra.
- Resultado final.

### Final do Nível 2

Se a jogadora passar:

```txt
Missão concluída.
As Palavras do Diamante foram reveladas.
A recompensa final foi desbloqueada.
```

Depois:

- Marcar Nível 2 como concluído.
- Se não houver novos níveis, liberar QR Code.
- Mostrar tela de recompensa final.

---

## 10. Tela final — Recompensa desbloqueada

A recompensa final só aparece quando todos os níveis estiverem concluídos.

Texto:

```txt
Recompensa desbloqueada.

Você completou todas as missões.
Agora escaneie para continuar.
```

Imagem:

```txt
/public/qrcode.png
```

Não explicar para onde o QR Code leva.

---

## 11. Botão de teste para desenvolvimento

Durante o desenvolvimento, incluir um botão discreto:

```txt
Pular fase (teste)
```

Esse botão deve:

- Concluir o nível atual.
- Liberar o próximo nível.
- Permitir testar o fluxo sem jogar tudo.

Esse botão deve ser fácil de remover depois.

Sugestão:

```ts
const DEV_MODE = true;
```

Renderizar botão apenas se `DEV_MODE === true`.

---

## 12. Regras importantes

1. Não usar mapa RPG neste momento.
2. Não usar Phaser neste momento.
3. Não criar backend.
4. Não criar login.
5. Não mostrar QR Code após o Nível 1.
6. Mostrar QR Code apenas depois de todos os níveis concluídos.
7. Nível 1 libera Nível 2.
8. Nível 2 libera a recompensa final, caso só existam dois níveis.
9. Manter o tom mágico, romântico e misterioso.
10. Não mencionar explicitamente “presente”, “site final” ou “carta” antes do QR Code.
11. Manter tudo mobile-first.
12. O jogo precisa funcionar bem no celular.
13. O projeto principal se chama `loveyou`.

---

## 13. Critérios de aceite

O Codex deve entregar um projeto que:

- Rode com `npm install` e `npm run dev`.
- Use React + TypeScript + Vite.
- Tenha tela inicial da campanha.
- Tenha menu de níveis.
- Tenha Nível 1 funcional: Cartas Mágicas do Diamante.
- Tenha Nível 2 funcional: Palavras do Diamante.
- Tenha bloqueio e desbloqueio de níveis.
- Tenha botão de pular fase para teste.
- Tenha QR Code liberado somente após todos os níveis.
- Tenha visual mobile-first.
- Tenha avisos grandes e claros.
- Tenha animação mágica na maldição do Nível 1.
- Tenha jogo da forca com 20 palavras.
- Tenha mensagens bonitas ao acertar palavras.
- Tenha dados separados em arquivos próprios.
- Seja fácil adicionar novos níveis depois.

---

## 14. Ordem de implementação sugerida

1. Criar projeto Vite React TypeScript.
2. Criar estilos globais mobile-first.
3. Criar `campaignLevels.ts`.
4. Criar `useCampaignProgress.ts`.
5. Criar `CampaignStart`.
6. Criar `LevelMenu`.
7. Criar `DialogModal`.
8. Implementar Nível 1: `MagicMemoryGame`.
9. Implementar maldição a cada 3 pares.
10. Implementar efeito visual da maldição.
11. Implementar final do Nível 1 liberando Nível 2.
12. Implementar Nível 2: `DiamondHangmanGame`.
13. Implementar lista de 20 palavras e mensagens.
14. Implementar critério mínimo de 14 acertos.
15. Implementar recompensa final com `/public/qrcode.png`.
16. Implementar botão de teste.
17. Testar no mobile.
18. Refinar visual.
19. Rodar build.

---

## 15. Direção de UX

O jogo deve parecer uma jornada mágica simples, não um sistema genérico.

Tom visual:

- romântico;
- mágico;
- noturno ou degradê escuro;
- rosa, roxo, dourado e brilho;
- cartas com aparência encantada;
- mensagens grandes e emocionais;
- botões grandes para celular.

O objetivo é que a pessoa sinta que está desbloqueando algo especial aos poucos.

