import { ScanSearch } from 'lucide-react';
import type { Reading } from '../../data/types';
import { analysisKind, detectionSource } from '../../lib/analysis';
import { summarizeDetections } from '../../lib/detections';
import { formatPct } from '../../lib/format';
import { ReadingImage } from '../reading/ReadingImage';

const KIND_LABEL = { cacho: 'Cacho', leve: 'Problema leve', grave: 'Problema grave' };

/** Imagem processada sem e com as caixas detectadas, lado a lado. */
export function AnalysisComparison({ reading }: { reading: Reading }) {
  return (
    <div className="compare-grid">
      <figure>
        <figcaption>Foto enviada</figcaption>
        <ReadingImage reading={reading} showBoxes={false} />
      </figure>
      <figure>
        <figcaption>
          Com marcações <span className="muted">({reading.detections.length})</span>
        </figcaption>
        <ReadingImage reading={reading} showBoxes />
      </figure>
    </div>
  );
}

/** Quantidade e confiança por classe detectada, ou a orientação quando nada foi identificado. */
export function DetectionSummary({ reading, anomalyMinConfidence = 0.5 }: { reading: Reading; anomalyMinConfidence?: number }) {
  const kind = analysisKind(reading.modelVersion);
  // No modelo de cachos, o rótulo gravado é a variedade do talhão: aqui o cacho aparece sem variedade.
  const summary = summarizeDetections(reading.detections, kind === 'cluster');
  if (summary.length === 0)
    return (
      <div className="notice notice-warn detection-empty">
        <ScanSearch />
        <span>
          <strong>Nenhum cacho foi encontrado nesta foto.</strong> {reading.observations || 'Tente outra foto, com o cacho inteiro, de perto e com boa luz.'}
        </span>
      </div>
    );
  return (
    <div className="table-wrap detection-summary">
      <table className="table">
        <caption className="sr-only">O que foi encontrado na foto</caption>
        <thead>
          <tr>
            <th>O que foi encontrado</th>
            <th>Tipo</th>
            <th>Como foi visto</th>
            <th className="num">Quantidade</th>
            <th className="num">Confiança máx.</th>
            <th className="num">Confiança média</th>
          </tr>
        </thead>
        <tbody>
          {summary.map((s) => (
            <tr key={s.label}>
              <td>
                <span className={`det-swatch ${s.kind === 'cacho' ? 'cluster' : s.severe ? 'severe' : 'mild'}`} /> {s.name}
              </td>
              <td>{s.kind === 'cacho' ? KIND_LABEL.cacho : s.severe ? KIND_LABEL.grave : KIND_LABEL.leve}</td>
              <td>{detectionSource(kind, s.kind)}</td>
              <td className="num">{s.count}</td>
              <td className="num">{formatPct(s.maxConfidence)}</td>
              <td className="num">{formatPct(s.avgConfidence)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small detection-foot">
        Problemas com confiança abaixo de {formatPct(anomalyMinConfidence)} não mudam a classificação.
        {kind === 'cluster' && ' Para os problemas de cor, o valor indica a parte do cacho afetada.'}
      </p>
    </div>
  );
}
