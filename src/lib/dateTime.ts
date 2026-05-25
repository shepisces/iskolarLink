/** Locale used for dates shown in the UI (Philippines). */
const DISPLAY_LOCALE = 'en-PH';

export function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatLocalTime(date: Date): string {
  return date.toLocaleTimeString(DISPLAY_LOCALE, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatLocalDate(date: Date): string {
  return date.toLocaleDateString(DISPLAY_LOCALE, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Human-readable timestamp that updates with `referenceNow` (for live clocks).
 * Today's items show today's calendar date; very recent items use relative text.
 */
export function formatLiveDateTime(
  isoString: string,
  referenceNow: Date = new Date()
): string {
  const raw = isoString?.trim();
  if (!raw) {
    return '';
  }

  const date = new Date(raw);
  if (!Number.isFinite(date.getTime())) {
    return '';
  }

  const diffMs = referenceNow.getTime() - date.getTime();

  if (isSameLocalDay(date, referenceNow)) {
    if (diffMs < 60_000) {
      return 'Just now';
    }
    if (diffMs < 60 * 60_000) {
      const mins = Math.max(1, Math.floor(diffMs / 60_000));
      return `${mins} min ago`;
    }
    return `${formatLocalDate(referenceNow)}, ${formatLocalTime(date)}`;
  }

  const yesterday = new Date(referenceNow);
  yesterday.setDate(yesterday.getDate() - 1);
  if (isSameLocalDay(date, yesterday)) {
    return `Yesterday, ${formatLocalTime(date)}`;
  }

  if (date.getFullYear() === referenceNow.getFullYear()) {
    return `${formatLocalDate(date)}, ${formatLocalTime(date)}`;
  }

  return `${formatLocalDate(date)}, ${formatLocalTime(date)}`;
}
