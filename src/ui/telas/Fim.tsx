import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { volumeTotalKg, type SerieRegistrada, type Sessao } from '../../core';
import { programas } from '../../data';
import { repo } from '../../storage';
import { Bigorna } from '../svg/Bigorna';
import { duracaoHumana, numero } from '../formato';

export function Fim() {
  const { id = '' } = useParams();
  const [dados, setDados] = useState<{ sessao: Sessao; series: SerieRegistrada[] } | null>(null);
  useEffect(() => {
    void repo.obterSessao(id).then(setDados);
  }, [id]);

  const dia = dados
    ? programas.find((p) => p.id === dados.sessao.programaId)?.dias[dados.sessao.dia]
    : undefined;

  return (
    <main className="tela tela--cheia centro" style={{ justifyContent: 'center' }}>
      <Bigorna expressao="comemorando" tamanho={160} titulo="Bigorna comemorando" />
      <div className="pilha centro" style={{ gap: 'var(--sp-1)' }}>
        <h1>Treino forjado.</h1>
        <p className="muted">{dia ? `${dia.titulo} · ${dia.foco}` : ''}</p>
      </div>
      {dados && (
        <div className="stats">
          <div className="card">
            <span className="num">{duracaoHumana(dados.sessao.duracaoSeg)}</span>
            <span className="rotulo">Tempo</span>
          </div>
          <div className="card">
            <span className="num">{dados.series.length}</span>
            <span className="rotulo">Séries</span>
          </div>
          <div className="card">
            <span className="num">{numero(volumeTotalKg(dados.series))}</span>
            <span className="rotulo">kg de volume</span>
          </div>
        </div>
      )}
      <p className="muted">Descanse, coma bem e durma. É aí que o músculo cresce.</p>
      <div className="rodape-fixo pilha" style={{ width: '100%' }}>
        <Link className="btn btn--principal" to="/" replace>
          Voltar ao início
        </Link>
        <Link className="btn btn--fantasma" to={`/historico/${id}`}>
          Ver detalhes
        </Link>
      </div>
    </main>
  );
}
