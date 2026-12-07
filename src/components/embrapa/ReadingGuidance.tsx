import { BookOpen, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Reading } from '../../data/types';
import { useIntegrations, useReadingGuidance } from '../../hooks/queries';
import { formatNumber } from '../../lib/format';
import { SourceNote } from '../ui/Integration';
import { EmptyState, ErrorState, LoadingBlock } from '../ui/States';
import { QuestionItem } from './QuestionSearch';

/**
 * Liga a análise da imagem (YOLO ou análise de cor) ao conteúdo da Embrapa: para cada anomalia
 * detectada, as perguntas e respostas do livro de uva do RespondeAgro sobre o problema.
 */
export function ReadingGuidancePanel({ reading }: { reading: Reading }) {
  const hasAnomaly = reading.detections.some((d) => d.kind === 'anomalia');
  const integrations = useIntegrations();
  const configured = integrations.data?.embrapa.configured ?? false;
  const guidance = useReadingGuidance(reading.id, hasAnomaly && configured);

  if (!hasAnomaly || integrations.isPending) return null;

  return (
    <section className="card" aria-busy={guidance.isFetching}>
      <div className="card-head card-pad" style={{ marginBottom: 0 }}>
        <div>
          <h3 className="card-title">Orientações da Embrapa para esta análise</h3>
          <p className="card-sub">O que a Embrapa recomenda para os problemas encontrados na foto, segundo o livro 500 Perguntas 500 Respostas sobre uva.</p>
        </div>
      </div>
      {!configured ? (
        <div className="card-pad">
          <p className="muted">
            As orientações da Embrapa ainda não estão disponíveis.{' '}
            <Link to="/sobre#embrapa">Saiba mais</Link>
          </p>
        </div>
      ) : guidance.isPending ? (
        <LoadingBlock height={200} label="Buscando as orientações da Embrapa…" />
      ) : guidance.isError ? (
        <ErrorState error={guidance.error} onRetry={() => void guidance.refetch()} />
      ) : guidance.data.anomalies.length === 0 ? (
        <EmptyState icon={<ShieldCheck aria-hidden="true" />} title="Nenhum problema para consultar">
          {guidance.data.detail ?? 'Nenhum problema foi apontado com segurança nesta foto.'}
        </EmptyState>
      ) : (
        <>
          {guidance.data.anomalies.map((a) => (
            <div key={a.anomaly} className="card-pad">
              <h4 className="row" style={{ gap: 8, alignItems: 'center' }}>
                <span className={`badge badge-${a.severe ? 'critica' : 'atencao'}`}>{a.label}</span>
                <span className="muted small">
                  confiança {formatNumber(Math.round(a.confidence * 100))}% · busca “{a.query}” · {formatNumber(a.total)} {a.total === 1 ? 'resultado' : 'resultados'}
                </span>
              </h4>
              {a.items.length === 0 ? (
                <p className="muted small">
                  <BookOpen aria-hidden="true" /> O livro sobre uva não tem perguntas para este termo.
                </p>
              ) : (
                <ol className="qa-list">
                  {a.items.map((item) => (
                    <QuestionItem key={item.id} item={item} />
                  ))}
                </ol>
              )}
              <Link className="link small" to={`/uvas?q=${encodeURIComponent(a.query)}`}>
                Ver mais na aba Uvas
              </Link>
            </div>
          ))}
          <div className="card-pad">
            <SourceNote source={guidance.data.source} fetchedAt={guidance.data.fetchedAt} extra="a análise automática não substitui a avaliação de um engenheiro agrônomo" />
          </div>
        </>
      )}
    </section>
  );
}
