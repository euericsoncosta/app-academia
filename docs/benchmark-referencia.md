# Benchmark: app de referência × FORJA (Fase 1.3)

> Estudo feito como **usuário** do PWA de referência (https://academia-professor-laranja.vercel.app/)
> em 28/11/2026, num Pixel 7 emulado (Chromium + Playwright), para definir o escopo da Fase 2.
> Sem conta, sem envio de dados: o app não pede cadastro e não fez nenhuma requisição externa.
> Foram lidos apenas os **nomes e a estrutura** das chaves salvas no aparelho, para entender quais
> funcionalidades existem. Nenhum código, texto, imagem ou asset da referência entra no FORJA, e
> este relatório não inclui imagens da referência: tudo o que foi observado está descrito em texto.

FORJA comparado: versão publicada `v0.3.0` (Fase 1.2 parcial), mais o que está em andamento na 1.2b.

---

## 1. Inventário de telas e fluxos

| #   | Tela / fluxo                | O que tem                                                                                                                                                                                                                                                                             |
| --- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Boas-vindas                 | Logo, título, demonstração animada, COMEÇAR, "Sem cadastro"                                                                                                                                                                                                                           |
| 2   | Onboarding: nível           | 3 cartões (Iniciante, Intermediário, Avançado) com descrição de tempo de treino                                                                                                                                                                                                       |
| 3   | Onboarding: últimos ajustes | Meta semanal 2–6, aviso de saúde, botão "ENTENDI, VAMOS TREINAR" (o aceite é o próprio botão)                                                                                                                                                                                         |
| 4   | Início                      | Saudação com data, sequência (ícone), troca rápida de nível, frase motivacional, **treino recomendado pelo dia da semana**, progresso semanal (Seg–Dom), contadores (treinos, minutos, sequência), grade de **grupos musculares**, atalhos Biblioteca / Programas / Guia de segurança |
| 5   | Treinos › Semana            | Divisão **Seg–Sáb fixa por dia da semana** (peito+costas, pernas, ombros+braços, posterior, superiores, descanso ativo) e domingo de descanso. Muda o volume e os exercícios por nível                                                                                                |
| 6   | Treinos › Programas         | 5 programas (Adaptação 28 d, Hipertrofia ABC 21 d, Divisão avançada 28 d, Pernas e glúteos 28 d, Braços 21 d) com aviso "resultados variam"                                                                                                                                           |
| 7   | Programa (detalhe)          | Descrição, nível, frequência, progresso em %, **calendário de 28 dias** (treino/mobilidade/descanso), lista de dias, "Iniciar programa"                                                                                                                                               |
| 8   | Prévia do treino            | Duração, exercícios e séries, orientação do nível, **interruptor "Incluir aquecimento"** (5–7 min), lista de aquecimento e de treino (séries × reps, descanso, nível, equipamento), aviso de parar                                                                                    |
| 9   | Biblioteca                  | 58 exercícios, **busca**, filtros por grupo e por nível, "Treinar Peito agora" (treino avulso por grupo)                                                                                                                                                                              |
| 10  | Exercício (detalhe)         | Animação com pausar, repetir, **velocidade** e **destacar músculos**; recomendação para o nível, equipamento, posição inicial, movimento correto, **erros a evitar**, **respiração**, variações (mais fácil), "TREINAR ESTE EXERCÍCIO"                                                |
| 11  | Player › aquecimento        | Itens por tempo (05:00) com INICIAR / REINICIAR, VOLTAR / PRÓXIMO EXERCÍCIO, barra de progresso segmentada                                                                                                                                                                            |
| 12  | Player › série              | Animação, série X de N, reps alvo (só exibição), **carga com − e +** (sem campo de repetições), CONCLUIR SÉRIE, **"Muito difícil? Trocar por: …"**                                                                                                                                    |
| 13  | Player › descanso           | Contagem regressiva (por timestamp, como o FORJA), −15 s / pausar / +15 s / pular, "A SEGUIR", dica de hidratação                                                                                                                                                                     |
| 14  | Player › sair               | Continuar treinando / Finalizar e salvar / Descartar                                                                                                                                                                                                                                  |
| 15  | Treino concluído            | Tempo, exercícios, séries, minutos acumulados, progresso semanal, **conquista desbloqueada** (sem volume e sem cargas)                                                                                                                                                                |
| 16  | Progresso                   | Meta semanal ajustável ali mesmo, totais, melhor sequência, **minutos por semana** (8 semanas), **"Suas cargas"** (última carga por exercício), **calendário mensal**, **12 conquistas** com progresso, histórico de atividades                                                       |
| 17  | Perfil e ajustes            | Nível, **aquecimento automático**, **ajuste global do descanso** (−15 s a +30 s), meta 2–7, som, vibração, **voz do treinador**, manter tela ligada, guia, exportar/restaurar backup, apagar progresso                                                                                |
| 18  | Guia de segurança           | Como funciona a divisão, diferenças entre níveis, carga e repetições (inclui a **regra de progressão em texto**), aquecimento, descanso, execução, recuperação, quando parar                                                                                                          |

**Níveis.** Os três níveis foram visitados (início, semana, prévia de segunda-feira). A estrutura da
semana é a mesma; mudam os exercícios (máquinas → pesos livres → barra fixa e remada curvada), o
volume (13 → 18 → 22 séries na segunda), as faixas de reps (12–15 → 8–12 → 6–10) e o descanso
(75 s → 120 s → 150 s nos básicos).

**Estado salvo** (uma chave `plaranja-academia-v1` no localStorage, versionada com `v`): `settings`
(som, vibração, voz, meta, ajuste de descanso, `hasBar`, aquecimento, wake lock), `history`,
`programs` e `activeProgram`, `achievements`, `perfectWeeks`, `session` (retomada) e `loads`.

**Comportamentos verificados:**

- Offline: recarregar sem rede abre o início e a biblioteca (service worker ativo).
- Retomada: o treino em andamento fica em `session`; reabrir o player continua de onde parou.
- Cronômetro: adiantando o relógio em 2,5 min com a aba "voltando", o descanso termina na hora (calculado por timestamp).
- Voz: ligada no perfil, falou apenas "Descanse 180 segundos." no início do descanso.
- `hasBar`: existe no estado, mas **nenhum controle visível** nas telas visitadas. O app só sugere a puxada em texto ("Ainda não consegue?").

---

## 2. Matriz de funcionalidades

Legenda FORJA: **tem**, **parcial**, **não tem**. Esforço: **P** (≤1 dia), **M** (2–4 dias), **G** (5+ dias).

| Funcionalidade                         | Como a referência faz                                                                                                                       | FORJA hoje                                                                                       | Melhoria proposta                                                                                                                                                     | Esforço | Prioridade |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ---------- |
| Divisão semanal por nível              | Divisão Seg–Sáb fixa por dia da semana, conteúdo diferente por nível; **ignora a meta** (6 dias de treino com meta 3)                       | **parcial**: rotação ABC só no Iniciante; Intermediário e Avançado marcados "em breve"           | Divisões dos 3 níveis **geradas a partir da meta** (2 → AB, 3 → ABC, 4 → ABCD/upper-lower, 5–6 → PPL) em rotação, não por dia da semana                               | G       | **alta**   |
| Programas 7/14/30 dias                 | 5 programas de 21–28 dias com calendário, % concluída e conquista ao terminar (o atalho promete "7, 14 e 30 dias", mas não há nenhum assim) | **não tem**                                                                                      | Programas com duração fixa (7/14/30) usando o mesmo motor de divisão, calendário e progresso; prometer só o que existe                                                | G       | média      |
| Biblioteca por grupo muscular          | 58 exercícios, 11 grupos, busca, filtro por nível, detalhe rico, treino avulso por grupo                                                    | **não tem** (17 exercícios só dentro dos treinos)                                                | Tela Biblioteca com busca, filtro por grupo/nível/equipamento e detalhe (animação, músculos, erros a evitar, respiração, variação mais fácil)                         | M       | **alta**   |
| Ajuste global de descanso              | −15 s, padrão, +15 s, +30 s                                                                                                                 | **tem** (−30 a +30 s)                                                                            | Manter; mostrar o efeito na duração estimada (já mostra)                                                                                                              | —       | —          |
| Equipamento disponível ("tenho barra") | `hasBar` no estado sem controle visível; troca "Muito difícil? Trocar por…" no player                                                       | **não tem**                                                                                      | Preferências de equipamento no perfil (barra fixa, halteres, polias, máquinas) + **troca de exercício** no player e na prévia, com alternativas por exercício no JSON | M       | **alta**   |
| Aquecimento opcional                   | Global no perfil + interruptor por treino; itens por tempo no player                                                                        | **não tem**                                                                                      | Bloco de aquecimento opcional (global + por treino), itens por tempo no player, fora das estatísticas de volume                                                       | P       | média      |
| Voz                                    | Só "Descanse N segundos."                                                                                                                   | **parcial**: anuncia o fim do descanso e a próxima série                                         | Voz guiada: início do exercício, série X de N, contagem 3-2-1, fim do descanso, treino concluído; respeitar som desligado                                             | P       | média      |
| Conquistas                             | 12 conquistas (primeiro treino, sequências, totais de treinos, séries e minutos, semana perfeita, programa, nível avançado), com progresso  | **não tem**                                                                                      | Conquistas calculadas no `core` a partir do histórico (sem estado duplicado), com Bigorna comemorando ao desbloquear                                                  | M       | média      |
| Semanas perfeitas                      | Lista `perfectWeeks` + conquista "Semana perfeita"                                                                                          | **parcial**: "semanas na meta" no início, sem registro                                           | Marcar semanas perfeitas no calendário e no histórico                                                                                                                 | P       | média      |
| Sequência                              | **Dias seguidos** (quebra em todo dia de descanso, mesmo dentro da meta)                                                                    | **tem**: semanas seguidas na meta (coerente com a meta semanal)                                  | Manter o modelo por semana; exibir também "melhor sequência"                                                                                                          | P       | baixa      |
| Metas                                  | 2–6 no onboarding, 2–7 no perfil, ajustável também no Progresso                                                                             | **tem** (2–6)                                                                                    | Ajuste rápido também no Progresso; manter 2–6 (7 dias sem descanso não combina com o aviso de saúde)                                                                  | P       | baixa      |
| Histórico e progresso                  | Minutos por semana (8 semanas), calendário mensal, histórico de atividades, totais                                                          | **parcial**: histórico com detalhe por série; sem gráficos nem calendário                        | Tela Progresso: minutos por semana, calendário mensal, **gráfico de evolução de carga por exercício**, volume por semana                                              | M       | **alta**   |
| Registro de cargas                     | **Um número por exercício** (última carga); sem reps, sem série a série, sem histórico                                                      | **tem**: carga **e** reps por série, pré-preenchidas, histórico completo                         | Base para progressão automática e gráficos (vantagem do FORJA)                                                                                                        | —       | —          |
| Progressão de carga                    | Só texto no guia ("quando fizer o topo da faixa, aumente")                                                                                  | **não tem** (planejado na Fase 2)                                                                | Sugestão automática de +2,5 kg após 2 sessões com todas as reps no topo da faixa; aceitar ou recusar no player                                                        | M       | **alta**   |
| Retomada de sessão                     | `session` no localStorage                                                                                                                   | **tem** (IndexedDB, retoma até em descanso)                                                      | Manter                                                                                                                                                                | —       | —          |
| Avisos de segurança                    | Aviso no onboarding, aviso em cada prévia e Guia de segurança completo                                                                      | **parcial**: aviso no onboarding (com aceite explícito)                                          | Guia de segurança próprio (texto do FORJA) + aviso curto na prévia                                                                                                    | P       | média      |
| Onboarding                             | 3 passos, nível com descrição, meta, aviso aceito pelo botão                                                                                | **tem**: 3 passos, mascote, aceite por caixa de seleção                                          | Manter; mostrar a divisão resultante da meta no último passo                                                                                                          | P       | baixa      |
| Animações dos exercícios               | 58 animações com velocidade e destaque de músculos                                                                                          | **parcial**: rig 2D com 3 exercícios (17 na 1.2b), pausar, destaque pulsando, movimento reduzido | Concluir a 1.2b; adicionar controle de velocidade no detalhe do exercício                                                                                             | P       | média      |
| Treino avulso                          | "Treinar Peito agora", "Treinar este exercício"                                                                                             | **não tem**                                                                                      | Treino rápido por grupo muscular, a partir da biblioteca                                                                                                              | M       | baixa      |
| Backup                                 | Exportar e restaurar arquivo                                                                                                                | **tem**, com validação de versão e lembrete a cada 14 dias                                       | Manter                                                                                                                                                                | —       | —          |
| Atualização do app                     | Nenhum aviso observado; "Versão 1.0" fixa                                                                                                   | **tem**: aviso "Nova versão" fora do treino + versão com commit                                  | Manter                                                                                                                                                                | —       | —          |

---

## 3. Onde a referência é fraca e o FORJA já é (ou pode ser) melhor

1. **Registro de cargas**: a referência guarda uma carga por exercício, sem repetições. O FORJA guarda carga + reps de cada série, por sessão. Isso permite progressão automática, gráficos e volume, que a referência não consegue oferecer com o que salva.
2. **Progressão de carga**: na referência é só uma regra em texto. No FORJA pode virar sugestão no player (+2,5 kg), com base em dados reais.
3. **Sequência coerente com a meta**: a referência conta dias seguidos e "pune" quem descansa, contrariando o próprio guia. O FORJA conta semanas na meta.
4. **Divisão que respeita a meta**: a referência propõe 6 dias de treino a quem escolheu 3. O FORJA pode gerar a divisão a partir da meta.
5. **Treino recomendado**: na referência é preso ao dia da semana (fazer o treino de segunda no sábado não muda a recomendação). A rotação do FORJA segue o que foi feito.
6. **Fim de treino**: a referência não mostra volume nem cargas. O FORJA mostra volume total e o detalhe por série.
7. **Backup e atualização**: o FORJA valida a versão do backup, lembra de exportar e avisa nova versão sem interromper treinos.
8. **Animação acessível**: o rig do FORJA tem `aria-label` descrevendo o movimento, respeita `prefers-reduced-motion`, pesa 6,8 KB gzip e passa por validação biomecânica automática.
9. **Promessas consistentes**: a referência anuncia programas de "7, 14 e 30 dias", mas oferece 21 e 28. O FORJA deve anunciar só o que existe.

---

## 4. Problemas de UX e acessibilidade observados (para evitar)

| Problema                                                                                                | Onde                                              | Como evitar no FORJA                                  |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------- |
| Contraste insuficiente (axe _serious_), **24 elementos**                                                | Progresso; 1 elemento em Treinos, Prévia e Perfil | Manter o axe no CI/e2e e os tokens AA                 |
| Estado selecionado não exposto (sem `aria-pressed`/`aria-checked`) nos botões de nível, meta e descanso | Onboarding, Início, Perfil                        | Usar `role="radio"` + `aria-checked` (o FORJA já faz) |
| Botão sem nome acessível                                                                                | Onboarding (passos 2 e 3)                         | Todo botão de ícone com `aria-label`                  |
| Player sem `main` e conteúdo fora de landmarks (`region` ×7)                                            | Player                                            | Player dentro de `<main>` (o FORJA já faz)            |
| Ordem de títulos quebrada (`heading-order`)                                                             | Prévia, detalhe do exercício                      | Corrigido no FORJA na Fase 1                          |
| Campo de busca só com placeholder                                                                       | Biblioteca                                        | Rótulo visível ou `aria-label`                        |
| Emojis como ícones e marcadores (😴 💪 🧘 ✕), lidos em voz alta pelo leitor de tela                     | Programas, calendário, detalhe                    | Ícones SVG com `aria-hidden` e texto real             |
| Navegação inferior feita com botões, não links                                                          | Toda a navegação                                  | Links com `aria-current` (NavLink no FORJA)           |
| Repetições não registradas: a faixa "12–15" aparece, mas o usuário não informa quantas fez              | Player                                            | Manter o campo de reps pré-preenchido                 |
| Meta que não muda o plano: o usuário escolhe 3 dias e recebe 6                                          | Onboarding → Treinos                              | Gerar a divisão a partir da meta                      |
| Configuração dormente (`hasBar` sem controle)                                                           | Perfil                                            | Não salvar preferência que a interface não oferece    |
| Atalho promete programas que não existem ("7, 14 e 30 dias")                                            | Início                                            | Texto gerado a partir dos dados                       |
| Voz mínima com o rótulo "Voz do treinador"                                                              | Player                                            | Cobrir o ciclo completo do treino ou não prometer     |

---

## 5. Proposta de escopo da Fase 2 (em ordem de prioridade)

Cada item: lógica no `core` com testes, dados em JSON, UI só em `src/ui`, sem quebrar o e2e de 18
checagens, axe limpo e publicação via PR na `main`.

### 2.1 Divisões dos 3 níveis geradas a partir da meta semanal (alta, G)

- `core`: `gerarDivisao(nivel, metaSemanal)`. Meta 2 → AB, 3 → ABC, 4 → upper/lower ×2, 5–6 → PPL (+ upper/lower); rotação pelo histórico (como hoje).
- Dados: programas Intermediário e Avançado em JSON, com exercícios novos animados no rig.
- **Pronto quando:** os 3 níveis × metas 2–6 geram divisões válidas (teste cobrindo as 15 combinações, nenhum grupo treinado em dias seguidos na rotação); o selo "EM BREVE" sai; e2e cobrindo troca de nível no meio da rotação.

### 2.2 Progressão de carga + gráfico de evolução (alta, M)

- `core`: `sugerirCarga(historicoDoExercicio, item)`. +2,5 kg quando todas as séries atingiram o topo da faixa em 2 sessões seguidas; nunca sugere aumento após uma sessão com reps abaixo do mínimo.
- UI: selo "Sugestão: 22,5 kg" no player (aceitar/manter) e gráfico de carga máxima por sessão no detalhe do exercício (SVG próprio, sem biblioteca pesada).
- **Pronto quando:** os testes cobrem subir, manter, falha e máquina com degrau diferente; o e2e mostra a sugestão após 2 sessões completas; o gráfico tem `aria-label` com o resumo dos números.

### 2.3 Biblioteca por grupo muscular (alta, M)

- Tela Biblioteca (busca com rótulo, filtros por grupo, nível e equipamento), detalhe do exercício com animação, músculos, instruções, erros a evitar, respiração e variação mais fácil.
- **Pronto quando:** todos os exercícios dos 3 níveis listados, busca sem acento ("supino" acha "Supino"), filtros combináveis, axe limpo, navegação por teclado.

### 2.4 Equipamento disponível e troca de exercício (alta, M)

- Perfil: equipamentos disponíveis. JSON: `alternativas` por exercício (mais fácil e sem o equipamento). Player e prévia: "Trocar exercício".
- **Pronto quando:** nenhum treino gerado usa equipamento desmarcado; a troca mantém séries e descanso e é registrada no histórico com o exercício realmente feito; teste no `core` da seleção de alternativas.

### 2.5 Progresso: minutos por semana, calendário e volume (alta, M)

- **Pronto quando:** gráfico de 8 semanas (minutos e volume), calendário mensal com dias treinados e semanas perfeitas marcadas, tudo derivado do histórico no `core` e testado (incluindo virada de mês e de ano).

### 2.6 Conquistas e semanas perfeitas (média, M)

- `core`: conquistas como funções puras do histórico (sem estado paralelo); Bigorna comemorando ao desbloquear.
- **Pronto quando:** cerca de 10 conquistas com progresso, recalculadas após importar backup (teste), sem duplicar desbloqueio.

### 2.7 Aquecimento opcional (média, P)

- **Pronto quando:** interruptor global e por treino; itens por tempo no player com o mesmo cronômetro por timestamp; aquecimento fora do volume e das séries; e2e com e sem aquecimento.

### 2.8 Voz guiada completa (média, P)

- **Pronto quando:** falas em início do exercício, série X de N, 3-2-1, fim do descanso e treino concluído; desligável; sem sobreposição de falas (teste do agendador no `core`); documentado o limite no iOS com a tela bloqueada.

### 2.9 Guia de segurança (média, P)

- **Pronto quando:** guia com texto próprio do FORJA (aquecimento, carga, descanso, quando parar), acessível pelo Perfil e pela prévia; aviso curto em cada prévia.

### 2.10 Programas de 7/14/30 dias (média, G)

- **Pronto quando:** 3 programas usando o motor da 2.1, com calendário, % concluída, retomada e conquista ao terminar; o texto anuncia exatamente as durações existentes.

**Fora da Fase 2 (sugestão):** treino avulso por grupo e controle de velocidade da animação (baixa), que ficam para a 2.x ou 3.
