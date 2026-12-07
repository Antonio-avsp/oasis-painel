import { ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';

/* ------------------------------------------------------------------ situação das funcionalidades */
type Level = 'ok' | 'partial' | 'pending' | 'planned' | 'code';

const LEVEL: Record<Level, { label: string; cls: string }> = {
  ok: { label: 'Implementado', cls: 'badge-boa' },
  partial: { label: 'Parcial', cls: 'badge-atencao' },
  pending: { label: 'Aguardando configuração', cls: 'badge-atencao' },
  planned: { label: 'Planejado', cls: 'badge-neutral' },
  code: { label: 'Código disponível', cls: 'badge-neutral' },
};

export function StatusBadge({ level, label }: { level: Level; label?: string }) {
  return <span className={`badge ${LEVEL[level].cls}`}>{label ?? LEVEL[level].label}</span>;
}

/* ------------------------------------------------------------------ blocos de documentação */
export function DocSection({ id, letter, title, status, children }: { id: string; letter: string; title: string; status?: ReactNode; children: ReactNode }) {
  return (
    <section className="doc-section" id={id} aria-labelledby={`${id}-titulo`}>
      <header>
        <span className="doc-letter" aria-hidden="true">
          {letter}
        </span>
        <h2 id={`${id}-titulo`}>{title}</h2>
        {status}
      </header>
      <div className="doc-body">{children}</div>
    </section>
  );
}

export function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children} <ExternalLink className="ext-icon" aria-hidden="true" />
    </a>
  );
}
