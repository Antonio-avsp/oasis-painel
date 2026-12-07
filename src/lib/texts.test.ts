import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Arquivos com texto exibido ao usuário (código-fonte do painel, sem testes). */
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.(tsx?|html)$/.test(name) && !name.endsWith('.test.ts') ? [path] : [];
  });
}

/** Remove comentários: o travessão pode aparecer na documentação do código, nunca na tela. */
const withoutComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

describe('linguagem da interface', () => {
  const files = [...sources('src'), 'index.html'];

  it('não usa travessão (—) em nenhum texto exibido', () => {
    const found = files.filter((f) => withoutComments(readFileSync(f, 'utf8')).includes('—'));
    expect(found).toEqual([]);
  });

  it('não mostra nomes técnicos de configuração ao usuário', () => {
    const technical = /THINGSPEAK_|EMBRAPA_CONSUMER|python -m app\.cli|(?<!meta)\.env\b|X-Device-Token|onnxruntime|ml\/export_model/;
    const found = files.filter((f) => technical.test(withoutComments(readFileSync(f, 'utf8'))));
    expect(found).toEqual([]);
  });
});
