import { Info } from 'lucide-react';
import type { AnalysisModel } from '../../data/types';

/** Explicação simples de como a foto é analisada, sem detalhes técnicos. */
export function ModelInfo({ model }: { model: AnalysisModel }) {
  const seconds = Math.round(model.timeoutSeconds);
  return (
    <details className="model-info">
      <summary>
        <Info aria-hidden="true" />
        <span>
          <strong>Como a análise funciona</strong>
        </span>
      </summary>
      <div className="model-info-body">
        <ul className="bullets">
          {model.yoloLoaded ? (
            <>
              <li>O sistema encontra os cachos na foto e marca cada um com um quadro.</li>
              <li>Dentro de cada cacho, observa a cor das bagas para indicar a qualidade e a maturação.</li>
            </>
          ) : (
            <li>O sistema observa as cores da foto para estimar a qualidade e a maturação da uva.</li>
          )}
          {model.varietyModel && <li>Também sugere a variedade pela foto. A variedade registrada continua sendo a cadastrada para o talhão.</li>}
          <li>A análise costuma levar poucos segundos{seconds > 0 ? ` e é interrompida se passar de ${seconds} segundos` : ''}.</li>
          <li>O resultado é uma estimativa e pode errar. Use como apoio, junto com a avaliação no campo.</li>
        </ul>
      </div>
    </details>
  );
}
