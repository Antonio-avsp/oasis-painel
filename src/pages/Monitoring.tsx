import { Activity, CircleAlert, Clock, MapPin, RefreshCw, Rss } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChartCard } from '../components/charts/ChartCard';
import { TimeSeriesChart } from '../components/charts/Charts';
import { PageHeader } from '../components/layout/PageHeader';
import { DeviceMap } from '../components/map/DeviceMap';
import { IntegrationPending, SourceNote } from '../components/ui/Integration';
import { EmptyState, ErrorState, LoadingBlock } from '../components/ui/States';
import { useAuth } from '../context/AuthContext';
import type { ThingSpeakFeed, ThingSpeakField, ThingSpeakPeriod } from '../data/types';
import { useThingSpeak } from '../hooks/queries';
import { formatDate, formatDateTime, formatNumber, formatRelative, formatTime } from '../lib/format';
import { chartableFields, fieldSeries, formatFieldValue, hoursSince, SERIES_COLORS, spansMultipleDays, timeLabel } from '../lib/thingspeak';
import { PERIOD_OPTIONS } from '../services/thingspeak';

const POSITION_SOURCE = {
  registro: 'Enviada pelo sensor a cada medição',
  campos: 'Enviada pelo sensor junto com as medições',
  canal: 'Posição fixa cadastrada',
} as const;

function NotConfigured({ admin }: { admin: boolean }) {
  return (
    <IntegrationPending
      title="O monitoramento ainda não está disponível"
      action={
        <Link to="/sobre#monitoramento" className="btn btn-secondary btn-sm">
          Como o monitoramento funciona
        </Link>
      }
    >
      {admin ? (
        <p>Os sensores do campo ainda não foram conectados à plataforma. Peça à equipe técnica para fazer a conexão; o passo a passo está na documentação do projeto.</p>
      ) : (
        <p>As medições do campo aparecerão aqui assim que os sensores forem conectados pelo administrador.</p>
      )}
    </IntegrationPending>
  );
}

function FieldCard({ field, color }: { field: ThingSpeakField; color: string }) {
  const value = field.numeric ? formatFieldValue(field.latest, field.unit) : (field.latestText ?? '-');
  return (
    <article className="card field-card" style={{ ['--series' as string]: color }}>
      <header>
        <h3>{field.name}</h3>
      </header>
      <strong className={`field-card-value ${field.numeric ? '' : 'is-text'}`}>{value}</strong>
      <dl>
        <div>
          <dt>Última medição</dt>
          <dd>{field.latestAt ? formatRelative(field.latestAt) : 'sem dados'}</dd>
        </div>
        {field.numeric && field.count > 0 && (
          <div>
            <dt>Mínima e máxima</dt>
            <dd>
              {formatFieldValue(field.min, field.unit)} a {formatFieldValue(field.max, field.unit)}
            </dd>
          </div>
        )}
      </dl>
    </article>
  );
}

/** Contagem regressiva até a próxima atualização automática. */
function useCountdown(updatedAt: number, seconds: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return Math.max(0, Math.ceil((updatedAt + seconds * 1000 - now) / 1000));
}

function ChannelView({ feed, period, onPeriod, updatedAt, fetching }: { feed: ThingSpeakFeed; period: ThingSpeakPeriod; onPeriod: (p: ThingSpeakPeriod) => void; updatedAt: number; fetching: boolean }) {
  const ch = feed.channel!;
  const next = useCountdown(updatedAt, feed.refreshSeconds);
  const withDay = spansMultipleDays(feed.entries);
  const labels = feed.entries.map((e) => timeLabel(e.createdAt, withDay));
  const charts = chartableFields(feed.fields);
  const textFields = feed.fields.filter((f) => !f.numeric);
  const age = hoursSince(feed.lastEntryAt);
  const colorOf = (key: string) => SERIES_COLORS[(Number(key.replace('field', '')) - 1) % SERIES_COLORS.length];

  return (
    <>
      <section className="card monitor-bar">
        <div className="monitor-channel">
          <span className="kpi-icon">
            <Rss aria-hidden="true" />
          </span>
          <div>
            <h2>{ch.name ?? 'Sensores do campo'}</h2>
            <p className="muted">
              {feed.lastEntryAt ? `Última medição ${formatRelative(feed.lastEntryAt)} (${formatDateTime(feed.lastEntryAt)})` : 'Sem medições no período'}
            </p>
          </div>
        </div>
        <div className="monitor-controls">
          <div className="segmented" role="group" aria-label="Período">
            {PERIOD_OPTIONS.map((o) => (
              <button key={o.value} aria-pressed={period === o.value} onClick={() => onPeriod(o.value)}>
                {o.label}
              </button>
            ))}
          </div>
          <span className="monitor-refresh" aria-live="polite">
            <RefreshCw className={fetching ? 'spin' : ''} aria-hidden="true" />
            {fetching ? 'Atualizando…' : `Atualizado às ${formatTime(new Date(updatedAt))} · próxima em ${next} s`}
          </span>
        </div>
      </section>

      {feed.stale && (
        <div className="notice notice-warn" role="alert">
          <CircleAlert />
          <span>
            Não foi possível atualizar agora. Mostrando os dados obtidos em {feed.fetchedAt ? formatDateTime(feed.fetchedAt) : '-'}.
          </span>
        </div>
      )}
      {age !== null && age > 24 && (
        <div className="notice notice-warn">
          <Clock />
          <span>Os sensores não enviam medições novas desde {formatDate(feed.lastEntryAt!)}. Verifique se o equipamento está ligado e conectado.</span>
        </div>
      )}

      {feed.fields.length === 0 ? (
        <section className="card">
          <EmptyState title="Nenhuma medição configurada">Os sensores ainda não informam o que medem. Peça ao administrador para revisar a configuração.</EmptyState>
        </section>
      ) : (
        <>
          <div className="field-grid">
            {feed.fields.map((f) => (
              <FieldCard key={f.key} field={f} color={colorOf(f.key)} />
            ))}
          </div>

          {feed.entries.length === 0 ? (
            <section className="card">
              <EmptyState icon={<Activity aria-hidden="true" />} title="Nenhuma medição neste período">
                Os sensores não enviaram dados no período escolhido. Tente um período maior.
              </EmptyState>
            </section>
          ) : (
            <div className="grid-2">
              {charts.map((f) => (
                <ChartCard
                  key={f.key}
                  title={f.name}
                  subtitle={`${PERIOD_OPTIONS.find((o) => o.value === period)?.label ?? ''}${f.unit ? ` · ${f.unit}` : ''}`}
                  table={{ columns: ['Data e hora', f.unit ? `Valor (${f.unit})` : 'Valor'], rows: feed.entries.filter((e) => e.values[f.key] != null).map((e) => [formatDateTime(e.createdAt), e.values[f.key]!]) }}
                >
                  <TimeSeriesChart labels={labels} data={fieldSeries(feed.entries, f.key)} label={f.name} color={colorOf(f.key)} unit={f.unit} />
                </ChartCard>
              ))}
            </div>
          )}

          {textFields.length > 0 && (
            <p className="muted small">Para {textFields.map((f) => f.name).join(', ')}, aparece só o último valor recebido.</p>
          )}
        </>
      )}

      <section className="card card-pad">
        <h3 className="card-title">Localização do sensor</h3>
        {feed.position ? (
          <>
            <p className="card-sub">
              {POSITION_SOURCE[feed.position.source]}
              {feed.position.at && <> · {formatDateTime(feed.position.at)} ({formatRelative(feed.position.at)})</>} · {feed.position.latitude.toLocaleString('pt-BR')},{' '}
              {feed.position.longitude.toLocaleString('pt-BR')}
            </p>
            <DeviceMap position={feed.position} entries={feed.entries} />
          </>
        ) : (
          <EmptyState icon={<MapPin aria-hidden="true" />} title="Localização não informada">
            O sensor ainda não enviou a sua localização. Ela aparecerá aqui quando for informada.
          </EmptyState>
        )}
      </section>

      <section className="card card-pad channel-info">
        <h3 className="card-title">Sobre as medições</h3>
        {ch.description && <p>{ch.description}</p>}
        <dl className="kv">
          <dt>Medições no período</dt>
          <dd>{formatNumber(feed.entries.length)}</dd>
          {ch.lastEntryId !== null && (
            <>
              <dt>Total de medições</dt>
              <dd>{formatNumber(ch.lastEntryId)}</dd>
            </>
          )}
          {ch.createdAt && (
            <>
              <dt>Início das medições</dt>
              <dd>{formatDate(ch.createdAt)}</dd>
            </>
          )}
          {ch.latitude !== null && ch.longitude !== null && (ch.latitude !== 0 || ch.longitude !== 0) && (
            <>
              <dt>Localização informada</dt>
              <dd>
                <MapPin size={14} aria-hidden="true" /> {ch.latitude.toLocaleString('pt-BR')}, {ch.longitude.toLocaleString('pt-BR')}
              </dd>
            </>
          )}
        </dl>
        <SourceNote source="Sensores do campo" fetchedAt={feed.fetchedAt} extra={`atualização automática a cada ${feed.refreshSeconds} segundos`} />
      </section>
    </>
  );
}

export default function Monitoring() {
  const [params, setParams] = useSearchParams();
  const period = PERIOD_OPTIONS.find((o) => o.value === params.get('periodo'))?.value ?? 'recent';
  const feed = useThingSpeak(period);
  const { can } = useAuth();
  const setPeriod = (p: ThingSpeakPeriod) => {
    const next = new URLSearchParams(window.location.search);
    if (p === 'recent') next.delete('periodo');
    else next.set('periodo', p);
    setParams(next, { replace: true });
  };
  const data = feed.data;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Campo"
        title="Monitoramento"
        description="Temperatura e umidade medidas pelos sensores do vinhedo. A página se atualiza sozinha."
        actions={
          data?.configured && (
            <button className="btn btn-secondary" onClick={() => void feed.refetch()} disabled={feed.isFetching}>
              <RefreshCw className={feed.isFetching ? 'spin' : ''} /> Atualizar agora
            </button>
          )
        }
      />
      {feed.isPending ? (
        <section className="card">
          <LoadingBlock height={320} label="Buscando as medições…" />
        </section>
      ) : feed.isError ? (
        <section className="card">
          <ErrorState error={feed.error} onRetry={() => void feed.refetch()} />
        </section>
      ) : !data!.configured ? (
        <NotConfigured admin={can('administracao')} />
      ) : (
        <ChannelView feed={data!} period={period} onPeriod={setPeriod} updatedAt={feed.dataUpdatedAt} fetching={feed.isFetching} />
      )}
    </div>
  );
}
