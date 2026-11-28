# Fase 3: porte do FORJA para Expo (React Native)

Plano de porte do FORJA para iOS e Android com Expo, escrito ao fechar a Fase 2 (v0.8.0).
Este documento é só planejamento: nenhum código da Fase 3 foi escrito.

## 1. Ponto de partida

O app web foi construído desde a Fase 1 para este porte. Há quatro garantias:

- **`src/core`**: TypeScript puro, sem DOM e sem React. O `tsconfig.core.json` compila sem `lib: DOM`, e
  o ESLint proíbe globais do navegador e imports de React, Dexie ou UI. São 4,1 mil linhas, com 171 testes
  (Vitest) entre core, dados, storage e platform.
- **`src/data`**: JSON (exercícios, divisões, aquecimento, guia, 33 animações) e funções puras de acesso.
- **`src/storage/Repositorio.ts`**: contrato de persistência. A UI só conhece a interface; a implementação
  web é Dexie (IndexedDB).
- **`src/platform`**: wake lock, vibração, áudio e voz atrás de interfaces pequenas (`TelaLigada`,
  `Vibracao`, `Som`, `Voz`).

## 2. O que é reaproveitado sem mudança

| Parte                      | Conteúdo                                                                                                                                                                                                                       | Como entra no app móvel                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| `src/core`                 | player (máquina de estados por timestamp), divisões, progressão de carga, histórico estável (faixa gravada), estatísticas, biblioteca (busca/filtros), conquistas, voz (textos e momentos), backup (validação/migração), datas | cópia direta, ou pacote compartilhado num monorepo                |
| `src/core/animacao`        | rig 2D, cinemática direta e IK, interpolação, linha do tempo, validação biomecânica                                                                                                                                            | idem; só o desenho muda (ver riscos)                              |
| `src/data`                 | `exercicios.json`, `divisoes.json`, `aquecimento.json`, `guia.json`, `animacoes/*.json`                                                                                                                                        | idem; o Metro importa JSON nativamente                            |
| Testes do core e dos dados | 150+ testes                                                                                                                                                                                                                    | rodam com Jest (preset do Expo) ou Vitest no pacote compartilhado |
| `Repositorio` (interface)  | contrato de 14 métodos                                                                                                                                                                                                         | mesmo contrato, nova implementação                                |
| Formato do backup          | `{app, versao, config, sessoes, series, sessaoAtiva}`                                                                                                                                                                          | igual: backup do web importa no móvel e vice-versa                |

**Divisões e variação (v0.9.0) entram inteiras no `packages/core`:**

- opções por meta e recomendada (`DIVISOES_POR_META`, `divisaoEfetiva`);
- faixas e ajuste de volume semanal (`FAIXAS_VOLUME`, `ajustarVolume`, `volumeSemanal`);
- principais × acessórios e variação por padrão de movimento (`ehPrincipal`, `variarExercicio`);
- ciclo de 6 semanas (`semanasConcluidasNoCiclo`, `novaVariacao`, `manterVariacao`);
- mudança de nível/meta/divisão (`mudarTreino`) e rotação a partir do início da divisão
  (`indiceTreinoDoDia(..., desde)`).

O catálogo de divisões (`divisoes.json` e `divisoes-catalogo.json`) e a montagem das divisões compostas vão
para o `packages/data`. O teste que gera e confere `docs/volume-semanal.md` passa a rodar no pacote `core`.
No móvel, só as telas de escolha (onboarding, Perfil) e o card de "Nova variação" são reescritos.

**Recomendação:** montar um monorepo (`packages/core`, `packages/data`, `apps/web`, `apps/mobile`) com
npm workspaces. O web continua publicado no Pages enquanto o móvel cresce, e as duas plataformas ficam no
mesmo core. A trava de contagem de testes passa a valer para o pacote `core`.

## 3. O que muda

### UI (reescrita)

- As telas em React DOM viram React Native:
  - `View`/`Text`/`Pressable` no lugar de `div`/`button`;
  - **Expo Router** no lugar do `HashRouter`, com rotas equivalentes (`/player`, `/fim/[id]`,
    `/exercicios/[id]`, `/guia`, `/conquistas`).
- Tokens: `src/theme/tokens.ts` já é TS puro. No móvel, viram um objeto de tema para `StyleSheet`.
  - A checagem "nenhuma cor fora do tema" continua, adaptada ao novo diretório.
- Gráficos (`Graficos.tsx`):
  - os gráficos são SVG simples (barras, linha), então passam para `react-native-svg` com a mesma
    geometria;
  - o "Ver como tabela" vira uma lista acessível.
- Acessibilidade: `aria-*` vira `accessibilityRole`, `accessibilityLabel` e `accessibilityState`
  (equivalente ao `aria-pressed`/`aria-checked` dos chips e interruptores). O axe não existe no nativo;
  ver critérios.

### platform (reimplementação das mesmas interfaces)

| Interface    | Web hoje                                   | Expo                                                                                             |
| ------------ | ------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `TelaLigada` | Wake Lock API                              | `expo-keep-awake`                                                                                |
| `Vibracao`   | `navigator.vibrate`                        | `expo-haptics` (padrões curtos)                                                                  |
| `Som`        | Web Audio (bipe gerado)                    | `expo-audio` com um arquivo curto de bipe                                                        |
| `Voz`        | `speechSynthesis` + `escolherVozPortugues` | `expo-speech` (`getAvailableVoicesAsync` + a mesma função de escolha, sem falar em outro idioma) |
| Notificações | —                                          | `expo-notifications` (nova; ver riscos)                                                          |

### storage (nova implementação com `expo-sqlite`)

- Tabelas equivalentes:
  - `sessoes` (id, inicio, programaId, json);
  - `series_registradas` (id, sessaoId, exercicioId, campos, faixa);
  - `config` e `sessao_ativa` (chave/valor em JSON).
- Migrações com `PRAGMA user_version`, espelhando o histórico do Dexie:
  - v1: séries sem faixa;
  - v2: faixa gravada, com a mesma inferência injetada (`faixaVigenteDe`).
- A mesma bateria de testes do `DexieRepositorio` roda contra o `SqliteRepositorio`: teste de contrato
  compartilhado (round-trip do backup, migração v1→v2, sessão ativa, histórico por exercício).

### Fluxo de dados

O web lê a config pelo contexto e grava via `salvarConfig`/`registrarAcao`. No móvel, o mesmo provedor
funciona.

## 4. Riscos e como tratar

### R1. Animações (react-native-svg + Reanimated): risco alto

- No web, o `<ExercicioAnimado>` atualiza só os `transform` dos grupos SVG a cada quadro, fora do
  React. No nativo, o equivalente é:
  - `react-native-svg` com `Animated` do **Reanimated**;
  - a pose calculada num **worklet** (thread de UI) e `useAnimatedProps` nos `G`/`Path`.
- Problema: a cinemática do core é TS comum, não worklet.
- Opções:
  - (a) marcar as funções puras da cinemática como worklets (`'worklet'`), que é possível porque não
    usam closures externas;
  - (b) pré-calcular os quadros (80 por ciclo, como a validação já faz) e interpolar entre eles no
    worklet.
- **Recomendação: (b)**. É previsível, o custo de memória é baixo (33 exercícios × 80 quadros × ~20
  ângulos) e mantém o core intocado.
- Critério: 60 fps num Android de entrada (por exemplo, Moto G) com 1 animação, medido com o
  monitor de desempenho do Expo e com `systrace` / Perfetto.

### R2. Cronômetro com o app em segundo plano: risco médio

- O player já usa timestamps (`descansoFim`, `cronometroFim`), então o tempo restante continua certo
  quando o app volta. O que muda é que JS não roda com o app suspenso: os bipes e a voz do fim do
  descanso não tocam sozinhos.
- Tratar com `AppState`: ao voltar, um `TICK` corrige o estado, como o web já faz com
  `visibilitychange`.

### R3. Aviso no fim do descanso com a tela bloqueada: risco alto

- Solução: ao entrar em descanso, agendar uma **notificação local** com `expo-notifications` para
  `descansoFim`, com som curto e vibração. Cancelar ao pular, ao somar tempo (reagendar) ou ao concluir.
- Pontos de atenção:
  - permissão de notificação (pedir no primeiro descanso, com explicação; sem permissão, o app segue
    funcionando como hoje);
  - Android 12+ exige `SCHEDULE_EXACT_ALARM` para precisão de segundos. Sem ela, aceitar alguns
    segundos de atraso e informar;
  - iOS em modo silencioso ignora o som: a vibração e o banner seguem.
- A voz guiada não fala com a tela bloqueada. A notificação usa o texto da mesma função do core
  (`falaSerie`).

### R4. Voz: risco baixo

`expo-speech` lista vozes com `language`. A regra "pt-BR, senão outro português, nunca outro idioma"
(`escolherVozPortugues`) é reaproveitada. Testar em aparelhos sem pacote de voz pt instalado.

### R5. Migração de dados web → móvel: risco baixo

Não há sincronização (o app é offline). O caminho é o **backup JSON**: exportar no web e importar no
móvel, com `expo-document-picker` e `expo-sharing`. O teste de contrato garante formatos iguais.

### R6. Acessibilidade sem axe: risco médio

Substituir o axe por:

- testes de componente com `@testing-library/react-native` (papéis, rótulos, estados);
- revisão manual com TalkBack e VoiceOver em cada fase;
- uma checagem de contraste nos tokens, que já é possível porque as cores são todas tokens.

## 5. Fases propostas e critérios de pronto

### 3a: Fundação (monorepo e storage)

- Monorepo com `packages/core` e `packages/data`. O web consome os pacotes e continua publicado sem
  mudança visível.
- `SqliteRepositorio` com migrações v1→v2.
- App Expo "casca" com tema e navegação.
- **Pronto quando:**
  - todos os testes atuais passam nos pacotes, com a trava de contagem mantida;
  - o teste de contrato do `Repositorio` passa contra Dexie e SQLite;
  - um backup exportado do web importa no app Expo (em emulador) com o mesmo número de sessões e séries;
  - o build EAS de desenvolvimento roda em Android e iOS.

### 3b: Treino guiado (player)

- Telas Início, Treinos, Prévia, Player e Fim.
- `platform` nativo (keep-awake, haptics, som, voz).
- Notificação local do fim do descanso.
- **Pronto quando:**
  - um treino completo é feito no aparelho com a tela bloqueada durante os descansos, e a notificação
    chega no tempo (tolerância de 2 s com alarme exato e de 10 s sem);
  - retomar o app no meio do descanso mostra o tempo certo;
  - matar o app e reabrir retoma a sessão ativa;
  - os e2e equivalentes aos da web passam com Maestro (ou Detox): fluxo de treino, sessão ativa e
    sugestão de carga.

### 3c: Animações

- Rig com `react-native-svg` e Reanimated, com quadros pré-calculados.
- **Pronto quando:**
  - as 33 animações aparecem iguais às do web (comparação de quadros-chave por captura);
  - 60 fps com 1 animação num Android de entrada;
  - "movimento reduzido" do sistema respeitado (estático com seta, como no web).

### 3d: Conhecimento e motivação

- Biblioteca, guia, progresso (gráficos), conquistas e voz completa.
- **Pronto quando:**
  - os testes de conquistas e de retroatividade do core passam sem mudança;
  - os e2e da biblioteca (busca com e sem acento, filtros, "só o que tenho"), do guia (o Leitor atento
    medido por visibilidade de 3 s com `onViewableItemsChanged`) e da voz (stub do `expo-speech`) passam;
  - a revisão com TalkBack e VoiceOver não tem bloqueios.

### 3e: Publicação

- Ícones, splash, política de privacidade (dados só no aparelho) e builds de loja (EAS Submit) para
  teste fechado.
- **Pronto quando:**
  - o build de produção passa na revisão de teste interno da Google Play e no TestFlight;
  - não há crash em 1 semana de uso por um grupo pequeno (Sentry ou crash reports das lojas);
  - o web continua publicado e com os mesmos testes verdes.

#### Custos e contas necessárias (valores a confirmar antes de começar a 3e)

| Item                               | Para quê                                                | Custo estimado                                                                                         |
| ---------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Conta de desenvolvedor Google Play | publicar no Android (teste interno, fechado e produção) | taxa única de cerca de US$ 25 (a confirmar)                                                            |
| Apple Developer Program            | TestFlight e App Store                                  | cerca de US$ 99 por ano (a confirmar)                                                                  |
| Expo / EAS (Build e Submit)        | builds de iOS e Android na nuvem, sem precisar de Mac   | plano gratuito com limite de builds por mês; planos pagos mensais se o limite não bastar (a confirmar) |
| Página da política de privacidade  | exigida pelas duas lojas                                | sem custo, se ficar no próprio GitHub Pages (a confirmar)                                              |
| Monitoramento de falhas (opcional) | crashes na 3e                                           | plano gratuito do Sentry, ou só os relatórios das lojas (a confirmar)                                  |
| Aparelhos de teste                 | Android de entrada e um iPhone                          | usar aparelhos já disponíveis; sem compra prevista (a confirmar)                                       |

- **Quem cria as contas:** você, como titular (pessoa física), com cartão internacional. A Apple pode pedir
  verificação de identidade e levar alguns dias. Conta de organização exige D-U-N-S (a confirmar se
  necessário).
- **Credenciais:** certificados e chaves de assinatura ficam no EAS (gerenciados) ou com você; nunca no
  repositório público.

## 6. O que fica de fora da Fase 3

- Sincronização entre aparelhos e contas de usuário. Exigiria backend e muda a promessa de "dados só no
  aparelho".
- Integração com Apple Saúde ou Google Fit.
- Treinos personalizados pelo usuário (editor de divisão).
