import { describe, expect, it } from 'vitest';
import { cameraConstraints, cameraErrorMessage, cameraFileName, cameraSupport } from './camera';

const named = (name: string) => Object.assign(new Error('x'), { name });

describe('captura pela câmera', () => {
  it('detecta página insegura e navegador sem getUserMedia', () => {
    expect(cameraSupport({ isSecureContext: false, mediaDevices: { getUserMedia: () => undefined } })).toBe('insecure');
    expect(cameraSupport({ isSecureContext: true, mediaDevices: undefined })).toBe('unsupported');
    expect(cameraSupport({ isSecureContext: true, mediaDevices: { getUserMedia: () => undefined } })).toBe('ok');
  });

  it('traduz os erros de permissão e de dispositivo em mensagens claras', () => {
    expect(cameraErrorMessage(named('NotAllowedError'))).toMatch(/negado/);
    expect(cameraErrorMessage(named('NotFoundError'))).toMatch(/Nenhuma câmera/);
    expect(cameraErrorMessage(named('NotReadableError'))).toMatch(/outro aplicativo/);
    expect(cameraErrorMessage(named('OverconstrainedError'))).toMatch(/frontal e a traseira/);
    expect(cameraErrorMessage(named('SecurityError'))).toMatch(/https/);
    expect(cameraErrorMessage(named('NotSupportedError'))).toMatch(/não permite usar a câmera/);
    expect(cameraErrorMessage('qualquer coisa')).toMatch(/Não foi possível abrir a câmera/);
  });

  it('prefere a câmera traseira sem exigir resolução', () => {
    const c = cameraConstraints('environment');
    expect(c.audio).toBe(false);
    expect(c.video).toMatchObject({ facingMode: { ideal: 'environment' }, width: { ideal: 1920 } });
    expect(cameraConstraints('user').video).toMatchObject({ facingMode: { ideal: 'user' } });
  });

  it('gera nome de arquivo com data e hora', () => {
    expect(cameraFileName(new Date(2026, 11, 7, 9, 5, 3))).toBe('camera-20261207-090503.jpg');
  });
});
