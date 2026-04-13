import { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import type { Nota, Pessoa, Participante } from '../types';
import { Trash2, ChevronDown, ChevronUp, Users, FileText } from 'lucide-react';

interface TimelineProps {
  notas: Nota[];
  pessoas: Pessoa[];
  onDeleteNota: (id: number) => Promise<void>;
  searchQuery?: string;
}

const PREVIEW_LENGTH = 280;

const avatarColor = (nome: string) => {
  const colors = [
    'bg-violet-500', 'bg-indigo-500', 'bg-blue-500', 'bg-emerald-500',
    'bg-amber-500', 'bg-rose-500', 'bg-cyan-500', 'bg-fuchsia-500',
  ];
  return colors[nome.charCodeAt(0) % colors.length];
};

function highlight(text: string, query: string): ReactNode {
  if (!query.trim()) return text;
  const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === query.toLowerCase()
      ? <mark key={i} className="bg-yellow-200 text-yellow-900 rounded px-0.5">{part}</mark>
      : part
  );
}

function NotaCard({ nota, onDelete, searchQuery }: { nota: Nota; onDelete: (id: number) => Promise<void>; searchQuery?: string }) {
  const [expanded, setExpanded] = useState(false);
  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    window.electronAPI.getParticipantesByNota(nota.id).then(setParticipantes).catch(() => {});
  }, [nota.id]);

  const isLong = nota.conteudo.length > PREVIEW_LENGTH;
  const displayContent = isLong && !expanded
    ? nota.conteudo.slice(0, PREVIEW_LENGTH) + '…'
    : nota.conteudo;

  const topicosArray = nota.topicos
    ? nota.topicos.split(/\s+/).filter((t) => t.startsWith('#'))
    : [];

  const handleDelete = async () => {
    if (!confirmDelete) { setConfirmDelete(true); return; }
    await onDelete(nota.id);
  };

  const presentes = participantes.filter((p) => p.relacao_tipo === 'PRESENTE');
  const citados = participantes.filter((p) => p.relacao_tipo === 'CITACAO');

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
            nota.tipo === 'reuniao'
              ? 'bg-indigo-100 text-indigo-700'
              : 'bg-slate-100 text-slate-600'
          }`}>
            {nota.tipo === 'reuniao' ? <Users size={10} /> : <FileText size={10} />}
            {nota.tipo === 'reuniao' ? 'Reunião' : 'Nota'}
          </span>
          {nota.titulo && (
            <h3 className="font-semibold text-slate-800 text-sm">{nota.titulo}</h3>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-xs text-slate-400">
            {new Date(nota.timestamp).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
          </span>
          {confirmDelete ? (
            <div className="flex items-center gap-1">
              <button
                onClick={handleDelete}
                className="text-xs text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded font-medium hover:bg-red-100 transition-colors"
              >
                Confirmar
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="text-xs text-slate-500 px-2 py-0.5 rounded hover:bg-slate-100 transition-colors"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              onClick={handleDelete}
              className="text-slate-300 hover:text-red-400 p-1 rounded transition-colors"
              title="Excluir nota"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      {presentes.length > 0 && (
        <div className="flex items-center gap-1.5 mb-2 flex-wrap">
          {presentes.map((p) => (
            <div key={p.id} className={`w-6 h-6 rounded-full ${avatarColor(p.nome)} flex items-center justify-center text-white text-xs font-bold`} title={p.nome}>
              {p.nome.charAt(0).toUpperCase()}
            </div>
          ))}
          {citados.length > 0 && (
            <span className="text-xs text-slate-400 ml-1">
              + {citados.length} citado{citados.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
      )}

      <p className="text-slate-600 text-sm whitespace-pre-wrap leading-relaxed">
        {searchQuery ? highlight(displayContent, searchQuery) : displayContent}
      </p>

      {isLong && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-2 flex items-center gap-1 text-xs text-violet-600 hover:text-violet-800 transition-colors font-medium"
        >
          {expanded ? <><ChevronUp size={12} /> Ver menos</> : <><ChevronDown size={12} /> Ver transcrição completa</>}
        </button>
      )}

      {nota.resumo_ia && (
        <div className="mt-3 p-3 bg-violet-50 rounded-lg border border-violet-100">
          <div className="flex items-center gap-1.5 mb-1.5">
            <span className="text-xs font-semibold text-violet-700">✨ Resumo IA</span>
          </div>
          <p className="text-xs text-violet-800 leading-relaxed whitespace-pre-wrap">
            {searchQuery ? highlight(nota.resumo_ia!, searchQuery) : nota.resumo_ia}
          </p>
        </div>
      )}

      {topicosArray.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {topicosArray.map((t) => (
            <span key={t} className="text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full font-medium">
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function Timeline({ notas, pessoas: _pessoas, onDeleteNota, searchQuery }: TimelineProps) {
  if (notas.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
          <span className="text-3xl">{searchQuery ? '🔍' : '🧠'}</span>
        </div>
        <h3 className="text-slate-600 font-medium">
          {searchQuery ? `Nenhum resultado para "${searchQuery}"` : 'Nenhuma anotação ainda'}
        </h3>
        <p className="text-sm text-slate-400 mt-1">
          {searchQuery ? 'Tente outras palavras-chave.' : 'Use o campo acima para registrar sua primeira nota.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {notas.map((nota) => (
        <NotaCard key={nota.id} nota={nota} onDelete={onDeleteNota} searchQuery={searchQuery} />
      ))}
    </div>
  );
}
