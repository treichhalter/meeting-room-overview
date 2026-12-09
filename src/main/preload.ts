import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  loadState: () => ipcRenderer.invoke('app:load-state'),
  saveState: (state: unknown) => ipcRenderer.invoke('app:save-state', state),
  syncSource: (source: unknown) => ipcRenderer.invoke('app:sync-source', source),
  openExternal: (url: string) => ipcRenderer.invoke('app:open-external', url),
  setStartAtLogin: (enabled: boolean) => ipcRenderer.invoke('app:set-start-at-login', enabled),
  onSyncRequested: (callback: () => void) => {
    const listener = () => callback();
    ipcRenderer.on('tray:sync-requested', listener);
    return () => ipcRenderer.removeListener('tray:sync-requested', listener);
  }
});


