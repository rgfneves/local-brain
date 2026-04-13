import { useState } from 'react';
import type { Pessoa } from '../types';
import { X, Users, Sparkles, Loader2 } from 'lucide-react';

interface ReuniaoModalProps {
  pessoas: Pessoa[];
  onClose: () => void;
  onSubmit: (data: {
    titulo: string;
    conteudo: string;
    participantes: { pessoa_id: number; relacao_tipo: string }[];
    resumo_ia?: string;
    topicos?: string;
  }) => Promise<void>;
}

const avatarColor = (nome: string) => {
  const colors = [
    'bg-violet-500', 'bg-indigo-500', 'bg-blue-500', 'bg-emerald-500',
    'bg-amber-500', 'bg-rose-500', 'bg-cyan-500', 'bg-fuchsia-500',
  ];
  return colors[nome.charCodeAt(0) % colors.length];
};

export function ReuniaoModal({ pessoas, onClose, onSubmit }: ReuniaoModalProps) {
  const [titulo, setTitulo] = useState('');
  const [conteudo, setConteudo] = useState('');
  const [presentes, setPresentes] = useState<number[]>([]);
  const [searchPessoa, setSearchPessoa] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [resumo_ia, setResumo_ia] = useState('');
  const [topicos, setTopicos] = useState('');
  const [aiError, setAiError] = useState('');

  const togglePresente = (id: number) => {
    setPresentes((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const pessoasFiltradas = pessoas.filter((p) =>
    p.nome.toLowerCase().includes(searchPessoa.toLowerCase()) ||
    (p.tag ?? '').toLowerCase().includes(searchPessoa.toLowerCase())
  );

  const handleProcessAI = async () => {
    if (!conteudo.trim()) return;
    setIsProcessingAI(true);
    setAiError('');
    try {
      const result = await window.electronAPI.processWithAI({ conteudo, tipo: 'reuniao' });
      if (result.error) {
        if (result.error === 'no_key') {
          setAiError('Nenhuma API Key configurada. Vá em Configurações para adicionar uma chave OpenAI.');
        } else {
          setAiError(`Erro ao processar com IA: ${result.error}`);
        }
        return;
      }
      setResumo_ia(result.resumo ?? '');
      setTopicos(result.topicos ?? '');
    } catch (err: any) {
      setAiError(`Erro inesperado: ${err.message}`);
    } finally {
      setIsProcessingAI(false);
    }
  };

  const handleSubmit = async () => {
    if (!conteudo.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const participantes: { pessoa_id: number; relacao_tipo: string }[] = presentes.map((id) => ({
        pessoa_id: id,
        relacao_tipo: 'PRESENTE',
      }));

      await onSubmit({
        titulo: titulo.trim() || `Reunião — ${new Date().toLocaleDateString('pt-BR')}`,
        conteudo,
        participantes,
        resumo_ia: resumo_ia || undefined,
        topicos: topicos || undefined,
      });
    } catch (err) {
      console.error('Erro ao salvar reunião:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-100 flex items-center justify-center">
              <Users size={14} className="text-indigo-600" />
            </div>
            <h2 className="text-base font-semibold text-slate-800">Nova Reunião / Transcrição</h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {/* Título */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Título da Reunião
            </label>
            <input
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder={`Reunião — ${new Date().toLocaleDateString('pt-BR')}`}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-400 focus:border-violet-400"
            />
          </div>

          {/* Quem estava presente */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Quem estava presente?
            </label>
            {pessoas.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Nenhuma pessoa cadastrada. Adicione pessoas na sidebar primeiro.</p>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Buscar pessoa..."
                  value={searchPessoa}
                  onChange={(e) => setSearchPessoa(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg mb-2 focus:outline-none focus:ring-1 focus:ring-violet-400"
                />
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                  {pessoasFiltradas.map((p) => {
                    const selected = presentes.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        onClick={() => togglePresente(p.id)}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                          selected
                            ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                        }`}
                      >
                        <div className={`w-4 h-4 rounded-full ${avatarColor(p.nome)} flex items-center justify-center text-white text-[9px] font-bold`}>
                          {p.nome.charAt(0).toUpperCase()}
                        </div>
                        {p.nome}
                        {selected && <span className="text-indigo-500">✓</span>}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Transcrição */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Transcrição / Conteúdo
            </label>
            <textarea
              value={conteudo}
              onChange={(e) => setConteudo(e.target.value)}
              rows={10}
              placeholder="Cole a transcrição da reunião aqui, ou escreva as notas manualmente..."
              className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg resize-none focus:outline-none focus:ring-1 focus:ring-violet-400 focus:border-violet-400 leading-relaxed"
            />
            <div className="flex justify-between items-center mt-1">
              <span className="text-xs text-slate-400">{conteudo.length} caracteres</span>
              <button
                onClick={handleProcessAI}
                disabled={!conteudo.trim() || isProcessingAI}
                className="flex items-center gap-1.5 text-xs text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 px-3 py-1.5 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessingAI ? (
                  <><Loader2 size={11} className="animate-spin" /> Processando...</>
                ) : (
                  <><Sparkles size={11} /> Resumir com IA</>
                )}
              </button>
            </div>
          </div>

          {/* AI Error */}
          {aiError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {aiError}
            </div>
          )}

          {/* Resumo IA */}
          {resumo_ia && (
            <div className="p-3 bg-violet-50 border border-violet-200 rounded-lg space-y-2">
              <div className="flex items-center gap-1.5">
                <Sparkles size={12} className="text-violet-600" />
                <span className="text-xs font-semibold text-violet-700">Resumo gerado pela IA</span>
              </div>
              <textarea
                value={resumo_ia}
                onChange={(e) => setResumo_ia(e.target.value)}
                rows={4}
                className="w-full text-xs text-violet-800 bg-white border border-violet-200 rounded-md p-2 resize-none focus:outline-none focus:ring-1 focus:ring-violet-400"
              />
              {topicos && (
                <div>
                  <label className="text-xs font-semibold text-violet-600 block mb-1">Tópicos</label>
                  <input
                    value={topicos}
                    onChange={(e) => setTopicos(e.target.value)}
                    className="w-full text-xs text-indigo-700 bg-white border border-violet-200 rounded-md px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-violet-400"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between">
          <div className="text-xs text-slate-400">
            {presentes.length > 0
              ? `${presentes.length} pessoa${presentes.length > 1 ? 's' : ''} presente${presentes.length > 1 ? 's' : ''}`
              : 'Nenhum participante selecionado'}
          </div>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="text-sm text-slate-600 px-4 py-2 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSubmit}
              disabled={!conteudo.trim() || isSubmitting}
              className="text-sm bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              {isSubmitting ? 'Salvando...' : 'Salvar Reunião'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
