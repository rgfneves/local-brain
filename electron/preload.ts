import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  ping: () => ipcRenderer.invoke('ping'),
  getPessoas: () => ipcRenderer.invoke('get-pessoas'),
  createPessoa: (data: any) => ipcRenderer.invoke('create-pessoa', data),
  getNotas: () => ipcRenderer.invoke('get-notas'),
  createNota: (data: any) => ipcRenderer.invoke('create-nota', data),
  getNotasByPessoa: (pessoaId: number) => ipcRenderer.invoke('get-notas-by-pessoa', pessoaId),
  getParticipantesByNota: (notaId: number) => ipcRenderer.invoke('get-participantes-by-nota', notaId),
  updatePessoa: (data: any) => ipcRenderer.invoke('update-pessoa', data),
  deletePessoa: (id: number) => ipcRenderer.invoke('delete-pessoa', id),
  deleteNota: (id: number) => ipcRenderer.invoke('delete-nota', id),
  getApiKey: (provider: string) => ipcRenderer.invoke('get-api-key', provider),
  setApiKey: (provider: string, key: string) => ipcRenderer.invoke('set-api-key', provider, key),
  processWithAI: (data: { conteudo: string; tipo: 'reuniao' | 'simples' }) => ipcRenderer.invoke('process-with-ai', data),
  hideQuickInput: () => ipcRenderer.invoke('hide-quick-input'),
  onNotasUpdated: (callback: () => void) => {
    const listener = () => callback();
    ipcRenderer.on('notas-updated', listener);
    return () => ipcRenderer.removeListener('notas-updated', listener);
  },
  onPessoasUpdated: (callback: () => void) => {
    const listener = () => callback();
    ipcRenderer.on('pessoas-updated', listener);
    return () => ipcRenderer.removeListener('pessoas-updated', listener);
  }
})
