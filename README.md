# FORJA

> A força é forjada série a série.

App pessoal de treino de musculação guiado. PWA instalável, 100% offline, hospedado no GitHub Pages.
Pensado para ser portado depois para Expo/React Native reaproveitando a lógica, os dados e o contrato de persistência.

**App publicado:** https://euericsoncosta.github.io/app-academia/

## Rodar localmente

Requer Node 22+.

```bash
npm install
npm run dev          # http://localhost:5173/app-academia/
```

| Comando           | O que faz                                                      |
| ----------------- | -------------------------------------------------------------- |
| `npm run dev`     | servidor de desenvolvimento (sem service worker)               |
| `npm run build`   | build de produção em `dist/` (gera o service worker)           |
| `npm run preview` | serve o `dist/` para testar PWA/offline                        |
| `npm run check`   | `tsc` (app, core e node) + ESLint + checagem de cores + testes |
| `npm test`        | testes do core, dos dados, do storage e do platform (Vitest)   |
| `npm run icons`   | regenera os ícones PNG do PWA (precisa de Playwright/Chromium) |
| `npm run format`  | Prettier                                                       |

## Deploy

O workflow `.github/workflows/deploy.yml` tem dois jobs:

- **verificar**: `tsc --noEmit`, ESLint, Vitest com a trava de contagem de testes, checagem de cores,
  build e trava de tamanho do bundle. Roda em PRs para `main` e em push na `main`.
- **deploy** (`needs: verificar`): build e publicação no GitHub Pages, só em push na `main` (ou manualmente
  via _Run workflow_). Se a verificação falhar, nada é publicado.

## Atualizações do app

O service worker usa `registerType: "prompt"`: uma versão nova fica em espera e o app mostra
"Nova versão disponível" com o botão ATUALIZAR. O aviso nunca aparece durante um treino ativo; ele
espera o treino terminar. O app procura versão nova ao voltar ao primeiro plano e a cada 30 minutos.
A versão (package.json + hash do commit) aparece no rodapé do Perfil.

Configuração única no GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

O `base` do Vite está em `vite.config.ts` (`/app-academia/`). Se renomear o repositório, troque ali.
As rotas usam `HashRouter` (`/#/player`), porque o Pages não tem fallback de SPA.

## Estrutura de pastas

```
src/
  core/       lógica pura em TS. Sem React, sem APIs do navegador. Testada com Vitest.
              treino do dia, rotação ABC, semana, sequência, volume, pré-preenchimento,
              máquina de estados do player, validação/migração de backup
  data/       conteúdo em JSON (exercicios.json, programas.json). Copiado igual para o móvel.
  storage/    interface Repositorio + implementação Dexie (IndexedDB). No móvel: expo-sqlite.
  platform/   wake lock, vibração, áudio (bipes) e voz atrás de interfaces simples.
  theme/      tokens de design (cores, tipografia, espaçamento). Viram variáveis CSS no build.
  ui/         React: telas, componentes, SVGs (mascote Bigorna, ilustrações, ícones).
scripts/      gerador de ícones e checagem de cores fora dos tokens
public/icons  ícones do PWA (192, 512, maskable, apple-touch-icon, favicon)
```

Garantias de arquitetura:

- `tsconfig.core.json` compila `src/core` e `src/data` **sem** `lib: DOM` e sem tipos do React:
  qualquer `window`, `document`, `navigator` ou import de React quebra o `tsc`.
- O ESLint também proíbe imports de React/Dexie/UI e globais do navegador em `src/core`.
- `scripts/check-colors.mjs` falha se houver cor literal fora de `src/theme`.

## Como adicionar exercícios

1. Inclua um objeto em `src/data/exercicios.json`:

```json
{
  "id": "crucifixo-maquina",
  "nome": "Crucifixo na máquina",
  "grupo": "peito",
  "nivel": "iniciante",
  "equipamento": "Máquina voador",
  "instrucoes": ["Passo 1.", "Passo 2."],
  "dica": "Uma dica curta e segura.",
  "ilustracao": "peito"
}
```

`grupo` e `ilustracao` aceitam: `peito`, `costas`, `ombros`, `biceps`, `triceps`, `quadriceps`,
`posterior`, `gluteos`, `panturrilha`, `abdomen`.

2. Para usá-lo num treino, referencie o `id` em `src/data/programas.json`:

```json
{ "exercicioId": "crucifixo-maquina", "series": 3, "reps": [10, 12], "descansoSeg": 60 }
```

Use `"reps": 12` para número fixo ou `"tempoSeg": 30` para exercícios por tempo.

3. Rode `npm test`: um teste verifica que todo `exercicioId` dos programas existe e que os ids são únicos.

## Dados e backup

Tudo fica no IndexedDB do aparelho (tabelas `sessoes`, `series_registradas`, `config`, `sessao_ativa`).
O schema é versionado (`VERSAO_SCHEMA` em `src/core/tipos.ts`, `this.version(n)` no Dexie).
O backup em JSON (Perfil → Exportar) tem `app`, `versao` e todas as tabelas; a importação valida e
migra pelo `src/core/backup.ts`.

## Identidade visual

Tokens em `src/theme/tokens.ts`. Fontes Barlow Condensed e Inter empacotadas via `@fontsource`
(funcionam offline). Mascote, ilustrações e ícones são SVG próprios em `src/ui/svg/`.

## Divisões, equipamento e aquecimento

- **Divisões à escolha** (`src/core/divisao.ts`; textos em `src/data/divisoes-catalogo.json`):
  - Meta 2: corpo inteiro A/B.
  - Meta 3: corpo inteiro A/B/A (recomendada para iniciante), ABC (empurrar/puxar/pernas),
    superior/inferior/corpo inteiro (recomendada para intermediário e avançado, `RECOMENDADA_POR_NIVEL`).
  - Meta 4: superior/inferior ×2 (recomendada), ABCD.
  - Meta 5: superior/inferior + empurrar/puxar/pernas (recomendada), ABC em rotação.
  - Meta 6: empurrar/puxar/pernas ×2 (recomendada), ABC ×2.
  - Escolha no onboarding (a recomendada já marcada) e no Perfil. Cada opção mostra para quem serve (texto
    por nível) e quantas vezes por semana os grupos principais são treinados.
  - No Perfil, uma linha mostra o equipamento que o treino usa ("pesos livres incluídos" ou não). Se, por
    falta de equipamento, o nível ficar quase igual a outro (80% dos exercícios em comum), aparece um
    aviso (`resumoDoTreino`).
  - Mudar de divisão não apaga o histórico. A rotação recomeça no 1º treino (`divisaoDesde`).
  - Quem já usava o app continua na divisão que usava até escolher outra.
- **Divisões novas** = treinos já existentes do nível recombinados (`compostas` no catálogo): mesmos
  exercícios, faixas e descansos.
- **Volume semanal** (`volumeSemanal`, `FAIXAS_VOLUME`, `ajustarVolume`):
  - grupos principais: piso de 3 na meta 2 e, com meta ≥ 3, de 6 (iniciante), 8 (intermediário) e 10
    (avançado); teto de 10, 14 e 18;
  - nos demais grupos, piso 0 e teto de 6, 9 e 12;
  - acima do teto, as séries caem (até 2), depois saem acessórios. Mais dias por semana significa sessões
    mais curtas, não mais volume;
  - abaixo do piso, as séries sobem (até 4 por exercício; 5 no avançado). Se não bastar, entra um
    exercício do grupo:
    - num dia que já treina esse grupo, ou num dia de corpo inteiro;
    - de um padrão de movimento que o dia ainda não tem;
    - com os **parâmetros dele para o nível** (`parametrosAdicionado`: isolado 12–15/60s no iniciante,
      10–15/60s no intermediário e 10–15/75s no avançado) e pelo menos 3 séries;
    - sem passar do teto e só com o equipamento marcado. Uma troca por equipamento que muda o papel
      (multiarticular ↔ isolado) também usa esses parâmetros;
  - **equilíbrio entre dias** (`equilibrarDias`): no máximo 6 séries de diferença entre o dia mais pesado
    e o mais leve. Primeiro sobe o dia leve, depois tira do pesado, sempre dentro de piso e teto;
  - **aviso de meta alta** (`avisoMetaAlta`): iniciante com 5 ou 6 dias vê, no onboarding e no Perfil,
    a sugestão de começar com 3 a 4 dias. Não bloqueia a escolha;
  - tabela completa gerada em [`docs/volume-semanal.md`](docs/volume-semanal.md) (`npm run docs:volume`).
- **Variação por ciclo:**
  - exercícios principais (multiarticulares) são fixos;
  - acessórios trocam por alternativas do mesmo grupo e do mesmo padrão de movimento
    (`variarExercicio`, com `alternativasParaUsuario`);
  - a cada 6 semanas concluídas com treino na divisão, o Início oferece "Nova variação" (aceitar ou
    manter); também é possível pedir no Perfil.
- **Modelos-base:** `src/data/divisoes.json`, com 3 níveis × 3 tipos de divisão e texto próprio. Ids
  estáveis: `iniciante-abc` continua igual ao da versão anterior, então o histórico antigo segue
  funcionando.
- **Equipamento disponível** (Perfil): máquinas, polia, halteres, barra livre e barra fixa.
  - Cada exercício declara `requer` em `src/data/exercicios.json`: basta qualquer um dos itens listados; vazio significa peso corporal.
  - Na geração da divisão, o que não está disponível é trocado por uma alternativa do mesmo grupo (no máximo um nível acima) ou removido.
  - É preciso manter marcado pelo menos máquinas, halteres ou barra livre.
- **Troca de exercício** (player, "Trocar"): alternativas do mesmo grupo com o equipamento marcado. Séries e descanso são mantidos, e a carga é registrada no exercício realmente feito.
- **Aquecimento** (Perfil): automático pelo nível, ligado no Iniciante e desligado no Intermediário e no Avançado, até o usuário escolher. Os passos cronometrados ficam em `src/data/aquecimento.json` e vêm antes do primeiro exercício de força. O cronômetro é por timestamp, e o aquecimento não conta como série nem como volume.

## Progressão de carga e progresso

- **Sugestão de carga** (`src/core/progressao.ts`), sempre por exercício (um exercício trocado tem histórico próprio):
  - **Subir**: nas 2 últimas sessões, todas as séries chegaram ao topo da faixa com a mesma carga.
  - **Manter**: em 2 sessões seguidas, nenhuma série chegou ao mínimo da faixa.
  - **Reduzir**: isso se repetiu na 3ª sessão; a redução é de ~10%, arredondada ao incremento.
  - **Incrementos** (Perfil): máquina/polia +5 kg, barra livre +2,5 kg (total), halteres +2 kg (por halter).
  - **No player**, a sugestão aparece pré-preenchida, com selo e botões Aceitar/Ignorar.
- **Progresso** (aba Histórico; estatísticas em `src/core/estatisticas.ts`):
  - minutos e volume por semana (8 semanas);
  - calendário do mês;
  - evolução por exercício: carga de trabalho (a maior carga em que o mínimo da faixa foi atingido) e volume por sessão.
  - Gráficos em SVG próprio (`src/ui/components/Graficos.tsx`), cada um com "Ver como tabela".
  - Durações abaixo de 1 minuto aparecem como "<1 min", nunca "0 min" (`minutosExibidos`).
- **Histórico estável** (schema 2): cada série grava a faixa de repetições vigente quando foi feita
  (`repsMin`/`repsMax`). Progressão e gráficos usam a faixa gravada, então mudar nível ou meta não muda
  o passado.
  - Migração (Dexie `version(2).upgrade` e importação de backup de schema 1): séries antigas recebem,
    uma única vez, a faixa da divisão vigente na migração (ou da config do backup), marcadas como
    `faixaInferida`. A inferência é injetada no storage (`faixaVigenteDe`, em `src/data`).
  - Teste: `src/core/historicoEstavel.test.ts` registra sessões pelo player, muda o nível e prova que
    sugestão e gráficos das sessões antigas não mudam.

## Biblioteca de exercícios e guia de segurança

- **Aba Exercícios** (`src/ui/telas/Exercicios.tsx`; lógica em `src/core/biblioteca.ts`):
  - lista por grupo muscular, com contagem;
  - busca pelo nome, sem diferenciar acentos e maiúsculas;
  - filtros de equipamento e nível (chips com `aria-pressed`);
  - "Só o que tenho" (ligado por padrão) usa o equipamento do Perfil.
- **Detalhe do exercício**: animação, músculos (os principais são os mesmos que a animação destaca, verificado
  em teste), execução, respiração, 3 erros comuns, faixa sugerida por nível (das divisões do app),
  alternativas (`alternativasParaUsuario`, a mesma regra do Trocar no player) e, com histórico, a carga
  em mini-gráfico com link para o Progresso (`/historico?ex=<id>`).
  - Conteúdo em `src/data/exercicios.json` (`musculos`, `auxiliares`, `respiracao`, `erros`).
- **Guia de segurança** (`/guia`, texto em `src/data/guia.json`): aquecimento, respiração, técnica antes de
  carga, descanso, como progredir, sinais para parar e quando procurar um profissional. Abre pelo Perfil,
  pelo onboarding (antes de concluir) e no último passo do aquecimento.

## Conquistas e voz guiada

- **Conquistas** (`src/core/conquistas.ts`): 9 conquistas derivadas do histórico, com um teste por regra.
  - **Regra base:** nenhuma conquista premia treinar acima da meta semanal nem o mesmo grupo muscular no
    mesmo dia ou em dias seguidos. As regras que contam treinos usam só treinos elegíveis: entre os `meta`
    primeiros da semana e sem repetir grupo com o treino anterior colado. Um teste prova que acrescentar
    esses treinos nunca adianta nem cria conquista.
  - **Semana perfeita:** decidida no momento em que o treino nº `meta` da semana termina. Nunca é desfeita
    (as semanas reconhecidas ficam gravadas). A meta usada é a gravada no próprio treino.
  - **Retroatividade:** na 1ª abertura da v0.8.0, ou ao importar backup antigo, o que o histórico já cumpre
    é marcado sem comemoração e aparece um único aviso "Você já tinha X conquistas". Depois, cada conquista
    comemora uma única vez: no fim do treino, ou na hora da ação fora dele (Leitor atento: "Sinais para
    parar" visível 3 s; Explorador: 10 exercícios abertos).
  - A comemoração não toca som, faz só uma vibração curta e respeita `prefers-reduced-motion`.
  - A tela **Perfil → Conquistas** mostra as obtidas com data e as demais com a regra, sem barra de
    progresso.
- **Voz guiada** (desligada por padrão; textos e momentos em `src/core/voz.ts`, síntese em `src/platform`):
  - anuncia "Exercício, série N de M, X quilos, A a B repetições", conta "3, 2, 1" no fim do descanso,
    anuncia "Próximo exercício: …" e "Treino concluído.";
  - só fala com voz e som ligados, e só em português (`escolherVozPortugues`: pt-BR primeiro). Sem voz pt,
    avisa no Perfil e fica em silêncio;
  - o botão "Testar voz" fica no Perfil.
- **Próxima fase:** o plano do porte para Expo está em [`docs/fase-3-expo.md`](docs/fase-3-expo.md).

## Trava de tamanho do bundle

O job `verificar` faz o build e roda `npm run bundle:contagem` (`scripts/checar-bundle.mjs`). Ele falha se
o chunk principal (cru ou gzip) ou o precache total do service worker passarem dos limites em
`limites-bundle.json`, registrados como medido + 2%. Para aumentar o bundle conscientemente:

```bash
npm run build
npm run bundle:registrar
```

Explique o motivo no PR. Fora do chunk principal (sob demanda, todos no precache, funcionam offline):
onboarding, prévia, player, fim, histórico, perfil, exercícios, guia, conquistas e o lab. Os textos longos
dos exercícios ficam em `src/data/exercicios-textos.json` (`textosDe`), e o guia em `src/data/guia.ts`.

## Trava de contagem de testes

O job `verificar` roda `npm run test:contagem`. Ele falha se algum teste falhar ou se o número de testes ficar abaixo do mínimo registrado em `testes-minimos.json`. Ao adicionar testes num PR, registre o novo mínimo conscientemente:

```bash
npm run test:registrar
```

Se um teste precisar sair, explique no PR.

## Animações dos exercícios (rig 2D)

Todos os exercícios do catálogo (37) são animados por um rig 2D em SVG. Cada exercício é um JSON em
`src/data/animacoes/` interpretado pelo mesmo motor; nada é desenhado quadro a quadro.

- **`src/core/animacao/`** (TypeScript puro, testado):
  - `rig.ts`: proporções e limites articulares.
  - `cinematica.ts`: cinemática direta, IK de dois ossos, vista frontal espelhada, projeção por segmento e âncoras locais.
  - `interpolacao.ts`: interpolação de poses com easing e trilhos.
  - `linhaDoTempo.ts`: concêntrica 1,2 s, pausa 0,3 s, excêntrica 2 s, pausa 0,5 s.
  - `validacao.ts`: validação biomecânica.
- **JSON de cada exercício:**
  - `vista`: lateral ou frontal.
  - `poses`: início → fim da concêntrica, com ângulos por articulação e `proj` opcional, a projeção de cada segmento no plano da tela.
  - `trilhos`: mãos/pés que andam em linha reta.
  - `equipamento`: primitivas e o ponto do antebraço/canela que cada parte móvel segue.
  - `musculos`, `colisores` e `tempos`.
  - `setaLado`/`setaEfetor`: seta usada no modo de movimento reduzido.
  - `enquadramento`, para exercícios em pé.
  - `colunaMovel`: só no abdominal, com justificativa.
  - `descricao`: vira o `aria-label`.
- **Primitivas de equipamento** (`src/ui/animacao/equipamentos.tsx`): estrutura, estofado, disco, pilha de anilhas, cabo com polia, alavanca, pegadas (vertical, horizontal, corda, triângulo, barra, rolo, almofada, anilha), assento frontal e carrinho de trilho.
- **Validação** (`verificarAnimacao`, roda no `npm test` em 80 quadros de cada exercício): limites articulares, colisores do equipamento, piso, mãos fora da cabeça, joelho fora do tronco, coluna neutra (±5°) e trilhos só na vista lateral.
- **UI**: `<ExercicioAnimado id>` atualiza só os `transform` a cada quadro (sem re-render do React), carrega sob demanda, pausa fora da tela e respeita `prefers-reduced-motion`.
- **Pré-visualização**: `/#/lab/animacoes`, agrupada por treino (fora da navegação do app). Use `?t=1.3` para congelar todas num instante do ciclo.

### Como criar ou ajustar uma animação

As poses são geradas a partir de alvos biomecânicos em `scripts/animacoes/gerar.test.ts` (por exemplo: quadril em (88, 128), tronco a −155°, pé no trilho a 45°). Depois de editar:

```bash
npm run animacoes:gerar
npm test
```

O primeiro comando regrava os JSON; o segundo valida a biomecânica de todos. Para um exercício novo, inclua o id em `src/data/animacoes/index.ts` e `ids.ts`.

**Convenção de ângulos:**

- `tronco` é absoluto (−90 = vertical para cima); as demais articulações são relativas ao segmento pai.
- Joelho flexiona com valores positivos; cotovelo, com negativos.
- Tornozelo: −90 é neutro; limite de 22° de dorsiflexão e 50° de flexão plantar.
- Na vista frontal, o lado "Dist" é espelhado automaticamente.
