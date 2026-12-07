import { DocSection, ExtLink, StatusBadge } from '../components/about/AboutSections';
import { PageHero } from '../components/layout/PageHero';
import { PHOTO_CREDITS } from '../data/photos';
import { useIntegrations } from '../hooks/queries';

const TOC = [
  ['visao-geral', 'A', 'O que é a OASIS'],
  ['monitoramento', 'B', 'Monitoramento do campo'],
  ['fotos', 'C', 'Análise de fotos'],
  ['embrapa', 'D', 'Conteúdo da Embrapa'],
  ['seguranca', 'E', 'Seus dados'],
  ['equipe', 'F', 'Equipe'],
  ['referencias', 'G', 'Fontes de informação'],
  ['fotografias', 'H', 'Créditos das fotografias'],
] as const;

const TEAM = ['Antonio Vinícius', 'Renan Souza', 'Lucas Vinícius', 'Vitória Barboza'];

const REFS: [string, string][] = [
  ['Embrapa Uva e Vinho', 'https://www.embrapa.br/uva-e-vinho'],
  ['Embrapa Semiárido', 'https://www.embrapa.br/semiarido'],
  ['Coleção 500 Perguntas 500 Respostas (Embrapa)', 'https://www.agroapi.cnptia.embrapa.br/portal/'],
  ['Zoneamento Agrícola de Risco Climático (Ministério da Agricultura)', 'https://www.gov.br/agricultura/pt-br/assuntos/riscos-seguro/programa-nacional-de-zoneamento-agricola-de-risco-climatico'],
];

export default function About() {
  const integrations = useIntegrations();
  const s = integrations.data;
  const available = (on: boolean | undefined) =>
    on === undefined ? null : on ? <StatusBadge level="ok" label="Disponível" /> : <StatusBadge level="pending" label="Indisponível no momento" />;

  return (
    <>
      <PageHero
        eyebrow="Sobre"
        title="Conheça a OASIS"
        description="O que a plataforma faz, de onde vêm as informações e como os seus dados são cuidados."
      />
      <div className="container page-body">
        <div className="doc-layout">
          <nav className="card doc-toc" aria-label="Sumário">
            <strong>Nesta página</strong>
            <ol>
              {TOC.map(([id, letter, title]) => (
                <li key={id}>
                  <a href={`#${id}`}>
                    <span>{letter}</span> {title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="doc-content">
            <DocSection id="visao-geral" letter="A" title="O que é a OASIS">
              <p>
                A OASIS ajuda a acompanhar o vinhedo em um só lugar. Ela reúne as medições feitas no campo, a análise de fotos dos cachos e orientações da Embrapa sobre o
                cultivo da uva.
              </p>
              <p>
                O nome vem de <strong>Observação Agroambiental Sensorizada, Inteligente e Sustentável</strong>. A plataforma foi criada no Projeto Integrador “Inteligência de
                Dados no Vale do São Francisco”.
              </p>
              <ul className="bullets">
                <li>
                  <strong>Monitoramento:</strong> acompanhe temperatura e umidade do campo.
                </li>
                <li>
                  <strong>Análises:</strong> envie a foto de um cacho e receba uma avaliação da aparência da uva.
                </li>
                <li>
                  <strong>Histórico e classificação:</strong> compare os resultados ao longo da safra.
                </li>
                <li>
                  <strong>Uvas:</strong> consulte perguntas e respostas da Embrapa e as melhores épocas de plantio.
                </li>
              </ul>
            </DocSection>

            <DocSection id="monitoramento" letter="B" title="Monitoramento do campo" status={available(s?.thingspeak.configured)}>
              <p>Os sensores instalados no vinhedo medem o ambiente e enviam os valores para a plataforma.</p>
              <ul className="bullets">
                <li>Os valores mais recentes aparecem na página Monitoramento, junto com o horário da última medição.</li>
                <li>Os gráficos mostram a evolução nas últimas 24 horas, 7 dias ou 30 dias.</li>
                <li>A página se atualiza sozinha a cada minuto.</li>
                <li>Se o sensor parar de enviar, a página avisa desde quando não há medições novas.</li>
              </ul>
            </DocSection>

            <DocSection id="fotos" letter="C" title="Análise de fotos">
              <p>Na página Análises, você envia a foto de um cacho de uva e o sistema avalia a aparência da fruta.</p>
              <ol className="doc-flow">
                <li>Escolha uma foto do aparelho ou tire na hora com a câmera.</li>
                <li>Confira a prévia e envie.</li>
                <li>O sistema marca na foto os cachos encontrados.</li>
                <li>Você recebe a qualidade, o estágio de maturação e observações sobre o que foi visto.</li>
              </ol>
              <p>
                <strong>Para um bom resultado:</strong> fotografe o cacho inteiro, de perto, com boa luz e sem tremer.
              </p>
              <p>
                <strong>Importante:</strong> a análise é feita automaticamente e pode errar. Ela ajuda a decidir o que observar no campo, mas não substitui a avaliação de um
                engenheiro agrônomo. A variedade registrada é a cadastrada para o talhão; quando o sistema sugere outra variedade pela foto, vale conferir no campo.
              </p>
            </DocSection>

            <DocSection id="embrapa" letter="D" title="Conteúdo da Embrapa" status={available(s?.embrapa.configured)}>
              <p>A aba Uvas reúne informações oficiais da Embrapa, a empresa pública de pesquisa agropecuária do Brasil.</p>
              <ul className="bullets">
                <li>
                  <strong>Perguntas e respostas</strong> sobre o cultivo da uva, escritas por pesquisadores.
                </li>
                <li>
                  <strong>Épocas de plantio</strong> com menor risco climático para municípios do Vale do São Francisco.
                </li>
                <li>Cada resposta mostra a fonte e a data da consulta.</li>
              </ul>
            </DocSection>

            <DocSection id="seguranca" letter="E" title="Seus dados">
              <ul className="bullets">
                <li>Cada empresa vê somente os próprios sensores, fotos e resultados.</li>
                <li>O acesso é feito com login e senha, e cada perfil vê apenas o que precisa.</li>
                <li>As senhas são guardadas de forma protegida e ninguém consegue lê-las.</li>
                <li>A localização e outras informações escondidas nas fotos são apagadas assim que elas chegam.</li>
                <li>Depois de várias tentativas de login erradas, o acesso fica bloqueado por alguns minutos.</li>
              </ul>
            </DocSection>

            <DocSection id="equipe" letter="F" title="Equipe">
              <p>Projeto desenvolvido pela equipe OASIS na Faculdade Senac, no Recife:</p>
              <ul className="bullets">
                {TEAM.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </DocSection>

            <DocSection id="referencias" letter="G" title="Fontes de informação">
              <ul className="ref-list">
                {REFS.map(([label, href]) => (
                  <li key={href}>
                    <ExtLink href={href}>{label}</ExtLink>
                  </li>
                ))}
              </ul>
            </DocSection>

            <DocSection id="fotografias" letter="H" title="Créditos das fotografias">
              <p>As fotos de uvas e videiras são reais e foram publicadas com licenças que permitem o uso com o nome do autor.</p>
              <ul className="ref-list photo-credits">
                {PHOTO_CREDITS.map((p) => (
                  <li key={p.source}>
                    <strong>{p.caption}</strong>. Foto de {p.author}, <ExtLink href={p.licenseUrl}>{p.license}</ExtLink> ·{' '}
                    <ExtLink href={p.source}>arquivo original</ExtLink>
                  </li>
                ))}
              </ul>
            </DocSection>
          </div>
        </div>
      </div>
    </>
  );
}
