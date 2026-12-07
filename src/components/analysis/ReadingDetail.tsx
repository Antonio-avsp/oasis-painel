import { CalendarDays, Clock, Cpu, Eye, EyeOff, Info, MapPin, ScanSearch, Timer } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ANOMALY_LABEL, MATURATION_LABEL, MATURATION_ORDER, SEVERE_ANOMALIES } from '../../data/labels';
import type { Reading } from '../../data/types';
import { VARIETY_BY_ID } from '../../data/varieties';
import { ANALYSIS_LABEL, analysisKind, CONFIDENCE_LABEL, detectionSource } from '../../lib/analysis';
import { formatDate, formatTime } from '../../lib/format';
import { ReadingImage } from '../reading/ReadingImage';
import { ClassificationBadge, QualityBadge, SourceBadge } from '../ui/Badges';
import { ConfidenceBar } from '../ui/ConfidenceBar';
import { PredictedVariety } from './PredictedVariety';
import { YoloResult } from './YoloResult';

export const DISCLAIMER = 'Este resultado é uma análise automática da foto e não substitui a avaliação de um engenheiro agrônomo.';

/** `infoOnly`: só os dados da leitura (quando a imagem já é exibida ao lado, como no resultado do envio). */
export function ReadingDetail({ reading, onNavigate, infoOnly = false }: { reading: Reading; onNavigate?: () => void; infoOnly?: boolean }) {
  const [boxes, setBoxes] = useState(true);
  const { can } = useAuth();
  const variety = VARIETY_BY_ID[reading.varietyId];
  const matIndex = MATURATION_ORDER.indexOf(reading.maturation);
  const hasImage = !!reading.imageUrl;
  const kind = analysisKind(reading.modelVersion);
  // A variedade vem do cadastro do talhão (e não da foto) na análise de cor e no modelo de cachos.
  const plotVariety = kind === 'cluster' || kind === 'color';

  return (
    <div className={`reading-detail ${infoOnly ? 'reading-detail--info' : ''}`}>
      {!infoOnly && (
      <div className="reading-media">
        <div className="reading-image">
          <ReadingImage reading={reading} showBoxes={boxes} />
          {hasImage && reading.detections.length > 0 && (
            <button className="btn btn-sm btn-secondary reading-toggle" onClick={() => setBoxes((b) => !b)}>
              {boxes ? <EyeOff /> : <Eye />}
              {boxes ? 'Ocultar marcações' : 'Mostrar marcações'}
            </button>
          )}
        </div>
        <div className="detections">
          <div className="field-label">
            <ScanSearch size={15} aria-hidden="true" /> Detecções ({reading.detections.length})
          </div>
          {reading.detections.length === 0 ? (
            <p className="muted small">{reading.source === 'importacao' ? 'Resultado importado de planilha, sem marcações na foto.' : 'Nenhum cacho foi encontrado na foto.'}</p>
          ) : (
            <ul>
              {reading.detections.map((d, i) => (
                <li key={i}>
                  <span className={`det-swatch ${d.kind === 'cacho' ? 'cluster' : SEVERE_ANOMALIES.has(d.label) ? 'severe' : 'mild'}`} />
                  <span>{d.kind === 'cacho' ? (kind === 'cluster' ? 'Cacho de uva' : `Cacho (${VARIETY_BY_ID[d.label.replace(/_/g, '-') as keyof typeof VARIETY_BY_ID]?.name ?? d.label})`) : (ANOMALY_LABEL[d.label] ?? d.label)}</span>
                  <small className="det-source">{detectionSource(kind, d.kind)}</small>
                  <span className="mono" style={{ marginLeft: 'auto' }}>
                    {(d.confidence * 100).toFixed(0)}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      )}

      <div className="reading-info">
        <div>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <span className="badge badge-neutral mono">{reading.id}</span>
            <ClassificationBadge value={reading.classification} />
            <SourceBadge source={reading.source} />
          </div>
          <h2 className="reading-title">
            {plotVariety ? `Talhão de ${variety?.name ?? reading.varietyId}` : (variety?.name ?? reading.varietyId)}
          </h2>
          {variety && (
            <p className="muted">
              Uva {variety.type.toLowerCase()} · {variety.color}
            </p>
          )}
          {plotVariety && !reading.predictedVariety && (
            <p className="field-hint reading-title-hint">
              Variedade cadastrada para o talhão, não identificada pela foto.
            </p>
          )}
        </div>

        <PredictedVariety reading={reading} />

        <div className="info-block">
          <div className="field-label">{CONFIDENCE_LABEL[kind]}</div>
          <ConfidenceBar value={reading.confidence} large />
          {kind === 'color' && (
            <p className="field-hint">Indica quanto da área do cacho tem cor de baga. A variedade é a cadastrada para o talhão.</p>
          )}
          {kind === 'cluster' && (
            <p className="field-hint">
              Mostra o quanto o sistema tem certeza de que encontrou um cacho de uva. A variedade registrada é a cadastrada para o talhão, e os problemas apontados vêm da
              cor das bagas.
            </p>
          )}
        </div>

        <div className="info-grid">
          <div>
            <span>Qualidade</span>
            <QualityBadge quality={reading.quality} />
          </div>
          <div>
            <span>Condição visual</span>
            <strong>{reading.visualCondition}</strong>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <span>Estágio de maturação</span>
            <strong>{MATURATION_LABEL[reading.maturation] ?? reading.maturation}</strong>
            {matIndex >= 0 && (
              <div className="maturation-steps" aria-hidden="true">
                {MATURATION_ORDER.map((m, i) => (
                  <i key={m} className={i <= matIndex ? 'on' : ''} title={MATURATION_LABEL[m]} />
                ))}
              </div>
            )}
          </div>
        </div>

        {reading.observations && (
          <div className="info-block">
            <div className="field-label">Observações</div>
            <p className="reading-obs">{reading.observations}</p>
          </div>
        )}

        <YoloResult reading={reading} />

        <div className="info-grid compact">
          <div>
            <span>
              <Cpu /> Sensor
            </span>
            {can('sensores') ? (
              <Link to={`/sensores/${reading.sensorId}`} className="link" onClick={onNavigate}>
                {reading.sensorId} · {reading.sensorName}
              </Link>
            ) : (
              <strong>
                {reading.sensorId} · {reading.sensorName}
              </strong>
            )}
          </div>
          <div>
            <span>
              <MapPin /> Local
            </span>
            <strong>
              {reading.block} · {reading.location}
            </strong>
          </div>
          <div>
            <span>
              <CalendarDays /> Data
            </span>
            <strong>{formatDate(reading.capturedAt)}</strong>
          </div>
          <div>
            <span>
              <Clock /> Hora
            </span>
            <strong>{formatTime(reading.capturedAt)}</strong>
          </div>
          {reading.source !== 'importacao' && (
            <div>
              <span>
                <Timer /> Tempo de análise
              </span>
              <strong>{reading.processingMs < 1000 ? 'menos de 1 segundo' : `${Math.round(reading.processingMs / 1000)} segundos`}</strong>
            </div>
          )}
          <div>
            <span>
              <ScanSearch /> Como foi feita
            </span>
            <strong>{ANALYSIS_LABEL[kind]}</strong>
          </div>
        </div>

        <div className="notice">
          <Info />
          <span>{DISCLAIMER}</span>
        </div>
      </div>
    </div>
  );
}
