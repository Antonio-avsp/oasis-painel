import { describe, expect, it } from 'vitest';
import { ACCEPT_ATTRIBUTE, contentProblem, FORMATS_NOTICE, sniffImageKind, validateImageFile } from './upload';

const bytes = (...parts: (number[] | string)[]) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p)));
/** Caixa "ftyp" do ISO BMFF com marca principal e marcas compatíveis (HEIC, AVIF). */
const ftyp = (major: string, ...compatible: string[]) => {
  const size = 16 + 4 * compatible.length;
  return bytes([0, 0, 0, size], 'ftyp', major, [0, 0, 0, 0], ...compatible);
};

describe('identificação do formato pelo conteúdo', () => {
  it('reconhece as assinaturas dos formatos aceitos', () => {
    expect(sniffImageKind(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpeg');
    expect(sniffImageKind(bytes([0x89], 'PNG', [0x0d, 0x0a, 0x1a, 0x0a]))).toBe('png');
    expect(sniffImageKind(bytes('RIFF', [1, 2, 3, 4], 'WEBPVP8 '))).toBe('webp');
    expect(sniffImageKind(bytes('BM', [0, 0, 0, 0]))).toBe('bmp');
    expect(sniffImageKind(bytes([0x49, 0x49, 0x2a, 0x00]))).toBe('tiff');
    expect(sniffImageKind(bytes([0x4d, 0x4d, 0x00, 0x2a]))).toBe('tiff');
    expect(sniffImageKind(bytes('GIF89a'))).toBe('gif');
  });

  it('distingue HEIC de AVIF pelas marcas da caixa ftyp', () => {
    expect(sniffImageKind(ftyp('heic', 'mif1', 'heic'))).toBe('heif');
    expect(sniffImageKind(ftyp('mif1', 'heic'))).toBe('heif');
    expect(sniffImageKind(ftyp('avif', 'mif1', 'miaf'))).toBe('avif');
    expect(sniffImageKind(ftyp('mif1', 'avif'))).toBe('avif');
    expect(sniffImageKind(ftyp('isom', 'mp41'))).toBeNull(); // vídeo MP4 não é foto
  });

  it('recusa conteúdo que não é imagem, mesmo com extensão de foto', () => {
    expect(sniffImageKind(bytes('%PDF-1.7'))).toBeNull();
    expect(contentProblem(null)).toMatch(/Não conseguimos abrir este arquivo/);
    expect(contentProblem('gif')).toMatch(/não é aceito/);
    expect(contentProblem('heif')).toBeNull();
  });
});

describe('validação antes do envio', () => {
  const ok = (name: string, type: string, size = 1000) => validateImageFile({ name, type, size }, 8);

  it('aceita os formatos da API, inclusive HEIC sem tipo informado pelo sistema', () => {
    for (const [name, type] of [
      ['a.jpg', 'image/jpeg'],
      ['a.png', 'image/png'],
      ['a.webp', 'image/webp'],
      ['IMG_0001.HEIC', 'image/heic'],
      ['IMG_0001.HEIC', ''],
      ['a.avif', 'image/avif'],
      ['a.bmp', 'image/bmp'],
      ['a.tiff', 'image/tiff'],
    ])
      expect(ok(name, type)).toBeNull();
  });

  it('recusa GIF, outros tipos, arquivo vazio e arquivo grande', () => {
    expect(ok('a.gif', 'image/gif')).toMatch(/formato de imagem não é aceito/);
    expect(ok('a.pdf', 'application/pdf')).toMatch(/formato de arquivo não é aceito/);
    expect(ok('a.jpg', 'image/jpeg', 0)).toMatch(/vazio/);
    expect(ok('a.jpg', 'image/jpeg', 9 * 1024 * 1024)).toMatch(/tamanho máximo é 8 MB/);
  });

  it('o seletor de arquivos oferece tipos e extensões', () => {
    expect(ACCEPT_ATTRIBUTE).toContain('image/heic');
    expect(ACCEPT_ATTRIBUTE).toContain('.heic');
    expect(ACCEPT_ATTRIBUTE).not.toContain('gif');
  });
});

describe('card de formatos aceitos', () => {
  it('lista só os formatos que a API processa, em linguagem simples', () => {
    expect(FORMATS_NOTICE).toBe('São aceitos apenas os seguintes formatos de imagens: JPG, JPEG, PNG, WEBP, HEIC, HEIF, AVIF, BMP e TIFF.');
    expect(FORMATS_NOTICE).not.toMatch(/GIF/);
  });
  it('a mensagem de formato recusado diz quais formatos usar', () => {
    expect(validateImageFile({ name: 'a.gif', type: 'image/gif', size: 10 }, 8)).toBe(
      'Este formato de imagem não é aceito. Envie a foto em JPG, JPEG, PNG, WEBP, HEIC, HEIF, AVIF, BMP ou TIFF.',
    );
  });
});
