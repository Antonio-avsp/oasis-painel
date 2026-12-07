/** Utilitários da captura pela câmera (getUserMedia), separados do componente para serem testáveis. */

export type Facing = 'environment' | 'user';
export type CameraSupport = 'ok' | 'insecure' | 'unsupported';

export function cameraSupport(env: { isSecureContext?: boolean; mediaDevices?: { getUserMedia?: unknown } } = { isSecureContext: window.isSecureContext, mediaDevices: navigator.mediaDevices }): CameraSupport {
  if (env.isSecureContext === false) return 'insecure';
  if (!env.mediaDevices || typeof env.mediaDevices.getUserMedia !== 'function') return 'unsupported';
  return 'ok';
}

export const SUPPORT_MESSAGE: Record<Exclude<CameraSupport, 'ok'>, string> = {
  insecure: 'A câmera só pode ser usada em páginas seguras (HTTPS). Abra o painel pelo endereço https:// ou escolha uma foto do aparelho.',
  unsupported: 'Este navegador não permite usar a câmera pela página. Use o botão abaixo para tirar a foto com o aplicativo de câmera ou escolha uma foto do aparelho.',
};

/** Mensagem clara para cada erro do getUserMedia (nomes padronizados pela especificação Media Capture). */
export function cameraErrorMessage(error: unknown): string {
  const name = error instanceof DOMException || error instanceof Error ? error.name : '';
  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return 'O acesso à câmera foi negado. Libere a câmera para este site nas permissões do navegador (ícone ao lado do endereço) e tente novamente.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'Nenhuma câmera foi encontrada neste aparelho.';
    case 'NotReadableError':
    case 'TrackStartError':
      return 'A câmera está sendo usada por outro aplicativo ou aba. Feche-o e tente novamente.';
    case 'OverconstrainedError':
      return 'A câmera selecionada não está disponível. Tente alternar entre a câmera frontal e a traseira.';
    case 'SecurityError':
      return SUPPORT_MESSAGE.insecure;
    case 'NotSupportedError':
      return SUPPORT_MESSAGE.unsupported;
    case 'AbortError':
      return 'A câmera foi interrompida antes de iniciar. Tente novamente.';
    default:
      return 'Não foi possível abrir a câmera. Tente novamente ou escolha uma foto do aparelho.';
  }
}

/** Restrições pedidas à câmera: a preferida (traseira no celular) e alta resolução, sem exigir nenhuma delas. */
export function cameraConstraints(facing: Facing): MediaStreamConstraints {
  return { audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } } };
}

/** Nome do arquivo gerado pela captura: camera-AAAAMMDD-HHMMSS.jpg (horário local). */
export function cameraFileName(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `camera-${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}${p(date.getSeconds())}.jpg`;
}
