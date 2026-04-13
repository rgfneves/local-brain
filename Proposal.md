# Local Brain — Personal CRM & Knowledge Graph
### Proposta Final Consolidada

**Objetivo:** Aplicação desktop multiplataforma (Mac/Windows) construída com Electron, React e SQLite. O app é **offline-first** e focado em gestão de pessoas, notas e transcrições de reuniões, com cruzamento de dados assistido por IA.

---

## 1. Arquitetura e Banco de Dados (SQLite)

### Tabela `pessoas`
| Campo | Tipo | Descrição |
|---|---|---|
| `id` | INTEGER PK | Identificador único |
| `nome` | TEXT | Nome completo |
| `tag` | TEXT | Label de contexto (ex: "trabalho", "cliente") |
| `info_rapida` | TEXT | Resumo plain-text gerado organicamente pela IA |
| `data_criacao` | DATETIME | Timestamp de criação |

### Tabela `notas`
| Campo | Tipo | Descrição |
|---|---|---|
| `id` | INTEGER PK | Identificador único |
| `titulo` | TEXT | Título da nota ou reunião |
| `conteudo` | TEXT | Corpo completo (suporta textos longos e transcrições) |
| `resumo_ia` | TEXT | Bullet points gerados pela IA no momento do salvamento |
| `tipo` | TEXT | `'simples'` ou `'reuniao'` |
| `topicos` | TEXT | Hashtags extraídas/parseadas (ex: `#projeto-alpha #q2`) |
| `timestamp` | DATETIME | Data e hora do registro |

> **Por quê `resumo_ia` e `topicos` na tabela?** O processamento é feito **uma única vez**, no momento do salvamento. Isso garante que o feed e as buscas sejam sempre rápidos — a IA não reprocessa a transcrição a cada consulta.

### Tabela `participantes` *(Many-to-Many)*
| Campo | Tipo | Descrição |
|---|---|---|
| `nota_id` | INTEGER FK | Referência à nota |
| `pessoa_id` | INTEGER FK | Referência à pessoa |
| `relacao_tipo` | TEXT | `'PRESENTE'`, `'CITACAO'`, ou `'AUTOR'` |

> **Por quê `relacao_tipo`?** Diferencia quem **estava na reunião** de quem foi apenas **mencionado** no texto. Isso é crítico para que a IA responda corretamente perguntas como: *"O que o @Fulano disse na reunião?"* — ela filtrará apenas registros onde `relacao_tipo = 'PRESENTE'`, ignorando citações passivas.

---

## 2. Funcionalidades de Entrada de Dados

### Nota Simples com `@mention`
- Ao digitar `@` em qualquer campo de texto, o sistema exibe um autocomplete filtrando nomes da tabela `pessoas`.
- Ao salvar, a nota é automaticamente vinculada à pessoa com `relacao_tipo = 'CITACAO'`.

### Módulo de Reunião / Transcrição
- Interface dedicada para colar transcrições longas.
- Campo **"Quem estava presente?"**: seleção múltipla de pessoas, vinculadas com `relacao_tipo = 'PRESENTE'`.
- Se nenhuma pessoa for selecionada, a nota é salva como `'Geral'`.
- **No momento do salvamento**, a IA processa a transcrição e preenche `resumo_ia` e `topicos` automaticamente — o usuário não precisa acionar isso manualmente.

### ⌨️ Atalho Global de Entrada Rápida
- Atalho de sistema `Cmd+Shift+Espaço` (Mac) / `Ctrl+Shift+Espaço` (Windows).
- Abre um mini-input flutuante acima de qualquer janela ativa para registrar uma nota rápida sem perder contexto.
- A nota é salva como `'simples'` e processada em segundo plano.

---

## 3. Interface (UX/UI)

### Layout Principal
```
┌─────────────┬──────────────────────────────┬──────────────┐
│  Sidebar    │       Feed Principal         │  Detalhe /   │
│  (Pessoas + │   (Cards de notas e          │  Perfil da   │
│   Busca)    │    reuniões — Timeline)      │  Pessoa      │
└─────────────┴──────────────────────────────┴──────────────┘
```

### Barra Lateral
- Lista de todas as pessoas com busca por nome ou tag.
- Clicar em uma pessoa filtra o Feed para mostrar apenas suas notas/reuniões.

### Feed Principal (Timeline)
- Exibe **Cards**, não texto bruto. Cada card mostra:
  - **Título + data** da nota/reunião.
  - **Avatar/chips** das pessoas presentes.
  - **Resumo em bullet points** (campo `resumo_ia`) — máximo 3 linhas visíveis.
  - **Hashtags** parseadas (campo `topicos`).
  - Botão **"Ver transcrição completa"** que expande o conteúdo em modal ou painel lateral.
- Sem isso, transcrições longas poluem e tornam o feed inutilizável.

### Visualização de Grafo / Relações
- Visão de grafo local e **focada**: ao clicar numa pessoa, o grafo exibe apenas **1 nível de conexão** (pessoas que apareceram nas mesmas notas).
- Filtros disponíveis: **intervalo de datas** e **tag**.
- Sem filtros, grafos de CRM viram "teia de aranha" e perdem utilidade rapidamente.

---

## 4. Inteligência Artificial

### Arquitetura: Híbrida — Offline com opt-in de API Key

O app foi desenhado para rodar 100% offline. Porém, para evitar dependência de modelos locais gigantes (que consomem muita CPU, bateria e HD), a IA segue esta lógica:

```
Usuário tem API Key configurada?
  ├── SIM → Processa via API (OpenAI, Gemini ou Anthropic)
  │          → Salva resultado (resumo, embeddings) no SQLite local
  └── NÃO → Usa modelo local leve via Ollama/llama.cpp (degradação suave)
             → Capacidades limitadas, mas o app continua funcional
```

Os resultados (resumos, embeddings vetoriais) são **sempre persistidos localmente** após o primeiro processamento. A IA nunca reprocessa o mesmo conteúdo duas vezes.

### Capacidades da IA

| Capacidade | Descrição |
|---|---|
| **Resumo automático** | Processa a transcrição no salvamento e gera `resumo_ia` em bullet points. |
| **Análise contextual** | *"Resuma os pontos de decisão da reunião onde o @Fulano estava presente."* |
| **Relação de dados** | *"O que o @Cicrano disse sobre o Projeto Alpha nas últimas 3 reuniões?"* |
| **Busca semântica** | Pesquisa por intenção (não apenas palavras-chave) usando embeddings vetoriais armazenados. |
| **Atualização de perfil** | Roda em background: lê notas recentes de uma pessoa e atualiza o campo `info_rapida` organicamente. |

> **Busca Semântica requer:** extensão vetorial `sqlite-vec` instalada junto com o app. Isso é transparente para o usuário final — empacotado no instalador.

---

## 5. Requisitos Técnicos

| Categoria | Tecnologia |
|---|---|
| **Shell** | Electron (Mac + Windows) |
| **Frontend** | React + Tailwind CSS |
| **Banco de dados** | SQLite (via `better-sqlite3`) |
| **Busca vetorial** | `sqlite-vec` (extensão nativa, empacotada no app) |
| **IA Local (fallback)** | Ollama / llama.cpp (modelo leve, ex: Phi-3 Mini) |
| **IA em Nuvem (opt-in)** | OpenAI / Gemini / Anthropic via API Key do usuário |
| **Armazenamento** | Pasta `~/Library/Application Support/LocalBrain` (Mac) |
| **Atalho Global** | `Cmd+Shift+Espaço` (Mac) / `Ctrl+Shift+Espaço` (Windows) |

---

## O que foi descartado (e por quê)

| Ideia | Decisão |
|---|---|
| Tabela separada de `Topicos/Projetos` | **Descartado** — hashtags inline no campo `topicos` da tabela `notas` são suficientes para v1 e evitam complexidade desnecessária. |
| Empty States elaborados | **Adiado** — importante para UX, mas não bloqueia v1. Será incorporado no design. |
| Cron agendado de atualização de perfil | **Simplificado** — atualização de `info_rapida` roda como background task no evento de salvar nota, sem necessidade de scheduler dedicado. |
