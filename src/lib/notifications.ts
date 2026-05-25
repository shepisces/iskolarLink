import { Notification } from '../types';

export type NotificationSortable = Pick<Notification, 'id' | 'date'> & {
  createdAt?: string;
};

/** Stable timestamp for sorting (ms since epoch). Invalid/missing dates sort oldest. */
export function getNotificationSortTime(
  notification: NotificationSortable
): number {
  const raw = (notification.createdAt ?? notification.date)?.trim();
  if (!raw) {
    return 0;
  }
  const ts = new Date(raw).getTime();
  return Number.isFinite(ts) ? ts : 0;
}

export function sortNotificationsByNewest<T extends NotificationSortable>(
  notifications: T[]
): T[] {
  return [...notifications].sort((a, b) => {
    const byDate = getNotificationSortTime(b) - getNotificationSortTime(a);
    if (byDate !== 0) {
      return byDate;
    }
    return b.id.localeCompare(a.id);
  });
}

export function notificationsForUser<
  T extends Pick<Notification, 'userId'>
>(notifications: T[], userId: string): T[] {
  return notifications.filter((n) => n.userId === userId);
}

/** Normalize API payloads so date/createdAt always match DB created_at. */
export function normalizeNotification<
  T extends { id: string; userId: string; date?: string; createdAt?: string }
>(notification: T): T & { date: string; createdAt: string } {
  const createdAt = (notification.createdAt ?? notification.date ?? '').trim();

  return {
    ...notification,
    createdAt,
    date: createdAt,
  };
}
