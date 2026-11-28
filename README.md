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
| `npm test`        | testes do core e do storage (Vitest)                           |
| `npm run icons`   | regenera os ícones PNG do PWA (precisa de Playwright/Chromium) |
| `npm run format`  | Prettier                                                       |

## Deploy

O workflow `.github/workflows/deploy.yml` tem dois jobs:

- **verificar**: `tsc --noEmit`, ESLint, Vitest e checagem de cores. Roda em PRs para `main` e em push na `main`.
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

## Animações dos exercícios (rig 2D)

Cada exercício animado é um JSON em `src/data/animacoes/` interpretado por um rig 2D em SVG
(vista lateral). Nada é desenhado quadro a quadro.

- **`src/core/animacao/`** (TypeScript puro, testado): proporções e limites articulares (`rig.ts`),
  cinemática direta e inversa de dois ossos (`cinematica.ts`), interpolação de poses com easing e
  trilhos (`interpolacao.ts`), linha do tempo concêntrica 1,2 s / pausa 0,3 s / excêntrica 2 s /
  pausa 0,5 s (`linhaDoTempo.ts`) e validação biomecânica (`validacao.ts`).
- **JSON**: `poses` (início → fim da concêntrica, com ângulos por articulação), `trilhos` (mãos/pés
  que andam em linha reta, resolvidos por IK), `equipamento` (peças SVG e qual efetor elas seguem),
  `musculos` destacados, `colisores` (semiplanos que nenhuma articulação pode cruzar), `tempos` e
  `descricao` (vira o `aria-label`).
- **UI**: `src/ui/animacao/` tem o personagem, as peças de equipamento e o `<ExercicioAnimado id>`,
  que atualiza só os atributos `transform` a cada quadro (sem re-render do React). Carregado sob
  demanda; respeita `prefers-reduced-motion` (pose final estática com seta).
- **Pré-visualização**: `/#/lab/animacoes` (use `?t=1.3` para congelar num instante do ciclo).

Convenção de ângulos: `tronco` é absoluto (−90 = vertical para cima); as demais articulações são
relativas ao segmento pai. O joelho flexiona com valores positivos e o cotovelo com negativos.
Para adicionar um exercício, crie o JSON, inclua o id em `src/data/animacoes/index.ts` e `ids.ts`
e rode `npm test`: a validação biomecânica roda em todas as animações.
