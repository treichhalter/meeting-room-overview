export interface CalendarSource {
  id: string;
  name: string;
  url: string;
  email?: string;
  active: boolean;
  color: string;
  lastSyncAt?: string;
  lastError?: string;
  eventCount?: number;
}

export interface CalendarEvent {
  id: string;
  sourceId: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  location?: string;
}

export interface CalendarSyncResult {
  events: CalendarEvent[];
  email?: string;
}

export interface AppSettings {
  sources: CalendarSource[];
  autoSync: boolean;
  syncIntervalMinutes: number;
  workDayStart: string;
  workDayEnd: string;
  slotMinutes: number;
  startAtLogin: boolean;
}

export interface PersistedAppState {
  settings: AppSettings;
  eventsBySource: Record<string, CalendarEvent[]>;
  lastSyncAt: string | null;
}


