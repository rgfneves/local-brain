import { useState, useEffect } from 'react';
import type { Pessoa, Nota } from '../types';
import { Timeline } from './Timeline';
import { GrafoRelacoes } from './GrafoRelacoes';
import { NotaModal } from './NotaModal';
import { Pencil, Trash2, Check, X } from 'lucide-react';

interface PessoaPerfilPanelProps {
  pessoa: Pessoa;
  todasPessoas: Pessoa[];
  onClose: () => void;
  onDeleteNota: (id: number) => Promise<void>;
  onCreateNota: (
    conteudo: string,
    participantes: { pessoa_id: number; relacao_tipo: string }[],
    titulo?: string,
    resumo_ia?: string,
    topicos?: string,
    tipo?: 'simples' | 'reuniao'
  ) => Promise<void>;
}

export function PessoaPerfilPanel({ pessoa, todasPessoas, onClose, onDeleteNota, onCreateNota }: PessoaPerfilPanelProps) {
  const [notas, setNotas] = useState<Nota[]>([]);
  const [loadingNotas, setLoadingNotas] = useState(true);
  const [editingInfo, setEditingInfo] = useState(false);
  const [infoRapida, setInfoRapida] = useState(pessoa.info_rapida ?? '');
  const [editingTag, setEditingTag] = useState(false);
  const [tag, setTag] = useState(pessoa.tag ?? '');
  const [confirmDeletePessoa, setConfirmDeletePessoa] = useState(false);
  const [showNotaModal, setShowNotaModal] = useState(false);

  const fetchNotas = async () => {
    setLoadingNotas(true);
    try {
      const nx = await window.electronAPI.getNotasByPessoa(pessoa.id);
      setNotas(nx);
    } catch (err) {
      console.error('Erro ao carregar notas da pessoa:', err);
    } finally {
      setLoadingNotas(false);
    }
  };

  useEffect(() => {
    fetchNotas();
    const unsub = window.electronAPI.onNotasUpdated(fetchNotas);
    return () => unsub();
  }, [pessoa.id]);

  const handleSaveInfo = async () => {
    await window.electronAPI.updatePessoa({ ...pessoa, info_rapida: infoRapida, tag });
    setEditingInfo(false);
    setEditingTag(false);
  };

  const handleDeletePessoa = async () => {
    if (!confirmDeletePessoa) { setConfirmDeletePessoa(true); return; }
    await window.electronAPI.deletePessoa(pessoa.id);
    onClose();
  };

  const avatarColors = [
    'from-violet-500 to-indigo-500', 'from-blue-500 to-cyan-500',
    'from-emerald-500 to-teal-500', 'from-amber-500 to-orange-500',
    'from-rose-500 to-pink-500', 'from-fuchsia-500 to-purple-500',
  ];
  const gradiente = avatarColors[pessoa.nome.charCodeAt(0) % avatarColors.length];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header do Perfil */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className={`h-20 bg-gradient-to-r ${gradiente} opacity-80`} />
        <div className="px-6 pb-5">
          <div className="flex items-end justify-between -mt-8 mb-4">
            <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${gradiente} flex items-center justify-center text-white text-2xl font-bold shadow-lg border-4 border-white`}>
              {pessoa.nome.charAt(0).toUpperCase()}
            </div>
            <div className="flex items-center gap-2 pb-1">
              {confirmDeletePessoa ? (
                <>
                  <button
                    onClick={handleDeletePessoa}
                    className="text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg font-medium hover:bg-red-100 transition-colors"
                  >
                    Confirmar exclusão
                  </button>
                  <button
                    onClick={() => setConfirmDeletePessoa(false)}
                    className="text-xs text-slate-500 px-2 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    Cancelar
                  </button>
                </>
              ) : (
                <button
                  onClick={handleDeletePessoa}
                  className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-red-500 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors border border-transparent hover:border-red-200"
                >
                  <Trash2 size={12} />
                  Excluir pessoa
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-800">{pessoa.nome}</h2>

            {/* Tag editável */}
            <div className="flex items-center gap-2">
              {editingTag ? (
                <div className="flex items-center gap-1.5">
                  <input
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    placeholder="Tag (ex: cliente, colega)"
                    className="text-sm px-2 py-1 border border-violet-300 rounded-md focus:outline-none focus:ring-1 focus:ring-violet-400"
                    autoFocus
                  />
                  <button onClick={handleSaveInfo} className="text-violet-600 hover:text-violet-800 p-1">
                    <Check size={14} />
                  </button>
                  <button onClick={() => { setEditingTag(false); setTag(pessoa.tag ?? ''); }} className="text-slate-400 hover:text-slate-600 p-1">
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  {tag ? (
                    <span className="text-xs bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full font-medium">{tag}</span>
                  ) : (
                    <span className="text-xs text-slate-400">Sem tag</span>
                  )}
                  <button onClick={() => setEditingTag(true)} className="text-slate-300 hover:text-slate-500 transition-colors">
                    <Pencil size={11} />
                  </button>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-400">
              Cadastrado em {new Date(pessoa.data_criacao).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
            </p>
          </div>
        </div>
      </div>

      {/* Info Rápida */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
            <span>🧠</span> Info Rápida
          </h3>
          {!editingInfo && (
            <button
              onClick={() => setEditingInfo(true)}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-violet-600 transition-colors"
            >
              <Pencil size={11} /> Editar
            </button>
          )}
        </div>
        {editingInfo ? (
          <div className="space-y-2">
            <textarea
              value={infoRapida}
              onChange={(e) => setInfoRapida(e.target.value)}
              rows={4}
              placeholder="Resumo desta pessoa: papel, projetos, observações importantes..."
              className="w-full text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 resize-none focus:outline-none focus:ring-1 focus:ring-violet-400"
              autoFocus
            />
            <div className="flex gap-2">
              <button
                onClick={handleSaveInfo}
                className="flex items-center gap-1.5 text-xs bg-violet-600 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-violet-700 transition-colors"
              >
                <Check size={12} /> Salvar
              </button>
              <button
                onClick={() => { setEditingInfo(false); setInfoRapida(pessoa.info_rapida ?? ''); }}
                className="text-xs text-slate-500 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
            {infoRapida || <span className="text-slate-400 italic">Nenhuma info registrada. Clique em Editar para adicionar.</span>}
          </p>
        )}
      </div>

      {/* Grafo de Relações */}
      <GrafoRelacoes pessoas={todasPessoas} pessoaFoco={pessoa} />

      {/* Notas da Pessoa */}
      <div>
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3 px-1">
          {loadingNotas ? 'Carregando notas...' : `${notas.length} nota${notas.length !== 1 ? 's' : ''} relacionada${notas.length !== 1 ? 's' : ''}`}
        </h3>
        {!loadingNotas && (
          <Timeline notas={notas} pessoas={todasPessoas} onDeleteNota={onDeleteNota} />
        )}
        {!loadingNotas && notas.length === 0 && (
          <div className="text-center py-10 bg-white rounded-xl border border-dashed border-slate-200">
            <div className="text-3xl mb-2">📝</div>
            <p className="text-slate-500 text-sm">Nenhuma nota sobre <strong>{pessoa.nome}</strong> ainda.</p>
            <button
              onClick={() => setShowNotaModal(true)}
              className="mt-3 text-xs text-violet-600 hover:text-violet-800 font-medium underline underline-offset-2"
            >
              Criar a primeira nota →
            </button>
          </div>
        )}
      </div>

      {showNotaModal && (
        <NotaModal
          pessoas={todasPessoas}
          pessoaInicial={pessoa}
          onClose={() => setShowNotaModal(false)}
          onSubmit={async (conteudo, participantes, titulo, resumo_ia, topicos, tipo) => {
            await onCreateNota(conteudo, participantes, titulo, resumo_ia, topicos, tipo);
            setShowNotaModal(false);
          }}
        />
      )}
    </div>
  );
}
