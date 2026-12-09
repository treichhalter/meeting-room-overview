import ICAL from 'ical.js';
import type { CalendarEvent, CalendarSource, CalendarSyncResult } from './domain';

const USER_AGENT = 'Sitzungszimmer-Uebersicht/0.1 (+calendar overview)';

function isIcsDocument(text: string): boolean {
  return /^\s*BEGIN:VCALENDAR(?:\r?\n|$)/i.test(text);
}

function fallbackIcsUrl(inputUrl: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(inputUrl);
  } catch {
    return null;
  }

  const publishedMatch = parsed.pathname.match(
    /^\/calendar\/published\/(.+?)\/calendar\.(?:html|ics)$/i
  );
  if (publishedMatch) {
    return `https://outlook.office365.com/owa/calendar/${publishedMatch[1]}/calendar.ics`;
  }

  const owaMatch = parsed.pathname.match(/^\/owa\/calendar\/(.+?)\/calendar\.(?:html|ics)$/i);
  if (owaMatch) {
    return `https://outlook.office365.com/owa/calendar/${owaMatch[1]}/calendar.ics`;
  }

  return null;
}

async function requestCalendar(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      accept: 'text/calendar, text/plain;q=0.9, */*;q=0.8',
      'user-agent': USER_AGENT
    },
    redirect: 'follow'
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`);
  }

  return response.text();
}

async function fetchCalendarDocument(inputUrl: string): Promise<string> {
  let directError: Error | undefined;

  try {
    const direct = await requestCalendar(inputUrl);
    if (isIcsDocument(direct)) {
      return direct;
    }
  } catch (error) {
    directError = error instanceof Error ? error : new Error(String(error));
  }

  const fallbackUrl = fallbackIcsUrl(inputUrl);
  if (fallbackUrl && fallbackUrl !== inputUrl) {
    try {
      const fallback = await requestCalendar(fallbackUrl);
      if (isIcsDocument(fallback)) {
        return fallback;
      }
    } catch (error) {
      directError = error instanceof Error ? error : new Error(String(error));
    }
  }

  if (directError) {
    throw new Error(`Kalender konnte nicht gelesen werden: ${directError.message}`);
  }
  throw new Error('Die URL liefert keinen iCalendar-Feed (BEGIN:VCALENDAR).');
}

function dateFromIcalTime(value: ICAL.Time): Date {
  return value.toJSDate();
}

function safeIso(value: ICAL.Time | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const date = dateFromIcalTime(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  let normalized = value.trim();
  try {
    normalized = decodeURIComponent(normalized);
  } catch {
    // Nicht jede iCalendar-Adresse ist URL-kodiert.
  }
  normalized = normalized.replace(/^mailto:/i, '').trim();
  const match = normalized.match(/[^\s;,<>"']+@[^\s;,<>"']+/i);
  const email = match?.[0]?.replace(/[)>.,]+$/, '');
  return email && email.includes('.') ? email.toLowerCase() : null;
}

function emailFromProperties(component: ICAL.Component, propertyName: string): string | null {
  for (const property of component.getAllProperties(propertyName)) {
    const email = normalizeEmail(property.getFirstValue());
    if (email) {
      return email;
    }
  }
  return null;
}

function extractCalendarEmail(calendar: ICAL.Component): string | undefined {
  const components = [calendar, ...calendar.getAllSubcomponents('vevent')];
  for (const component of components) {
    const organizerEmail = emailFromProperties(component, 'organizer');
    if (organizerEmail) {
      return organizerEmail;
    }
  }
  for (const component of components) {
    const attendeeEmail = emailFromProperties(component, 'attendee');
    if (attendeeEmail) {
      return attendeeEmail;
    }
  }
  for (const component of components) {
    const locationEmail = emailFromProperties(component, 'location');
    if (locationEmail) {
      return locationEmail;
    }
  }
  return undefined;
}

function eventId(sourceId: string, uid: string, start: Date): string {
  return `${sourceId}:${uid || 'event'}:${start.toISOString()}`;
}

function addEvent(
  result: CalendarEvent[],
  sourceId: string,
  component: ICAL.Component,
  startValue: ICAL.Time,
  endValue: ICAL.Time | null,
  uid: string,
  summary: string,
  location: string,
  allDay: boolean
): void {
  const startIso = safeIso(startValue);
  if (!startIso) {
    return;
  }

  const start = new Date(startIso);
  const end = endValue ? dateFromIcalTime(endValue) : new Date(start.getTime() + 60 * 60 * 1000);
  if (Number.isNaN(end.getTime()) || end <= start) {
    end.setTime(start.getTime() + (allDay ? 24 : 1) * 60 * 60 * 1000);
  }

  result.push({
    id: eventId(sourceId, uid, start),
    sourceId,
    title: summary.trim() || 'Reserviert',
    start: start.toISOString(),
    end: end.toISOString(),
    allDay,
    location: location.trim() || undefined
  });
}

function parseEvents(calendar: ICAL.Component, sourceId: string): CalendarEvent[] {
  for (const timezone of calendar.getAllSubcomponents('vtimezone')) {
    const timezoneId = timezone.getFirstPropertyValue('tzid');
    if (typeof timezoneId === 'string') {
      ICAL.TimezoneService.register(new ICAL.Timezone(timezone), timezoneId);
    }
  }

  const result: CalendarEvent[] = [];
  const rangeStart = new Date(Date.now() - 366 * 24 * 60 * 60 * 1000);
  const rangeEnd = new Date(Date.now() + 730 * 24 * 60 * 60 * 1000);

  for (const component of calendar.getAllSubcomponents('vevent')) {
    const status = String(component.getFirstPropertyValue('status') ?? '').toUpperCase();
    if (status === 'CANCELLED') {
      continue;
    }

    const event = new ICAL.Event(component);
    const startValue = event.startDate;
    if (!startValue) {
      continue;
    }

    const uid = String(component.getFirstPropertyValue('uid') ?? '');
    const summary = String(component.getFirstPropertyValue('summary') ?? 'Reserviert');
    const location = String(component.getFirstPropertyValue('location') ?? '');
    const allDay = Boolean(startValue.isDate);

    if (event.isRecurring()) {
      const iterator = event.iterator();
      let occurrence: ICAL.Time | null;
      let guard = 0;
      const durationSeconds = event.duration?.toSeconds() ?? 60 * 60;

      while ((occurrence = iterator.next()) && guard < 2000) {
        const occurrenceStart = dateFromIcalTime(occurrence);
        if (occurrenceStart > rangeEnd) {
          break;
        }
        if (occurrenceStart >= rangeStart) {
          const occurrenceEnd = occurrence.clone();
          occurrenceEnd.addDuration(event.duration ?? ICAL.Duration.fromSeconds(durationSeconds));
          addEvent(result, sourceId, component, occurrence, occurrenceEnd, uid, summary, location, allDay);
        }
        guard += 1;
      }
    } else {
      const start = dateFromIcalTime(startValue);
      const endValue = event.endDate ?? null;
      const end = endValue ? dateFromIcalTime(endValue) : new Date(start.getTime() + 60 * 60 * 1000);
      if (end >= rangeStart && start <= rangeEnd) {
        addEvent(result, sourceId, component, startValue, endValue, uid, summary, location, allDay);
      }
    }
  }

  const unique = new Map<string, CalendarEvent>();
  for (const item of result) {
    unique.set(item.id, item);
  }

  return [...unique.values()].sort((left, right) => left.start.localeCompare(right.start));
}

export async function fetchAndParseCalendar(source: CalendarSource): Promise<CalendarSyncResult> {
  const text = await fetchCalendarDocument(source.url);
  const calendar = new ICAL.Component(ICAL.parse(text));
  return {
    events: parseEvents(calendar, source.id),
    email: extractCalendarEmail(calendar)
  };
}


