/**
 * Origem do resultado, deduzida da versão de análise gravada pela API (`modelVersion`).
 * - cluster: modelo YOLO de cachos (treinado com o Embrapa WGISD) + análise de cor dentro dos cachos;
 * - yolo: modelo YOLO completo (variedades e anomalias);
 * - color: somente análise de cor.
 */
export type AnalysisKind = 'cluster' | 'yolo' | 'color' | 'import' | 'demo' | 'other';

export function analysisKind(modelVersion: string): AnalysisKind {
  const v = modelVersion.toLowerCase();
  if (v.startsWith('yolo cachos')) return 'cluster';
  if (v.startsWith('yolo')) return 'yolo';
  if (v.includes('análise de cor')) return 'color';
  if (v.startsWith('importado')) return 'import';
  if (v.includes('demonstra')) return 'demo';
  return 'other';
}

/** Rótulo honesto para a variedade: só o YOLO treinado identifica a uva pela imagem. */
export const VARIETY_ROW_LABEL: Record<AnalysisKind, string> = {
  cluster: 'Variedade do talhão',
  yolo: 'Uva identificada',
  color: 'Variedade do talhão',
  import: 'Variedade informada na planilha',
  demo: 'Variedade (exemplo)',
  other: 'Variedade',
};

export const DETECTOR_LABEL: Record<string, string> = {
  color: 'Análise das cores da foto',
  yolo: 'Análise automática da foto',
};

/** Rótulo da confiança exibida: probabilidade do modelo ou índice da regra de cor. */
export const CONFIDENCE_LABEL: Record<AnalysisKind, string> = {
  cluster: 'Certeza ao encontrar o cacho',
  yolo: 'Certeza da análise',
  color: 'Índice de cor do cacho',
  import: 'Confiança informada na planilha',
  demo: 'Confiança (exemplo)',
  other: 'Confiança',
};

/** Origem de cada detecção, para o usuário saber o que é previsão do modelo e o que é regra. */
export function detectionSource(kind: AnalysisKind, detectionKind: 'cacho' | 'anomalia'): string {
  if (kind === 'cluster') return detectionKind === 'cacho' ? 'Localização do cacho' : 'Cor das bagas';
  if (kind === 'yolo') return 'Análise da foto';
  if (kind === 'color') return 'Cor das bagas';
  if (kind === 'import') return 'Planilha importada';
  if (kind === 'demo') return 'Exemplo';
  return '-';
}

/** Comparação entre a variedade prevista pela foto e a cadastrada no talhão. */
/** Como a análise foi feita, em palavras simples (sem nomes de modelos ou versões). */
export const ANALYSIS_LABEL: Record<AnalysisKind, string> = {
  cluster: 'Análise automática da foto',
  yolo: 'Análise automática da foto',
  color: 'Análise automática das cores',
  import: 'Importado de planilha',
  demo: 'Exemplo de demonstração',
  other: 'Análise automática',
};

export type VarietyAgreement = 'confere' | 'diverge' | 'fora_catalogo' | 'baixa_confianca';

export function varietyAgreement(predicted: string, confidence: number, plotVarietyId: string, catalogIds: readonly string[]): VarietyAgreement {
  if (confidence < 0.5) return 'baixa_confianca';
  const id = predicted.replace(/_/g, '-');
  if (!catalogIds.includes(id)) return 'fora_catalogo';
  return id === plotVarietyId ? 'confere' : 'diverge';
}

export const AGREEMENT_TEXT: Record<VarietyAgreement, string> = {
  confere: 'Confere com o talhão',
  diverge: 'Diferente do talhão. Vale conferir no campo',
  fora_catalogo: 'Variedade fora da lista da OASIS',
  baixa_confianca: 'Sugestão pouco segura',
};
