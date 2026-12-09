import type {
  AppSettings,
  CalendarEvent,
  CalendarSource,
  PersistedAppState
} from './types';
import './styles.css';

type View = 'overview' | 'day' | 'week' | 'settings';

interface FreeWindow {
  start: number;
  end: number;
}

interface RoomStatus {
  label: string;
  tone: 'free' | 'busy' | 'neutral';
  detail: string;
}

const DEFAULT_COLORS = ['#5B6CFF', '#18A889', '#E78B42', '#B85AD6', '#D45E73', '#3B93C3', '#B88B2E'];
const WEEKDAY_FORMATTER = new Intl.DateTimeFormat('de-CH', { weekday: 'short' });
const DATE_FORMATTER = new Intl.DateTimeFormat('de-CH', { day: '2-digit', month: 'long', year: 'numeric' });
const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat('de-CH', { day: '2-digit', month: '2-digit' });
const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('de-CH', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
});

const iconPaths: Record<string, string> = {
  grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M7 2.5v4M17 2.5v4M3 9h18"/>',
  week: '<rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M3 9h18M8 9v12M14 9v12M7 2.5v4M17 2.5v4"/>',
  settings: '<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/><path d="m19.4 15 .1.1a2 2 0 0 1-2.8 2.8l-.1-.1a2 2 0 0 0-3.4 1.4v.2a2 2 0 0 1-4 0v-.2a2 2 0 0 0-3.4-1.4l-.1.1A2 2 0 0 1 3 15.1l.1-.1a2 2 0 0 0-1.4-3.4h-.2a2 2 0 0 1 0-4h.2a2 2 0 0 0 1.4-3.4L3 4.1a2 2 0 0 1 2.8-2.8l.1.1a2 2 0 0 0 3.4-1.4v-.2a2 2 0 0 1 4 0V0a2 2 0 0 0 3.4 1.4l.1-.1A2 2 0 0 1 19.6 4l-.1.1a2 2 0 0 0 1.4 3.4h.2a2 2 0 0 1 0 4h-.2a2 2 0 0 0-1.5 3.5Z" transform="translate(1.5 1.5) scale(.75)"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.9-4L3 9"/><path d="M3 4v5h5"/><path d="M4 13a8 8 0 0 0 14.9 4L21 15"/><path d="M21 20v-5h-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  alert: '<path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v4M12 16.5v.1"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M19 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.1.1l1.4-1.4a5 5 0 0 0-7.1-7.1L10.6 5.4"/><path d="M14 11a5 5 0 0 0-7.1-.1l-1.4 1.4a5 5 0 0 0 7.1 7.1l.8-.8"/>',
  building: '<path d="M4 21V4l8-2v19M12 21h8V8l-8-2M7 7h2M7 11h2M7 15h2M15 11h2M15 15h2M15 19h2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3"/>'
};

function icon(name: string, size = 18): string {
  return '<svg class="icon" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (iconPaths[name] || '') + '</svg>';
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function makeDate(year: number, month: number, day: number, minutes = 0): Date {
  const date = new Date(year, month, day, 0, 0, 0, 0);
  date.setMinutes(minutes);
  return date;
}

function dateKey(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-');
}

function parseDateKey(value: string): Date | null {
  const parts = value.split('-').map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) {
    return null;
  }
  return makeDate(parts[0], parts[1] - 1, parts[2]);
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function startOfWeek(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  const day = result.getDay();
  const distance = day === 0 ? 6 : day - 1;
  result.setDate(result.getDate() - distance);
  return result;
}

function isSameDay(left: Date, right: Date): boolean {
  return dateKey(left) === dateKey(right);
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatDate(date: Date): string {
  return DATE_FORMATTER.format(date);
}

function formatDateTime(value: string | null): string {
  if (!value) {
    return 'Noch nie';
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unbekannt' : DATE_TIME_FORMATTER.format(date);
}

function formatShortDate(date: Date): string {
  return SHORT_DATE_FORMATTER.format(date);
}

function formatWeekday(date: Date): string {
  return WEEKDAY_FORMATTER.format(date).replace('.', '');
}

function parseClock(value: string, fallback: number): number {
  const [hours, minutes] = value.split(':').map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return fallback;
  }
  const total = hours * 60 + minutes;
  return total >= 0 && total <= 24 * 60 ? total : fallback;
}

function formatMinutes(minutes: number): string {
  const normalized = Math.max(0, Math.round(minutes));
  const hours = Math.floor(normalized / 60);
  const rest = normalized % 60;
  if (hours === 0) {
    return rest + ' Min.';
  }
  if (rest === 0) {
    return hours + ' h';
  }
  return hours + ' h ' + rest + ' Min.';
}

function formatClockMinutes(date: Date, minutes: number): string {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  result.setMinutes(minutes);
  return formatTime(result);
}

function defaultSettings(): AppSettings {
  return {
    sources: [],
    autoSync: true,
    syncIntervalMinutes: 5,
    workDayStart: '07:00',
    workDayEnd: '17:00',
    slotMinutes: 15,
    startAtLogin: false
  };
}

const state: {
  view: View;
  selectedDate: Date;
  settings: AppSettings;
  eventsBySource: Record<string, CalendarEvent[]>;
  lastSyncAt: string | null;
  syncing: boolean;
} = {
  view: 'overview',
  selectedDate: new Date(),
  settings: defaultSettings(),
  eventsBySource: {},
  lastSyncAt: null,
  syncing: false
};

const appRoot = document.querySelector<HTMLDivElement>('#app');
let autoSyncTimer: number | undefined;
let clockTimer: number | undefined;

function activeSources(): CalendarSource[] {
  return state.settings.sources.filter((source) => source.active);
}

function sourceById(sourceId: string): CalendarSource | undefined {
  return state.settings.sources.find((source) => source.id === sourceId);
}

function renderCopyEmailButton(source: CalendarSource): string {
  const email = source.email?.trim();
  const label = email
    ? 'E-Mail-Adresse von ' + source.name + ' kopieren'
    : 'Keine E-Mail-Adresse für ' + source.name + ' hinterlegt';
  return '<button class="icon-button small copy-email-button" data-copy-email="' + escapeHtml(source.id) + '" title="' + escapeHtml(label) + '" aria-label="' + escapeHtml(label) + '"' + (email ? '' : ' disabled') + '>' + icon('copy', 14) + '</button>';
}

function eventsFor(sourceId: string): CalendarEvent[] {
  return state.eventsBySource[sourceId] || [];
}

function workMinutes(): { start: number; end: number; total: number } {
  let start = parseClock(state.settings.workDayStart, 420);
  let end = parseClock(state.settings.workDayEnd, 1020);
  if (end <= start) {
    start = 420;
    end = 1020;
  }
  return { start, end, total: end - start };
}

function intervalsForDate(sourceId: string, date: Date): Array<{ start: Date; end: Date; event: CalendarEvent }> {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = addDays(startOfDay, 1);
  return eventsFor(sourceId)
    .map((event) => ({ event, start: new Date(event.start), end: new Date(event.end) }))
    .filter((item) => !Number.isNaN(item.start.getTime()) && !Number.isNaN(item.end.getTime()))
    .filter((item) => item.start < endOfDay && item.end > startOfDay)
    .sort((left, right) => left.start.getTime() - right.start.getTime());
}

function freeWindows(sourceId: string, date: Date): FreeWindow[] {
  const work = workMinutes();
  const slotMinutes = Math.max(5, state.settings.slotMinutes || 15);
  const slotCount = Math.ceil(work.total / slotMinutes);
  const blocked = new Array<boolean>(slotCount).fill(false);
  const workStart = makeDate(date.getFullYear(), date.getMonth(), date.getDate(), work.start);
  const workEnd = makeDate(date.getFullYear(), date.getMonth(), date.getDate(), work.end);

  for (const item of intervalsForDate(sourceId, date)) {
    const start = Math.max(item.start.getTime(), workStart.getTime());
    const end = Math.min(item.end.getTime(), workEnd.getTime());
    if (end <= start) {
      continue;
    }
    const firstSlot = Math.max(0, Math.floor((start - workStart.getTime()) / (slotMinutes * 60 * 1000)));
    const lastSlot = Math.min(slotCount, Math.ceil((end - workStart.getTime()) / (slotMinutes * 60 * 1000)));
    for (let index = firstSlot; index < lastSlot; index += 1) {
      blocked[index] = true;
    }
  }

  const result: FreeWindow[] = [];
  let open = -1;
  for (let index = 0; index <= slotCount; index += 1) {
    const isFree = index < slotCount && !blocked[index];
    if (isFree && open < 0) {
      open = index;
    }
    if ((!isFree || index === slotCount) && open >= 0) {
      result.push({
        start: work.start + open * slotMinutes,
        end: Math.min(work.end, work.start + index * slotMinutes)
      });
      open = -1;
    }
  }
  return result.filter((window) => window.end > window.start);
}

function sortedFreeWindows(sourceId: string, date: Date): FreeWindow[] {
  return freeWindows(sourceId, date).sort((left, right) => left.start - right.start || left.end - right.end);
}

function busyMinutes(sourceId: string, date: Date): number {
  const free = freeWindows(sourceId, date);
  const freeTotal = free.reduce((sum, window) => sum + (window.end - window.start), 0);
  return Math.max(0, workMinutes().total - freeTotal);
}

function roomStatus(sourceId: string, date: Date): RoomStatus {
  if (!isSameDay(date, new Date())) {
    return { label: 'Freie Zeiten', tone: 'neutral', detail: 'Tagesübersicht' };
  }
  const now = new Date();
  const work = workMinutes();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const busy = intervalsForDate(sourceId, date).find((item) => item.start <= now && item.end > now);
  if (busy) {
    return {
      label: 'Belegt',
      tone: 'busy',
      detail: 'bis ' + formatTime(busy.end)
    };
  }
  if (nowMinutes < work.start || nowMinutes >= work.end) {
    return { label: 'Ausserhalb', tone: 'neutral', detail: state.settings.workDayStart + '–' + state.settings.workDayEnd + ' Uhr' };
  }
  const currentFree = freeWindows(sourceId, date).find((window) => window.start <= nowMinutes && window.end > nowMinutes);
  return {
    label: 'Frei',
    tone: 'free',
    detail: currentFree ? 'bis ' + formatClockMinutes(date, currentFree.end) : 'Jetzt verfügbar'
  };
}

function emptyState(title: string, text: string, action = ''): string {
  return '<div class="empty-state"><div class="empty-icon">' + icon('calendar', 24) + '</div><h3>' +
    escapeHtml(title) + '</h3><p>' + escapeHtml(text) + '</p>' + action + '</div>';
}

function dateToolbar(label: string, mode: 'day' | 'week'): string {
  const current = mode === 'week' ? startOfWeek(state.selectedDate) : state.selectedDate;
  const text = mode === 'week'
    ? formatShortDate(current) + ' – ' + formatShortDate(addDays(current, 6))
    : formatDate(current);
  return '<div class="view-toolbar">' +
    '<div class="toolbar-date"><button class="icon-button" data-date-shift="-1" data-date-mode="' + mode + '" aria-label="Zurück">' + icon('chevronLeft') + '</button>' +
    '<button class="date-label" data-date-today="true">' + icon('calendar', 16) + '<span>' + escapeHtml(text) + '</span></button>' +
    '<button class="icon-button" data-date-shift="1" data-date-mode="' + mode + '" aria-label="Weiter">' + icon('chevronRight') + '</button>' +
    '<button class="text-button" data-date-today="true">Heute</button></div>' +
    '<div class="toolbar-caption">' + escapeHtml(label) + '</div></div>';
}

function renderShell(): void {
  if (!appRoot) {
    return;
  }
  appRoot.innerHTML =
    '<div class="app-shell">' +
      '<aside class="sidebar">' +
        '<div class="brand"><div class="brand-mark">' + icon('building', 21) + '</div><div><strong>Meeting Room</strong><span>Overview</span></div></div>' +
        '<div class="sidebar-caption">KALENDERÜBERSICHT</div>' +
        '<nav class="main-nav">' +
          '<button class="nav-item active" data-view="overview">' + icon('grid') + '<span>Übersicht</span></button>' +
          '<button class="nav-item" data-view="day">' + icon('calendar') + '<span>Tagesansicht</span></button>' +
          '<button class="nav-item" data-view="week">' + icon('week') + '<span>Wochenansicht</span></button>' +
        '</nav>' +
        '<div class="sidebar-divider"></div>' +
        '<button class="nav-item" data-view="settings">' + icon('settings') + '<span>Kalender verwalten</span></button>' +
        '<div class="sidebar-bottom"><div class="sync-card"><div class="sync-card-icon">' + icon('sync', 16) + '</div><div><strong>Auto-Sync</strong><span id="sidebar-sync-text">Alle 5 Minuten</span></div><span class="live-dot"></span></div><div class="sidebar-version">Meeting Room Overview<br><span>Portable Edition</span></div></div>' +
      '</aside>' +
      '<main class="main-content">' +
        '<header class="topbar"><div><div class="eyebrow" id="page-eyebrow">HEUTE</div><h1 id="page-title">Übersicht</h1></div><div class="topbar-actions"><div class="sync-info" id="sync-info">' + icon('clock', 15) + '<span>Noch nie synchronisiert</span></div><button class="button primary" id="sync-now">' + icon('sync', 16) + '<span>Jetzt synchronisieren</span></button></div></header>' +
        '<section id="content" class="content"></section>' +
      '</main>' +
    '</div>' +
    '<div id="toast-container" class="toast-container"></div>' +
    '<dialog id="source-dialog"><form method="dialog" id="source-form"><div class="dialog-heading"><div><div class="eyebrow">KALENDERQUELLE</div><h2 id="dialog-title">Kalender hinzufügen</h2></div><button type="button" class="icon-button" data-dialog-cancel aria-label="Schliessen">×</button></div><label class="field-label" for="source-name">Bezeichnung</label><input class="input" id="source-name" required placeholder="z. B. Sitzungszimmer West"><label class="field-label" for="source-url">Veröffentlichte Kalender-URL</label><input class="input" id="source-url" type="url" required placeholder="https://.../calendar.html"><p class="field-hint">Outlook-Published-Links und direkte iCalendar-Feeds werden unterstützt.</p><div class="dialog-actions"><button type="button" class="button secondary" data-dialog-cancel>Abbrechen</button><button class="button primary" value="default">' + icon('plus', 16) + '<span>Speichern</span></button></div></form></dialog>';

  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => {
    button.addEventListener('click', () => {
      state.view = button.dataset.view as View;
      renderCurrentView();
    });
  });
  document.querySelector<HTMLButtonElement>('#sync-now')?.addEventListener('click', () => void syncAll(true));
  document.querySelectorAll<HTMLElement>('[data-dialog-cancel]').forEach((button) => {
    button.addEventListener('click', () => document.querySelector<HTMLDialogElement>('#source-dialog')?.close());
  });
  document.querySelector<HTMLFormElement>('#source-form')?.addEventListener('submit', onSourceFormSubmit);
}

function renderCurrentView(): void {
  renderHeader();
  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => {
    button.classList.toggle('active', button.dataset.view === state.view);
  });
  const content = document.querySelector<HTMLElement>('#content');
  if (!content) {
    return;
  }
  if (state.view === 'overview') {
    content.innerHTML = renderOverview();
  } else if (state.view === 'day') {
    content.innerHTML = renderDayView();
  } else if (state.view === 'week') {
    content.innerHTML = renderWeekView();
  } else {
    content.innerHTML = renderSettings();
  }
  bindContentEvents();
}

function renderHeader(): void {
  const eyebrow = document.querySelector<HTMLElement>('#page-eyebrow');
  const title = document.querySelector<HTMLElement>('#page-title');
  if (eyebrow && title) {
    if (state.view === 'overview') {
      eyebrow.textContent = isSameDay(state.selectedDate, new Date()) ? 'HEUTE' : formatShortDate(state.selectedDate);
      title.textContent = 'Übersicht';
    } else if (state.view === 'day') {
      eyebrow.textContent = 'TAGESANSICHT';
      title.textContent = formatDate(state.selectedDate);
    } else if (state.view === 'week') {
      eyebrow.textContent = 'WOCHENANSICHT';
      title.textContent = 'Woche ab ' + formatShortDate(startOfWeek(state.selectedDate));
    } else {
      eyebrow.textContent = 'EINSTELLUNGEN';
      title.textContent = 'Kalender verwalten';
    }
  }
  const info = document.querySelector<HTMLElement>('#sync-info');
  if (info) {
    info.innerHTML = icon('clock', 15) + '<span>' + (state.syncing ? 'Synchronisiere Kalender …' : 'Letzter Sync: ' + formatDateTime(state.lastSyncAt)) + '</span>';
  }
  const sidebarSyncText = document.querySelector<HTMLElement>('#sidebar-sync-text');
  if (sidebarSyncText) {
    sidebarSyncText.textContent = state.settings.autoSync ? 'Alle ' + state.settings.syncIntervalMinutes + ' Minuten' : 'Manuell deaktiviert';
  }
  const button = document.querySelector<HTMLButtonElement>('#sync-now');
  if (button) {
    button.disabled = state.syncing;
    button.innerHTML = icon('sync', 16) + '<span>' + (state.syncing ? 'Synchronisiere …' : 'Jetzt synchronisieren') + '</span>';
    button.classList.toggle('is-loading', state.syncing);
  }
}

function renderOverview(): string {
  const sources = activeSources();
  const selectedDate = state.selectedDate;
  if (sources.length === 0) {
    return '<div class="page-stack">' + emptyState('Noch keine Kalender aktiv', 'Füge in den Einstellungen mindestens einen veröffentlichten Kalender hinzu.', '<button class="button primary empty-action" data-view="settings">' + icon('settings', 16) + '<span>Kalender verwalten</span></button>') + '</div>';
  }

  const isToday = isSameDay(selectedDate, new Date());
  const nowFree = isToday
    ? sources.filter((source) => roomStatus(source.id, selectedDate).tone === 'free').length
    : sources.filter((source) => freeWindows(source.id, selectedDate).length > 0).length;
  const busy = isToday ? sources.length - nowFree : sources.filter((source) => busyMinutes(source.id, selectedDate) > 0).length;
  const cards = sources.map((source) => {
    const status = roomStatus(source.id, selectedDate);
    const sourceError = source.lastError
      ? '<div class="source-error">' + icon('alert', 14) + '<span>' + escapeHtml(source.lastError) + '</span></div>'
      : '';
    return '<article class="room-card">' +
      '<div class="room-card-top"><div class="room-name"><span class="room-dot" style="background:' + escapeHtml(source.color) + '"></span><strong>' + escapeHtml(source.name) + '</strong>' + renderCopyEmailButton(source) + '</div><span class="status-pill ' + status.tone + '"><span class="status-dot"></span>' + escapeHtml(status.label) + '</span></div>' +
      '<div class="room-status-detail">' + escapeHtml(status.detail) + '</div>' +
      renderOverviewTimeline(source, selectedDate) +
      sourceError +
      '<div class="room-card-footer"><span>' + icon('calendar', 14) + escapeHtml(String(eventsFor(source.id).length)) + ' Termine geladen</span><button class="link-button" data-open-day="' + escapeHtml(source.id) + '">Tagesansicht ' + icon('chevronRight', 14) + '</button></div>' +
    '</article>';
  }).join('');

  return '<div class="page-stack">' +
    '<div class="date-banner"><div><span class="eyebrow">AUSGEWÄHLTER TAG</span><strong>' + escapeHtml(formatDate(selectedDate)) + '</strong></div><div class="date-banner-actions"><button class="button secondary compact" data-date-today="true">Heute</button><button class="button ghost compact" data-view="day">Details öffnen ' + icon('chevronRight', 14) + '</button></div></div>' +
    '<div class="metric-grid">' +
      '<div class="metric-card accent"><div class="metric-icon">' + icon('check', 19) + '</div><div><span>' + (isToday ? 'Jetzt frei' : 'Mit freien Zeiten') + '</span><strong>' + nowFree + '<small> / ' + sources.length + '</small></strong><em>' + (isToday ? 'Aktuelle Verfügbarkeit' : 'Für diesen Tag') + '</em></div></div>' +
      '<div class="metric-card"><div class="metric-icon teal">' + icon('building', 19) + '</div><div><span>Aktive Räume</span><strong>' + sources.length + '</strong><em>' + busy + (isToday ? ' mit Belegung heute' : ' mit Belegung an diesem Tag') + '</em></div></div>' +
      '<div class="metric-card"><div class="metric-icon orange">' + icon('clock', 19) + '</div><div><span>Arbeitsfenster</span><strong>' + escapeHtml(state.settings.workDayStart) + '–' + escapeHtml(state.settings.workDayEnd) + '</strong><em>Raster ' + state.settings.slotMinutes + ' Minuten</em></div></div>' +
    '</div>' +
    '<div class="section-heading"><div><div class="eyebrow">RAUMSTATUS</div><h2>Welches Sitzungszimmer ist frei?</h2></div><span class="section-note">' + escapeHtml(formatDate(selectedDate)) + '</span></div>' +
    '<div class="room-grid">' + cards + '</div>' +
    '<div class="overview-footer"><div class="info-callout">' + icon('sync', 17) + '<div><strong>Automatische Aktualisierung aktiv</strong><span>Die Kalender werden alle ' + state.settings.syncIntervalMinutes + ' Minuten aktualisiert. Zuletzt: ' + formatDateTime(state.lastSyncAt) + '.</span></div></div></div>' +
  '</div>';
}

function renderOverviewTimeline(source: CalendarSource, date: Date): string {
  const work = workMinutes();
  const workStartDate = makeDate(date.getFullYear(), date.getMonth(), date.getDate(), work.start);
  const workEndDate = makeDate(date.getFullYear(), date.getMonth(), date.getDate(), work.end);
  const timelineDuration = workEndDate.getTime() - workStartDate.getTime();
  const freeWindowsForBar = sortedFreeWindows(source.id, date);
  const freeTotal = freeWindowsForBar.reduce((sum, window) => sum + window.end - window.start, 0);
  const busyBlocks = intervalsForDate(source.id, date).map((item) => {
    const start = Math.max(item.start.getTime(), workStartDate.getTime());
    const end = Math.min(item.end.getTime(), workEndDate.getTime());
    if (end <= start) {
      return '';
    }
    const left = ((start - workStartDate.getTime()) / timelineDuration) * 100;
    const width = ((end - start) / timelineDuration) * 100;
    const title = item.event.title || 'Belegt';
    return '<div class="overview-busy-block" style="left:' + left + '%;width:' + Math.max(width, 0.8) + '%;background:' + escapeHtml(source.color) + '" title="' + escapeHtml(title) + ' · ' + formatTime(item.start) + '–' + formatTime(item.end) + '"></div>';
  }).join('');
  const freeBlocks = freeWindowsForBar.map((window) => {
    const left = ((window.start - work.start) / work.total) * 100;
    const width = ((window.end - window.start) / work.total) * 100;
    return '<div class="overview-free-block" style="left:' + left + '%;width:' + Math.max(width, 0.8) + '%" title="Frei · ' + formatClockMinutes(date, window.start) + '–' + formatClockMinutes(date, window.end) + '"></div>';
  }).join('');
  const current = currentTimePosition(date, work.start, work.end);
  const currentMarker = current
    ? '<div class="current-time-marker" style="left:' + current.left + '%" title="Aktuelle Zeit ' + current.label + '"></div>'
    : '';
  const currentLabel = current
    ? '<div class="overview-current-label ' + currentTimeLabelAlignment(current.left) + '" style="left:' + current.left + '%">Jetzt ' + current.label + '</div>'
    : '';
  return '<div class="overview-timeline"><div class="overview-timeline-heading"><span>Tagesverlauf</span><span>' + escapeHtml(state.settings.workDayStart) + '–' + escapeHtml(state.settings.workDayEnd) + '</span></div><div class="overview-bar">' + currentLabel + '<div class="overview-bar-track"><div class="overview-bar-grid"></div>' + freeBlocks + busyBlocks + currentMarker + '</div></div><div class="overview-timeline-footer"><span><i class="overview-legend free"></i>Frei ' + formatMinutes(freeTotal) + '</span><span><i class="overview-legend busy"></i>Belegt ' + formatMinutes(Math.max(0, work.total - freeTotal)) + '</span></div></div>';
}

function renderDayView(): string {
  const sources = activeSources();
  if (sources.length === 0) {
    return '<div class="page-stack">' + emptyState('Keine aktiven Kalender', 'Aktiviere mindestens einen Kalender, um die Tagesansicht zu sehen.') + '</div>';
  }
  const work = workMinutes();
  const total = work.total;
  const timeLabels: string[] = [];
  for (let minutes = work.start; minutes <= work.end; minutes += 60) {
    const left = ((minutes - work.start) / total) * 100;
    timeLabels.push('<span style="left:' + left + '%">' + formatClockMinutes(state.selectedDate, minutes) + '</span>');
  }
  const rows = sources.map((source, index) => renderTimelineRow(source, total, work.start, work.end, index === 0)).join('');

  return '<div class="page-stack">' + dateToolbar('Freie Zeiten im ' + state.settings.slotMinutes + '-Minuten-Raster', 'day') +
    '<div class="legend-row"><span><i class="legend-box free"></i>Frei</span><span><i class="legend-box busy"></i>Belegt</span><span><i class="current-time-key"></i>Jetzt</span><span class="legend-help">' + icon('clock', 14) + ' ' + escapeHtml(state.settings.workDayStart) + '–' + escapeHtml(state.settings.workDayEnd) + '</span></div>' +
    '<div class="timeline-card"><div class="timeline-scroll"><div class="timeline-head"><div class="timeline-room-label">SITZUNGSZIMMER</div><div class="time-ruler">' + timeLabels.join('') + '</div></div>' + rows + '</div></div>' +
  '</div>';
}

function renderTimelineRow(source: CalendarSource, total: number, workStart: number, workEnd: number, showCurrentLabel: boolean): string {
  const workDate = state.selectedDate;
  const workStartDate = makeDate(workDate.getFullYear(), workDate.getMonth(), workDate.getDate(), workStart);
  const workEndDate = makeDate(workDate.getFullYear(), workDate.getMonth(), workDate.getDate(), workEnd);
  const timelineDuration = workEndDate.getTime() - workStartDate.getTime();
  const freeWindowsForTimeline = sortedFreeWindows(source.id, workDate)
    .filter((window) => window.end - window.start >= state.settings.slotMinutes);
  const freeBlocks = freeWindowsForTimeline.map((window) => {
    const left = ((window.start - workStart) / total) * 100;
    const width = ((window.end - window.start) / total) * 100;
    return '<div class="free-block" style="left:' + left + '%;width:' + Math.max(width, 0.6) + '%" title="Frei · ' + formatClockMinutes(workDate, window.start) + '–' + formatClockMinutes(workDate, window.end) + '"><span>' + formatClockMinutes(workDate, window.start) + '–' + formatClockMinutes(workDate, window.end) + '</span></div>';
  }).join('');
  const items = intervalsForDate(source.id, workDate)
    .map((item) => {
      const start = Math.max(item.start.getTime(), workStartDate.getTime());
      const end = Math.min(item.end.getTime(), workEndDate.getTime());
      if (end <= start) {
        return '';
      }
       const left = ((start - workStartDate.getTime()) / timelineDuration) * 100;
       const width = ((end - start) / timelineDuration) * 100;
      const title = item.event.title || 'Reserviert';
      return '<div class="event-block" style="left:' + left + '%;width:' + Math.max(width, 0.6) + '%;background:' + escapeHtml(source.color) + '" title="' + escapeHtml(title) + ' · ' + formatTime(item.start) + '–' + formatTime(item.end) + '"><strong>' + escapeHtml(title) + '</strong><span>' + formatTime(item.start) + '–' + formatTime(item.end) + '</span></div>';
    }).join('');
  const free = freeWindowsForTimeline.reduce((sum, window) => sum + window.end - window.start, 0);
  const currentTimeMarker = renderCurrentTimeMarker(workDate, workStart, workEnd, showCurrentLabel);
  return '<div class="timeline-row"><div class="timeline-room-label"><span class="room-dot" style="background:' + escapeHtml(source.color) + '"></span><span class="room-label-text">' + escapeHtml(source.name) + '</span><small>' + formatMinutes(free) + ' frei</small>' + renderCopyEmailButton(source) + '</div><div class="timeline"><div class="timeline-grid-lines"></div>' + freeBlocks + items + currentTimeMarker + '</div></div>';
}

function renderCurrentTimeMarker(date: Date, workStart: number, workEnd: number, showLabel: boolean): string {
  const current = currentTimePosition(date, workStart, workEnd);
  if (!current) {
    return '';
  }
  return '<div class="current-time-marker" style="left:' + current.left + '%" title="Aktuelle Zeit ' + current.label + '">' + (showLabel ? '<span>Jetzt ' + current.label + '</span>' : '') + '</div>';
}

function currentTimePosition(date: Date, workStart: number, workEnd: number): { left: number; label: string } | null {
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  if (!isSameDay(date, now) || nowMinutes < workStart || nowMinutes > workEnd) {
    return null;
  }
  return {
    left: ((nowMinutes - workStart) / (workEnd - workStart)) * 100,
    label: formatTime(now)
  };
}

function currentTimeLabelAlignment(left: number): 'start' | 'center' | 'end' {
  if (left < 15) {
    return 'start';
  }
  if (left > 85) {
    return 'end';
  }
  return 'center';
}

function renderWeekView(): string {
  const sources = activeSources();
  if (sources.length === 0) {
    return '<div class="page-stack">' + emptyState('Keine aktiven Kalender', 'Aktiviere mindestens einen Kalender, um die Wochenansicht zu sehen.') + '</div>';
  }
  const weekStart = startOfWeek(state.selectedDate);
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const header = '<div class="week-grid-row week-grid-header"><div class="week-room-header">SITZUNGSZIMMER</div>' + days.map((day) => '<div class="week-day-header ' + (isSameDay(day, new Date()) ? 'today' : '') + '"><span>' + formatWeekday(day) + '</span><strong>' + day.getDate() + '</strong></div>').join('') + '</div>';
  const rows = sources.map((source) => '<div class="week-grid-row"><div class="week-room"><span class="room-dot" style="background:' + escapeHtml(source.color) + '"></span><strong>' + escapeHtml(source.name) + '</strong>' + renderCopyEmailButton(source) + '</div>' + days.map((day) => renderWeekCell(source, day)).join('') + '</div>').join('');
  return '<div class="page-stack">' + dateToolbar('Belegung und freie Zeitfenster', 'week') +
    '<div class="legend-row"><span><i class="legend-box free"></i>Frei</span><span><i class="legend-box busy"></i>Belegt</span><span><i class="current-time-key"></i>Jetzt</span></div>' +
    '<div class="week-card"><div class="week-grid">' + header + rows + '</div></div>' +
    '<div class="week-note">' + icon('clock', 15) + '<span>Die Wochenansicht zeigt das Arbeitsfenster ' + escapeHtml(state.settings.workDayStart) + '–' + escapeHtml(state.settings.workDayEnd) + ' und basiert auf dem gewählten Raster.</span></div>' +
  '</div>';
}

function renderWeekCell(source: CalendarSource, day: Date): string {
  const free = sortedFreeWindows(source.id, day);
  const freeMinutes = free.reduce((sum, window) => sum + window.end - window.start, 0);
  const ratio = freeMinutes / workMinutes().total;
  const tone = ratio > 0.55 ? 'free' : ratio > 0.2 ? 'partial' : 'busy';
  const windows = free.filter((window) => window.end - window.start >= state.settings.slotMinutes).slice(0, 2);
  return '<button class="week-cell ' + tone + '" data-open-date="' + dateKey(day) + '" title="Tagesansicht ' + escapeHtml(formatDate(day)) + '">' +
    '<strong>' + Math.round(ratio * 100) + '% frei</strong>' + renderWeekMiniBar(source, day) + '<span>' + (windows.length ? windows.map((window) => formatClockMinutes(day, window.start) + '–' + formatClockMinutes(day, window.end)).join('<br>') : 'Keine längeren Fenster') + '</span></button>';
}

function renderWeekMiniBar(source: CalendarSource, date: Date): string {
  const work = workMinutes();
  const freeWindowsForBar = sortedFreeWindows(source.id, date);
  const freeBlocks = freeWindowsForBar.map((window) => {
    const left = ((window.start - work.start) / work.total) * 100;
    const width = ((window.end - window.start) / work.total) * 100;
    return '<i class="week-mini-free" style="left:' + left + '%;width:' + Math.max(width, 1) + '%" title="Frei · ' + formatClockMinutes(date, window.start) + '–' + formatClockMinutes(date, window.end) + '"></i>';
  }).join('');
  const workStartDate = makeDate(date.getFullYear(), date.getMonth(), date.getDate(), work.start);
  const workEndDate = makeDate(date.getFullYear(), date.getMonth(), date.getDate(), work.end);
  const duration = workEndDate.getTime() - workStartDate.getTime();
  const busyBlocks = intervalsForDate(source.id, date).map((item) => {
    const start = Math.max(item.start.getTime(), workStartDate.getTime());
    const end = Math.min(item.end.getTime(), workEndDate.getTime());
    if (end <= start) {
      return '';
    }
    const left = ((start - workStartDate.getTime()) / duration) * 100;
    const width = ((end - start) / duration) * 100;
    return '<i class="week-mini-busy" style="left:' + left + '%;width:' + Math.max(width, 1) + '%" title="Belegt · ' + formatTime(item.start) + '–' + formatTime(item.end) + '"></i>';
  }).join('');
  const current = currentTimePosition(date, work.start, work.end);
  const currentMarker = current
    ? '<i class="week-mini-current" style="left:' + current.left + '%" title="Jetzt ' + current.label + '"></i>'
    : '';
  return '<span class="week-mini-bar" aria-label="Frei und belegt">' + freeBlocks + busyBlocks + currentMarker + '</span>';
}

function renderSettings(): string {
  const sources = state.settings.sources;
  const sourceRows = sources.length ? sources.map(renderSourceRow).join('') : emptyState('Noch keine Kalenderquellen', 'Füge eine veröffentlichte Kalender-URL hinzu, um sie zu synchronisieren.');
  return '<div class="page-stack settings-page">' +
    '<div class="settings-intro"><div><div class="eyebrow">KONFIGURATION</div><h2>Deine Kalenderquellen</h2><p>Die Liste ist frei editierbar. Nur aktive Kalender fliessen in die Raumübersicht ein.</p></div><button class="button primary" id="add-source">' + icon('plus', 16) + '<span>Kalender hinzufügen</span></button></div>' +
    '<div class="settings-card"><div class="settings-card-heading"><div><h3>Kalenderquellen</h3><p>Bezeichnung, URL und E-Mail-Adresse können jederzeit geändert werden.</p></div><span class="count-badge">' + sources.filter((source) => source.active).length + ' aktiv</span></div><div class="source-list">' + sourceRows + '</div></div>' +
    '<div class="settings-grid">' +
      '<div class="settings-card"><div class="settings-card-heading"><div><h3>Synchronisation</h3><p>Die Aktualisierung läuft auch weiter, wenn das Fenster im Tray verborgen ist.</p></div>' + icon('sync', 20) + '</div>' +
        '<div class="setting-row"><div><strong>Automatisch synchronisieren</strong><span>Aktive Kalender im Hintergrund aktualisieren</span></div><label class="switch"><input type="checkbox" id="auto-sync" ' + (state.settings.autoSync ? 'checked' : '') + '><span></span></label></div>' +
        '<div class="setting-row"><div><strong>Intervall</strong><span>Wie oft die Daten neu geladen werden</span></div><select class="select compact-select" id="sync-interval"><option value="5" ' + (state.settings.syncIntervalMinutes === 5 ? 'selected' : '') + '>Alle 5 Minuten</option><option value="10" ' + (state.settings.syncIntervalMinutes === 10 ? 'selected' : '') + '>Alle 10 Minuten</option><option value="15" ' + (state.settings.syncIntervalMinutes === 15 ? 'selected' : '') + '>Alle 15 Minuten</option><option value="30" ' + (state.settings.syncIntervalMinutes === 30 ? 'selected' : '') + '>Alle 30 Minuten</option></select></div>' +
        '<div class="setting-row"><div><strong>Beim Systemstart öffnen</strong><span>App direkt im Hintergrund starten</span></div><label class="switch"><input type="checkbox" id="start-at-login" ' + (state.settings.startAtLogin ? 'checked' : '') + '><span></span></label></div>' +
      '</div>' +
      '<div class="settings-card"><div class="settings-card-heading"><div><h3>Arbeitsfenster</h3><p>Nur innerhalb dieses Fensters werden freie Zeiten berechnet.</p></div>' + icon('clock', 20) + '</div>' +
        '<div class="time-setting-grid"><label class="field-label">Von<input class="input" type="time" id="work-start" value="' + escapeHtml(state.settings.workDayStart) + '"></label><span class="time-separator">bis</span><label class="field-label">Bis<input class="input" type="time" id="work-end" value="' + escapeHtml(state.settings.workDayEnd) + '"></label></div>' +
        '<div class="setting-row"><div><strong>Auflösung</strong><span>Freie Zeiten werden in diesem Raster berechnet</span></div><select class="select compact-select" id="slot-minutes"><option value="5" ' + (state.settings.slotMinutes === 5 ? 'selected' : '') + '>5 Minuten</option><option value="15" ' + (state.settings.slotMinutes === 15 ? 'selected' : '') + '>15 Minuten</option><option value="30" ' + (state.settings.slotMinutes === 30 ? 'selected' : '') + '>30 Minuten</option><option value="60" ' + (state.settings.slotMinutes === 60 ? 'selected' : '') + '>60 Minuten</option></select></div>' +
      '</div>' +
    '</div>' +
    '<div class="settings-footnote">' + icon('link', 15) + '<span>Kalenderdaten werden nur lokal verarbeitet und nicht an einen zusätzlichen Server übertragen.</span></div>' +
  '</div>';
}

function renderSourceRow(source: CalendarSource): string {
  const status = source.lastError
    ? '<span class="source-status error">' + icon('alert', 13) + ' Fehler</span>'
    : source.lastSyncAt
      ? '<span class="source-status success">' + icon('check', 13) + ' ' + escapeHtml(formatDateTime(source.lastSyncAt)) + '</span>'
      : '<span class="source-status pending">' + icon('clock', 13) + ' Noch nicht synchronisiert</span>';
  return '<div class="source-row" data-source-row="' + escapeHtml(source.id) + '">' +
    '<div class="source-row-top"><label class="switch source-switch" title="Kalender aktivieren"><input type="checkbox" data-toggle-source="' + escapeHtml(source.id) + '" ' + (source.active ? 'checked' : '') + '><span></span></label><span class="room-dot" style="background:' + escapeHtml(source.color) + '"></span><input class="source-name-input" data-source-name="' + escapeHtml(source.id) + '" value="' + escapeHtml(source.name) + '" aria-label="Bezeichnung"></div>' +
    '<div class="source-url-wrap">' + icon('link', 14) + '<input class="source-url-input" data-source-url="' + escapeHtml(source.id) + '" value="' + escapeHtml(source.url) + '" aria-label="Kalender-URL"><button class="icon-button small" data-open-source="' + escapeHtml(source.id) + '" title="URL öffnen">' + icon('external', 14) + '</button></div>' +
    '<div class="source-email-wrap">' + icon('mail', 14) + '<input class="source-email-input" type="email" data-source-email="' + escapeHtml(source.id) + '" value="' + escapeHtml(source.email || '') + '" placeholder="Meetingraum-E-Mail (optional)" aria-label="Meetingraum-E-Mail"></div>' +
    '<div class="source-row-footer">' + status + '<span class="source-events">' + (source.eventCount ?? eventsFor(source.id).length) + ' Termine</span><div class="source-actions"><button class="text-button small" data-test-source="' + escapeHtml(source.id) + '">' + icon('sync', 13) + ' Testen</button><button class="icon-button small danger" data-remove-source="' + escapeHtml(source.id) + '" title="Kalender entfernen">' + icon('trash', 14) + '</button></div></div>' +
  '</div>';
}

function bindContentEvents(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => {
    button.onclick = () => {
      state.view = button.dataset.view as View;
      renderCurrentView();
    };
  });
  document.querySelectorAll<HTMLButtonElement>('[data-date-shift]').forEach((button) => {
    button.onclick = () => {
      const shift = Number(button.dataset.dateShift || 0);
      const mode = button.dataset.dateMode;
      state.selectedDate = addDays(state.selectedDate, mode === 'week' ? shift * 7 : shift);
      renderCurrentView();
    };
  });
  document.querySelectorAll<HTMLButtonElement>('[data-date-today]').forEach((button) => {
    button.onclick = () => {
      state.selectedDate = new Date();
      renderCurrentView();
    };
  });
  document.querySelectorAll<HTMLButtonElement>('[data-open-day]').forEach((button) => {
    button.onclick = () => {
      state.view = 'day';
      renderCurrentView();
    };
  });
  document.querySelectorAll<HTMLButtonElement>('[data-open-date]').forEach((button) => {
    button.onclick = () => {
      const parsed = button.dataset.openDate ? parseDateKey(button.dataset.openDate) : null;
      if (parsed) {
        state.selectedDate = parsed;
        state.view = 'day';
        renderCurrentView();
      }
    };
  });
  document.querySelectorAll<HTMLButtonElement>('[data-copy-email]').forEach((button) => {
    button.addEventListener('click', () => void copySourceEmail(button.dataset.copyEmail || ''));
  });

  document.querySelector<HTMLButtonElement>('#add-source')?.addEventListener('click', () => openSourceDialog());
  document.querySelectorAll<HTMLInputElement>('[data-toggle-source]').forEach((input) => {
    input.addEventListener('change', () => {
      const source = sourceById(input.dataset.toggleSource || '');
      if (!source) {
        return;
      }
      source.active = input.checked;
      void persistState();
      renderCurrentView();
    });
  });
  document.querySelectorAll<HTMLInputElement>('[data-source-name]').forEach((input) => {
    input.addEventListener('change', () => {
      const source = sourceById(input.dataset.sourceName || '');
      if (source && input.value.trim()) {
        source.name = input.value.trim();
        void persistState();
      }
    });
  });
  document.querySelectorAll<HTMLInputElement>('[data-source-url]').forEach((input) => {
    input.addEventListener('change', () => {
      const source = sourceById(input.dataset.sourceUrl || '');
      if (source && input.value.trim()) {
        source.url = input.value.trim();
        source.lastError = undefined;
        source.lastSyncAt = undefined;
        source.eventCount = 0;
        state.eventsBySource[source.id] = [];
        void persistState();
        renderCurrentView();
      }
    });
  });
  document.querySelectorAll<HTMLInputElement>('[data-source-email]').forEach((input) => {
    input.addEventListener('change', () => {
      const source = sourceById(input.dataset.sourceEmail || '');
      if (source) {
        source.email = input.value.trim() || undefined;
        void persistState();
      }
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-remove-source]').forEach((button) => {
    button.addEventListener('click', () => {
      const source = sourceById(button.dataset.removeSource || '');
      if (!source) {
        return;
      }
      if (window.confirm('Kalender «' + source.name + '» wirklich entfernen?')) {
        state.settings.sources = state.settings.sources.filter((item) => item.id !== source.id);
        delete state.eventsBySource[source.id];
        void persistState();
        renderCurrentView();
        showToast('Kalender entfernt', 'Die Quelle wurde aus der Übersicht entfernt.', 'success');
      }
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-test-source]').forEach((button) => {
    button.addEventListener('click', () => void syncSingle(button.dataset.testSource || '', true));
  });
  document.querySelectorAll<HTMLButtonElement>('[data-open-source]').forEach((button) => {
    button.addEventListener('click', () => {
      const source = sourceById(button.dataset.openSource || '');
      if (source) {
        void window.electronAPI.openExternal(source.url);
      }
    });
  });

  const autoSync = document.querySelector<HTMLInputElement>('#auto-sync');
  autoSync?.addEventListener('change', () => {
    state.settings.autoSync = autoSync.checked;
    void persistState();
    scheduleAutoSync();
  });
  const interval = document.querySelector<HTMLSelectElement>('#sync-interval');
  interval?.addEventListener('change', () => {
    state.settings.syncIntervalMinutes = Number(interval.value) || 5;
    void persistState();
    scheduleAutoSync();
    renderHeader();
  });
  const startAtLogin = document.querySelector<HTMLInputElement>('#start-at-login');
  startAtLogin?.addEventListener('change', () => {
    state.settings.startAtLogin = startAtLogin.checked;
    void window.electronAPI.setStartAtLogin(startAtLogin.checked);
    void persistState();
  });
  const workStart = document.querySelector<HTMLInputElement>('#work-start');
  workStart?.addEventListener('change', () => {
    state.settings.workDayStart = workStart.value || '07:00';
    void persistState();
  });
  const workEnd = document.querySelector<HTMLInputElement>('#work-end');
  workEnd?.addEventListener('change', () => {
    state.settings.workDayEnd = workEnd.value || '17:00';
    void persistState();
  });
  const slotMinutes = document.querySelector<HTMLSelectElement>('#slot-minutes');
  slotMinutes?.addEventListener('change', () => {
    state.settings.slotMinutes = Number(slotMinutes.value) || 15;
    void persistState();
    renderCurrentView();
  });
}

async function copySourceEmail(sourceId: string): Promise<void> {
  const source = sourceById(sourceId);
  const email = source?.email?.trim();
  if (!source || !email) {
    showToast('Keine E-Mail-Adresse', 'Hinterlege die Adresse in «Kalender verwalten».', 'error');
    return;
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(email);
    } else {
      const helper = document.createElement('textarea');
      helper.value = email;
      helper.setAttribute('readonly', '');
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      const copied = document.execCommand('copy');
      helper.remove();
      if (!copied) {
        throw new Error('Die Zwischenablage ist nicht verfügbar.');
      }
    }
    showToast('E-Mail kopiert', email, 'success');
  } catch (error) {
    showToast('Kopieren fehlgeschlagen', error instanceof Error ? error.message : String(error), 'error');
  }
}

function openSourceDialog(source?: CalendarSource): void {
  const dialog = document.querySelector<HTMLDialogElement>('#source-dialog');
  const title = document.querySelector<HTMLElement>('#dialog-title');
  const name = document.querySelector<HTMLInputElement>('#source-name');
  const url = document.querySelector<HTMLInputElement>('#source-url');
  const form = document.querySelector<HTMLFormElement>('#source-form');
  if (!dialog || !title || !name || !url || !form) {
    return;
  }
  form.dataset.editSource = source?.id || '';
  title.textContent = source ? 'Kalender bearbeiten' : 'Kalender hinzufügen';
  name.value = source?.name || '';
  url.value = source?.url || '';
  dialog.showModal();
  name.focus();
}

function onSourceFormSubmit(event: SubmitEvent): void {
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  const name = document.querySelector<HTMLInputElement>('#source-name');
  const url = document.querySelector<HTMLInputElement>('#source-url');
  if (!name || !url || !name.value.trim() || !url.value.trim()) {
    return;
  }
  let parsed: URL;
  try {
    parsed = new URL(url.value.trim());
  } catch {
    showToast('Ungültige URL', 'Bitte gib eine vollständige Kalender-URL ein.', 'error');
    return;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    showToast('Ungültige URL', 'Nur HTTP- und HTTPS-Links werden unterstützt.', 'error');
    return;
  }

  const editId = form.dataset.editSource;
  const existing = editId ? sourceById(editId) : undefined;
  if (existing) {
    existing.name = name.value.trim();
    existing.url = url.value.trim();
    existing.lastError = undefined;
    existing.lastSyncAt = undefined;
    existing.eventCount = 0;
    state.eventsBySource[existing.id] = [];
  } else {
    const id = 'source-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    state.settings.sources.push({
      id,
      name: name.value.trim(),
      url: url.value.trim(),
      active: true,
      color: DEFAULT_COLORS[state.settings.sources.length % DEFAULT_COLORS.length],
      eventCount: 0
    });
  }
  document.querySelector<HTMLDialogElement>('#source-dialog')?.close();
  void persistState();
  renderCurrentView();
  showToast(existing ? 'Kalender aktualisiert' : 'Kalender hinzugefügt', 'Die Quelle ist aktiv und kann jetzt synchronisiert werden.', 'success');
}

async function persistState(): Promise<void> {
  try {
    const persisted = await window.electronAPI.saveState({
      settings: state.settings,
      eventsBySource: state.eventsBySource,
      lastSyncAt: state.lastSyncAt
    });
    state.settings = persisted.settings;
  } catch (error) {
    showToast('Speichern fehlgeschlagen', error instanceof Error ? error.message : String(error), 'error');
  }
}

async function syncSingle(sourceId: string, notify: boolean): Promise<boolean> {
  const source = sourceById(sourceId);
  if (!source) {
    return false;
  }
  try {
    const syncResult = await window.electronAPI.syncSource(source);
    const events = syncResult.events;
    if (syncResult.email) {
      source.email = syncResult.email;
    }
    state.eventsBySource[source.id] = events;
    source.lastSyncAt = new Date().toISOString();
    source.lastError = undefined;
    source.eventCount = events.length;
    state.lastSyncAt = new Date().toISOString();
    await persistState();
    if (notify) {
      showToast(source.name + ' synchronisiert', events.length + ' Termine geladen.', 'success');
    }
    renderCurrentView();
    return true;
  } catch (error) {
    source.lastError = error instanceof Error ? error.message : String(error);
    await persistState();
    if (notify) {
      showToast('Synchronisation fehlgeschlagen', source.name + ': ' + source.lastError, 'error');
    }
    renderCurrentView();
    return false;
  }
}

async function syncAll(notify: boolean): Promise<void> {
  if (state.syncing) {
    return;
  }
  const sources = activeSources();
  if (sources.length === 0) {
    if (notify) {
      showToast('Keine aktiven Kalender', 'Aktiviere zuerst mindestens eine Kalenderquelle.', 'error');
    }
    return;
  }
  state.syncing = true;
  renderHeader();
  const results = await Promise.allSettled(sources.map(async (source) => {
    const syncResult = await window.electronAPI.syncSource(source);
    const events = syncResult.events;
    if (syncResult.email) {
      source.email = syncResult.email;
    }
    state.eventsBySource[source.id] = events;
    source.lastSyncAt = new Date().toISOString();
    source.lastError = undefined;
    source.eventCount = events.length;
    return events.length;
  }));
  const successful = results.filter((result): result is PromiseFulfilledResult<number> => result.status === 'fulfilled').length;
  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      sources[index].lastError = result.reason instanceof Error ? result.reason.message : String(result.reason);
    }
  });
  state.lastSyncAt = new Date().toISOString();
  state.syncing = false;
  await persistState();
  renderCurrentView();
  if (notify) {
    const failed = sources.length - successful;
    showToast(
      failed ? 'Sync mit Hinweisen abgeschlossen' : 'Synchronisation abgeschlossen',
      failed ? successful + ' Kalender aktualisiert, ' + failed + ' mit Fehlern.' : successful + ' Kalender erfolgreich aktualisiert.',
      failed ? 'error' : 'success'
    );
  }
}

function scheduleAutoSync(): void {
  if (autoSyncTimer !== undefined) {
    window.clearInterval(autoSyncTimer);
  }
  if (state.settings.autoSync) {
    autoSyncTimer = window.setInterval(() => void syncAll(false), Math.max(1, state.settings.syncIntervalMinutes) * 60 * 1000);
  }
}

function scheduleClockRefresh(): void {
  if (clockTimer !== undefined) {
    window.clearInterval(clockTimer);
  }
  clockTimer = window.setInterval(() => {
    if (state.view === 'overview' || state.view === 'day') {
      renderCurrentView();
    }
  }, 30 * 1000);
}

function showToast(title: string, text: string, tone: 'success' | 'error' | 'info'): void {
  const container = document.querySelector<HTMLElement>('#toast-container');
  if (!container) {
    return;
  }
  const toast = document.createElement('div');
  toast.className = 'toast ' + tone;
  toast.innerHTML = '<div class="toast-icon">' + icon(tone === 'success' ? 'check' : tone === 'error' ? 'alert' : 'clock', 16) + '</div><div><strong>' + escapeHtml(title) + '</strong><span>' + escapeHtml(text) + '</span></div>';
  container.appendChild(toast);
  window.setTimeout(() => toast.remove(), 5200);
}

async function init(): Promise<void> {
  renderShell();
  try {
    const loaded = await window.electronAPI.loadState();
    state.settings = loaded.settings;
    state.eventsBySource = loaded.eventsBySource || {};
    state.lastSyncAt = loaded.lastSyncAt || null;
  } catch (error) {
    showToast('Start fehlgeschlagen', error instanceof Error ? error.message : String(error), 'error');
  }
  renderCurrentView();
  scheduleAutoSync();
  scheduleClockRefresh();
  window.electronAPI.onSyncRequested(() => void syncAll(true));
  void syncAll(false);
}

void init();


