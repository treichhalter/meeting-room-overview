import { promises as fs } from 'node:fs';
import path from 'node:path';
import {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  nativeImage,
  shell,
  Tray
} from 'electron';
import { fetchAndParseCalendar } from './calendar';
import type {
  AppSettings,
  CalendarSource,
  PersistedAppState
} from './domain';

const DEFAULT_SETTINGS: Omit<AppSettings, 'sources'> = {
  autoSync: true,
  syncIntervalMinutes: 5,
  workDayStart: '07:00',
  workDayEnd: '17:00',
  slotMinutes: 15,
  startAtLogin: false
};

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let currentState: PersistedAppState | null = null;

function stateFilePath(): string {
  const portableDirectory = process.env.PORTABLE_EXECUTABLE_DIR;
  if (portableDirectory) {
    return path.join(portableDirectory, 'sitzungszimmer-uebersicht.json');
  }
  return path.join(app.getPath('userData'), 'settings.json');
}

async function readJsonFile<T>(filePath: string): Promise<T | null> {
  try {
    const content = await fs.readFile(filePath, 'utf8');
    return JSON.parse(content) as T;
  } catch {
    return null;
  }
}

function sanitizeSource(value: unknown, index: number): CalendarSource | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const source = value as Partial<CalendarSource>;
  const id = typeof source.id === 'string' && source.id.trim() ? source.id.trim() : `room-${index + 1}`;
  const name = typeof source.name === 'string' && source.name.trim() ? source.name.trim() : `Sitzungszimmer ${index + 1}`;
  const url = typeof source.url === 'string' ? source.url.trim() : '';
  if (!url) {
    return null;
  }
  return {
    id,
    name,
    url,
    email: typeof source.email === 'string' && source.email.trim() ? source.email.trim() : undefined,
    active: source.active !== false,
    color: typeof source.color === 'string' && source.color.trim() ? source.color : '#5B6CFF',
    lastSyncAt: typeof source.lastSyncAt === 'string' ? source.lastSyncAt : undefined,
    lastError: typeof source.lastError === 'string' ? source.lastError : undefined,
    eventCount: typeof source.eventCount === 'number' ? source.eventCount : undefined
  };
}

function sanitizeState(value: unknown): PersistedAppState {
  const raw = value && typeof value === 'object' ? (value as Partial<PersistedAppState>) : {};
  const rawSettings = raw.settings && typeof raw.settings === 'object' ? raw.settings as Partial<AppSettings> : {};
  const rawSources = Array.isArray(rawSettings.sources) ? rawSettings.sources : [];
  const sources = rawSources.map(sanitizeSource).filter((source): source is CalendarSource => Boolean(source));
  const rawEvents = raw.eventsBySource && typeof raw.eventsBySource === 'object' ? raw.eventsBySource : {};

  return {
    settings: {
      sources,
      autoSync: rawSettings.autoSync !== false,
      syncIntervalMinutes: typeof rawSettings.syncIntervalMinutes === 'number' && rawSettings.syncIntervalMinutes > 0
        ? rawSettings.syncIntervalMinutes
        : DEFAULT_SETTINGS.syncIntervalMinutes,
      workDayStart: typeof rawSettings.workDayStart === 'string' ? rawSettings.workDayStart : DEFAULT_SETTINGS.workDayStart,
      workDayEnd: typeof rawSettings.workDayEnd === 'string' ? rawSettings.workDayEnd : DEFAULT_SETTINGS.workDayEnd,
      slotMinutes: typeof rawSettings.slotMinutes === 'number' && rawSettings.slotMinutes > 0
        ? rawSettings.slotMinutes
        : DEFAULT_SETTINGS.slotMinutes,
      startAtLogin: rawSettings.startAtLogin === true
    },
    eventsBySource: rawEvents as PersistedAppState['eventsBySource'],
    lastSyncAt: typeof raw.lastSyncAt === 'string' ? raw.lastSyncAt : null
  };
}

async function loadState(): Promise<PersistedAppState> {
  const state = await readJsonFile<PersistedAppState>(stateFilePath());
  currentState = sanitizeState(state);
  return currentState;
}

async function saveState(value: unknown): Promise<PersistedAppState> {
  const state = sanitizeState(value);
  const filePath = stateFilePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.tmp`;
  await fs.writeFile(temporaryPath, JSON.stringify(state, null, 2), 'utf8');
  await fs.rename(temporaryPath, filePath);
  currentState = state;
  updateTrayTooltip(state);
  return state;
}

function traySvgFallback(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <rect x="6" y="8" width="52" height="48" rx="12" fill="#5B6CFF"/>
    <rect x="6" y="8" width="52" height="15" rx="12" fill="#26356F"/>
    <rect x="16" y="3" width="7" height="15" rx="3.5" fill="#F4F7FF"/>
    <rect x="41" y="3" width="7" height="15" rx="3.5" fill="#F4F7FF"/>
    <path d="M18 35h10v10H18zM36 35h10v10H36z" fill="#F4F7FF"/>
  </svg>`;
}

// Windows rendert SVG-Dateien im Infobereich je nach Electron-Version nicht
// zuverlässig. Dieses kleine PNG wird deshalb direkt aus dem Programm geladen.
const TRAY_ICON_PNG_DATA_URL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAWklEQVR4nGNgGAVEgC/f//+HYWqqHXwOUDPN/48NIxuKSw0pakcdMPQcQG086gCcDojO+f+fHnjUAaMOGHoOQC7dYJgcNaMOGHXA0M0Fow4YdcDIccAoGAgAAAo88Flck9e4AAAAAElFTkSuQmCC';

function createTrayIcon() {
  const assetPath = path.join(app.getAppPath(), 'assets', 'tray-icon.svg');
  const pngIcon = nativeImage.createFromDataURL(TRAY_ICON_PNG_DATA_URL);
  const assetIcon = nativeImage.createFromPath(assetPath);
  const icon = !pngIcon.isEmpty()
    ? pngIcon
    : !assetIcon.isEmpty()
      ? assetIcon
      : nativeImage.createFromDataURL(`data:image/svg+xml;base64,${Buffer.from(traySvgFallback()).toString('base64')}`);
  const size = process.platform === 'win32' ? { width: 16, height: 16 } : { width: 24, height: 24 };
  const resized = icon.resize(size);
  if (process.platform === 'darwin') {
    resized.setTemplateImage(true);
  }
  return resized;
}

function createTray(): void {
  const icon = createTrayIcon();
  tray = new Tray(icon);
  tray.setToolTip('Meeting Room Overview');
  tray.on('click', showWindow);
  tray.on('double-click', showWindow);
  updateTrayMenu();
}

function updateTrayTooltip(state: PersistedAppState): void {
  if (!tray) {
    return;
  }
  const active = state.settings.sources.filter((source) => source.active).length;
  tray.setToolTip(`Meeting Room Overview · ${active} aktive Kalender`);
  updateTrayMenu();
}

function updateTrayMenu(): void {
  if (!tray) {
    return;
  }
  const menu = Menu.buildFromTemplate([
    { label: 'Übersicht öffnen', click: showWindow },
    {
      label: 'Jetzt synchronisieren',
      click: () => mainWindow?.webContents.send('tray:sync-requested')
    },
    { type: 'separator' },
    {
      label: 'Beenden',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);
  tray.setContextMenu(menu);
}

function showWindow(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return;
  }
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.show();
  mainWindow.focus();
}

function createWindow(): void {
  const hiddenAtStartup = process.argv.includes('--hidden');
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 940,
    minWidth: 1120,
    minHeight: 720,
    show: false,
    backgroundColor: '#F5F7FB',
    title: 'Meeting Room Overview',
    icon: createTrayIcon(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  const developmentUrl = process.env.ELECTRON_DEV_URL;
  if (developmentUrl) {
    void mainWindow.loadURL(developmentUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    if (!hiddenAtStartup) {
      showWindow();
    }
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function setStartAtLogin(enabled: boolean): boolean {
  app.setLoginItemSettings({
    openAtLogin: enabled,
    args: ['--hidden']
  });
  return app.getLoginItemSettings().openAtLogin;
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => showWindow());

  app.whenReady().then(async () => {
    await loadState();
    ipcMain.handle('app:load-state', () => currentState ?? loadState());
    ipcMain.handle('app:save-state', (_event, value: unknown) => saveState(value));
    ipcMain.handle('app:sync-source', async (_event, source: CalendarSource) => {
      if (!source || typeof source.id !== 'string' || typeof source.url !== 'string') {
        throw new Error('Ungültige Kalenderquelle.');
      }
      return fetchAndParseCalendar(source);
    });
    ipcMain.handle('app:open-external', async (_event, url: string) => {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new Error('Nur HTTP- und HTTPS-Links sind erlaubt.');
      }
      await shell.openExternal(parsed.toString());
    });
    ipcMain.handle('app:set-start-at-login', (_event, enabled: boolean) => setStartAtLogin(enabled === true));

    createWindow();
    createTray();
    if (currentState) {
      updateTrayTooltip(currentState);
    }

    app.on('activate', showWindow);
  });

  app.on('before-quit', () => {
    isQuitting = true;
  });
}


