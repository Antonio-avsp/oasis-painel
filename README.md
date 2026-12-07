<div align="center">

# OASIS · Painel Web

**Observação Agroambiental Sensorizada, Inteligente e Sustentável**

Aplicação web para monitorar e classificar uvas com IoT e visão computacional<br>
Projeto Integrador **“Inteligência de Dados no Vale do São Francisco”**

[![CI/CD](https://github.com/Antonio-avsp/oasis-painel/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/Antonio-avsp/oasis-painel/actions/workflows/ci-cd.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)

[**Acessar o sistema**](https://oasis-painel-lilac.vercel.app) ·
[API (backend e IA)](https://github.com/Antonio-avsp/oasis-api) ·
[Banco de dados](https://github.com/Antonio-avsp/oasis-banco)

</div>

---

## Sobre

O **painel da OASIS** é a interface do produtor, do gestor da exportadora e do operador de campo. Nele se acompanha o vinhedo: fotos analisadas por inteligência artificial com os cachos marcados, variedade prevista pela foto comparada com o cadastro do talhão, classificação de cada leitura, indicadores, mapa dos sensores, monitoramento IoT e conteúdo técnico da Embrapa.

Todos os dados exibidos vêm da [API OASIS](https://github.com/Antonio-avsp/oasis-api) — nada é gerado no navegador. Sem dados registrados, as telas mostram estados vazios e orientam o primeiro passo: cadastrar um sensor, importar um arquivo ou enviar uma imagem.

### Principais recursos

- **Análise de imagens com IA:** envio de foto, cachos detectados pelo modelo YOLO desenhados sobre a imagem, confiança por cacho, variedade prevista × cadastrada e classificação final.
- **Dashboard:** indicadores do período comparados ao anterior, gráficos por dia e hora, mapa, alertas e últimas leituras.
- **Sensores:** mapa com coordenadas reais, status calculado (online, atenção, offline) e cadastro com token exibido uma única vez.
- **Monitoramento IoT:** canal do ThingSpeak com atualização automática e aviso de dados desatualizados.
- **Histórico e classificação:** filtros combináveis, paginação no servidor e exportação CSV.
- **Importação:** CSV, Excel e JSON com pré-visualização validada pelo servidor.
- **Conhecimento:** Perguntas e Respostas da Embrapa e épocas de plantio (Zarc) para o Submédio São Francisco.
- **Administração:** usuários, perfis, exportadoras, matriz de permissões, estado do sistema e auditoria.

## Sumário

- [Arquitetura](#arquitetura)
- [Tecnologias](#tecnologias)
- [Como executar](#como-executar)
- [Páginas](#páginas)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Nuvem e deploy](#nuvem-e-deploy)
- [Segurança](#segurança)
- [Experiência e estados da interface](#experiência-e-estados-da-interface)
- [Identidade visual](#identidade-visual)
- [Testes](#testes)
- [Equipe](#equipe)

## Arquitetura

```mermaid
flowchart LR
  U["Usuário"] -- HTTPS --> V["Vercel (CDN)<br/>SPA React"]
  V -- "HTTPS + JWT<br/>VITE_API_URL" --> A["API OASIS<br/>Render"]
  A --> IA["YOLO26 (ONNX)<br/>cachos e variedades"]
  A --> DB[("PostgreSQL<br/>Supabase")]
  A --> TS["ThingSpeak"]
  A --> EM["Embrapa AgroAPI"]
```

O navegador fala **somente com a API OASIS**. As integrações externas (ThingSpeak e Embrapa) também passam por ela, então nenhuma chave chega ao frontend e não existem variáveis `VITE_` para essas integrações. Quando uma integração não está configurada, a página explica o que falta em vez de exibir dados substitutos.

## Tecnologias

| Área | Tecnologias |
| --- | --- |
| Base | React 19, TypeScript, Vite |
| Dados | TanStack React Query (cache, paginação, atualização automática) |
| Rotas | React Router (páginas carregadas sob demanda) |
| Visualização | Chart.js (react-chartjs-2), Leaflet (react-leaflet), Lucide (ícones) |
| Tipografia | Fraunces e Inter (Fontsource) |
| Qualidade | Vitest, verificação de tipos completa no build, gitleaks no CI |
| Hospedagem | Vercel (build no GitHub Actions, CDN global e HTTPS gerenciado) |

## Como executar

Pré-requisitos: Node.js 22+ e a [API OASIS](https://github.com/Antonio-avsp/oasis-api) rodando em `http://localhost:8000`.

```bash
npm install
npm run dev        # http://localhost:5173 — /api é encaminhado para http://localhost:8000
npm run build      # verificação de tipos + build de produção em dist/
npm test           # testes (Vitest)
```

Para usar outra API em desenvolvimento: `OASIS_API_PROXY=http://192.168.0.10:8000 npm run dev`.

Na primeira execução da API, o administrador inicial é criado com o e-mail `OASIS_ADMIN_EMAIL` (padrão `admin@oasis.agr.br`). Os demais usuários são criados em **Administração → Usuários**.

### Build de produção

```bash
VITE_API_URL=https://api.suaempresa.com.br npm run build
```

| Variável | Uso |
| --- | --- |
| `VITE_API_URL` | Endereço HTTPS da API. Vazio = API na mesma origem do site (proxy reverso servindo `/api`) |
| `VITE_BASE` | Subdiretório de publicação (padrão `/`) |

`vercel.json` e `public/_redirects` já redirecionam as rotas da SPA para o `index.html`. A origem do site precisa estar em `CORS_ORIGINS` na API.

## Páginas

| Rota | Perfis | Conteúdo |
| --- | --- | --- |
| `/` | público | Página institucional: o projeto em linguagem simples, as uvas e o Vale do São Francisco, como usar a plataforma e números agregados reais quando existem |
| `/uvas` | público | **Perguntas e respostas** da Embrapa (Coleção 500 Perguntas 500 Respostas), **Época de plantio** (Zarc via Agritec v2) e **Variedades monitoradas** |
| `/uvas/:id` | público | Ficha da variedade, busca na Embrapa e, com login, histórico real |
| `/sobre` | público | Documentação técnica: situação de cada funcionalidade, arquitetura, IoT, Embrapa, YOLO, tecnologias, fluxo de dados e segurança |
| `/login` | público | Login com mensagens de erro, bloqueio por tentativas e orientação de redefinição |
| `/dashboard` | todos | Indicadores com comparação ao período anterior, ambiente, gráficos por dia/hora, evolução, sensores, variedades, mapa, alertas e últimas leituras |
| `/monitoramento` | todos | Canal do ThingSpeak: campos, último valor, mín./máx., gráficos (recentes, 24 h, 7 ou 30 dias) e atualização automática |
| `/sensores` | admin, gestor, operador | Mapa, status, filtros, tabela e cartões; cadastro de sensor (admin e gestor) |
| `/sensores/:id` | admin, gestor, operador | Indicadores, leituras por dia, ambiente, bateria e sinal; editar, gerar token, desativar, registrar medição |
| `/analises` | admin, gestor, operador | **Enviar imagem** (arquivo ou câmera do aparelho; JPEG, PNG, WEBP, HEIC/HEIF, AVIF, BMP e TIFF; validação pelo conteúdo, prévia, análise, imagem com caixas, detecções e ficha do modelo) e **Painel analítico** |
| `/classificacao` | todos | Resultado por variedade, filtros, evolução e maturação |
| `/historico` · `/historico/:id` | todos | Histórico paginado com filtros, ordenação, exportação CSV, detalhe da leitura e exclusão (admin e gestor) |
| `/importacao` | admin, gestor | Leituras, sensores e medições (CSV, Excel, JSON) com pré-visualização e histórico |
| `/administracao` | admin | Usuários, organizações, matriz de permissões, estado do sistema, auditoria e integração de dispositivos |
| `/conta` | todos | Dados do usuário e troca de senha |

Perfis: **administrador**, **gestor** (exportadora) e **operador** (campo e logística). Cada um vê só os dados da própria exportadora; esconder um menu aqui é conveniência, o bloqueio real é feito pela API.

## Estrutura do projeto

```
src/
├── pages/                  # uma página por rota (carregadas sob demanda)
├── components/
│   ├── layout/             # menu, cabeçalho de página, rodapé e guardas de rota
│   ├── analysis/           # envio de imagem, resultado, modelo em uso, detalhe da leitura
│   ├── reading/            # foto real da leitura com as caixas de detecção
│   ├── sensors/            # formulário de sensor e exibição do token
│   ├── embrapa/            # perguntas e respostas e painel do Zarc
│   ├── charts/ map/ ui/    # gráficos, mapa, estados, filtros, notificações
│   └── home/ about/ landing/ grape/   # página inicial, documentação e ilustrações
├── services/
│   ├── http.ts             # fetch com token, timeout, erros em português, imagens autenticadas
│   ├── api.ts              # funções tipadas de cada endpoint + matriz de permissões
│   ├── thingspeak.ts       # canal do ThingSpeak (via API)
│   └── embrapa.ts          # RespondeAgro e Agritec (via API)
├── hooks/queries.ts        # consultas React Query
├── context/AuthContext.tsx # sessão validada em /auth/me
├── data/                   # tipos do contrato da API, rótulos e catálogo de variedades
├── lib/                    # períodos, formatação, séries, Zarc, validação de upload, detecções
└── styles/                 # tokens de design e folhas de estilo por área
```

## Nuvem e deploy

O frontend é publicado na **Vercel** (PaaS: build, CDN global e HTTPS gerenciado). Quem publica é o pipeline do GitHub Actions — o deploy automático pelo Git da Vercel fica desligado em `vercel.json`.

```mermaid
flowchart LR
  P["push / pull request"] --> T["npm ci → Vitest → build<br/>(TypeScript + Vite)"]
  P --> S["gitleaks<br/>(todo o histórico)"]
  T --> D{"branch main?"}
  S --> D
  D -- sim --> V["vercel build + deploy --prod"] --> C["confere o site no ar"]
```

| Item | Onde |
| --- | --- |
| URL publicada | https://oasis-painel-lilac.vercel.app |
| Pipeline | [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml) — execuções na aba **Actions** |
| Infraestrutura em código | [`vercel.json`](vercel.json): framework, comandos, rotas da SPA e cabeçalhos de segurança |
| Variável na Vercel (Production) | `VITE_API_URL` = endereço HTTPS da API |
| Ambiente `producao` no GitHub | secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`; variável `OASIS_SITE_URL` |
| Logs | Vercel → projeto → **Deployments** (build) e **Logs** (acessos) |

Arquitetura completa em nuvem (API no Render, banco e fotos no Supabase, custos e deploy do zero): [`oasis-api/docs/nuvem.md`](https://github.com/Antonio-avsp/oasis-api/blob/main/docs/nuvem.md).

## Segurança

- **Autorização no servidor:** a interface lê as permissões em `/auth/me` só para mostrar ou esconder menus; a API recusa com 403 qualquer operação fora da matriz, mesmo chamada diretamente.
- **Sessão:** o JWT vai no cabeçalho `Authorization`; uma resposta 401 (token expirado, inválido ou usuário desativado) volta para o login, e **Sair** apaga o token.
- **Cabeçalhos** (`vercel.json`): Content-Security-Policy sem `eval` nem script inline, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` e `Permissions-Policy`. HTTPS obrigatório.
- **Sem segredos no bundle:** nenhuma chave de integração existe no frontend.

Controles completos (RBAC, isolamento, senhas e testes): [`oasis-api/docs/seguranca.md`](https://github.com/Antonio-avsp/oasis-api/blob/main/docs/seguranca.md).

## Experiência e estados da interface

- Toda consulta tem estado de **carregamento**, **erro** (com “Tentar novamente” e mensagem específica para falta de conexão ou de permissão) e **vazio**.
- Indicadores sem base exibem “—” em vez de um zero inventado; a evolução das classificações pede pelo menos dois dias com dados.
- Ações (cadastro, envio, importação, exclusão, troca de senha) mostram progresso, erros de validação do servidor e notificação de sucesso, e atualizam as telas dependentes.
- Integrações têm o estado **não configurado**, a **fonte e a data da consulta** em cada resultado e o aviso de **dados desatualizados** quando o serviço externo falha.

## Identidade visual

- Paleta vinho (`#6d1c3f` / `#86264e`), rosa claro e branco; cores de status sempre acompanhadas de ícone e rótulo.
- Tipografia **Fraunces** nos títulos e **Inter** na interface.
- Área autenticada no mesmo estilo da página inicial: menu transparente no topo, faixa vinho com título e cartões sobrepostos. Em telas menores, menu ☰.
- **Transparência da IA:** cada informação mostra sua origem — selo “Modelo YOLO” nos cachos; bloco “Variedade pela foto · previsão do modelo” comparado com o talhão (“Confere com o talhão”, “Diferente do talhão — vale conferir em campo”, “Variedade fora do catálogo” ou “Baixa confiança”); selo “Análise de cor” nas anomalias, exibidas como índice e não como probabilidade.
- As ilustrações de cachos da página inicial são vetoriais e marcadas como tal; nas leituras, a imagem é a foto real processada pela API.

## Testes

```bash
npm test            # Vitest: períodos, séries do ThingSpeak, janelas do Zarc, validação de upload (formatos pela assinatura), câmera,
                    # resumo das detecções e matriz de acesso
npm run build       # verificação de tipos completa + build de produção
```

Os dois comandos rodam no CI a cada push e pull request.

## Equipe

| Integrante |
| --- |
| Antonio Vinícius |
| Renan Souza |
| Lucas Vinícius |
| Vitória Barboza |

---

<div align="center">

A classificação é baseada na análise computacional da imagem e **não substitui a avaliação agronômica profissional**.

</div>
