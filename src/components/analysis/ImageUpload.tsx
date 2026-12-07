import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Camera, CircleCheck, Cpu, FileImage, ImageUp, Info, RotateCcw, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Link } from 'react-router-dom';
import type { Reading } from '../../data/types';
import { VARIETY_BY_ID } from '../../data/varieties';
import { useAnalysisModel, useSensors } from '../../hooks/queries';
import { formatBytes, toLocalInput } from '../../lib/format';
import { cameraSupport, SUPPORT_MESSAGE } from '../../lib/camera';
import { ACCEPT_ATTRIBUTE, ACCEPTED_FORMATS_TEXT, contentProblem, decodeImage, FORMATS_NOTICE, readImageKind, SERVER_CONVERTED, validateImageFile, type ImageKind } from '../../lib/upload';
import { uploadImage } from '../../services/api';
import { ApiError } from '../../services/http';
import { EmptyState, errorMessage, LoadingBlock } from '../ui/States';
import { useToast } from '../ui/Toast';
import { AnalysisComparison, DetectionSummary } from './AnalysisResult';
import { CameraCapture } from './CameraCapture';
import { ModelInfo } from './ModelInfo';
import { ReadingDetail } from './ReadingDetail';

const STEPS = ['Escolha ou tire a foto', 'Confira a prévia', 'Envie para análise', 'Veja o resultado'];

const KIND_LABEL: Record<ImageKind, string> = { jpeg: 'JPEG', png: 'PNG', webp: 'WEBP', heif: 'HEIC', avif: 'AVIF', bmp: 'BMP', tiff: 'TIFF', gif: 'GIF' };

/** Orientação prática conforme o erro devolvido pela API. */
function errorHint(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;
  if (error.isNetwork) return 'Não foi possível falar com o servidor. Verifique sua internet e tente novamente.';
  if (error.status === 409) return 'Já existe uma foto deste sensor nesse horário. Escolha outro horário ou deixe o campo em branco.';
  if (error.status === 413) return 'Diminua o tamanho da foto antes de enviar.';
  if (error.status === 415) return `Envie a foto em ${ACCEPTED_FORMATS_TEXT}.`;
  if (error.status === 503 || error.status === 504) return 'A análise está ocupada no momento. Aguarde alguns instantes e envie novamente.';
  return null;
}

function useElapsed(active: boolean) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!active) return setSeconds(0);
    const start = Date.now();
    const t = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 500);
    return () => clearInterval(t);
  }, [active]);
  return seconds;
}

/** Envio de foto: validação → prévia → análise na API (detector em uso) → resultado com caixas e classes. */
export function ImageUpload() {
  const sensors = useSensors();
  const model = useAnalysisModel();
  const qc = useQueryClient();
  const toast = useToast();
  const [sensorId, setSensorId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dims, setDims] = useState<{ width: number; height: number } | null>(null);
  const [capturedAt, setCapturedAt] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [result, setResult] = useState<Reading | null>(null);
  const [kind, setKind] = useState<ImageKind | null>(null);
  const [noPreview, setNoPreview] = useState(false);
  const [camera, setCamera] = useState(false);
  const [checking, setChecking] = useState(false);
  const [picked, setPicked] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const pickToken = useRef(0);
  const active = (sensors.data ?? []).filter((s) => s.active);
  const maxMb = model.data?.maxUploadMb ?? 8;

  useEffect(() => {
    if (!sensorId && active.length) setSensorId(active[0].id);
  }, [active, sensorId]);

  // Prévia só depois de o navegador conseguir decodificar a imagem (arquivos corrompidos param aqui).
  // HEIC/HEIF, TIFF e AVIF nem sempre abrem no navegador (só no Safari, por exemplo): o conteúdo já foi
  // conferido pela assinatura, então o envio segue sem prévia e a API converte a foto.
  useEffect(() => {
    setNoPreview(false);
    if (!file) {
      setPreview(null);
      setDims(null);
      return;
    }
    const url = URL.createObjectURL(file);
    let alive = true;
    decodeImage(url)
      .then((d) => {
        if (!alive) return;
        setPreview(url);
        setDims(d);
      })
      .catch((e: Error) => {
        if (!alive) return;
        if (kind && SERVER_CONVERTED.has(kind)) {
          setPreview(null);
          setNoPreview(true);
          return;
        }
        setLocalError(e.message);
        setFile(null);
      });
    return () => {
      alive = false;
      URL.revokeObjectURL(url);
    };
  }, [file, kind]);

  const mutation = useMutation({
    mutationFn: () => uploadImage(sensorId, file!, capturedAt ? new Date(capturedAt).toISOString() : undefined),
    onSuccess: (reading) => {
      setResult(reading);
      void qc.invalidateQueries({ queryKey: ['readings'] });
      void qc.invalidateQueries({ queryKey: ['stats'] });
      void qc.invalidateQueries({ queryKey: ['sensors'] });
      toast.success(`Análise ${reading.id} concluída e registrada.`);
    },
  });
  const elapsed = useElapsed(mutation.isPending);

  const clearInputs = () => {
    if (input.current) input.current.value = '';
    if (cameraInput.current) cameraInput.current.value = '';
  };

  // Validação em duas etapas: tipo/extensão/tamanho e, em seguida, a assinatura real do conteúdo.
  const pick = async (f: File | undefined) => {
    setLocalError(null);
    mutation.reset();
    if (!f) return;
    setPicked(true);
    const token = ++pickToken.current;
    const problem = validateImageFile(f, maxMb);
    if (problem) {
      setFile(null);
      clearInputs();
      return setLocalError(problem);
    }
    setChecking(true);
    const detected = await readImageKind(f).catch(() => null);
    if (token !== pickToken.current) return;
    setChecking(false);
    const contentError = contentProblem(detected);
    if (contentError) {
      setFile(null);
      clearInputs();
      return setLocalError(contentError);
    }
    setKind(detected);
    setFile(f);
  };

  const openCamera = () => {
    setLocalError(null);
    if (cameraSupport() === 'ok') return setCamera(true);
    // Sem getUserMedia (ou fora de HTTPS): no celular, o seletor com "capture" abre o app de câmera.
    setLocalError(SUPPORT_MESSAGE[cameraSupport() as 'insecure' | 'unsupported']);
    cameraInput.current?.click();
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    void pick(e.dataTransfer.files?.[0]);
  };

  const reset = () => {
    pickToken.current++;
    setFile(null);
    setKind(null);
    setChecking(false);
    setPicked(false);
    setResult(null);
    setCapturedAt('');
    setLocalError(null);
    mutation.reset();
    clearInputs();
  };

  if (sensors.isPending) return <LoadingBlock />;
  if (!active.length)
    return (
      <div className="card">
        <EmptyState icon={<Cpu aria-hidden="true" />} title="Nenhum sensor ativo" action={<Link to="/sensores" className="btn btn-secondary btn-sm">Ir para sensores</Link>}>
          Cada foto fica ligada a um sensor, que indica o talhão e a variedade. Cadastre ou reative um sensor para enviar fotos.
        </EmptyState>
      </div>
    );

  const ready = Boolean(file && (preview || noPreview));
  const step = result ? 3 : mutation.isPending ? 2 : ready ? 1 : 0;
  const stepper = (
    <ol className="upload-steps" aria-label="Etapas do envio">
      {STEPS.map((s, i) => (
        <li key={s} className={i < step ? 'done' : i === step ? 'current' : ''} aria-current={i === step ? 'step' : undefined}>
          <span>{i < step ? <CircleCheck aria-hidden="true" /> : i + 1}</span>
          {s}
        </li>
      ))}
    </ol>
  );

  if (result)
    return (
      <section className="card upload-result">
        {stepper}
        <div className="upload-done">
          <CircleCheck aria-hidden="true" />
          <div>
            <strong>Análise {result.id} registrada</strong>
            <span>O resultado já aparece no histórico, na visão geral e na página do sensor.</span>
          </div>
          <div className="row" style={{ gap: 8, marginLeft: 'auto' }}>
            <Link to={`/historico/${result.id}`} className="btn btn-secondary btn-sm">
              Abrir análise
            </Link>
            <button className="btn btn-primary btn-sm" onClick={reset}>
              <RotateCcw /> Enviar outra foto
            </button>
          </div>
        </div>
        <div className="upload-result-body">
          <AnalysisComparison reading={result} />
          <DetectionSummary reading={result} anomalyMinConfidence={model.data?.anomalyMinConfidence} />
          <ReadingDetail reading={result} infoOnly />
        </div>
      </section>
    );

  const sensor = active.find((s) => s.id === sensorId);
  const hint = mutation.isError ? errorHint(mutation.error) : null;
  return (
    <section className="card card-pad upload">
      {stepper}
      <div className="upload-grid">
        <div>
          <div
            className={`dropzone ${drag ? 'is-drag' : ''} ${ready ? 'has-file' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
          >
            {camera ? (
              <CameraCapture
                onCapture={(f) => {
                  setCamera(false);
                  void pick(f);
                }}
                onClose={() => setCamera(false)}
                onPickFile={() => {
                  setCamera(false);
                  input.current?.click();
                }}
              />
            ) : ready ? (
              <>
                {preview ? (
                  <img src={preview} alt="Prévia da foto selecionada" />
                ) : (
                  <div className="dropzone-nopreview" role="status">
                    <FileImage aria-hidden="true" />
                    <strong>Foto {kind ? KIND_LABEL[kind] : ''} pronta para envio</strong>
                    <span>Este navegador não mostra a prévia deste tipo de foto, mas ela será analisada normalmente e aparecerá no resultado.</span>
                  </div>
                )}
                <button className="icon-btn dropzone-clear" onClick={reset} aria-label="Remover foto" disabled={mutation.isPending}>
                  <X />
                </button>
              </>
            ) : (
              <div className="dropzone-empty">
                <ImageUp aria-hidden="true" />
                <strong>{checking ? 'Conferindo o arquivo…' : 'Arraste a foto do cacho aqui'}</strong>
                <span>Escolha um arquivo do aparelho ou tire a foto agora.</span>
                <div className="dropzone-actions">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => input.current?.click()} disabled={checking}>
                    <FileImage /> Escolher arquivo
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={openCamera} disabled={checking}>
                    <Camera /> Usar a câmera
                  </button>
                </div>
              </div>
            )}
            <input ref={input} type="file" accept={ACCEPT_ATTRIBUTE} hidden onChange={(e) => void pick(e.target.files?.[0])} />
            <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void pick(e.target.files?.[0])} />
          </div>
          {file && ready && (
            <p className="muted small" style={{ marginTop: 8 }}>
              {file.name} · {kind ? `${KIND_LABEL[kind]} · ` : ''}
              {formatBytes(file.size)}
              {dims ? ` · ${dims.width} × ${dims.height} px` : ''}
            </p>
          )}
          {picked && (
            <div className="notice formats-notice" role="note">
              <Info aria-hidden="true" />
              <span>
                {FORMATS_NOTICE} Tamanho máximo: {maxMb} MB.
              </span>
            </div>
          )}
        </div>
        <div className="form">
          <div className="field">
            <label htmlFor="up-sensor">Sensor e talhão</label>
            <select id="up-sensor" className="select" value={sensorId} onChange={(e) => setSensorId(e.target.value)} disabled={mutation.isPending}>
              {active.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} · {s.name} ({s.block})
                </option>
              ))}
            </select>
            {sensor && (
              <span className="field-hint">
                Variedade do talhão: {VARIETY_BY_ID[sensor.varietyId]?.name ?? sensor.varietyId}. Ela será registrada junto com o resultado.
              </span>
            )}
          </div>
          <div className="field">
            <label htmlFor="up-at">Data e hora da foto</label>
            <input id="up-at" className="input" type="datetime-local" value={capturedAt} max={toLocalInput(new Date())} onChange={(e) => setCapturedAt(e.target.value)} disabled={mutation.isPending} />
            <span className="field-hint">Deixe em branco para usar o horário do envio.</span>
          </div>
          {(localError || mutation.isError) && (
            <div className="form-error" role="alert">
              {localError ?? errorMessage(mutation.error)}
              {hint && <span className="form-error-hint">{hint}</span>}
            </div>
          )}
          {mutation.isPending && (
            <div className="upload-progress" role="status">
              <span className="spinner" aria-hidden="true" />
              Enviando e analisando a foto… {elapsed > 0 && `${elapsed} s`}
              {model.data && elapsed >= 5 && <small>Pode levar até {model.data.timeoutSeconds.toFixed(0)} segundos.</small>}
            </div>
          )}
          <button className="btn btn-primary" onClick={() => mutation.mutate()} disabled={!ready || !sensorId || mutation.isPending || camera}>
            <Upload /> {mutation.isError ? 'Tentar novamente' : 'Analisar foto'}
          </button>
          {model.data && <ModelInfo model={model.data} />}
        </div>
      </div>
    </section>
  );
}
