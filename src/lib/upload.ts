import { formatBytes } from './format';

/** Formatos aceitos pela API (identificados pelo conteúdo do arquivo; o servidor converte tudo para JPEG). */
export const FORMAT_NAMES = ['JPG', 'JPEG', 'PNG', 'WEBP', 'HEIC', 'HEIF', 'AVIF', 'BMP', 'TIFF'];
const joinList = (items: string[], last: string) => `${items.slice(0, -1).join(', ')} ${last} ${items[items.length - 1]}`;
/** "JPG, JPEG, … e TIFF": usado no card informativo. */
export const FORMATS_AND = joinList(FORMAT_NAMES, 'e');
/** "JPG, JPEG, … ou TIFF": usado nas mensagens de erro. */
export const ACCEPTED_FORMATS_TEXT = joinList(FORMAT_NAMES, 'ou');
export const FORMATS_NOTICE = `São aceitos apenas os seguintes formatos de imagens: ${FORMATS_AND}.`;
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif', 'image/bmp', 'image/tiff'];
const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.jfif', '.png', '.webp', '.heic', '.heif', '.avif', '.bmp', '.tif', '.tiff'];
/** Valor do atributo `accept` do seletor de arquivos (tipos MIME e extensões: alguns sistemas não informam o tipo do HEIC). */
export const ACCEPT_ATTRIBUTE = [...ACCEPTED_IMAGE_TYPES, ...ACCEPTED_EXTENSIONS].join(',');

export type ImageKind = 'jpeg' | 'png' | 'webp' | 'heif' | 'avif' | 'bmp' | 'tiff' | 'gif';

/** Formatos que nem todo navegador mostra na prévia, mas que a API converte normalmente. */
export const SERVER_CONVERTED: ReadonlySet<ImageKind> = new Set(['heif', 'tiff', 'avif']);

const HEIF_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs', 'mif1', 'msf1']);
const AVIF_BRANDS = new Set(['avif', 'avis']);

/** Identifica o formato pela assinatura dos primeiros bytes (não confia na extensão nem no tipo informado). */
export function sniffImageKind(bytes: Uint8Array): ImageKind | null {
  const b = bytes;
  const ascii = (start: number, end: number) => String.fromCharCode(...b.slice(start, end));
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.length >= 8 && b[0] === 0x89 && ascii(1, 4) === 'PNG' && b[4] === 0x0d && b[5] === 0x0a) return 'png';
  if (b.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp';
  if (b.length >= 6 && (ascii(0, 6) === 'GIF87a' || ascii(0, 6) === 'GIF89a')) return 'gif';
  if (b.length >= 4 && ((b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2a && b[3] === 0x00) || (b[0] === 0x4d && b[1] === 0x4d && b[2] === 0x00 && b[3] === 0x2a))) return 'tiff';
  if (b.length >= 2 && b[0] === 0x42 && b[1] === 0x4d) return 'bmp';
  if (b.length >= 12 && ascii(4, 8) === 'ftyp') {
    // caixa "ftyp" do ISO BMFF: marca principal (bytes 8–11) e marcas compatíveis até o fim da caixa
    const size = Math.min(b.length, ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0 || b.length);
    const brands = [ascii(8, 12)];
    for (let i = 16; i + 4 <= size; i += 4) brands.push(ascii(i, i + 4));
    if (brands.some((x) => AVIF_BRANDS.has(x))) return 'avif';
    if (brands.some((x) => HEIF_BRANDS.has(x))) return 'heif';
  }
  return null;
}

/** Lê o início do arquivo e identifica o formato real. */
export async function readImageKind(file: Blob): Promise<ImageKind | null> {
  const head = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  return sniffImageKind(head);
}

/** Validação local antes do envio (a API valida de novo, inclusive o conteúdo real do arquivo). */
export function validateImageFile(file: { name: string; type: string; size: number }, maxMb: number): string | null {
  const name = file.name.toLowerCase();
  if (file.type === 'image/gif' || name.endsWith('.gif'))
    return `Este formato de imagem não é aceito. Envie a foto em ${ACCEPTED_FORMATS_TEXT}.`;
  const knownType = ACCEPTED_IMAGE_TYPES.includes(file.type);
  const knownExtension = ACCEPTED_EXTENSIONS.some((ext) => name.endsWith(ext));
  // Alguns sistemas (ex.: Windows com HEIC) não informam o tipo; nesse caso vale a extensão, e o conteúdo é conferido depois.
  if (!knownType && !(file.type === '' && knownExtension) && !(file.type === 'application/octet-stream' && knownExtension))
    return `Este formato de arquivo não é aceito. Envie a foto em ${ACCEPTED_FORMATS_TEXT}.`;
  if (file.size === 0) return 'O arquivo está vazio.';
  if (file.size > maxMb * 1024 * 1024) return `A foto tem ${formatBytes(file.size)}. O tamanho máximo é ${maxMb} MB.`;
  return null;
}

/** Confere o conteúdo: o arquivo precisa ser de fato uma imagem num formato aceito (ex.: PDF renomeado para .jpg é recusado). */
export function contentProblem(kind: ImageKind | null): string | null {
  if (kind === null) return `Não conseguimos abrir este arquivo como foto. Ele pode estar danificado. Envie uma foto em ${ACCEPTED_FORMATS_TEXT}.`;
  if (kind === 'gif') return `Este formato de imagem não é aceito. Envie a foto em ${ACCEPTED_FORMATS_TEXT}.`;
  return null;
}

/** Confirma no navegador que o arquivo é uma imagem legível (arquivos corrompidos falham aqui). */
export function decodeImage(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error('Não conseguimos abrir esta foto. O arquivo pode estar danificado. Tente outra foto.'));
    img.src = url;
  });
}
