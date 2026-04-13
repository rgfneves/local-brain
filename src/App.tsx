import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Pessoa, Nota } from './types';
import { Sidebar } from './components/Sidebar';
import { Timeline } from './components/Timeline';
import { QuickNoteInput } from './components/QuickNoteInput';
import { PessoaPerfilPanel } from './components/PessoaPerfilPanel';
import { ReuniaoModal } from './components/ReuniaoModal';
import { SettingsModal } from './components/SettingsModal';
import { GrafoRelacoes } from './components/GrafoRelacoes';
import { Settings, Network, List, Search, X, PenLine } from 'lucide-react';
import { NotaModal } from './components/NotaModal';

export type AppView = 'feed' | 'pessoa';

export default function App() {
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [notas, setNotas] = useState<Nota[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPessoa, setSelectedPessoa] = useState<Pessoa | null>(null);
  const [showReuniaoModal, setShowReuniaoModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showGrafo, setShowGrafo] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isQuickMode, setIsQuickMode] = useState(false);
  const [showNotaModal, setShowNotaModal] = useState(false);

  const fetchDados = async () => {
    try {
      const [px, nx] = await Promise.all([
        window.electronAPI.getPessoas(),
        window.electronAPI.getNotas(),
      ]);
      setPessoas(px);
      setNotas(nx);
    } catch (err) {
      console.error('Erro ao carregar dados do banco:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (window.location.hash === '#/quick') {
      setIsQuickMode(true);
    }

    fetchDados();

    const unsubNotas = window.electronAPI.onNotasUpdated(fetchDados);
    const unsubPessoas = window.electronAPI.onPessoasUpdated(fetchDados);

    return () => {
      unsubNotas();
      unsubPessoas();
    };
  }, []);

  const handleCreateNota = async (
    conteudo: string,
    participantes: { pessoa_id: number; relacao_tipo: string }[],
    titulo?: string,
    resumo_ia?: string,
    topicos?: string,
    tipo: 'simples' | 'reuniao' = 'simples'
  ) => {
    let finalResumo = resumo_ia;
    let finalTopicos = topicos;

    if (!finalResumo && conteudo.trim().length > 80) {
      try {
        const aiResult = await window.electronAPI.processWithAI({ conteudo, tipo });
        if (!aiResult.error) {
          finalResumo = aiResult.resumo || undefined;
          finalTopicos = finalTopicos || aiResult.topicos || undefined;
        }
      } catch {
        // IA falhou silenciosamente — salva nota sem resumo
      }
    }

    await window.electronAPI.createNota({
      titulo,
      conteudo,
      resumo_ia: finalResumo,
      topicos: finalTopicos,
      tipo,
      participantes,
    });
    if (isQuickMode) {
      window.electronAPI.hideQuickInput();
    }
  };

  const handleDeleteNota = async (id: number) => {
    await window.electronAPI.deleteNota(id);
  };

  const headerTitle = selectedPessoa ? selectedPessoa.nome : 'Timeline';

  if (loading) {
    return (
      <div className="flex h-screen w-screen bg-slate-950 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-600 flex items-center justify-center text-white font-bold text-lg animate-pulse">LB</div>
          <div className="text-slate-400 text-sm">Carregando Local Brain...</div>
        </div>
      </div>
    );
  }

  if (isQuickMode) {
    return (
      <div style={{ backgroundColor: 'transparent' }} className="h-screen w-screen flex flex-col justify-end pb-4 px-4 overflow-hidden">
        <div style={{ WebkitAppRegion: 'drag' } as CSSProperties} className="absolute inset-0 z-0" />
        <div style={{ WebkitAppRegion: 'no-drag' } as CSSProperties} className="z-10 w-full relative shadow-2xl rounded-xl ring-1 ring-black/5">
          <QuickNoteInput pessoas={pessoas} onSubmit={handleCreateNota} isQuickMode={true} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen bg-slate-50 text-slate-900 overflow-hidden">
      <Sidebar
        pessoas={pessoas}
        selectedPessoa={selectedPessoa}
        onSelectPessoa={setSelectedPessoa}
        onShowSettings={() => setShowSettings(true)}
      />

      <div className="flex-1 flex flex-col relative bg-slate-50/50 min-w-0">
        <header className="h-14 border-b border-slate-200 flex items-center justify-between px-6 bg-white/80 backdrop-blur-sm z-10 sticky top-0 shrink-0">
          <div className="flex items-center gap-2">
            {selectedPessoa && (
              <button
                onClick={() => setSelectedPessoa(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded transition-colors mr-1"
                title="Voltar para timeline"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
            )}
            <h2 className="text-base font-semibold text-slate-800">{headerTitle}</h2>
            {selectedPessoa?.tag && (
              <span className="text-xs bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full font-medium">{selectedPessoa.tag}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {!selectedPessoa && (
              <button
                onClick={() => setShowGrafo(!showGrafo)}
                className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg font-medium transition-colors border ${
                  showGrafo
                    ? 'bg-indigo-100 text-indigo-700 border-indigo-200'
                    : 'text-slate-600 bg-white hover:bg-slate-50 border-slate-200'
                }`}
                title={showGrafo ? 'Ver timeline' : 'Ver grafo de relações'}
              >
                {showGrafo ? <><List size={14} /> Timeline</> : <><Network size={14} /> Grafo</>}
              </button>
            )}
            <button
              onClick={() => setShowNotaModal(true)}
              className="flex items-center gap-1.5 text-sm bg-violet-600 hover:bg-violet-700 text-white px-3 py-1.5 rounded-lg font-medium transition-colors shadow-sm"
            >
              <PenLine size={14} />
              {selectedPessoa ? `+ Nota sobre ${selectedPessoa.nome.split(' ')[0]}` : 'Nova nota'}
            </button>
            <button
              onClick={() => setShowReuniaoModal(true)}
              className="flex items-center gap-1.5 text-sm text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 px-3 py-1.5 rounded-lg font-medium transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0" />
              </svg>
              Nova Reunião
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
              title="Configurações"
            >
              <Settings size={16} />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {selectedPessoa ? (
            <PessoaPerfilPanel
              pessoa={selectedPessoa}
              todasPessoas={pessoas}
              onClose={() => setSelectedPessoa(null)}
              onDeleteNota={handleDeleteNota}
              onCreateNota={handleCreateNota}
            />
          ) : showGrafo ? (
            <div className="max-w-3xl mx-auto">
              <GrafoRelacoes pessoas={pessoas} />
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar notas por conteúdo, título ou tópicos..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-8 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-violet-400 shadow-sm"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
              <QuickNoteInput pessoas={pessoas} onSubmit={handleCreateNota} isQuickMode={false} />
              <Timeline
                notas={searchQuery.trim()
                  ? notas.filter((n) => {
                      const q = searchQuery.toLowerCase();
                      return (
                        n.conteudo.toLowerCase().includes(q) ||
                        (n.titulo ?? '').toLowerCase().includes(q) ||
                        (n.topicos ?? '').toLowerCase().includes(q) ||
                        (n.resumo_ia ?? '').toLowerCase().includes(q)
                      );
                    })
                  : notas
                }
                pessoas={pessoas}
                onDeleteNota={handleDeleteNota}
                searchQuery={searchQuery}
              />
            </div>
          )}
        </main>
      </div>

      {showReuniaoModal && (
        <ReuniaoModal
          pessoas={pessoas}
          onClose={() => setShowReuniaoModal(false)}
          onSubmit={async (data) => {
            await handleCreateNota(
              data.conteudo,
              data.participantes,
              data.titulo,
              data.resumo_ia,
              data.topicos,
              'reuniao'
            );
            setShowReuniaoModal(false);
          }}
        />
      )}

      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} />
      )}

      {showNotaModal && (
        <NotaModal
          pessoas={pessoas}
          pessoaInicial={selectedPessoa ?? undefined}
          onClose={() => setShowNotaModal(false)}
          onSubmit={async (conteudo, participantes, titulo, resumo_ia, topicos, tipo) => {
            await handleCreateNota(conteudo, participantes, titulo, resumo_ia, topicos, tipo ?? 'simples');
            setShowNotaModal(false);
          }}
        />
      )}
    </div>
  );
}
