import { useState, useRef, type ChangeEvent, type KeyboardEvent } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import type { Pessoa } from '../types';

interface QuickNoteInputProps {
  pessoas: Pessoa[];
  onSubmit: (
    conteudo: string,
    participantes: { pessoa_id: number; relacao_tipo: string }[],
    titulo?: string,
    resumo_ia?: string,
    topicos?: string,
    tipo?: 'simples' | 'reuniao'
  ) => Promise<void>;
  isQuickMode?: boolean;
}

export function QuickNoteInput({ pessoas, onSubmit, isQuickMode }: QuickNoteInputProps) {
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [cursorPos, setCursorPos] = useState<number>(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Filtragem de pessoas com base no query digitado após o "@"
  const filteredPessoas = mentionQuery !== null
    ? pessoas.filter(p => p.nome.toLowerCase().includes(mentionQuery.toLowerCase()) || p.tag?.toLowerCase().includes(mentionQuery.toLowerCase()))
    : [];

  const handleTextChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContent(val);
    
    // Obter posição atual do cursor para achar a palavra
    const caret = e.target.selectionStart;
    setCursorPos(caret);

    // Pegar o trecho de texto do início até o cursor
    const textBeforeCaret = val.substring(0, caret);
    // Procurar por espaços para achar a última palavra digitada
    const words = textBeforeCaret.split(/\s/);
    const lastWord = words[words.length - 1];

    if (lastWord.startsWith('@')) {
      setMentionQuery(lastWord.substring(1));
    } else {
      setMentionQuery(null);
    }
  };

  const handleSelectMention = (pessoa: Pessoa) => {
    // Pegar a palavra a partir da posicao do cursor
    const textBeforeCaret = content.substring(0, cursorPos);
    const textAfterCaret = content.substring(cursorPos);
    
    const wordsBefore = textBeforeCaret.split(/\s/);
    // Remove a ultima palavra (aquela que tem a arroba incompleta)
    wordsBefore.pop();
    
    // Junta novamente
    const newTextBefore = wordsBefore.length > 0 ? wordsBefore.join(' ') + ' ' : '';
    
    // Insere o nome exato
    const newContent = newTextBefore + `@${pessoa.nome} ` + textAfterCaret;
    
    setContent(newContent);
    setMentionQuery(null);
    
    // Foca novamente no textarea, no final do nome inserido
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        const newCaretPos = newTextBefore.length + pessoa.nome.length + 2; // +2 pelo @ e espaço
        textareaRef.current.setSelectionRange(newCaretPos, newCaretPos);
      }
    }, 0);
  };

  const handleSubmit = async () => {
    if (!content.trim() || isSubmitting) return;
    setIsSubmitting(true);

    if (content.trim().length > 80) {
      setIsProcessingAI(true);
    }

    const participantes: { pessoa_id: number; relacao_tipo: string }[] = [];
    pessoas.forEach(pessoa => {
      if (content.includes(`@${pessoa.nome}`)) {
        participantes.push({ pessoa_id: pessoa.id, relacao_tipo: 'CITACAO' });
      }
    });

    try {
      await onSubmit(content, participantes);
      setContent('');
      setMentionQuery(null);
    } catch (error) {
      console.error('Failed to submit note', error);
    } finally {
      setIsSubmitting(false);
      setIsProcessingAI(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionQuery !== null && filteredPessoas.length > 0) {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSelectMention(filteredPessoas[0]);
        return;
      }
      if (e.key === 'Escape') {
        setMentionQuery(null);
        return;
      }
    }

    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleSubmit();
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 transition-all focus-within:ring-2 focus-within:ring-violet-500 focus-within:border-violet-500 relative">
      <textarea 
        ref={textareaRef}
        disabled={isSubmitting}
        className="w-full bg-transparent resize-none outline-none text-slate-800 placeholder-slate-400 min-h-[60px] disabled:opacity-50"
        placeholder="O que está na sua mente? (Use @ para citar alguém)"
        value={content}
        onChange={handleTextChange}
        onClick={() => setCursorPos(textareaRef.current?.selectionStart ?? 0)}
        onKeyUp={() => setCursorPos(textareaRef.current?.selectionStart ?? 0)}
        onKeyDown={handleKeyDown}
      />
      
      {/* Autocomplete Popup */}
      {mentionQuery !== null && filteredPessoas.length > 0 && (
        <div className="absolute left-4 bottom-[4.5rem] w-64 max-h-48 overflow-y-auto bg-white border border-violet-200 shadow-xl rounded-lg z-50 p-1">
          <div className="text-xs font-semibold text-violet-500 px-2 py-1 uppercase tracking-wider mb-1 bg-violet-50 rounded">Sugestões de Menção</div>
          {filteredPessoas.map((pessoa, idx) => (
            <button
              key={pessoa.id}
              onClick={() => handleSelectMention(pessoa)}
              className={`w-full text-left px-3 py-2 rounded-md hover:bg-violet-50 transition-colors text-sm text-slate-700 flex items-center gap-2 ${idx === 0 ? 'bg-violet-50/50' : ''}`}
            >
              <div className="w-5 h-5 rounded bg-violet-100 flex items-center justify-center text-xs font-bold text-violet-700">
                {pessoa.nome.charAt(0).toUpperCase()}
              </div>
              <div>
                <span className="font-medium block">{pessoa.nome}</span>
                {pessoa.tag && <span className="text-xs text-slate-400">{pessoa.tag}</span>}
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-100">
        <div className="text-xs text-slate-400 flex items-center gap-2">
          {isQuickMode ? (
             <>
               <span className="bg-slate-100 px-2 py-1 rounded-md border border-slate-200">Esc</span>
               para ocultar painel
             </>
          ) : (
             <>
               <span className="bg-slate-100 px-2 py-1 rounded-md border border-slate-200">Cmd+Shift+Espaço</span>
               para atalho global
             </>
          )}
        </div>
        <button 
          onClick={handleSubmit}
          disabled={!content.trim() || isSubmitting}
          className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 disabled:bg-violet-300 disabled:cursor-not-allowed text-white px-4 py-1.5 rounded-lg font-medium text-sm transition-colors shadow-sm focus:ring-2 focus:ring-offset-2 focus:ring-violet-500 z-10 relative"
        >
          {isProcessingAI ? (
            <><Loader2 size={13} className="animate-spin" /> Gerando resumo...</>
          ) : isSubmitting ? (
            <><Loader2 size={13} className="animate-spin" /> Salvando...</>
          ) : (
            <><Sparkles size={13} className="opacity-70" /> Salvar</>
          )}
        </button>
      </div>
    </div>
  );
}
