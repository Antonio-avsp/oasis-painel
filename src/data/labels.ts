import type { Classification, ImportKind, Maturation, PipelineStage, Quality, ReadingSource, Role, SensorStatus } from './types';

export const QUALITY_LABEL: Record<Quality, string> = {
  boa: 'Boa',
  atencao: 'Atenção',
  critica: 'Necessita atenção',
};

export const QUALITY_ORDER: Quality[] = ['boa', 'atencao', 'critica'];

/** Cores de status — separadas da identidade institucional (vinho/rosa/branco). */
export const QUALITY_COLOR: Record<Quality, string> = {
  boa: '#1f9d55',
  atencao: '#d99a00',
  critica: '#d64545',
};

export const CLASSIFICATIONS: Classification[] = ['APROVADA', 'EM OBSERVAÇÃO', 'REVISÃO NECESSÁRIA'];

export const CLASSIFICATION_BY_QUALITY: Record<Quality, Classification> = {
  boa: 'APROVADA',
  atencao: 'EM OBSERVAÇÃO',
  critica: 'REVISÃO NECESSÁRIA',
};

export const SENSOR_STATUS_LABEL: Record<SensorStatus, string> = {
  online: 'Funcionando',
  atencao: 'Atenção',
  offline: 'Sem sinal',
  inativo: 'Inativo',
};

export const MATURATION_LABEL: Record<Maturation, string> = {
  desenvolvimento: 'Em desenvolvimento',
  pintor: 'Mudança de cor (pintor)',
  maturacao: 'Em maturação',
  adequada: 'Adequada',
  sobrematuracao: 'Passou do ponto',
  nao_informada: 'Não informada',
};

/** Estágios em ordem fenológica (sem "não informada"). */
export const MATURATION_ORDER: Maturation[] = ['desenvolvimento', 'pintor', 'maturacao', 'adequada', 'sobrematuracao'];

export const STAGE_LABEL: Record<PipelineStage, string> = {
  recebida: 'Foto recebida',
  processando: 'Preparando a foto',
  analisando: 'Analisando',
  concluida: 'Resultado disponível',
};

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Administrador',
  gestor: 'Gestor da empresa',
  operador: 'Operador de campo e logística',
};

export const ROLE_DESCRIPTION: Record<Role, string> = {
  admin: 'Acesso a toda a plataforma: usuários, empresas, dados e registro de atividades',
  gestor: 'Dados da própria empresa: sensores, análises, clima e importação de planilhas',
  operador: 'Dados da própria empresa: envio de fotos, análises, histórico e clima',
};

export const SOURCE_LABEL: Record<ReadingSource, string> = {
  sensor: 'Sensor',
  upload: 'Foto enviada',
  importacao: 'Planilha',
  demonstracao: 'Demonstração',
};

export const IMPORT_KIND_LABEL: Record<ImportKind, string> = {
  readings: 'Resultados de análises',
  sensors: 'Cadastro de sensores',
  environment: 'Medições do clima',
};

export const IMPORT_STATUS_LABEL: Record<string, string> = {
  concluida: 'Concluída',
  parcial: 'Parcial',
  sem_alteracoes: 'Sem alterações',
  falhou: 'Falhou',
};

export const AUDIT_ACTION_LABEL: Record<string, string> = {
  login: 'Entrada no sistema',
  login_falhou: 'Senha incorreta',
  login_bloqueado: 'Acesso bloqueado',
  senha_alterada: 'Senha alterada',
  senha_redefinida: 'Senha redefinida',
  usuario_criado: 'Usuário criado',
  usuario_alterado: 'Usuário alterado',
  sensor_criado: 'Sensor cadastrado',
  sensor_alterado: 'Sensor alterado',
  token_sensor_regenerado: 'Nova chave do sensor gerada',
  importacao: 'Importação',
  importacao_falhou: 'Importação recusada',
  leitura_excluida: 'Leitura excluída',
  acesso_negado: 'Acesso negado',
  organizacao_criada: 'Organização cadastrada',
  organizacao_alterada: 'Organização alterada',
  organizacao_excluida: 'Organização excluída',
  sensor_excluido: 'Sensor excluído',
};

export const ANOMALY_LABEL: Record<string, string> = {
  maturacao_desigual: 'Maturação desigual',
  baga_irregular: 'Bagas irregulares',
  mancha_leve: 'Manchas leves',
  podridao: 'Sinais de podridão',
  baga_murcha: 'Bagas desidratadas',
  lesao: 'Lesões visíveis',
};

export const SEVERE_ANOMALIES = new Set(['podridao', 'baga_murcha', 'lesao']);

/** Nome amigável das colunas da importação (a API usa os nomes internos em inglês). */
export const IMPORT_COLUMN_LABEL: Record<string, string> = {
  sensor_id: 'Sensor',
  captured_at: 'Data e hora',
  quality: 'Qualidade',
  confidence: 'Confiança',
  variety_id: 'Variedade',
  maturation: 'Maturação',
  classification: 'Classificação',
  visual_condition: 'Condição visual',
  observations: 'Observações',
  clusters_detected: 'Cachos',
  model_version: 'Origem do resultado',
  id: 'Código',
  name: 'Nome',
  block: 'Bloco',
  location: 'Localização',
  latitude: 'Latitude',
  longitude: 'Longitude',
  device: 'Equipamento',
  firmware: 'Versão do software',
  capture_interval_min: 'Intervalo entre fotos (min)',
  installed_at: 'Instalado em',
  measured_at: 'Medido em',
  temperature_c: 'Temperatura (°C)',
  humidity_pct: 'Umidade (%)',
  luminosity_lux: 'Luminosidade (lux)',
  soil_moisture_pct: 'Umidade do solo (%)',
};
