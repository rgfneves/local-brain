import { useState, useEffect } from 'react';
import { X, Eye, EyeOff, Check, Loader2, ExternalLink } from 'lucide-react';

interface SettingsModalProps {
  onClose: () => void;
}

export function SettingsModal({ onClose }: SettingsModalProps) {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.electronAPI.getApiKey('openai').then((v) => {
      setApiKey(v ?? '');
      setLoading(false);
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await window.electronAPI.setApiKey('openai', apiKey.trim());
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e: { key: string }) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-800">Configurações</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-6">
          {/* OpenAI API Key */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-semibold text-slate-700">API Key — OpenAI</h3>
              <a
                href="https://platform.openai.com/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-violet-500 hover:text-violet-700 hover:underline"
              >
                Obter chave <ExternalLink size={10} />
              </a>
            </div>
            <p className="text-xs text-slate-400 mb-3">
              Usada para gerar resumos automáticos de notas e reuniões via <code className="bg-slate-100 px-1 rounded">gpt-4o-mini</code>.
              Armazenada localmente no seu dispositivo.
            </p>

            {loading ? (
              <div className="flex justify-center py-4">
                <Loader2 size={18} className="animate-spin text-slate-400" />
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="sk-..."
                      autoFocus
                      className="w-full pr-8 pl-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-400 focus:border-violet-400 font-mono"
                    />
                    <button
                      onClick={() => setShowKey((s) => !s)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      tabIndex={-1}
                    >
                      {showKey ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </div>
                  <button
                    onClick={handleSave}
                    disabled={saving || !apiKey.trim()}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors shrink-0 ${
                      saved
                        ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                        : 'bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-50 disabled:cursor-not-allowed'
                    }`}
                  >
                    {saving ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : saved ? (
                      <><Check size={13} /> Salvo</>
                    ) : (
                      'Salvar'
                    )}
                  </button>
                </div>

                {apiKey && !saved && (
                  <p className="text-xs text-emerald-600 flex items-center gap-1">
                    <Check size={10} /> Chave configurada
                  </p>
                )}
                {saved && (
                  <p className="text-xs text-emerald-600 flex items-center gap-1">
                    <Check size={10} /> Salvo com sucesso!
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Como funciona */}
          <div className="bg-slate-50 rounded-xl p-4 space-y-1.5 text-xs text-slate-500">
            <p className="font-semibold text-slate-600 mb-2">Como a IA funciona</p>
            <p>• <strong>Notas simples</strong> com mais de 80 caracteres — resumo gerado automaticamente ao salvar.</p>
            <p>• <strong>Reuniões</strong> — use o botão "Resumir com IA" para extrair pontos-chave e hashtags.</p>
            <p>• Sem API Key configurada, todas as outras funcionalidades continuam funcionando normalmente.</p>
          </div>

          {/* Sobre */}
          <div className="border-t border-slate-100 pt-4 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center text-white font-bold text-sm shrink-0">LB</div>
            <div>
              <p className="text-sm font-semibold text-slate-700">Local Brain</p>
              <p className="text-xs text-slate-400">CRM pessoal offline-first — v1.0.0</p>
            </div>
          </div>
        </div>

        <div className="px-6 pb-5 flex justify-end">
          <button
            onClick={onClose}
            className="text-sm text-slate-600 px-4 py-2 rounded-lg hover:bg-slate-100 transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
