import { DEFAULT_SCHEDULE_LOCATION, isValidIanaTimezone } from '../public/js/timezones.js';

export function normalizeDigits(str) {
  return String(str || '')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function parseTimeToMinutes(raw) {
  const cleaned = normalizeDigits(raw)
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\.+/g, '');
  if (!cleaned) return null;

  const match = cleaned.match(
    /^(\d{1,2})(?::(\d{1,2}))?\s*(ص|صباحا|صباحاً|صباح|م|مساء|مساءً|ليلا|ليلاً|am|pm)?$/i
  );
  if (!match) return null;

  const hour = parseInt(match[1], 10);
  const minute = match[2] !== undefined ? parseInt(match[2], 10) : 0;
  const suffix = (match[3] || '').toLowerCase();

  if (!Number.isFinite(hour) || !Number.isFinite(minute) || minute < 0 || minute > 59) {
    return null;
  }

  if (suffix) {
    if (hour < 1 || hour > 12) return null;
    const isAm =
      suffix === 'ص' ||
      suffix.startsWith('صباح') ||
      suffix === 'am';
    const isPm =
      suffix === 'م' ||
      suffix.startsWith('مساء') ||
      suffix.startsWith('ليل') ||
      suffix === 'pm';

    let hour24 = hour;
    if (isAm) {
      hour24 = hour === 12 ? 0 : hour;
    } else if (isPm) {
      hour24 = hour === 12 ? 12 : hour + 12;
    }
    return hour24 * 60 + minute;
  }

  if (hour < 0 || hour > 23) return null;
  return hour * 60 + minute;
}

export function getTimePartsInTimezone(timezone, date = new Date()) {
  const validTz = isValidIanaTimezone(timezone)
    ? String(timezone).trim()
    : DEFAULT_SCHEDULE_LOCATION.timezone;

  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: validTz,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = formatter.formatToParts(date);
  let hour = 0;
  let minute = 0;
  let second = 0;

  for (const part of parts) {
    if (part.type === 'hour') hour = parseInt(part.value, 10) % 24;
    if (part.type === 'minute') minute = parseInt(part.value, 10) % 60;
    if (part.type === 'second') second = parseInt(part.value, 10) % 60;
  }

  return {
    timezone: validTz,
    hour,
    minute,
    second,
    minutesOfDay: hour * 60 + minute,
  };
}

export function isScheduleOpenAtMinutes(nowMinutes, openMinutes, closeMinutes) {
  if (
    !Number.isFinite(nowMinutes) ||
    !Number.isFinite(openMinutes) ||
    !Number.isFinite(closeMinutes)
  ) {
    return null;
  }
  if (openMinutes === closeMinutes) return true;
  if (openMinutes < closeMinutes) {
    return nowMinutes >= openMinutes && nowMinutes < closeMinutes;
  }
  // Overnight window (e.g. 11:00 ص -> 04:00 ص)
  return nowMinutes >= openMinutes || nowMinutes < closeMinutes;
}

export function evaluateSchedule(settings, date = new Date()) {
  const openMinutes = parseTimeToMinutes(settings?.openTime);
  const closeMinutes = parseTimeToMinutes(settings?.closeTime);
  const tzParts = getTimePartsInTimezone(settings?.scheduleTimezone, date);

  if (openMinutes === null || closeMinutes === null) {
    return {
      valid: false,
      isOpen: Boolean(settings?.isOpen),
      openMinutes,
      closeMinutes,
      nowMinutes: tzParts.minutesOfDay,
      timezone: tzParts.timezone,
    };
  }

  return {
    valid: true,
    isOpen: Boolean(isScheduleOpenAtMinutes(tzParts.minutesOfDay, openMinutes, closeMinutes)),
    openMinutes,
    closeMinutes,
    nowMinutes: tzParts.minutesOfDay,
    timezone: tzParts.timezone,
  };
}
