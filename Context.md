Prompt para AntiGravity: Personal CRM & Knowledge Graph
Objetivo: Criar uma aplicação desktop multiplataforma (Mac/Windows) usando Electron, React e SQLite. O app deve ser offline-first, focado em gestão de pessoas, notas e transcrições de reuniões com cruzamento de dados por IA.

1. Arquitetura e Banco de Dados (SQLite):

Tabela Pessoas: id, nome, tag, info_rapida, data_criacao.

Tabela Notas: id, conteudo (suportar textos longos/transcrições), tipo ('simples' ou 'reuniao'), timestamp.

Tabela Participantes: Tabela de ligação (Many-to-Many) vinculando nota_id a um ou mais pessoa_id. Isso permite que uma nota/reunião pertença a várias pessoas simultaneamente.

2. Funcionalidades de Entrada de Dados:

Notas Simples com @mention: Ao digitar @ em uma nota, o sistema deve filtrar e sugerir nomes da tabela Pessoas. Ao salvar, a nota deve ser automaticamente vinculada àquela pessoa mencionada.

Módulo de Reunião/Transcrição:

Interface dedicada para colar transcrições longas.

Campo "Quem estava presente?": Permite selecionar múltiplas pessoas da lista.

Se nenhuma pessoa for selecionada, a nota é tratada como "Geral".

3. Interface (UX/UI):

Barra Lateral: Lista de pessoas com busca.

Feed Principal: Mostrar linha do tempo de notas e reuniões.

Visualização de Grafo/Relações: A IA deve ser capaz de mapear que "Pessoa A" e "Pessoa B" costumam aparecer nas mesmas reuniões/notas baseando-se na tabela de participantes e mentions.

4. Inteligência Artificial (Contexto Expandido):

O motor de IA deve ser capaz de:

Analisar Transcrições: "Resuma os pontos de decisão da reunião onde o @Fulano estava presente."

Relacionar Dados: "O que o @Cicrano disse sobre o projeto nas últimas 3 reuniões?"

Busca Semântica: Pesquisar não apenas por palavras-chave, mas por intenção dentro das transcrições.

5. Requisitos Técnicos:

Electron para rodar como app nativo no Mac (ícone na Dock).

SQLite salvo localmente na pasta do usuário.

Interface React limpa com Tailwind CSS.