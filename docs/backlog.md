# Backlog (depois da pausa de uso real)

Itens já conhecidos ao fechar a Fase 2 (v0.10.0). A ordem do próximo bloco sai dos relatos com
rótulo `uso-real`.

## Agachamento livre com barra

- Exige rack/gaiola. Adicionar "Rack/gaiola" como equipamento no Perfil (`Equipamento` em
  `src/core/tipos.ts`, com `requer: ["barra", "rack"]` no exercício, ou seja, os dois).
- Animar no gerador (`scripts/animacoes/gerar.test.ts`) e passar no validador biomecânico.
- Resolve o quadríceps quando o equipamento é só barra: hoje o piso de volume não é alcançável nesse
  caso, por falta de exercício no catálogo.

## Variações para acessórios sem par

- Cadeira extensora, cadeira abdutora, cadeira adutora e elevação pélvica não têm alternativa do mesmo
  grupo e padrão de movimento; ficam fixas na variação por ciclo.
- Para cada uma: exercício novo, animação validada, textos (`exercicios-textos.json`) e teste da variação.

## Volume com grupos secundários (só estudar)

- Hoje o volume semanal conta só o grupo principal de cada exercício.
- Estudar um peso parcial para os secundários (ex.: tríceps no supino, bíceps na remada, glúteos no
  agachamento) e o efeito nas faixas e no ajuste automático.
- Sem implementar: trazer proposta com tabela antes/depois.

## Fase 3

- Conforme `docs/fase-3-expo.md`: monorepo, storage em SQLite, platform nativo, notificação no fim do
  descanso, animações com Reanimated e publicação (custos e contas a confirmar).
