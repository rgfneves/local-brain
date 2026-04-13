# Local Brain 🧠

CRM pessoal e knowledge graph **offline-first** para Mac/Windows. Gerencie pessoas, notas e transcrições de reuniões com cruzamento de dados e IA opcional.

**Stack:** Electron · React · Vite · Tailwind CSS v4 · SQLite (`better-sqlite3`)

---

## 🛠 Como rodar

```bash
npm install
npm run dev   # inicia Vite + Electron simultaneamente via vite-plugin-electron
```

O banco de dados SQLite é criado automaticamente em:
- **macOS:** `~/Library/Application Support/local-brain/LocalBrain/database.sqlite`
- **Windows:** `%APPDATA%\local-brain\LocalBrain\database.sqlite`

---

## 🏗 Arquitetura

```
electron/
  main.ts          # processo principal — janelas, atalho global (Cmd+Shift+Espaço)
  preload.ts       # ponte segura IPC (contextBridge) — expõe electronAPI ao renderer
  ipcHandlers.ts   # todos os handlers IPC (CRUD + config)
  database.ts      # inicialização do SQLite e schema

src/
  App.tsx                          # roteamento de views (feed / perfil / grafo)
  components/
    Sidebar.tsx                    # lista de pessoas com busca e filtro
    Timeline.tsx                   # feed de notas com cards ricos
    QuickNoteInput.tsx             # textarea com autocomplete @mention
    PessoaPerfilPanel.tsx          # perfil completo de uma pessoa
    ReuniaoModal.tsx               # modal para criar reuniões/transcrições
    GrafoRelacoes.tsx              # grafo SVG force-directed de relações
    SettingsModal.tsx              # configuração de API keys
  types/index.ts                   # interfaces TypeScript + declaração de window.electronAPI
```

### Tabelas SQLite

| Tabela | Colunas principais |
|---|---|
| `pessoas` | `id`, `nome`, `tag`, `info_rapida`, `data_criacao` |
| `notas` | `id`, `titulo`, `conteudo`, `resumo_ia`, `tipo`, `topicos`, `timestamp` |
| `participantes` | `nota_id`, `pessoa_id`, `relacao_tipo` (`PRESENTE` \| `CITACAO` \| `AUTOR`) |
| `config` | `key`, `value` — armazena API keys localmente |

### IPC handlers disponíveis

| Canal | Descrição |
|---|---|
| `get-pessoas` / `create-pessoa` / `update-pessoa` / `delete-pessoa` | CRUD de pessoas |
| `get-notas` / `create-nota` / `update-nota` / `delete-nota` | CRUD de notas |
| `get-notas-by-pessoa` | Notas relacionadas a uma pessoa via tabela `participantes` |
| `get-participantes-by-nota` | Participantes de uma nota com `relacao_tipo` |
| `get-api-key` / `set-api-key` | Leitura e escrita de API keys no SQLite (`config`) |
| `hide-quick-input` | Oculta a janela flutuante de entrada rápida |

---

## ✅ Funcionalidades implementadas

### Pessoas
- Cadastro com nome e tag (ex: "cliente", "trabalho")
- Busca por nome ou tag na sidebar
- Perfil completo: `info_rapida` editável, tag editável, data de cadastro
- Exclusão com confirmação (cascata em `participantes`)
- Avatar com cor determinística por letra inicial

### Notas
- **Nota simples** via `QuickNoteInput` com autocomplete `@mention`
- Ao salvar, `@Pessoa` vira participante com `relacao_tipo = 'CITACAO'` automaticamente
- **Módulo de Reunião** (`ReuniaoModal`): título, seleção múltipla de presentes, campo de transcrição longa, botão "Resumir com IA"
- Cards ricos na timeline: badge de tipo, avatares de presentes, expansão de transcrições longas, hashtags, resumo IA
- Exclusão de nota com confirmação

### Busca
- Campo de busca por keyword na timeline (conteúdo, título, tópicos, resumo IA)
- Highlight amarelo dos termos encontrados nos resultados

### IA (opt-in via API Key)
- **Resumo automático** de reuniões: gera `resumo_ia` em bullet points e extrai `topicos` como hashtags
- Provider: OpenAI (`gpt-4o-mini`) — configurável nas Settings
- Chaves armazenadas localmente no SQLite (nunca saem do dispositivo fora da chamada de API)
- Suporte a OpenAI, Anthropic e Google Gemini (configuração de chave; processamento via OpenAI por padrão)

### Grafo de Relações
- Visualização SVG force-directed sem dependências externas
- Toggle "Grafo / Timeline" no header principal
- Ao abrir o perfil de uma pessoa: grafo focado em 1 nível de conexão
- Nós arrastáveis, hover com tag, peso das arestas por frequência de co-participação

### Atalho Global
- `Cmd+Shift+Espaço` (Mac) / `Ctrl+Shift+Espaço` (Windows)
- Abre janela flutuante transparente `always-on-top` para entrada rápida
- Oculta automaticamente ao perder o foco

---

## 🚧 Pendente / Próximas sprints

- [ ] **Busca semântica com `sqlite-vec`** — embeddings vetoriais para busca por intenção (gargalo técnico: compilação da extensão nativa)
- [ ] **Atualização orgânica de `info_rapida`** — job em background que lê notas recentes e atualiza o perfil via IA no evento de salvar
- [ ] **Suporte a Anthropic/Gemini no processamento** — atualmente o botão "Resumir com IA" usa só OpenAI; expandir para os outros providers configurados
- [ ] **Filtro de grafo por data e tag** — conforme especificado na Proposal
- [ ] **Empacotamento (`electron-builder`)** — gerar `.dmg` / `.exe` instalável com `better-sqlite3` recompilado para a versão do Electron

---

## Intent Changelog

| Data | O que mudou | Por quê |
|---|---|---|
| 2026-04-12 | Sprint completa de implementação: P0 bugs, P1 UX, P2 features (reunião, IA, settings), P3 (grafo, busca) | App estava funcional mas incompleto — faltavam ~80% das features da Proposal. Implementação integral para deixar o projeto utilizável. |
| — | Estado inicial | Infraestrutura base: Electron + SQLite + IPC básico + UI mínima |
