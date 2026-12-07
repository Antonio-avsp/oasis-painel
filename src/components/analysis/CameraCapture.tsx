import { Camera, Check, ImageUp, RefreshCcw, RotateCcw, SwitchCamera, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cameraConstraints, cameraErrorMessage, cameraFileName, type Facing } from '../../lib/camera';

type Props = {
  /** Foto confirmada pelo usuário (JPEG), entregue ao mesmo fluxo de validação e envio dos arquivos escolhidos. */
  onCapture: (file: File) => void;
  onClose: () => void;
  /** Alternativa quando a câmera não abre: seletor de arquivos (no celular, oferece também o app de câmera). */
  onPickFile: () => void;
};

type Shot = { blob: Blob; url: string; width: number; height: number };

/**
 * Captura pela câmera do aparelho: pede permissão, mostra a imagem ao vivo, fotografa, e deixa confirmar,
 * descartar ou tirar outra. A câmera traseira é a preferida (fotos do cacho); no computador, usa a webcam.
 */
export function CameraCapture({ onCapture, onClose, onPickFile }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<Facing>('environment');
  const [cameras, setCameras] = useState(0);
  const [status, setStatus] = useState<'starting' | 'live' | 'error'>('starting');
  const [error, setError] = useState<string | null>(null);
  const [shot, setShot] = useState<Shot | null>(null);
  const [attempt, setAttempt] = useState(0);

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  // Abre (ou reabre) a câmera ao montar, ao alternar frontal/traseira e ao tentar de novo.
  useEffect(() => {
    if (shot) return;
    let alive = true;
    setStatus('starting');
    setError(null);
    stop();
    navigator.mediaDevices
      .getUserMedia(cameraConstraints(facing))
      .then(async (s) => {
        if (!alive) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        if (video.current) {
          video.current.srcObject = s;
          await video.current.play().catch(() => undefined);
        }
        setStatus('live');
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        if (alive) setCameras(devices.filter((d) => d.kind === 'videoinput').length);
      })
      .catch((e: unknown) => {
        if (!alive) return;
        setStatus('error');
        setError(cameraErrorMessage(e));
      });
    return () => {
      alive = false;
    };
  }, [facing, attempt, shot, stop]);

  // Libera a câmera (e o indicador de gravação do aparelho) ao fechar.
  useEffect(() => () => stop(), [stop]);
  useEffect(() => () => {
    if (shot) URL.revokeObjectURL(shot.url);
  }, [shot]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const capture = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext('2d')?.drawImage(v, 0, 0); // a imagem gravada não é espelhada, mesmo na câmera frontal
    canvas.toBlob(
      (blob) => {
        if (!blob) return setError('Não foi possível gerar a foto. Tente novamente.');
        stop();
        setShot({ blob, url: URL.createObjectURL(blob), width: canvas.width, height: canvas.height });
      },
      'image/jpeg',
      0.92,
    );
  };

  const confirm = () => {
    if (!shot) return;
    const now = new Date();
    onCapture(new File([shot.blob], cameraFileName(now), { type: 'image/jpeg', lastModified: now.getTime() }));
  };

  const retake = () => setShot(null);

  return (
    <div className="camera" role="dialog" aria-modal="true" aria-label="Tirar foto com a câmera">
      <div className="camera-stage">
        {shot ? (
          <img src={shot.url} alt="Foto tirada pela câmera, aguardando confirmação" />
        ) : (
          <video ref={video} playsInline muted autoPlay className={facing === 'user' ? 'is-mirrored' : ''} aria-label="Imagem ao vivo da câmera" />
        )}
        {status === 'starting' && !shot && (
          <div className="camera-overlay" role="status">
            <span className="spinner" aria-hidden="true" />
            Abrindo a câmera… Se o navegador perguntar, permita o acesso.
          </div>
        )}
        {status === 'error' && !shot && (
          <div className="camera-overlay is-error" role="alert">
            <Camera aria-hidden="true" />
            <p>{error}</p>
            <div className="row" style={{ gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAttempt((n) => n + 1)}>
                <RefreshCcw /> Tentar de novo
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onPickFile}>
                <ImageUp /> Escolher foto do aparelho
              </button>
            </div>
          </div>
        )}
        <button type="button" className="icon-btn camera-close" onClick={onClose} aria-label="Fechar a câmera">
          <X />
        </button>
      </div>
      <div className="camera-bar">
        {shot ? (
          <>
            <span className="muted small">
              {shot.width} × {shot.height} px · confira a nitidez
            </span>
            <div className="row" style={{ gap: 8, marginLeft: 'auto' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={retake}>
                <RotateCcw /> Tirar outra
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={confirm}>
                <Check /> Usar esta foto
              </button>
            </div>
          </>
        ) : (
          <>
            <span className="muted small">Enquadre o cacho inteiro, com boa luz e sem tremer.</span>
            <div className="row" style={{ gap: 8, marginLeft: 'auto' }}>
              {cameras > 1 && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))} disabled={status !== 'live'}>
                  <SwitchCamera /> {facing === 'environment' ? 'Câmera frontal' : 'Câmera traseira'}
                </button>
              )}
              <button type="button" className="btn btn-primary btn-sm" onClick={capture} disabled={status !== 'live'}>
                <Camera /> Fotografar
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
