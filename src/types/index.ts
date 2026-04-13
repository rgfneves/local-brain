export interface Pessoa {
  id: number;
  nome: string;
  tag: string | null;
  info_rapida: string | null;
  data_criacao: string;
}

export interface Nota {
  id: number;
  titulo: string | null;
  conteudo: string;
  resumo_ia: string | null;
  tipo: 'simples' | 'reuniao';
  topicos: string | null;
  timestamp: string;
}

export interface Participante {
  id: number;
  nome: string;
  tag: string | null;
  relacao_tipo: 'PRESENTE' | 'CITACAO' | 'AUTOR';
}

export interface ElectronAPI {
  ping: () => Promise<string>;
  getPessoas: () => Promise<Pessoa[]>;
  createPessoa: (data: Omit<Pessoa, 'id' | 'data_criacao'>) => Promise<Pessoa>;
  updatePessoa: (data: Omit<Pessoa, 'data_criacao'>) => Promise<{ success: boolean }>;
  deletePessoa: (id: number) => Promise<{ success: boolean }>;
  getNotas: () => Promise<Nota[]>;
  getNotasByPessoa: (pessoaId: number) => Promise<Nota[]>;
  getParticipantesByNota: (notaId: number) => Promise<Participante[]>;
  createNota: (data: {
    titulo?: string;
    conteudo: string;
    resumo_ia?: string;
    tipo: 'simples' | 'reuniao';
    topicos?: string;
    participantes?: { pessoa_id: number; relacao_tipo: string }[];
  }) => Promise<{ id: number; success: boolean }>;
  updateNota: (data: {
    id: number;
    titulo?: string;
    conteudo: string;
    resumo_ia?: string;
    tipo: 'simples' | 'reuniao';
    topicos?: string;
    participantes?: { pessoa_id: number; relacao_tipo: string }[];
  }) => Promise<{ success: boolean }>;
  deleteNota: (id: number) => Promise<{ success: boolean }>;
  getApiKey: (provider: string) => Promise<string | null>;
  setApiKey: (provider: string, key: string) => Promise<{ success: boolean }>;
  processWithAI: (data: { conteudo: string; tipo: 'reuniao' | 'simples' }) => Promise<{ resumo?: string; topicos?: string; error?: string }>;
  hideQuickInput: () => void;
  onNotasUpdated: (callback: () => void) => () => void;
  onPessoasUpdated: (callback: () => void) => () => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
