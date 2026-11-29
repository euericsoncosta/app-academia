/**
 * Autoria das animações: alvos biomecânicos (quadril, inclinação do tronco, posição de mãos e
 * pés, equipamento) viram poses com ângulos por articulação via a IK do core.
 * Gera src/data/animacoes/*.json. Rode com `npm run animacoes:gerar` e depois `npm test`
 * (a validação biomecânica roda em todas as animações).
 */
import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  COMPRIMENTOS as L,
  direcao,
  ik2,
  normalizar,
  somar,
  type AnimacaoExercicio,
  type Braco,
  type Efetor,
  type Perna,
  type Pose,
  type Vec,
  type PecaEquipamento,
  type Colisor,
} from '../../src/core/animacao';

const r1 = (x: number) => Math.round(x * 10) / 10;
const r2 = (x: number) => Math.round(x * 100) / 100;
const rv = (v: Vec): Vec => [r2(v[0]), r2(v[1])];
const TEMPOS = { concentrica: 1.2, pausaFim: 0.3, excentrica: 2, pausaInicio: 0.5 };
const PISO = 164;

type AlvoIK = { alvo: Vec; abs: number };
function ik(
  base: Vec,
  tronco: number,
  a: AlvoIK,
  l1: number,
  l2: number,
  flexNeg: boolean,
): [number, number, number] {
  for (const s of [1, -1] as const) {
    const [a1, a2] = ik2(base, a.alvo, l1, l2, s);
    const meio = normalizar(a2 - a1);
    if (flexNeg ? meio <= 0 : meio >= 0)
      return [r2(normalizar(a1 - tronco)), r2(meio), r2(normalizar(a.abs - a2))];
  }
  throw new Error('sem solução');
}
function poseL(
  raiz: Vec,
  tronco: number,
  cabeca: number,
  mao: AlvoIK | Braco,
  pe: AlvoIK | Perna,
): Pose {
  const ombro = somar(raiz, direcao(tronco), L.tronco);
  const b: Braco =
    'alvo' in mao
      ? (([o, c, p]) => ({ ombro: o, cotovelo: c, punho: p }))(
          ik(ombro, tronco, mao, L.braco, L.antebraco, true),
        )
      : mao;
  const q: Perna =
    'alvo' in pe
      ? (([a, j, t]) => ({ quadril: a, joelho: j, tornozelo: t }))(
          ik(raiz, tronco, pe, L.coxa, L.canela, false),
        )
      : pe;
  return {
    raiz: rv(raiz),
    tronco,
    cabeca,
    bracoProx: b,
    bracoDist: { ...b },
    pernaProx: q,
    pernaDist: { ...q },
  };
}
const dirT = (T: number) => direcao(T);
const costas = (T: number) => direcao(T - 90);

// ---------- peças ----------
const P = {
  estrutura: (pontos: Vec[], l = 4): PecaEquipamento => ({
    peca: 'estrutura',
    pontos: pontos.map(rv),
    params: { l },
  }),
  estofado: (pontos: Vec[], l = 9, frente = false): PecaEquipamento => ({
    peca: 'estofado',
    pontos: pontos.map(rv),
    params: { l },
    ...(frente ? { frente } : {}),
  }),
  disco: (c: Vec, r: number, estilo = 0, frente = false): PecaEquipamento => ({
    peca: 'disco',
    x: r1(c[0]),
    y: r1(c[1]),
    params: { r, estilo },
    ...(frente ? { frente } : {}),
  }),
  pilha: (
    x: number,
    topo: number,
    segue: Efetor,
    fator: number,
    origem?: Vec,
    ancora?: { ao?: number; perp?: number },
  ): PecaEquipamento => ({
    peca: 'pilha',
    x,
    y: topo,
    segue,
    params: { fator, ...(origem ? { ox: origem[0], oy: origem[1] } : {}) },
    ...(ancora ? { ancora } : {}),
  }),
  cabo: (origem: Vec, segue: Efetor, ancora?: { ao?: number; perp?: number }): PecaEquipamento => ({
    peca: 'cabo',
    segue,
    params: { ox: r1(origem[0]), oy: r1(origem[1]) },
    ...(ancora ? { ancora } : {}),
  }),
  alavanca: (
    pivo: Vec,
    segue: Efetor,
    ancora?: { ao?: number; perp?: number },
    l = 4,
  ): PecaEquipamento => ({
    peca: 'alavanca',
    segue,
    params: { px: r1(pivo[0]), py: r1(pivo[1]), l },
    ...(ancora ? { ancora } : {}),
  }),
  pegada: (
    tipo: number,
    segue: Efetor,
    ancora?: { ao?: number; perp?: number },
    frente = false,
    extra: Record<string, number> = {},
  ): PecaEquipamento => ({
    peca: 'pegada',
    segue,
    params: { tipo, ...extra },
    ...(ancora ? { ancora } : {}),
    ...(frente ? { frente } : {}),
  }),
};
// Pegadas: 0 vertical, 1 horizontal, 2 corda, 3 triângulo, 4 barra puxada, 5 rolo, 6 almofada vertical, 7 anilha, 8 barra reta (ponta)

/** Banco lateral: assento + encosto ao longo das costas + coluna + base. */
function bancoLateral(
  H: Vec,
  T: number,
  opt: {
    frenteAssento?: number;
    trasAssento?: number;
    encosto?: number;
    semEncosto?: boolean;
    assentoY?: number;
  } = {},
): PecaEquipamento[] {
  const y = opt.assentoY ?? H[1] + 13.5;
  const out: PecaEquipamento[] = [
    P.estofado([
      [H[0] - (opt.trasAssento ?? 16), y],
      [H[0] + (opt.frenteAssento ?? 26), y],
    ]),
    P.estrutura([
      [H[0] + 2, y + 5],
      [H[0] + 2, PISO],
    ]),
    P.estrutura([
      [H[0] - 14, PISO],
      [H[0] + 18, PISO],
    ]),
  ];
  if (!opt.semEncosto) {
    const ini = somar(somar(H, costas(T), 14), dirT(T), -4);
    out.push(P.estofado([ini, somar(ini, dirT(T), opt.encosto ?? 66)]));
  }
  return out;
}
function colisorEncosto(H: Vec, T: number, pontos?: Colisor['pontos']): Colisor {
  const a = somar(H, costas(T), 9.5);
  const b = somar(a, dirT(T), 80);
  // lado proibido = lado das costas
  const q = somar(a, costas(T), 5);
  const cruz = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
  return {
    nome: 'encosto',
    a: rv(somar(a, dirT(T), -12)),
    b: rv(b),
    ladoProibido: cruz > 0 ? 1 : -1,
    ...(pontos ? { pontos } : {}),
  };
}
const colisorAssento = (y: number, x0: number, x1: number): Colisor => ({
  nome: 'assento',
  a: [x0, y],
  b: [x1, y],
  ladoProibido: 1,
  pontos: ['quadril', 'ombro', 'cabeca', 'cotoveloProx', 'cotoveloDist', 'maoProx', 'maoDist'],
});

function anim(
  a: Omit<AnimacaoExercicio, 'tempos'> & { tempos?: AnimacaoExercicio['tempos'] },
): AnimacaoExercicio {
  return { ...a, tempos: a.tempos ?? TEMPOS };
}

const out: AnimacaoExercicio[] = [];

it('gera 17 animações', () => {
  // ======================= TREINO A =======================
  {
    // Supino na máquina
    const H: Vec = [70, 116],
      T = -98,
      pe = { alvo: [122, 158] as Vec, abs: 0 };
    out.push(
      anim({
        id: 'supino-maquina',
        descricao:
          'Supino na máquina: sentado com as costas apoiadas, empurra as pegadas à frente na altura do peito até quase estender os cotovelos e volta devagar.',
        musculos: ['peitoral', 'triceps'],
        equipamento: [
          P.estrutura([
            [34, PISO],
            [34, 14],
            [106, 14],
          ]),
          P.estrutura(
            [
              [34, 92],
              [50, 92],
            ],
            3,
          ),
          ...bancoLateral(H, T, { encosto: 70 }),
          P.pilha(16, 112, 'maoProx', 0.6),
          P.alavanca([104, 20], 'maoProx', { ao: 3.5 }),
          P.disco([104, 20], 4, 1),
          P.pegada(0, 'maoProx', { ao: 3.5 }),
        ],
        poses: [
          poseL(H, T, 0, { alvo: [90, 78], abs: -8 }, pe),
          poseL(H, T, 0, { alvo: [117, 78], abs: -2 }, pe),
        ],
        trilhos: ['maoProx', 'maoDist'],
        colisores: [
          colisorEncosto(H, T, ['quadril', 'ombro', 'cabeca', 'maoProx', 'maoDist']),
          colisorAssento(125, 40, 110),
        ],
        setaLado: 1,
      }),
    );
  }
  {
    // Voador (frontal)
    const H: Vec = [120, 116];
    const bracoIni: Braco = { ombro: 95, cotovelo: -10, punho: 0, proj: [1, 1, 1] };
    const bracoFim: Braco = { ombro: 95, cotovelo: -10, punho: 0, proj: [-0.25, -0.25, -0.3] };
    const perna: Perna = { quadril: 90, joelho: 90, tornozelo: -90, proj: [0.22, 1, 0.35] };
    const p = (b: Braco): Pose => ({
      raiz: H,
      tronco: -90,
      cabeca: 0,
      bracoProx: b,
      bracoDist: { ...b },
      pernaProx: perna,
      pernaDist: { ...perna },
    });
    out.push(
      anim({
        id: 'voador-peck-deck',
        vista: 'frontal',
        descricao:
          'Voador visto de frente: sentado com as costas apoiadas, fecha os braços à frente do peito na altura dos ombros, sem bater as mãos, e abre devagar até a linha do corpo.',
        musculos: ['peitoral'],
        equipamento: [
          { peca: 'assentoFrontal', x: 120, y: 125, params: { topo: 52 } },
          P.estrutura([
            [44, PISO],
            [44, 30],
            [196, 30],
            [196, PISO],
          ]),
          P.pilha(22, 104, 'maoProx', 0.35),
          P.alavanca([132, 33], 'maoProx', { ao: 3 }, 3.5),
          P.alavanca([108, 33], 'maoDist', { ao: 3 }, 3.5),
          P.pegada(0, 'maoProx', { ao: 3 }),
          P.pegada(0, 'maoDist', { ao: 3 }),
        ],
        poses: [p(bracoIni), p(bracoFim)],
        trilhos: [],
        setaLado: -1,
      }),
    );
  }
  {
    // Desenvolvimento na máquina (pegada neutra)
    const H: Vec = [80, 116],
      T = -95,
      pe = { alvo: [132, 158] as Vec, abs: 0 };
    out.push(
      anim({
        id: 'desenvolvimento-maquina',
        enquadramento: [-8, -16, 256, 192],
        descricao:
          'Desenvolvimento na máquina: sentado com as costas apoiadas, empurra as pegadas da altura dos ombros para cima até quase estender os cotovelos e desce com controle.',
        musculos: ['deltoide', 'triceps'],
        equipamento: [
          P.estrutura([
            [30, PISO],
            [30, 36],
          ]),
          P.estrutura(
            [
              [30, 92],
              [56, 92],
            ],
            3,
          ),
          ...bancoLateral(H, T, { encosto: 62 }),
          P.pilha(14, 112, 'maoProx', 0.6),
          P.alavanca([30, 40], 'maoProx', { ao: 3.5 }),
          P.disco([30, 40], 4, 1),
          P.pegada(0, 'maoProx', { ao: 3.5 }),
        ],
        poses: [
          poseL(H, T, 0, { alvo: [92, 63], abs: -90 }, pe),
          poseL(H, T, 0, { alvo: [84, 9], abs: -90 }, pe),
        ],
        trilhos: ['maoProx', 'maoDist'],
        colisores: [
          colisorEncosto(H, T, ['quadril', 'ombro', 'cabeca', 'maoProx', 'maoDist']),
          colisorAssento(125, 40, 120),
        ],
        setaLado: 1,
      }),
    );
  }
  {
    // Elevação lateral na máquina (frontal)
    const H: Vec = [120, 116];
    const perna: Perna = { quadril: 90, joelho: 90, tornozelo: -90, proj: [0.22, 1, 0.35] };
    const b = (o: number): Braco => ({ ombro: o, cotovelo: -15, punho: 0, proj: [1, 0.45, 0.6] });
    const p = (br: Braco): Pose => ({
      raiz: H,
      tronco: -90,
      cabeca: 0,
      bracoProx: br,
      bracoDist: { ...br },
      pernaProx: perna,
      pernaDist: { ...perna },
    });
    out.push(
      anim({
        id: 'elevacao-lateral-maquina',
        vista: 'frontal',
        descricao:
          'Elevação lateral vista de frente: sentado, eleva os braços pelos lados até a linha dos ombros, empurrando as almofadas com os cotovelos, e desce devagar.',
        musculos: ['deltoide'],
        equipamento: [
          { peca: 'assentoFrontal', x: 120, y: 125, params: { topo: 60 } },
          P.pilha(22, 104, 'maoProx', 0.35),
          P.alavanca([138, 66], 'maoProx', { ao: -2 }, 3),
          P.alavanca([102, 66], 'maoDist', { ao: -2 }, 3),
          P.pegada(6, 'maoProx', { ao: -3, perp: -6 }, true),
          P.pegada(6, 'maoDist', { ao: -3, perp: 6 }, true),
        ],
        poses: [p(b(165)), p(b(95))],
        trilhos: [],
        setaLado: 1,
      }),
    );
  }
  {
    // Tríceps na polia com corda (em pé)
    const A: Vec = [100, 158];
    const knee = somar(A, direcao(98), -L.canela);
    const H = somar(knee, direcao(80), -L.coxa);
    const T = -82;
    const perna: Perna = { quadril: r1(80 - T), joelho: 18, tornozelo: -98 };
    const b = (c: number): Braco => ({ ombro: r1(95 - T), cotovelo: c, punho: 0 });
    const p = (br: Braco): Pose => ({
      raiz: rv(H),
      tronco: T,
      cabeca: 0,
      bracoProx: br,
      bracoDist: { ...br },
      pernaProx: perna,
      pernaDist: { ...perna },
    });
    const polia: Vec = [146, -14];
    out.push(
      anim({
        id: 'triceps-polia-corda',
        enquadramento: [-20, -24, 280, 210],
        descricao:
          'Tríceps na polia com corda: em pé, tronco levemente inclinado e cotovelos colados ao corpo, estende os braços até embaixo abrindo a corda e volta até a altura do peito.',
        musculos: ['triceps'],
        equipamento: [
          P.estrutura([
            [176, PISO],
            [176, -20],
            [140, -20],
          ]),
          P.disco(polia, 4, 1),
          P.disco([196, -16], 4, 1),
          P.estrutura([
            [166, PISO],
            [208, PISO],
          ]),
          P.pilha(196, 100, 'maoProx', 1, polia, { ao: 4 }),
          P.cabo(polia, 'maoProx', { ao: 4 }),
          P.pegada(2, 'maoProx', { ao: 4 }),
        ],
        poses: [p(b(-100)), p(b(-12))],
        trilhos: [],
        setaLado: -1,
      }),
    );
  }
  // ======================= TREINO B =======================
  {
    // Puxada frontal
    const H: Vec = [96, 124],
      T = -100,
      pe = { alvo: [140, 158] as Vec, abs: 0 };
    const polia: Vec = [102, 7];
    out.push(
      anim({
        id: 'puxada-frontal',
        descricao:
          'Puxada frontal: sentado com as coxas travadas, puxa a barra pela frente do rosto até a parte alta do peito levando os cotovelos para baixo e sobe devagar.',
        musculos: ['dorsal', 'biceps'],
        equipamento: [
          P.estrutura([
            [170, PISO],
            [170, 5],
          ]),
          P.estrutura([
            [98, 5],
            [196, 5],
          ]),
          P.estofado([
            [H[0] - 22, 137.5],
            [H[0] + 22, 137.5],
          ]),
          P.estrutura([
            [H[0] - 1, 142],
            [H[0] - 1, PISO],
          ]),
          P.estrutura([
            [H[0] - 16, PISO],
            [H[0] + 14, PISO],
          ]),
          P.estrutura(
            [
              [H[0] + 2, 152],
              [170, 152],
            ],
            3,
          ),
          P.estrutura(
            [
              [H[0] + 41, 104],
              [170, 104],
            ],
            3,
          ),
          P.disco([190, 8], 4, 1),
          P.disco(polia, 4, 1),
          P.pilha(190, 110, 'maoProx', 1, polia, { ao: 3.6 }),
          P.cabo(polia, 'maoProx', { ao: 3.6 }),
          P.pegada(4, 'maoProx', { ao: 3.6 }),
          P.disco([137, 104], 6.5, 0, true),
        ],
        poses: [
          poseL(H, T, 0, { alvo: [102, 19], abs: -84 }, pe),
          poseL(H, T, 0, { alvo: [105, 76], abs: -92 }, pe),
        ],
        trilhos: ['maoProx', 'maoDist'],
        colisores: [colisorAssento(133, 60, 130)],
        setaLado: -1,
      }),
    );
  }
  {
    // Remada sentada na máquina (apoio no peito)
    const H: Vec = [70, 116],
      T = -84,
      pe = { alvo: [118, 158] as Vec, abs: 0 };
    out.push(
      anim({
        id: 'remada-sentada-maquina',
        descricao:
          'Remada na máquina: sentado com o peito apoiado, puxa as pegadas levando os cotovelos para trás e aproximando as escápulas, e estende os braços devagar.',
        musculos: ['dorsal', 'biceps'],
        equipamento: [
          ...bancoLateral(H, T, { semEncosto: true, trasAssento: 18 }),
          P.estofado(
            [
              [91, 70],
              [89, 104],
            ],
            8,
          ),
          P.estrutura(
            [
              [100, PISO],
              [100, 88],
              [94, 88],
            ],
            3.5,
          ),
          P.estrutura([
            [150, PISO],
            [150, 150],
          ]),
          P.disco([150, 150], 4, 1),
          P.alavanca([150, 150], 'maoProx', { ao: 3.5 }),
          P.pegada(0, 'maoProx', { ao: 3.5 }),
          P.pilha(212, 112, 'maoProx', 0.6),
        ],
        poses: [
          poseL(H, T, 0, { alvo: [128, 84], abs: 6 }, pe),
          poseL(H, T, 0, { alvo: [80, 88], abs: 2 }, pe),
        ],
        trilhos: ['maoProx', 'maoDist'],
        colisores: [
          {
            nome: 'apoio do peito',
            a: [86, 60],
            b: [84, 110],
            ladoProibido: -1,
            pontos: ['quadril', 'ombro', 'cabeca'],
          },
          colisorAssento(125, 40, 110),
        ],
        setaLado: 1,
      }),
    );
  }
  {
    // Remada baixa na polia
    const H: Vec = [70, 128],
      T = -90;
    const polia: Vec = [162, 100];
    out.push(
      anim({
        id: 'remada-baixa-polia',
        descricao:
          'Remada baixa na polia: sentado com os pés na plataforma, joelhos levemente flexionados e tronco parado, puxa o triângulo até o abdômen e estende os braços devagar.',
        musculos: ['dorsal', 'biceps'],
        equipamento: [
          P.estofado([
            [40, 137.5],
            [104, 137.5],
          ]),
          P.estrutura([
            [72, 142],
            [72, PISO],
          ]),
          P.estrutura([
            [40, PISO],
            [104, PISO],
          ]),
          P.estrutura(
            [
              [159, 112],
              [159, 142],
            ],
            4,
          ),
          P.estrutura(
            [
              [159, 142],
              [159, PISO],
            ],
            3,
          ),
          P.estrutura(
            [
              [104, PISO],
              [200, PISO],
            ],
            3,
          ),
          P.estrutura([
            [168, PISO],
            [168, 92],
          ]),
          P.disco(polia, 4, 1),
          P.estrutura([
            [168, 28],
            [212, 28],
          ]),
          P.estrutura([
            [168, 92],
            [168, 28],
          ]),
          P.disco([202, 30], 4, 1),
          P.pilha(202, 104, 'maoProx', 1, polia, { ao: 3 }),
          P.cabo(polia, 'maoProx', { ao: 3 }),
          P.pegada(3, 'maoProx', { ao: 3 }),
        ],
        poses: [
          poseL(H, T, 0, { alvo: [122, 98], abs: 8 }, { alvo: [153, 124], abs: -90 }),
          poseL(H, T, 0, { alvo: [88, 100], abs: 0 }, { alvo: [153, 124], abs: -90 }),
        ],
        trilhos: ['maoProx', 'maoDist'],
        colisores: [colisorAssento(133, 30, 110)],
        setaLado: 1,
      }),
    );
  }
  {
    // Rosca bíceps na máquina (Scott)
    const H: Vec = [72, 116],
      T = -80;
    const S = somar(H, dirT(T), L.tronco);
    const bracoAbs = 45;
    const E = somar(S, direcao(bracoAbs), L.braco);
    const apoioA = somar(somar(S, direcao(bracoAbs + 90), 10), direcao(bracoAbs), 10);
    const apoioB = somar(somar(E, direcao(bracoAbs + 90), 10), direcao(bracoAbs), 4);
    const b = (c: number): Braco => ({ ombro: r1(bracoAbs - T), cotovelo: c, punho: 0 });
    const perna = poseL(H, T, 0, { alvo: [60, 60], abs: 0 } as unknown as AlvoIK, {
      alvo: [118, 158],
      abs: 0,
    }).pernaProx;
    const p = (br: Braco): Pose => ({
      raiz: H,
      tronco: T,
      cabeca: 0,
      bracoProx: br,
      bracoDist: { ...br },
      pernaProx: perna,
      pernaDist: { ...perna },
    });
    const sup = somar(apoioB, direcao(bracoAbs + 90), 6);
    out.push(
      anim({
        id: 'rosca-biceps-maquina',
        descricao:
          'Rosca na máquina (Scott): sentado com os braços apoiados na almofada inclinada, flexiona os cotovelos trazendo as pegadas em direção aos ombros e desce devagar sem estender de forma brusca.',
        musculos: ['biceps'],
        equipamento: [
          ...bancoLateral(H, T, { semEncosto: true }),
          P.estofado([apoioA, apoioB], 9, true),
          P.estrutura([sup, [sup[0] + 6, PISO]], 4),
          P.estrutura(
            [
              [sup[0] - 10, PISO],
              [sup[0] + 22, PISO],
            ],
            4,
          ),
          P.alavanca(E, 'maoProx', { ao: 3 }, 3),
          P.disco(E, 3.5, 1),
          P.pegada(1, 'maoProx', { ao: 3 }),
          P.pilha(212, 112, 'maoProx', 0.4),
        ],
        poses: [p(b(-20)), p(b(-125))],
        trilhos: [],
        colisores: [
          {
            nome: 'almofada',
            a: rv(somar(apoioA, direcao(bracoAbs + 90), -4.5)),
            b: rv(somar(apoioB, direcao(bracoAbs + 90), -4.5)),
            ladoProibido: 1,
            pontos: ['maoProx', 'maoDist', 'cotoveloProx', 'ombro'],
          },
        ],
        setaLado: 1,
        setaEfetor: 'maoProx',
      }),
    );
  }
  {
    // Rosca na polia baixa (em pé)
    const A: Vec = [90, 158];
    const knee = somar(A, direcao(92), -L.canela);
    const H = somar(knee, direcao(86), -L.coxa);
    const T = -90;
    const perna: Perna = { quadril: r1(86 - T), joelho: 6, tornozelo: -92 };
    const b = (c: number): Braco => ({ ombro: r1(92 - T), cotovelo: c, punho: 0 });
    const p = (br: Braco): Pose => ({
      raiz: rv(H),
      tronco: T,
      cabeca: 0,
      bracoProx: br,
      bracoDist: { ...br },
      pernaProx: perna,
      pernaDist: { ...perna },
    });
    const polia: Vec = [150, 152];
    out.push(
      anim({
        id: 'rosca-polia-baixa',
        enquadramento: [-20, -24, 280, 210],
        descricao:
          'Rosca na polia baixa: em pé, de frente para a polia e cotovelos ao lado do corpo, flexiona os cotovelos sem mover os ombros e desce devagar até quase estender.',
        musculos: ['biceps'],
        equipamento: [
          P.estrutura([
            [170, PISO],
            [170, 0],
          ]),
          P.estrutura(
            [
              [156, 152],
              [170, 152],
            ],
            3,
          ),
          P.disco(polia, 4, 1),
          P.estrutura([
            [170, 2],
            [198, 2],
          ]),
          P.disco([196, 4], 4, 1),
          P.estrutura([
            [160, PISO],
            [214, PISO],
          ]),
          P.pilha(196, 96, 'maoProx', 1, polia, { ao: 3 }),
          P.cabo(polia, 'maoProx', { ao: 3 }),
          P.pegada(8, 'maoProx', { ao: 3 }),
        ],
        poses: [p(b(-10)), p(b(-130))],
        trilhos: [],
        setaLado: 1,
      }),
    );
  }
  // ======================= TREINO C =======================
  {
    // Leg press 45° (encosto a 25°, trilho a 45°)
    const H: Vec = [88, 128],
      T = -155;
    const s: Vec = [116.17, 67.38],
      e: Vec = [129.55, 53.92];
    const r = direcao(-45),
      n = direcao(45),
      f = direcao(-135);
    const R0 = somar(s, n, 30);
    const railA = somar(R0, r, -30),
      railB = somar(R0, r, 78);
    const padIni = somar(somar(H, costas(T), 14), dirT(T), -8);
    const padFim = somar(padIni, dirT(T), 86);
    const yPad = (x: number) =>
      padIni[1] + ((padIni[0] - x) * (padFim[1] - padIni[1])) / (padIni[0] - padFim[0]);
    const plato0 = somar(s, r, 7.5);
    out.push(
      anim({
        id: 'leg-press-45',
        descricao:
          'Leg press 45°: com as costas e o quadril apoiados no encosto, empurra a plataforma estendendo os joelhos sem travar e volta devagar até um pouco antes de 90 graus.',
        musculos: ['quadriceps', 'gluteos'],
        equipamento: [
          P.estrutura([
            [14, PISO],
            [214, PISO],
          ]),
          P.estrutura([
            [30, yPad(30) + 5],
            [30, PISO],
          ]),
          P.estrutura([
            [78, yPad(78) + 5],
            [78, PISO],
          ]),
          P.estrutura(
            [
              [30, PISO - 22],
              [78, yPad(78) + 8],
            ],
            3,
          ),
          P.estrutura([
            [railA[0], railA[1]],
            [railA[0], PISO],
          ]),
          P.estrutura([
            [railB[0], railB[1]],
            [railB[0], PISO],
          ]),
          P.estrutura([[84, yPad(84) + 6], railA], 3.5),
          P.estrutura([railA, railB], 3),
          P.estrutura([somar(railA, n, 5), somar(railB, n, 5)], 3),
          P.estofado([padIni, padFim], 10),
          P.disco([97, 132], 3, 1),
          { peca: 'carroTrilho', segue: 'peProx', params: { angulo: -45, trilho: 30 } },
        ],
        poses: [
          poseL(H, T, 8, { alvo: [97, 131], abs: 10 }, { alvo: s, abs: -135 }),
          poseL(H, T, 8, { alvo: [97, 131], abs: 10 }, { alvo: e, abs: -135 }),
        ],
        trilhos: ['peProx', 'peDist'],
        colisores: [
          colisorEncosto(H, T, [
            'quadril',
            'ombro',
            'cabeca',
            'joelhoProx',
            'joelhoDist',
            'cotoveloProx',
            'cotoveloDist',
          ]),
          {
            nome: 'plataforma',
            a: rv(somar(plato0, f, -20)),
            b: rv(somar(plato0, f, 30)),
            ladoProibido: 1,
            segue: 'peProx',
            pontos: ['quadril', 'joelhoProx', 'joelhoDist', 'maoProx', 'cabeca'],
          },
        ],
        setaLado: 1,
      }),
    );
  }
  {
    // Cadeira extensora
    const H: Vec = [80, 112],
      T = -95;
    const knee: Vec = [124, 112];
    const perna = (k: number): Perna => ({ quadril: r1(0 - T), joelho: k, tornozelo: -90 });
    const braco = poseL(H, T, 0, { alvo: [86, 114], abs: 60 }, perna(90)).bracoProx;
    const p = (k: number): Pose => ({
      raiz: H,
      tronco: T,
      cabeca: 0,
      bracoProx: braco,
      bracoDist: { ...braco },
      pernaProx: perna(k),
      pernaDist: { ...perna(k) },
    });
    out.push(
      anim({
        id: 'cadeira-extensora',
        descricao:
          'Cadeira extensora: sentado com as costas apoiadas e o rolo à frente das canelas, estende os joelhos até quase esticar, segura um instante e desce devagar.',
        musculos: ['quadriceps'],
        equipamento: [
          P.estofado([
            [H[0] - 14, 125.5],
            [knee[0] - 3, 125.5],
          ]),
          P.estrutura([
            [H[0] + 8, 130],
            [H[0] + 8, PISO],
          ]),
          P.estrutura([
            [H[0] - 10, PISO],
            [H[0] + 30, PISO],
          ]),
          P.estofado([
            somar(somar(H, costas(T), 14), dirT(T), -4),
            somar(somar(somar(H, costas(T), 14), dirT(T), -4), dirT(T), 60),
          ]),
          P.estrutura(
            [
              [44, PISO],
              [44, 60],
              [60, 60],
            ],
            3.5,
          ),
          P.pilha(24, 110, 'peProx', 0.45),
          P.alavanca(knee, 'peProx', { ao: -4, perp: -9 }, 3.5),
          P.disco(knee, 4, 1, true),
          P.pegada(5, 'peProx', { ao: -4, perp: -9 }, true),
        ],
        poses: [p(90), p(10)],
        trilhos: [],
        colisores: [colisorAssento(121, 50, 120)],
        setaLado: 1,
        setaEfetor: 'peProx',
      }),
    );
  }
  {
    // Mesa flexora (deitado de bruços)
    const H: Vec = [110, 110],
      T = 0;
    const perna = (k: number): Perna => ({ quadril: 180, joelho: k, tornozelo: -90 });
    const braco = {
      ...poseL(H, T, 0, { alvo: [184, 128], abs: 90 }, perna(0)).bracoProx,
      punho: 0,
    };
    const p = (k: number): Pose => ({
      raiz: H,
      tronco: T,
      cabeca: 0,
      bracoProx: braco,
      bracoDist: { ...braco },
      pernaProx: perna(k),
      pernaDist: { ...perna(k) },
    });
    const knee: Vec = [66, 110];
    out.push(
      anim({
        id: 'mesa-flexora',
        descricao:
          'Mesa flexora: deitado de bruços com os joelhos logo após a borda do banco e o rolo acima dos calcanhares, flexiona os joelhos trazendo o rolo em direção ao glúteo e desce devagar.',
        musculos: ['posterior'],
        equipamento: [
          P.estofado(
            [
              [72, 124.5],
              [196, 124.5],
            ],
            9,
          ),
          P.estrutura([
            [90, 130],
            [90, PISO],
          ]),
          P.estrutura([
            [170, 130],
            [170, PISO],
          ]),
          P.estrutura([
            [60, PISO],
            [200, PISO],
          ]),
          P.estrutura(
            [
              [184, 128],
              [184, 142],
            ],
            3,
          ),
          P.estrutura(
            [
              [58, PISO],
              [58, 118],
            ],
            3.5,
          ),
          P.alavanca(knee, 'peProx', { ao: -3, perp: 8.5 }, 3.5),
          P.disco(knee, 4, 1, true),
          P.pegada(5, 'peProx', { ao: -3, perp: 8.5 }, true),
          P.pilha(226, 112, 'peProx', 0.3),
        ],
        poses: [p(0), p(100)],
        trilhos: [],
        colisores: [
          {
            nome: 'banco',
            a: [70, 120],
            b: [196, 120],
            ladoProibido: 1,
            pontos: ['quadril', 'ombro', 'cabeca'],
          },
        ],
        setaLado: -1,
        setaEfetor: 'peProx',
      }),
    );
  }
  const frontalSentado = (thigh: number, braco: Braco): Pose => {
    const perna: Perna = { quadril: 90, joelho: 90, tornozelo: -90, proj: [thigh, 1, 0.35] };
    return {
      raiz: [120, 116],
      tronco: -90,
      cabeca: 0,
      bracoProx: braco,
      bracoDist: { ...braco },
      pernaProx: perna,
      pernaDist: { ...perna },
    };
  };
  const bracosAoLado: Braco = { ombro: 172, cotovelo: -20, punho: 0 };
  const pecasAbdAd = (perpFora: number): PecaEquipamento[] => [
    { peca: 'assentoFrontal', x: 120, y: 125, params: { topo: 56 } },
    P.pilha(22, 104, 'peProx', 0.35),
    P.alavanca([130, 146], 'peProx', { ao: -36, perp: -perpFora }, 3),
    P.alavanca([110, 146], 'peDist', { ao: -36, perp: perpFora }, 3),
    P.pegada(6, 'peProx', { ao: -36, perp: -perpFora }, true),
    P.pegada(6, 'peDist', { ao: -36, perp: perpFora }, true),
    P.pegada(1, 'maoProx', { ao: 2 }),
    P.pegada(1, 'maoDist', { ao: 2 }),
  ];
  {
    // Cadeira abdutora (frontal)
    out.push(
      anim({
        id: 'cadeira-abdutora',
        vista: 'frontal',
        descricao:
          'Cadeira abdutora vista de frente: sentado com as costas apoiadas e as almofadas por fora dos joelhos, abre as pernas de forma controlada e volta devagar.',
        musculos: ['gluteos'],
        equipamento: pecasAbdAd(8),
        poses: [frontalSentado(0.12, bracosAoLado), frontalSentado(0.6, bracosAoLado)],
        trilhos: [],
        setaLado: -1,
        setaEfetor: 'peProx',
      }),
    );
  }
  {
    // Panturrilha sentado (a ponta do pé fica fixa na plataforma)
    const H: Vec = [80, 108],
      T = -90;
    const bola: Vec = [138, 150];
    const tornozelo = (f: number): Vec => {
      const [c, s] = direcao(f);
      return [bola[0] - (14 * c - 4.6 * s), bola[1] - (14 * s + 4.6 * c)];
    };
    const mao = { alvo: [114, 100] as Vec, abs: 20 };
    const poses = [-20, 2.5, 25].map((f) => poseL(H, T, 0, mao, { alvo: tornozelo(f), abs: f }));
    out.push(
      anim({
        id: 'panturrilha-sentado',
        descricao:
          'Panturrilha sentado: com a ponta dos pés na plataforma e a almofada sobre as coxas, sobe os calcanhares o máximo possível, segura um instante e desce até alongar.',
        musculos: ['panturrilha'],
        equipamento: [
          ...bancoLateral(H, T, { semEncosto: true, assentoY: 121.5 }),
          P.estrutura(
            [
              [124, 152],
              [152, 152],
            ],
            4,
          ),
          P.estrutura(
            [
              [148, 152],
              [148, PISO],
            ],
            3,
          ),
          P.estrutura(
            [
              [160, PISO],
              [160, 92],
            ],
            4,
          ),
          P.alavanca([160, 92], 'peProx', { ao: -52 }, 3.5),
          P.pegada(6, 'peProx', { ao: -52, perp: 0 }, true, { horizontal: 1 }),
          P.pegada(7, 'peProx', { ao: -52 }, true, { dx: 26 }),
        ],
        poses,
        trilhos: [],
        colisores: [colisorAssento(117, 50, 104)],
        setaLado: -1,
        setaEfetor: 'peProx',
      }),
    );
  }
  // ======================= OUTROS =======================
  {
    // Cadeira adutora (frontal)
    out.push(
      anim({
        id: 'cadeira-adutora',
        vista: 'frontal',
        descricao:
          'Cadeira adutora vista de frente: sentado com as costas apoiadas e as almofadas por dentro dos joelhos, fecha as pernas de forma controlada e abre devagar até um alongamento confortável.',
        musculos: ['adutores'],
        equipamento: pecasAbdAd(-8),
        poses: [frontalSentado(0.6, bracosAoLado), frontalSentado(0.14, bracosAoLado)],
        trilhos: [],
        setaLado: 1,
        setaEfetor: 'peProx',
      }),
    );
  }
  {
    // Abdominal na máquina
    const H: Vec = [80, 116];
    const braco: Braco = { ombro: 155, cotovelo: -120, punho: 0 };
    const perna = (T: number): Perna => {
      const base = poseL(H, -95, 0, { alvo: [70, 70], abs: 0 } as unknown as AlvoIK, {
        alvo: [130, 158],
        abs: 0,
      }).pernaProx;
      return { ...base, quadril: r1(base.quadril + (-95 - T)) };
    };
    const p = (T: number): Pose => ({
      raiz: H,
      tronco: T,
      cabeca: 0,
      bracoProx: braco,
      bracoDist: { ...braco },
      pernaProx: perna(T),
      pernaDist: { ...perna(T) },
    });
    out.push(
      anim({
        id: 'abdominal-maquina',
        descricao:
          'Abdominal na máquina: sentado segurando as pegadas, enrola o tronco à frente soltando o ar e volta devagar sem soltar a tensão.',
        musculos: ['abdomen'],
        equipamento: [
          ...bancoLateral(H, -95, { encosto: 40 }),
          P.estrutura([
            [44, PISO],
            [44, 70],
            [58, 70],
          ]),
          P.disco([58, 70], 4, 1),
          P.alavanca([58, 70], 'maoProx', { ao: 2 }, 3.5),
          P.pegada(1, 'maoProx', { ao: 2 }),
          P.pilha(20, 112, 'maoProx', 0.5),
        ],
        poses: [p(-95), p(-67)],
        trilhos: [],
        colunaMovel: {
          maxGraus: 30,
          justificativa:
            'A flexão do tronco é o próprio movimento. O rig tem um só segmento de tronco, então a flexão da coluna aparece como rotação do tronco sobre o quadril, limitada a 28°.',
        },
        colisores: [colisorAssento(125, 40, 110)],
        setaLado: -1,
        setaEfetor: 'maoProx',
      }),
    );
  }

  // ======================= FASE 2a: halteres, barra livre, barra fixa e peso corporal =======================
  const EM_PE: [number, number, number, number] = [-20, -24, 280, 210];
  const banco = (x0: number, x1: number, y: number): PecaEquipamento[] => [
    P.estofado(
      [
        [x0, y + 4.5],
        [x1, y + 4.5],
      ],
      9,
    ),
    P.estrutura([
      [x0 + 10, y + 9],
      [x0 + 10, PISO],
    ]),
    P.estrutura([
      [x1 - 10, y + 9],
      [x1 - 10, PISO],
    ]),
  ];
  const colchonete = (x0: number, x1: number): PecaEquipamento =>
    P.estofado(
      [
        [x0, 162.5],
        [x1, 162.5],
      ],
      3,
    );
  const supinoLivre = (id: string, pegada: number, extra: PecaEquipamento[], nome: string) => {
    const H: Vec = [140, 112],
      T = 180,
      pe = { alvo: [172, 158] as Vec, abs: 0 };
    out.push(
      anim({
        id,
        descricao: `${nome}: deitado no banco com os pés no chão, empurra o peso do peito para cima até quase estender os cotovelos e desce devagar.`,
        musculos: ['peitoral', 'triceps'],
        equipamento: [...extra, ...banco(58, 150, 122), P.pegada(pegada, 'maoProx', { ao: 3 })],
        poses: [
          poseL(H, T, 0, { alvo: [100, 96], abs: -90 }, pe),
          poseL(H, T, 0, { alvo: [96, 58], abs: -90 }, pe),
        ],
        trilhos: ['maoProx', 'maoDist'],
        colisores: [
          {
            nome: 'banco',
            a: [58, 122],
            b: [150, 122],
            ladoProibido: 1,
            pontos: ['quadril', 'ombro', 'cabeca'],
          },
        ],
        setaLado: 1,
      }),
    );
  };
  supinoLivre('supino-reto-halteres', 9, [], 'Supino reto com halteres');
  supinoLivre(
    'supino-reto-barra',
    10,
    [
      P.estrutura(
        [
          [64, PISO],
          [64, 44],
          [72, 44],
        ],
        3.5,
      ),
      P.estrutura([
        [56, PISO],
        [72, PISO],
      ]),
    ],
    'Supino reto com barra',
  );

  {
    // Flexão de braços: mãos e pés presos, o corpo gira em bloco sobre os pés
    const W: Vec = [150, 160],
      A: Vec = [18.4, 143];
    const pose = (S: Vec): Pose => {
      const T = r2((Math.atan2(S[1] - A[1], S[0] - A[0]) * 180) / Math.PI);
      const H = somar(S, direcao(T), -L.tronco);
      return poseL(H, T, 0, { alvo: W, abs: 6 }, { alvo: A, abs: 100 });
    };
    out.push(
      anim({
        id: 'flexao-de-bracos',
        descricao:
          'Flexão de braços: com as mãos no chão e o corpo em linha reta da cabeça aos pés, desce o peito em direção ao chão e empurra de volta sem travar os cotovelos.',
        musculos: ['peitoral', 'triceps'],
        equipamento: [colchonete(10, 200)],
        poses: [pose([150, 105]), pose([153.5, 120.5]), pose([155.2, 136])],
        trilhos: ['maoProx', 'maoDist', 'peProx', 'peDist'],
        troncoInclina: {
          maxGraus: 15,
          justificativa:
            'O corpo inteiro gira como uma prancha rígida sobre a ponta dos pés: o tronco muda de inclinação, mas a coluna e o quadril ficam alinhados.',
        },
        setaLado: 1,
      }),
    );
  }
  const remadaCurvada = (id: string, pegada: number, nome: string) => {
    const H: Vec = [80, 74.8],
      T = -45;
    const perna: Perna = { quadril: r1(70 - T), joelho: 25, tornozelo: -95 };
    const p = (alvo: Vec, abs: number) => ({ ...poseL(H, T, 0, { alvo, abs }, perna) });
    out.push(
      anim({
        id,
        descricao: `${nome}: em pé com o tronco inclinado pelo quadril e a coluna neutra, puxa o peso em direção ao quadril levando os cotovelos para trás e desce até estender os braços.`,
        musculos: ['dorsal', 'biceps'],
        equipamento: [P.pegada(pegada, 'maoProx', { ao: 3 })],
        poses: [p([118, 92], 90), p([100, 72], 70)],
        trilhos: ['maoProx', 'maoDist'],
        setaLado: 1,
      }),
    );
  };
  remadaCurvada('remada-curvada-halteres', 9, 'Remada curvada com halteres');
  remadaCurvada('remada-curvada-barra', 10, 'Remada curvada com barra');

  {
    // Barra fixa: mãos presas na barra, o corpo sobe
    const W: Vec = [116, -38];
    const perna: Perna = { quadril: 170, joelho: 70, tornozelo: -80 };
    const p = (S: Vec, T: number): Pose => {
      const H = somar(S, direcao(T), -L.tronco);
      return poseL(H, T, 0, { alvo: W, abs: -90 }, perna);
    };
    out.push(
      anim({
        id: 'barra-fixa',
        enquadramento: [-30, -60, 300, 225],
        descricao:
          'Barra fixa: pendurado com as mãos um pouco além da largura dos ombros, puxa o corpo levando os cotovelos para baixo até o queixo chegar perto da barra e desce devagar.',
        musculos: ['dorsal', 'biceps'],
        equipamento: [
          P.estrutura(
            [
              [116, -44],
              [200, -44],
              [200, PISO],
            ],
            4,
          ),
          P.disco([116, -44], 3.2, 1),
        ],
        poses: [p([110, 15], -92), p([106, -12], -100)],
        trilhos: ['maoProx', 'maoDist'],
        troncoInclina: {
          maxGraus: 10,
          justificativa:
            'Ao puxar, o corpo inclina levemente para trás (cerca de 8°) para o rosto passar à frente da barra; a coluna fica neutra.',
        },
        setaLado: -1,
      }),
    );
  }
  {
    // Desenvolvimento com halteres (banco com encosto)
    const H: Vec = [80, 116],
      T = -95,
      pe = { alvo: [132, 158] as Vec, abs: 0 };
    out.push(
      anim({
        id: 'desenvolvimento-halteres',
        enquadramento: [-8, -16, 256, 192],
        descricao:
          'Desenvolvimento com halteres: sentado com as costas apoiadas, empurra os halteres da altura dos ombros para cima até quase estender os cotovelos e desce com controle.',
        musculos: ['deltoide', 'triceps'],
        equipamento: [...bancoLateral(H, T, { encosto: 62 }), P.pegada(9, 'maoProx', { ao: 3.5 })],
        poses: [
          poseL(H, T, 0, { alvo: [92, 63], abs: -90 }, pe),
          poseL(H, T, 0, { alvo: [84, 9], abs: -90 }, pe),
        ],
        trilhos: ['maoProx', 'maoDist'],
        colisores: [
          colisorEncosto(H, T, ['quadril', 'ombro', 'cabeca', 'maoProx', 'maoDist']),
          colisorAssento(125, 40, 120),
        ],
        setaLado: 1,
      }),
    );
  }
  {
    // Elevação lateral com halteres (frontal, em pé)
    const perna: Perna = { quadril: 180, joelho: 4, tornozelo: -94, proj: [1, 1, 0.35] };
    const b = (o: number): Braco => ({ ombro: o, cotovelo: -15, punho: 0 });
    const p = (br: Braco): Pose => ({
      raiz: [120, 72],
      tronco: -90,
      cabeca: 0,
      bracoProx: br,
      bracoDist: { ...br },
      pernaProx: perna,
      pernaDist: { ...perna },
    });
    out.push(
      anim({
        id: 'elevacao-lateral-halteres',
        vista: 'frontal',
        enquadramento: EM_PE,
        descricao:
          'Elevação lateral com halteres vista de frente: em pé, eleva os braços pelos lados com os cotovelos levemente flexionados até a linha dos ombros e desce devagar.',
        musculos: ['deltoide'],
        equipamento: [P.pegada(11, 'maoProx', { ao: 3 }), P.pegada(11, 'maoDist', { ao: 3 })],
        poses: [p(b(168)), p(b(92))],
        trilhos: [],
        setaLado: 1,
      }),
    );
  }
  const roscaEmPe = (id: string, pegada: number, nome: string) => {
    const A: Vec = [90, 158];
    const knee = somar(A, direcao(92), -L.canela);
    const H = somar(knee, direcao(86), -L.coxa);
    const T = -90;
    const perna: Perna = { quadril: r1(86 - T), joelho: 6, tornozelo: -92 };
    const b = (c: number): Braco => ({ ombro: r1(92 - T), cotovelo: c, punho: 0 });
    const p = (br: Braco): Pose => ({
      raiz: rv(H),
      tronco: T,
      cabeca: 0,
      bracoProx: br,
      bracoDist: { ...br },
      pernaProx: perna,
      pernaDist: { ...perna },
    });
    out.push(
      anim({
        id,
        enquadramento: EM_PE,
        descricao: `${nome}: em pé com os cotovelos ao lado do corpo, flexiona os cotovelos trazendo o peso em direção aos ombros sem mover os ombros e desce devagar.`,
        musculos: ['biceps'],
        equipamento: [P.pegada(pegada, 'maoProx', { ao: 3 })],
        poses: [p(b(-10)), p(b(-130))],
        trilhos: [],
        setaLado: 1,
      }),
    );
  };
  roscaEmPe('rosca-halteres', 9, 'Rosca com halteres');
  roscaEmPe('rosca-direta-barra', 10, 'Rosca direta com barra');

  {
    // Tríceps francês com halter (sentado)
    const H: Vec = [80, 116],
      T = -90;
    const perna = poseL(H, T, 0, { alvo: [60, 60], abs: 0 } as unknown as AlvoIK, {
      alvo: [130, 158],
      abs: 0,
    }).pernaProx;
    const b = (c: number): Braco => ({ ombro: -5, cotovelo: c, punho: 0 });
    const p = (br: Braco): Pose => ({
      raiz: H,
      tronco: T,
      cabeca: 0,
      bracoProx: br,
      bracoDist: { ...br },
      pernaProx: perna,
      pernaDist: { ...perna },
    });
    out.push(
      anim({
        id: 'triceps-frances-halter',
        enquadramento: [-8, -16, 256, 192],
        descricao:
          'Tríceps francês com halter: sentado com as costas retas e os cotovelos apontando para cima, desce o halter atrás da cabeça e estende os braços de volta sem travar.',
        musculos: ['triceps'],
        equipamento: [...bancoLateral(H, T, { encosto: 34 }), P.pegada(11, 'maoProx', { ao: 3 })],
        poses: [p(b(-140)), p(b(-15))],
        trilhos: [],
        colisores: [colisorAssento(125, 40, 120)],
        setaLado: -1,
      }),
    );
  }
  {
    // Agachamento goblet: pés presos, quadril para trás e para baixo
    const A: Vec = [100, 158];
    const braco: Braco = { ombro: 150, cotovelo: -150, punho: 0 };
    const p = (T: number, canela: number, coxa: number): Pose => {
      const knee = somar(A, direcao(canela), -L.canela);
      const H = somar(knee, direcao(coxa), -L.coxa);
      const base = poseL(H, T, 0, { alvo: [0, 0], abs: 0 } as unknown as AlvoIK, {
        alvo: A,
        abs: 0,
      });
      return { ...base, raiz: rv(H), bracoProx: braco, bracoDist: { ...braco } };
    };
    out.push(
      anim({
        id: 'agachamento-goblet',
        enquadramento: EM_PE,
        descricao:
          'Agachamento goblet: em pé segurando o halter junto ao peito, desce levando o quadril para trás e para baixo com os calcanhares no chão e a coluna neutra, e sobe empurrando o chão.',
        musculos: ['quadriceps', 'gluteos'],
        equipamento: [P.pegada(11, 'maoProx', { ao: 3 })],
        poses: [p(-88, 92, 88), p(-70, 101, 49), p(-52, 110, 10)],
        trilhos: ['peProx', 'peDist'],
        troncoInclina: {
          maxGraus: 40,
          justificativa:
            'No agachamento o tronco inclina à frente pelo quadril (cerca de 36°) para manter o equilíbrio sobre os pés; a coluna permanece neutra.',
        },
        setaLado: 1,
      }),
    );
  }
  {
    // Stiff (romeno): dobradiça de quadril com joelhos levemente flexionados
    const A: Vec = [100, 158];
    const p = (T: number, canela: number, coxa: number): Pose => {
      const knee = somar(A, direcao(canela), -L.canela);
      const H = somar(knee, direcao(coxa), -L.coxa);
      const braco: Braco = { ombro: r1(90 - T), cotovelo: -5, punho: 0 };
      const base = poseL(H, T, 0, { alvo: [0, 0], abs: 0 } as unknown as AlvoIK, {
        alvo: A,
        abs: 0,
      });
      return { ...base, raiz: rv(H), bracoProx: braco, bracoDist: { ...braco } };
    };
    out.push(
      anim({
        id: 'stiff',
        enquadramento: EM_PE,
        descricao:
          'Stiff: em pé com os joelhos levemente flexionados, inclina o tronco à frente levando o quadril para trás com a coluna neutra, desce o peso rente às pernas e sobe contraindo os glúteos.',
        musculos: ['posterior', 'gluteos'],
        equipamento: [P.pegada(9, 'maoProx', { ao: 3 })],
        poses: [p(-88, 92, 82), p(-66, 93.5, 73.5), p(-45, 95, 65)],
        trilhos: ['peProx', 'peDist'],
        troncoInclina: {
          maxGraus: 45,
          justificativa:
            'O stiff é uma dobradiça de quadril: o tronco inclina cerca de 43° pelo quadril, com a coluna neutra o tempo todo.',
        },
        setaLado: 1,
      }),
    );
  }
  {
    // Elevação pélvica: ombros e pés presos no chão, o quadril sobe
    const S: Vec = [50, 152],
      A: Vec = [140, 158];
    const p = (T: number): Pose => {
      const H = somar(S, direcao(T), -L.tronco);
      const braco: Braco = { ombro: r1(normalizar(0 - T)), cotovelo: 0, punho: 0 };
      const base = poseL(
        H,
        T,
        Math.min(15, 180 - T),
        { alvo: [0, 0], abs: 0 } as unknown as AlvoIK,
        { alvo: A, abs: 0 },
      );
      return { ...base, raiz: rv(H), bracoProx: braco, bracoDist: { ...braco } };
    };
    out.push(
      anim({
        id: 'elevacao-pelvica',
        descricao:
          'Elevação pélvica: deitado de costas com os joelhos flexionados e os pés no chão, sobe o quadril contraindo os glúteos até alinhar coxas e tronco e desce devagar.',
        musculos: ['gluteos', 'posterior'],
        equipamento: [colchonete(14, 176)],
        poses: [p(180), p(169), p(158)],
        trilhos: ['peProx', 'peDist'],
        troncoInclina: {
          maxGraus: 22,
          justificativa:
            'Ao subir o quadril, a linha ombro-quadril inclina 22° com os ombros apoiados no chão; o movimento é de extensão do quadril com a coluna neutra.',
        },
        setaLado: 1,
      }),
    );
  }
  {
    // Panturrilha em pé no degrau (a ponta do pé fica fixa)
    const B: Vec = [108, 148];
    const braco: Braco = { ombro: 120, cotovelo: -40, punho: 0 };
    const p = (f: number): Pose => {
      const [c, s] = direcao(f);
      const ankle: Vec = [B[0] - (14 * c - 4.6 * s), B[1] - (14 * s + 4.6 * c)];
      const H = somar(somar(ankle, direcao(91), -L.canela), direcao(89), -L.coxa);
      const perna: Perna = { quadril: 179, joelho: 2, tornozelo: r1(f - 91) };
      return {
        raiz: rv(H),
        tronco: -90,
        cabeca: 0,
        bracoProx: braco,
        bracoDist: { ...braco },
        pernaProx: perna,
        pernaDist: { ...perna },
      };
    };
    const maoX = 0;
    void maoX;
    out.push(
      anim({
        id: 'panturrilha-em-pe',
        enquadramento: EM_PE,
        descricao:
          'Panturrilha em pé no degrau: com a ponta dos pés na borda do degrau e as mãos num apoio, desce os calcanhares até alongar e sobe o máximo possível.',
        musculos: ['panturrilha'],
        equipamento: [
          P.estofado(
            [
              [52, 156],
              [108, 156],
            ],
            14,
          ),
          P.estrutura(
            [
              [146, PISO],
              [146, 20],
            ],
            3.5,
          ),
        ],
        poses: [p(-19), p(3), p(25)],
        trilhos: [],
        setaLado: -1,
        setaEfetor: 'peProx',
      }),
    );
  }
  {
    // Abdominal no solo
    const H: Vec = [110, 152];
    const braco: Braco = { ombro: 150, cotovelo: -150, punho: 0 };
    const p = (T: number): Pose => {
      const base = poseL(H, T, 10, { alvo: [0, 0], abs: 0 } as unknown as AlvoIK, {
        alvo: [150, 158],
        abs: 0,
      });
      return { ...base, bracoProx: braco, bracoDist: { ...braco } };
    };
    out.push(
      anim({
        id: 'abdominal-solo',
        descricao:
          'Abdominal no solo: deitado de costas com os joelhos flexionados e os braços cruzados no peito, enrola o tronco tirando as escápulas do chão e volta devagar.',
        musculos: ['abdomen'],
        equipamento: [colchonete(14, 176)],
        poses: [p(180), p(-155)],
        trilhos: [],
        colunaMovel: {
          maxGraus: 25,
          justificativa:
            'A flexão do tronco é o próprio movimento. O rig tem um só segmento de tronco, então o enrolamento aparece como rotação do tronco sobre o quadril, limitada a 25°.',
        },
        setaLado: 1,
        setaEfetor: 'maoProx',
      }),
    );
  }
  // ======================= BLOCO 2e: variações =======================
  {
    // Cadeira flexora (sentado): mesma cadeira da extensora, rolo atrás dos tornozelos.
    const H: Vec = [80, 112],
      T = -95;
    const knee: Vec = [124, 112];
    const perna = (k: number): Perna => ({ quadril: r1(0 - T), joelho: k, tornozelo: -90 });
    const braco = poseL(H, T, 0, { alvo: [86, 114], abs: 60 }, perna(10)).bracoProx;
    const p = (k: number): Pose => ({
      raiz: H,
      tronco: T,
      cabeca: 0,
      bracoProx: braco,
      bracoDist: { ...braco },
      pernaProx: perna(k),
      pernaDist: { ...perna(k) },
    });
    out.push(
      anim({
        id: 'cadeira-flexora',
        descricao:
          'Cadeira flexora: sentado com as costas apoiadas, coxas presas pelo rolo de cima e o rolo de baixo atrás dos tornozelos, flexiona os joelhos levando os pés para trás e volta devagar até quase esticar.',
        musculos: ['posterior'],
        equipamento: [
          P.estofado([
            [H[0] - 14, 125.5],
            [knee[0] - 3, 125.5],
          ]),
          P.estrutura([
            [H[0] + 8, 130],
            [H[0] + 8, PISO],
          ]),
          P.estrutura([
            [H[0] - 10, PISO],
            [H[0] + 30, PISO],
          ]),
          P.estofado([
            somar(somar(H, costas(T), 14), dirT(T), -4),
            somar(somar(somar(H, costas(T), 14), dirT(T), -4), dirT(T), 60),
          ]),
          // rolo de cima, sobre as coxas perto dos joelhos
          P.estofado(
            [
              [knee[0] - 24, 102.5],
              [knee[0] - 6, 102.5],
            ],
            7,
            true,
          ),
          P.estrutura(
            [
              [44, PISO],
              [44, 60],
              [60, 60],
            ],
            3.5,
          ),
          P.pilha(24, 110, 'peProx', 0.45),
          P.alavanca(knee, 'peProx', { ao: -4, perp: 9 }, 3.5),
          P.disco(knee, 4, 1, true),
          P.pegada(5, 'peProx', { ao: -4, perp: 9 }, true),
        ],
        poses: [p(15), p(95)],
        trilhos: [],
        colisores: [colisorAssento(121, 50, 120)],
        setaLado: -1,
        setaEfetor: 'peProx',
      }),
    );
  }
  {
    // Crucifixo na polia (crossover), visto de frente, em pé
    const perna: Perna = { quadril: 180, joelho: 4, tornozelo: -94, proj: [1, 1, 0.35] };
    const bracoIni: Braco = { ombro: 82, cotovelo: -15, punho: 0, proj: [1, 1, 1] };
    const bracoFim: Braco = { ombro: 200, cotovelo: -15, punho: 0, proj: [0.55, 0.55, 0.6] };
    const p = (b: Braco): Pose => ({
      raiz: [120, 72],
      tronco: -90,
      cabeca: 0,
      bracoProx: b,
      bracoDist: { ...b },
      pernaProx: perna,
      pernaDist: { ...perna },
    });
    out.push(
      anim({
        id: 'crossover-polia',
        vista: 'frontal',
        enquadramento: EM_PE,
        descricao:
          'Crucifixo na polia visto de frente: em pé entre as polias altas, traz as mãos em arco, de cima e de fora, até se encontrarem à frente do corpo, com os cotovelos levemente flexionados, e abre devagar até a linha dos ombros.',
        musculos: ['peitoral'],
        equipamento: [
          P.estrutura([
            [214, PISO],
            [214, -6],
          ]),
          P.estrutura([
            [26, PISO],
            [26, -6],
          ]),
          P.disco([208, -2], 4, 1),
          P.disco([32, -2], 4, 1),
          P.cabo([208, -2], 'maoProx', { ao: 3 }),
          P.cabo([32, -2], 'maoDist', { ao: 3 }),
          P.pegada(0, 'maoProx', { ao: 3 }),
          P.pegada(0, 'maoDist', { ao: 3 }),
        ],
        poses: [p(bracoIni), p(bracoFim)],
        trilhos: [],
        setaLado: -1,
      }),
    );
  }
  // ======================= BLOCO 2g: padrões novos =======================
  {
    // Face pull na polia (em pé, polia alta à frente): ombro posterior, cotovelos altos.
    const A: Vec = [84, 158];
    const knee = somar(A, direcao(92), -L.canela);
    const H = somar(knee, direcao(86), -L.coxa);
    const T = -92;
    const perna: Perna = { quadril: r1(86 - T), joelho: 6, tornozelo: -92 };
    const ombro = somar(H, direcao(T), L.tronco);
    const polia: Vec = [204, 30];
    const cotoveloAlto: Braco = { ombro: r1(0 - T), cotovelo: -60, punho: 0, proj: [0.3, 0.7, 1] };
    const pose = (b: Braco): Pose => ({
      raiz: rv(H),
      tronco: T,
      cabeca: 0,
      bracoProx: b,
      bracoDist: { ...b },
      pernaProx: perna,
      pernaDist: { ...perna },
    });
    void ombro;
    out.push(
      anim({
        id: 'face-pull-polia',
        enquadramento: EM_PE,
        descricao:
          'Face pull na polia: em pé, de frente para a polia alta, puxa a corda em direção ao rosto com os cotovelos altos e abertos, aproximando as escápulas, e estende os braços devagar.',
        musculos: ['deltoide'],
        equipamento: [
          P.estrutura([
            [214, PISO],
            [214, 20],
            [200, 20],
          ]),
          P.disco(polia, 4, 1),
          P.estrutura([
            [196, PISO],
            [232, PISO],
          ]),
          P.cabo(polia, 'maoProx', { ao: 4 }),
          P.pegada(2, 'maoProx', { ao: 4 }),
        ],
        // Início: braços estendidos à frente, na altura dos ombros. Fim: braço na horizontal e
        // aberto para o lado (projeção curta), antebraço vertical até a altura do rosto.
        poses: [pose({ ombro: r1(-4 - T), cotovelo: -6, punho: 0 }), pose(cotoveloAlto)],
        trilhos: [],
        setaLado: -1,
      }),
    );
  }
  {
    // Hiperextensão no banco 45° (deitado de bruços, pernas presas): extensão de quadril até
    // alinhar o tronco às pernas, sem passar da linha.
    const H: Vec = [116, 84];
    const COXA = 135; // pernas descem para a esquerda, a 45°
    const perna = (T: number): Perna => ({ quadril: r1(COXA - T), joelho: 4, tornozelo: -94 });
    const braco: Braco = { ombro: 150, cotovelo: -140, punho: 0 }; // braços cruzados no peito
    const p = (T: number): Pose => ({
      raiz: H,
      tronco: T,
      cabeca: 0,
      bracoProx: braco,
      bracoDist: { ...braco },
      pernaProx: perna(T),
      pernaDist: { ...perna(T) },
    });
    const frente = direcao(COXA - 90); // lado da frente das coxas (para o banco)
    const quadrilPad = somar(H, frente, 10);
    const knee = somar(H, direcao(COXA), L.coxa);
    const tornozelo = somar(knee, direcao(COXA), L.canela);
    out.push(
      anim({
        id: 'hiperextensao-45',
        descricao:
          'Hiperextensão no banco 45°: de bruços com o quadril apoiado na almofada e os tornozelos presos, desce o tronco dobrando no quadril e sobe até alinhar o tronco com as pernas, sem arquear a lombar.',
        musculos: ['posterior', 'gluteos'],
        equipamento: [
          P.estofado(
            [somar(quadrilPad, direcao(COXA), -8), somar(quadrilPad, direcao(COXA), 22)],
            9,
          ),
          P.estofado(
            [
              somar(tornozelo, direcao(COXA + 90), 8),
              somar(somar(tornozelo, direcao(COXA + 90), 8), direcao(COXA), 6),
            ],
            7,
            true,
          ),
          P.estrutura([somar(quadrilPad, direcao(COXA), 22), [70, PISO]]),
          P.estrutura([
            [tornozelo[0] + 6, tornozelo[1] + 10],
            [tornozelo[0] + 6, PISO],
          ]),
          P.estrutura([
            [40, PISO],
            [150, PISO],
          ]),
        ],
        poses: [p(62), p(-45)],
        trilhos: [],
        troncoInclina: {
          maxGraus: 110,
          justificativa:
            'Na hiperextensão o movimento é a extensão do quadril: o tronco gira inteiro sobre o quadril, de dobrado até alinhado com as pernas, com a coluna neutra (sem arquear no fim).',
        },
        setaLado: -1,
      }),
    );
  }
  const dir = fileURLToPath(new URL('../../src/data/animacoes/', import.meta.url));
  for (const a of out) writeFileSync(`${dir}${a.id}.json`, JSON.stringify(a));
  console.log('gerados', out.length);
});
