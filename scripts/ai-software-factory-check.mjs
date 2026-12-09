import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configPath = path.join(root, 'ai-software-factory.json');
const config = JSON.parse(readFileSync(configPath, 'utf8'));
const failures = [];

function requireFile(relative) {
  if (!existsSync(path.join(root, relative))) {
    failures.push(`Erforderliche Datei fehlt: ${relative}`);
  }
}

for (const file of config.requiredFiles) {
  requireFile(file);
}

for (const entry of readdirSync(root, { withFileTypes: true })) {
  if (!config.allowedRootEntries.includes(entry.name)) {
    failures.push(`Nicht freigegebener Root-Eintrag: ${entry.name}`);
  }
}

for (const file of config.forbiddenRootFiles) {
  if (existsSync(path.join(root, file))) {
    failures.push(`Verbotene Geheimnisdatei gefunden: ${file}`);
  }
}

const packageJson = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
if (packageJson.name !== 'meetingroom-overview') {
  failures.push(`Unerwarteter package.json-Name: ${packageJson.name}`);
}
if (packageJson.scripts?.['factory:check'] !== 'node scripts/ai-software-factory-check.mjs') {
  failures.push('Der npm-Eintrag für die AI Software Factory fehlt oder ist falsch.');
}

const calendarExamplePath = path.join(root, 'calendars.example.json');
if (existsSync(calendarExamplePath)) {
  try {
    const calendarExample = JSON.parse(readFileSync(calendarExamplePath, 'utf8'));
    if (!Array.isArray(calendarExample) || calendarExample.length !== 0) {
      failures.push('calendars.example.json muss leer bleiben und darf keine realen Kalenderdaten enthalten.');
    }
  } catch {
    failures.push('calendars.example.json ist kein gültiges JSON.');
  }
}

const mainSource = readFileSync(path.join(root, 'src/main/main.ts'), 'utf8');
const rendererSource = readFileSync(path.join(root, 'src/renderer/app.ts'), 'utf8');
const expectedPatterns = [
  ['src/main/main.ts', mainSource, "workDayStart: '07:00'"],
  ['src/main/main.ts', mainSource, "workDayEnd: '17:00'"],
  ['src/main/main.ts', mainSource, 'slotMinutes: 15'],
  ['src/main/main.ts', mainSource, 'syncIntervalMinutes: 5'],
  ['src/renderer/app.ts', rendererSource, "workDayStart: '07:00'"],
  ['src/renderer/app.ts', rendererSource, "workDayEnd: '17:00'"],
  ['src/renderer/app.ts', rendererSource, 'slotMinutes: 15']
];
for (const [file, source, pattern] of expectedPatterns) {
  if (!source.includes(pattern)) {
    failures.push(`Erwartete Projektgrenze fehlt in ${file}: ${pattern}`);
  }
}

if (failures.length > 0) {
  console.error('AI Software Factory Prüfung fehlgeschlagen:');
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
for (const check of config.checks) {
  console.log(`\n[AI Software Factory] npm run ${check}`);
  const command = process.platform === 'win32' ? (process.env.ComSpec || 'cmd.exe') : npmCommand;
  const args = process.platform === 'win32'
    ? ['/d', '/s', '/c', `${npmCommand} run ${check}`]
    : ['run', check];
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit'
  });
  if (result.status !== 0) {
    console.error(`[AI Software Factory] Prüfung fehlgeschlagen: ${check}`);
    process.exit(result.status ?? 1);
  }
}

console.log(`\nAI Software Factory erfolgreich: ${path.basename(root)}`);
