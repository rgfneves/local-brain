import { useState, useEffect, useRef, type KeyboardEvent } from 'react';
import type { Pessoa } from '../types';
import { X, Loader2, Sparkles, ChevronLeft, UserPlus } from 'lucide-react';

interface NotaModalProps {
  pessoas: Pessoa[];
  pessoaInicial?: Pessoa;
  onClose: () => void;
  onSubmit: (
    conteudo: string,
    participantes: { pessoa_id: number; relacao_tipo: string }[],
    titulo?: string,
    resumo_ia?: string,
    topicos?: string,
    tipo?: 'simples' | 'reuniao'
  ) => Promise<void>;
}

const avatarColor = (nome: string) => {
  const colors = [
    'bg-violet-500', 'bg-indigo-500', 'bg-blue-500', 'bg-emerald-500',
    'bg-amber-500', 'bg-rose-500', 'bg-cyan-500', 'bg-fuchsia-500',
  ];
  return colors[nome.charCodeAt(0) % colors.length];
};

export function NotaModal({ pessoas, pessoaInicial, onClose, onSubmit }: NotaModalProps) {
  const [step, setStep] = useState<'pessoa' | 'nota'>(pessoaInicial ? 'nota' : 'pessoa');
  const [selectedPessoas, setSelectedPessoas] = useState<Pessoa[]>(pessoaInicial ? [pessoaInicial] : []);
  const [searchPessoa, setSearchPessoa] = useState('');
  const [conteudo, setConteudo] = useState('');
  const [titulo, setTitulo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddPessoa, setShowAddPessoa] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const addPessoaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showAddPessoa) return;
    const handler = (e: MouseEvent) => {
      if (addPessoaRef.current && !addPessoaRef.current.contains(e.target as Node)) {
        setShowAddPessoa(false);
        setSearchPessoa('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showAddPessoa]);

  useEffect(() => {
    if (step === 'nota') {
      setTimeout(() => textareaRef.current?.focus(), 50);
    }
  }, [step]);

  const togglePessoa = (p: Pessoa) => {
    setSelectedPessoas((prev) =>
      prev.find((x) => x.id === p.id) ? prev.filter((x) => x.id !== p.id) : [...prev, p]
    );
  };

  const pessoasFiltradas = pessoas.filter((p) =>
    p.nome.toLowerCase().includes(searchPessoa.toLowerCase()) ||
    (p.tag ?? '').toLowerCase().includes(searchPessoa.toLowerCase())
  );

  const handleSubmit = async () => {
    if (!conteudo.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const participantes = selectedPessoas.map((p) => ({
        pessoa_id: p.id,
        relacao_tipo: 'CITACAO',
      }));
      await onSubmit(conteudo, participantes, titulo.trim() || undefined);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            {step === 'nota' && !pessoaInicial && (
              <button
                onClick={() => setStep('pessoa')}
                className="text-slate-400 hover:text-slate-600 p-1 rounded transition-colors -ml-1"
              >
                <ChevronLeft size={16} />
              </button>
            )}
            <h2 className="text-base font-semibold text-slate-800">
              {step === 'pessoa' ? 'Sobre quem é essa nota?' : 'Nova nota'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Step 1: Escolher pessoa */}
        {step === 'pessoa' && (
          <div className="px-6 py-4 space-y-4">
            <input
              type="text"
              placeholder="Buscar pessoa..."
              value={searchPessoa}
              onChange={(e) => setSearchPessoa(e.target.value)}
              autoFocus
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-400"
            />

            <div className="space-y-1 max-h-56 overflow-y-auto">
              {pessoasFiltradas.map((p) => {
                const selected = !!selectedPessoas.find((x) => x.id === p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => togglePessoa(p)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors text-left ${
                      selected
                        ? 'bg-violet-50 border border-violet-200 text-violet-800'
                        : 'hover:bg-slate-50 border border-transparent text-slate-700'
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-full ${avatarColor(p.nome)} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
                      {p.nome.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="font-medium">{p.nome}</span>
                      {p.tag && <span className="ml-2 text-xs text-slate-400">{p.tag}</span>}
                    </div>
                    {selected && <span className="text-violet-500 text-xs font-semibold">✓</span>}
                  </button>
                );
              })}
              {pessoasFiltradas.length === 0 && (
                <p className="text-sm text-slate-400 text-center py-4">Nenhuma pessoa encontrada</p>
              )}
            </div>

            {selectedPessoas.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedPessoas.map((p) => (
                  <span key={p.id} className="flex items-center gap-1 text-xs bg-violet-100 text-violet-700 px-2 py-1 rounded-full font-medium">
                    {p.nome}
                    <button onClick={() => togglePessoa(p)} className="hover:text-violet-900">
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex justify-between items-center pt-2 border-t border-slate-100">
              <button
                onClick={() => setStep('nota')}
                className="text-sm text-slate-400 hover:text-slate-600 transition-colors"
              >
                Pular — nota sem pessoa
              </button>
              <button
                onClick={() => setStep('nota')}
                disabled={selectedPessoas.length === 0}
                className="text-sm bg-violet-600 hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed text-white px-5 py-2 rounded-lg font-medium transition-colors"
              >
                Continuar →
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Escrever nota */}
        {step === 'nota' && (
          <div className="px-6 py-4 space-y-3 flex flex-col">
            {/* Pessoas selecionadas + botão adicionar */}
            <div className="flex flex-wrap gap-1.5 items-center">
              {selectedPessoas.map((p) => (
                <span key={p.id} className={`flex items-center gap-1 text-xs ${avatarColor(p.nome)} text-white px-2.5 py-1 rounded-full font-medium`}>
                  {p.nome.split(' ')[0]}
                  <button onClick={() => { togglePessoa(p); }} className="opacity-70 hover:opacity-100">
                    <X size={10} />
                  </button>
                </span>
              ))}
              <div className="relative" ref={addPessoaRef}>
                <button
                  onClick={() => setShowAddPessoa((v) => !v)}
                  className="flex items-center gap-1 text-xs text-slate-400 hover:text-violet-600 hover:bg-violet-50 border border-dashed border-slate-300 hover:border-violet-300 px-2 py-1 rounded-full transition-colors"
                >
                  <UserPlus size={11} />
                  {selectedPessoas.length === 0 ? 'Adicionar pessoa' : '+'}
                </button>
                {showAddPessoa && (
                  <div className="absolute left-0 top-7 z-50 w-56 bg-white border border-slate-200 rounded-xl shadow-xl p-2">
                    <input
                      autoFocus
                      type="text"
                      placeholder="Buscar..."
                      value={searchPessoa}
                      onChange={(e) => setSearchPessoa(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-400 mb-1.5"
                    />
                    <div className="max-h-40 overflow-y-auto space-y-0.5">
                      {pessoas
                        .filter((p) =>
                          !selectedPessoas.find((s) => s.id === p.id) &&
                          (p.nome.toLowerCase().includes(searchPessoa.toLowerCase()) ||
                            (p.tag ?? '').toLowerCase().includes(searchPessoa.toLowerCase()))
                        )
                        .map((p) => (
                          <button
                            key={p.id}
                            onClick={() => { togglePessoa(p); setShowAddPessoa(false); setSearchPessoa(''); }}
                            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-violet-50 text-left transition-colors"
                          >
                            <div className={`w-5 h-5 rounded-full ${avatarColor(p.nome)} flex items-center justify-center text-white text-[10px] font-bold shrink-0`}>
                              {p.nome.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-xs text-slate-700 font-medium">{p.nome}</span>
                            {p.tag && <span className="text-[10px] text-slate-400 ml-auto">{p.tag}</span>}
                          </button>
                        ))}
                      {pessoas.filter((p) => !selectedPessoas.find((s) => s.id === p.id)).length === 0 && (
                        <p className="text-xs text-slate-400 text-center py-2">Nenhuma pessoa disponível</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Título (opcional) */}
            <input
              type="text"
              placeholder="Título (opcional)"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-400 font-medium"
            />

            {/* Conteúdo */}
            <textarea
              ref={textareaRef}
              value={conteudo}
              onChange={(e) => setConteudo(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={7}
              placeholder="O que você quer registrar?"
              className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg resize-none focus:outline-none focus:ring-1 focus:ring-violet-400 leading-relaxed"
            />

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Sparkles size={11} className="text-violet-400" />
                {conteudo.length > 80 ? 'IA vai gerar resumo ao salvar' : 'Cmd+Enter para salvar'}
              </span>
              <div className="flex gap-2">
                <button onClick={onClose} className="text-sm text-slate-500 px-4 py-2 rounded-lg hover:bg-slate-100 transition-colors">
                  Cancelar
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={!conteudo.trim() || isSubmitting}
                  className="flex items-center gap-1.5 text-sm bg-violet-600 hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed text-white px-5 py-2 rounded-lg font-medium transition-colors"
                >
                  {isSubmitting ? <><Loader2 size={13} className="animate-spin" /> Salvando...</> : 'Salvar nota'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
