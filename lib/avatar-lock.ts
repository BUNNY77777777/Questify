export const AVATAR_LOCK_WINDOW_DAYS = 7;
export const AVATAR_LOCK_WINDOW_MS =
  AVATAR_LOCK_WINDOW_DAYS * 24 * 60 * 60 * 1000;

export interface AvatarLockStatus {
  avatarLocked: boolean;
  daysRemaining: number;
  shouldPersistLock: boolean;
}

export function computeAvatarLockStatus(
  avatarConfirmedAt: string | null | undefined,
  avatarLockedFlag: boolean | null | undefined,
  nowMs: number = Date.now()
): AvatarLockStatus {
  if (avatarLockedFlag) {
    return {
      avatarLocked: true,
      daysRemaining: 0,
      shouldPersistLock: false,
    };
  }

  if (!avatarConfirmedAt) {
    return {
      avatarLocked: false,
      daysRemaining: AVATAR_LOCK_WINDOW_DAYS,
      shouldPersistLock: false,
    };
  }

  const confirmedMs = new Date(avatarConfirmedAt).getTime();
  if (Number.isNaN(confirmedMs)) {
    return {
      avatarLocked: false,
      daysRemaining: AVATAR_LOCK_WINDOW_DAYS,
      shouldPersistLock: false,
    };
  }

  const elapsedMs = Math.max(0, nowMs - confirmedMs);
  if (elapsedMs >= AVATAR_LOCK_WINDOW_MS) {
    return {
      avatarLocked: true,
      daysRemaining: 0,
      shouldPersistLock: true,
    };
  }

  const remainingMs = AVATAR_LOCK_WINDOW_MS - elapsedMs;
  const daysRemaining = Math.ceil(remainingMs / (24 * 60 * 60 * 1000));

  return {
    avatarLocked: false,
    daysRemaining,
    shouldPersistLock: false,
  };
}

