import React, { useState, useRef, useEffect } from 'react';
import type { Pessoa } from '../types';
import { Search, Plus, Settings } from 'lucide-react';

interface SidebarProps {
  pessoas: Pessoa[];
  selectedPessoa: Pessoa | null;
  onSelectPessoa: (p: Pessoa | null) => void;
  onShowSettings: () => void;
}

export function Sidebar({ pessoas, selectedPessoa, onSelectPessoa, onShowSettings }: SidebarProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTag, setNewTag] = useState('');
  const [search, setSearch] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isAdding && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isAdding]);

  const handleKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && newName.trim()) {
      try {
        await window.electronAPI.createPessoa({
          nome: newName.trim(),
          tag: newTag.trim() || null,
          info_rapida: null,
        });
        setNewName('');
        setNewTag('');
        setIsAdding(false);
      } catch (err) {
        console.error('Erro ao adicionar pessoa:', err);
      }
    } else if (e.key === 'Escape') {
      setIsAdding(false);
      setNewName('');
      setNewTag('');
    }
  };

  const filtered = pessoas.filter(
    (p) =>
      p.nome.toLowerCase().includes(search.toLowerCase()) ||
      (p.tag ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const avatarColor = (nome: string) => {
    const colors = [
      'bg-violet-500', 'bg-indigo-500', 'bg-blue-500', 'bg-emerald-500',
      'bg-amber-500', 'bg-rose-500', 'bg-cyan-500', 'bg-fuchsia-500',
    ];
    const idx = nome.charCodeAt(0) % colors.length;
    return colors[idx];
  };

  return (
    <div className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0">
      <div className="p-4 border-b border-slate-100 flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-lg bg-violet-600 flex items-center justify-center text-white font-bold text-xs shrink-0">
          LB
        </div>
        <h1 className="text-base font-bold bg-clip-text text-transparent bg-gradient-to-r from-violet-600 to-indigo-600">
          Local Brain
        </h1>
      </div>

      <div className="px-3 pt-3 pb-2">
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar pessoas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-7 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-400 focus:border-violet-400"
          />
        </div>
      </div>

      <div className="flex items-center justify-between px-4 py-1.5">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pessoas</span>
        <button
          onClick={() => setIsAdding(true)}
          className="text-slate-400 hover:text-violet-600 hover:bg-violet-50 p-1 rounded transition-colors"
          title="Adicionar Pessoa"
        >
          <Plus size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5">
        {isAdding && (
          <div className="mb-2 p-2 bg-violet-50 rounded-lg border border-violet-100 space-y-1.5">
            <input
              ref={inputRef}
              type="text"
              placeholder="Nome completo"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full px-2 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-violet-500"
            />
            <input
              type="text"
              placeholder="Tag (ex: cliente, trabalho)"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-violet-500"
            />
            <div className="flex gap-1.5">
              <button
                onClick={async () => {
                  if (newName.trim()) {
                    await window.electronAPI.createPessoa({ nome: newName.trim(), tag: newTag.trim() || null, info_rapida: null });
                    setNewName(''); setNewTag(''); setIsAdding(false);
                  }
                }}
                className="flex-1 text-xs bg-violet-600 text-white rounded-md py-1.5 font-medium hover:bg-violet-700 transition-colors"
              >
                Salvar
              </button>
              <button
                onClick={() => { setIsAdding(false); setNewName(''); setNewTag(''); }}
                className="text-xs text-slate-500 px-2 py-1.5 rounded-md hover:bg-slate-100 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {filtered.length === 0 && !isAdding && (
          <div className="px-3 py-6 text-center">
            <div className="text-2xl mb-2">👥</div>
            <p className="text-slate-500 text-xs">
              {search ? 'Nenhuma pessoa encontrada.' : 'Nenhuma pessoa registrada.'}
            </p>
            {!search && (
              <button
                onClick={() => setIsAdding(true)}
                className="mt-2 text-xs text-violet-600 hover:underline"
              >
                Adicionar a primeira pessoa
              </button>
            )}
          </div>
        )}

        {filtered.map((pessoa) => {
          const isSelected = selectedPessoa?.id === pessoa.id;
          return (
            <button
              key={pessoa.id}
              onClick={() => onSelectPessoa(isSelected ? null : pessoa)}
              className={`w-full text-left px-2.5 py-2 rounded-lg transition-all flex items-center gap-2.5 group ${
                isSelected
                  ? 'bg-violet-100 text-violet-900'
                  : 'hover:bg-slate-100 text-slate-700'
              }`}
            >
              <div className={`w-7 h-7 rounded-full ${avatarColor(pessoa.nome)} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
                {pessoa.nome.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium truncate">{pessoa.nome}</div>
                {pessoa.tag && (
                  <div className={`text-xs truncate ${isSelected ? 'text-violet-600' : 'text-slate-400'}`}>
                    {pessoa.tag}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="border-t border-slate-100 p-2">
        <button
          onClick={onShowSettings}
          className="w-full flex items-center gap-2 px-2.5 py-2 text-sm text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <Settings size={14} />
          Configurações
        </button>
      </div>
    </div>
  );
}
