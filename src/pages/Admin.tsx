import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2, ChevronLeft, ChevronRight, Database, HardDrive, Pencil, Plus, ScanSearch, ScrollText, Server, Settings2, ShieldCheck, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, errorMessage, LoadingBlock } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { AUDIT_ACTION_LABEL, ROLE_DESCRIPTION, ROLE_LABEL } from '../data/labels';
import type { Role, User } from '../data/types';
import { useAudit, useOrganizations, usePermissionMatrix, useSystemStatus, useUsers } from '../hooks/queries';
import { formatDateTime, formatNumber, formatRelative } from '../lib/format';
import { createOrganization, createUser, updateUser } from '../services/api';

const ROLES: Role[] = ['admin', 'gestor', 'operador'];
const PASSWORD_RULE = 'Mínimo de 8 caracteres, com letras e números.';
const validPassword = (p: string) => p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);

function UserForm({ user, onDone }: { user?: User; onDone: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const { user: me } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [role, setRole] = useState<Role>(user?.role ?? 'operador');
  const [active, setActive] = useState(user?.isActive ?? true);
  const [password, setPassword] = useState('');
  const [organizationId, setOrganizationId] = useState<number | null>(user?.organizationId ?? null);
  const [error, setError] = useState<string | null>(null);
  const self = user?.id === me?.id;
  const orgs = useOrganizations();
  const mutation = useMutation({
    mutationFn: () => {
      const membership = { organizationId: role === 'admin' ? null : organizationId };
      if (!user) return createUser({ name: name.trim(), email: email.trim(), role, password, ...membership });
      const patch: Parameters<typeof updateUser>[1] = {};
      if (name.trim() !== user.name) patch.name = name.trim();
      if (role !== user.role) patch.role = role;
      if (membership.organizationId !== user.organizationId) patch.organizationId = membership.organizationId;
      if (active !== user.isActive) patch.isActive = active;
      if (password) patch.password = password;
      return updateUser(user.id, patch);
    },
    onSuccess: (u) => {
      void qc.invalidateQueries({ queryKey: ['users'] });
      void qc.invalidateQueries({ queryKey: ['audit'] });
      toast.success(user ? `Usuário ${u.email} atualizado.` : `Usuário ${u.email} criado.`);
      onDone();
    },
    onError: (e) => setError(errorMessage(e)),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError('Informe o nome.');
    if (!user && !/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Informe um e-mail válido.');
    if ((!user || password) && !validPassword(password)) return setError(`Senha: ${PASSWORD_RULE}`);
    setError(null);
    mutation.mutate();
  };
  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="form-grid">
        <div className="field span-2">
          <label htmlFor="u-name">Nome</label>
          <input id="u-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
        </div>
        <div className="field span-2">
          <label htmlFor="u-email">E-mail</label>
          <input id="u-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!!user} maxLength={160} autoComplete="off" />
        </div>
        <div className="field span-2">
          <label htmlFor="u-role">Perfil</label>
          <select id="u-role" className="select" value={role} onChange={(e) => setRole(e.target.value as Role)} disabled={self}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}: {ROLE_DESCRIPTION[r]}
              </option>
            ))}
          </select>
          {self && <span className="field-hint">Você não pode alterar o próprio perfil.</span>}
        </div>
        {role !== 'admin' && (
          <div className="field span-2">
            <label htmlFor="u-org">Empresa</label>
            <select id="u-org" className="select" value={organizationId ?? ''} onChange={(e) => setOrganizationId(Number(e.target.value) || null)}>
              <option value="">Empresa padrão</option>
              {orgs.data?.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
            <span className="field-hint">O usuário verá apenas os dados desta empresa.</span>
          </div>
        )}
        <div className="field span-2">
          <label htmlFor="u-pass">{user ? 'Nova senha (opcional)' : 'Senha inicial'}</label>
          <input id="u-pass" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          <span className="field-hint">{PASSWORD_RULE} Informe a senha ao usuário por um canal seguro.</span>
        </div>
        {user && !self && (
          <label className="checkbox span-2">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Usuário ativo (desmarque para bloquear o acesso)
          </label>
        )}
      </div>
      {error && <div className="form-error">{error}</div>}
      <div className="form-actions">
        <button className="btn btn-primary" disabled={mutation.isPending}>
          {mutation.isPending && <span className="spinner" />} {user ? 'Salvar' : 'Criar usuário'}
        </button>
      </div>
    </form>
  );
}

function UsersTab() {
  const users = useUsers();
  const [editing, setEditing] = useState<User | 'new' | null>(null);
  return (
    <section className="card">
      <div className="card-head card-pad" style={{ marginBottom: 0 }}>
        <div>
          <h3 className="card-title">Usuários</h3>
          <p className="card-sub">Perfis: {ROLES.map((r) => ROLE_LABEL[r]).join(', ')}. Usuários desativados perdem o acesso imediatamente.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setEditing('new')}>
          <Plus /> Novo usuário
        </button>
      </div>
      {users.isPending ? (
        <LoadingBlock height={200} />
      ) : users.isError ? (
        <ErrorState error={users.error} onRetry={() => void users.refetch()} />
      ) : (
        <div className="table-wrap">
          <table className="table table-cards">
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Perfil</th>
                <th>Empresa</th>
                <th>Situação</th>
                <th>Último acesso</th>
                <th>Criado em</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {users.data.map((u) => (
                <tr key={u.id} className={u.isActive ? '' : 'is-muted'}>
                  <td data-label="Nome">
                    <strong>{u.name}</strong>
                  </td>
                  <td data-label="E-mail">{u.email}</td>
                  <td data-label="Perfil">{ROLE_LABEL[u.role]}</td>
                  <td data-label="Empresa">{u.organizationName ?? <span className="muted">Todas</span>}</td>
                  <td data-label="Situação">
                    <span className={`badge ${u.isActive ? 'badge-boa' : 'badge-neutral'}`}>{u.isActive ? 'Ativo' : 'Desativado'}</span>
                  </td>
                  <td data-label="Último acesso">{u.lastLoginAt ? formatRelative(u.lastLoginAt) : 'nunca'}</td>
                  <td data-label="Criado em">{formatDateTime(u.createdAt)}</td>
                  <td data-label="">
                    <button className="btn btn-ghost btn-sm" onClick={() => setEditing(u)}>
                      <Pencil /> Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={editing !== null} onClose={() => setEditing(null)} label={editing === 'new' ? 'Novo usuário' : 'Editar usuário'} size="sm">
        <div className="modal-body">
          <h2 className="modal-title">{editing === 'new' ? 'Novo usuário' : `Editar ${editing?.name ?? ''}`}</h2>
          {editing && <UserForm key={editing === 'new' ? 'new' : editing.id} user={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
        </div>
      </Modal>
    </section>
  );
}

function OrganizationsTab() {
  const orgs = useOrganizations();
  const qc = useQueryClient();
  const toast = useToast();
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const create = useMutation({
    mutationFn: () => createOrganization({ name: name.trim(), city: city.trim() || null }),
    onSuccess: (o) => {
      void qc.invalidateQueries({ queryKey: ['organizations'] });
      toast.success(`${o.name} cadastrada.`);
      setName('');
      setCity('');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <section className="card">
      <div className="card-head card-pad" style={{ marginBottom: 0 }}>
        <div>
          <h3 className="card-title">Empresas</h3>
          <p className="card-sub">Cada empresa vê apenas os próprios sensores, análises, dados do clima e planilhas. O administrador vê todas.</p>
        </div>
      </div>
      <form
        className="table-toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim().length >= 2) create.mutate();
        }}
      >
        <input className="input" placeholder="Nome da empresa" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} aria-label="Nome da empresa" />
        <input className="input" placeholder="Cidade (opcional)" value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} aria-label="Cidade" />
        <button className="btn btn-primary btn-sm" disabled={create.isPending || name.trim().length < 2}>
          <Plus /> Cadastrar
        </button>
      </form>
      {orgs.isPending ? (
        <LoadingBlock height={160} />
      ) : orgs.isError ? (
        <ErrorState error={orgs.error} />
      ) : (
        <div className="table-wrap">
          <table className="table table-cards">
            <thead>
              <tr>
                <th>Empresa</th>
                <th>Cidade</th>
                <th className="num">Usuários</th>
                <th className="num">Sensores</th>
                <th>Criada em</th>
              </tr>
            </thead>
            <tbody>
              {orgs.data.map((o) => (
                <tr key={o.id}>
                  <td data-label="Organização">
                    <strong>{o.name}</strong>
                  </td>
                  <td data-label="Cidade">{o.city ?? '-'}</td>
                  <td data-label="Usuários" className="num">{o.users}</td>
                  <td data-label="Sensores" className="num">{o.sensors}</td>
                  <td data-label="Criada em">{formatDateTime(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

const OPS: [string, string][] = [['R', 'ver'], ['C', 'criar'], ['U', 'editar'], ['D', 'excluir']];
/** "CRUD" → "ver, criar, editar, excluir"; vazio → "sem acesso". */
const opsText = (ops: string | undefined) => (ops ? OPS.filter(([k]) => ops.includes(k)).map(([, w]) => w).join(', ') : 'sem acesso');

/** Matriz lida da API: é a mesma que as rotas aplicam (não uma cópia da documentação). */
function PermissionsTab() {
  const matrix = usePermissionMatrix();
  if (matrix.isPending) return <LoadingBlock />;
  if (matrix.isError) return <ErrorState error={matrix.error} />;
  const m = matrix.data;
  return (
    <section className="card">
      <div className="card-head card-pad" style={{ marginBottom: 0 }}>
        <div>
          <h3 className="card-title">Perfis e permissões</h3>
          <p className="card-sub">
            O que cada perfil pode fazer em cada parte do sistema. Tentativas sem permissão ficam registradas em Atividades como “Acesso negado”.
          </p>
        </div>
      </div>
      <div className="table-wrap">
        <table className="table rbac-matrix">
          <thead>
            <tr>
              <th>Área</th>
              {m.roles.map((r) => (
                <th key={r.id}>{r.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {m.resources.map((res) => (
              <tr key={res.id}>
                <td>
                  <strong>{res.label}</strong>
                </td>
                {m.roles.map((r) => (
                  <td key={r.id}>
                    <span className="rbac-ops">{opsText(res.permissions[r.id])}</span>
                    {res.permissions[r.id] && res.scope[r.id] && <span className="rbac-scope">{res.scope[r.id]}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const COUNT_LABEL: Record<string, string> = {
  usuarios: 'Usuários',
  sensores: 'Sensores',
  leituras: 'Análises',
  leituras_demonstracao: 'Análises de demonstração',
  medicoes_ambientais: 'Medições do clima',
  importacoes: 'Planilhas importadas',
};

function SystemTab() {
  const status = useSystemStatus();
  if (status.isPending) return <LoadingBlock />;
  if (status.isError) return <ErrorState error={status.error} onRetry={() => void status.refetch()} />;
  const s = status.data;
  return (
    <div className="stack">
      <div className="grid-3">
        <section className="card card-pad info-card">
          <Server aria-hidden="true" />
          <h3>Sistema</h3>
          <dl className="kv">
            <dt>Versão</dt>
            <dd>{s.version}</dd>
            <dt>Situação</dt>
            <dd>{s.environment === 'production' ? 'Em uso (produção)' : 'Em testes'}</dd>
            <dt>Fuso horário</dt>
            <dd>{s.timezone}</dd>
            <dt>Acesso sem login</dt>
            <dd>{s.publicRead ? 'Permitido (não recomendado)' : 'Bloqueado'}</dd>
          </dl>
        </section>
        <section className="card card-pad info-card">
          <ScanSearch aria-hidden="true" />
          <h3>Análise de fotos</h3>
          <dl className="kv">
            <dt>Modo</dt>
            <dd>{s.detector === 'yolo' ? 'Localiza os cachos e avalia a cor' : 'Avalia apenas as cores da foto'}</dd>
          </dl>
          {!s.modelLoaded && <p className="small">A localização automática dos cachos está desligada. Peça à equipe técnica para ativá-la.</p>}
        </section>
        <section className="card card-pad info-card">
          <Database aria-hidden="true" />
          <h3>Dados</h3>
          <dl className="kv">
            <dt>Fotos guardadas</dt>
            <dd>
              <HardDrive size={14} style={{ display: 'inline', verticalAlign: '-2px' }} />{' '}
              {s.storageMb == null ? 'indisponível no momento' : `${s.storageMb.toLocaleString('pt-BR')} MB`}
            </dd>
            {Object.entries(s.counts).map(([k, v]) => (
              <Fragment2 key={k} label={COUNT_LABEL[k] ?? k} value={formatNumber(v)} />
            ))}
          </dl>
        </section>
      </div>
      {s.counts.leituras_demonstracao > 0 && (
        <div className="notice notice-warn">
          <span>
            Há {formatNumber(s.counts.leituras_demonstracao)} análises de demonstração (exemplos fictícios). Peça à equipe técnica para removê-las antes de usar dados reais.
          </span>
        </div>
      )}
    </div>
  );
}

function Fragment2({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </>
  );
}

function AuditTab() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const audit = useAudit(page, action || undefined);
  const pages = audit.data ? Math.max(1, Math.ceil(audit.data.total / audit.data.pageSize)) : 1;
  return (
    <section className="card">
      <div className="table-toolbar">
        <select
          className="select"
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          aria-label="Filtrar por ação"
        >
          <option value="">Todas as ações</option>
          {Object.entries(AUDIT_ACTION_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      {audit.isPending ? (
        <LoadingBlock />
      ) : audit.isError ? (
        <ErrorState error={audit.error} onRetry={() => void audit.refetch()} />
      ) : audit.data.items.length === 0 ? (
        <EmptyState compact title="Nenhum registro" />
      ) : (
        <div className="table-wrap">
          <table className="table table-cards">
            <thead>
              <tr>
                <th>Data</th>
                <th>Ação</th>
                <th>Usuário</th>
                <th>Item</th>
                <th>Detalhes</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {audit.data.items.map((a) => (
                <tr key={a.id}>
                  <td data-label="Data" className="nowrap">{formatDateTime(a.createdAt)}</td>
                  <td data-label="Ação">{AUDIT_ACTION_LABEL[a.action] ?? a.action}</td>
                  <td data-label="Usuário">{a.actor ?? '-'}</td>
                  <td data-label="Item" className="mono small">{a.target ?? '-'}</td>
                  <td data-label="Detalhes" className="small audit-details">{a.details ?? '-'}</td>
                  <td data-label="IP" className="mono small">{a.ip ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="pagination">
        <span>{audit.data ? `${formatNumber(audit.data.total)} registros` : ''}</span>
        <div className="row">
          <button className="icon-btn" onClick={() => setPage((p) => p - 1)} disabled={page <= 1} aria-label="Página anterior">
            <ChevronLeft />
          </button>
          <span>
            Página {page} de {pages}
          </span>
          <button className="icon-btn" onClick={() => setPage((p) => p + 1)} disabled={page >= pages} aria-label="Próxima página">
            <ChevronRight />
          </button>
        </div>
      </div>
    </section>
  );
}

const TABS = [
  { id: 'usuarios', label: 'Usuários', icon: Users, el: <UsersTab /> },
  { id: 'organizacoes', label: 'Empresas', icon: Building2, el: <OrganizationsTab /> },
  { id: 'permissoes', label: 'Perfis e permissões', icon: ShieldCheck, el: <PermissionsTab /> },
  { id: 'sistema', label: 'Sistema', icon: Settings2, el: <SystemTab /> },
  { id: 'auditoria', label: 'Atividades', icon: ScrollText, el: <AuditTab /> },
];

export default function Admin() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.id === params.get('aba')) ?? TABS[0];
  return (
    <div className="page">
      <PageHeader eyebrow="Sistema"
        title="Administração" description="Usuários, empresas, permissões, situação do sistema e registro de atividades." />
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab.id === t.id} onClick={() => setParams(t.id === 'usuarios' ? {} : { aba: t.id }, { replace: true })}>
            <t.icon /> {t.label}
          </button>
        ))}
      </div>
      {tab.el}
    </div>
  );
}
