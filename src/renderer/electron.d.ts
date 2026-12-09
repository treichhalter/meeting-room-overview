import type { CalendarSource, PersistedAppState, CalendarSyncResult } from './types';

interface ElectronAPI {
  loadState: () => Promise<PersistedAppState>;
  saveState: (state: PersistedAppState) => Promise<PersistedAppState>;
  syncSource: (source: CalendarSource) => Promise<CalendarSyncResult>;
  openExternal: (url: string) => Promise<void>;
  setStartAtLogin: (enabled: boolean) => Promise<boolean>;
  onSyncRequested: (callback: () => void) => () => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};


