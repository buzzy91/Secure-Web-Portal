import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export const FAILURE_REASON =
  "Withdrawal failed. Account verification could not be completed. No funds were transferred.";
export const WITHDRAWAL_REVIEW_DURATION_MS = 5 * 60 * 60 * 1000;

export interface WithdrawalTx {
  id: string;
  amount: number;
  method: string;
  asset: string;
  accountHolder: string;
  date: string;
  expiresAt: string;
  status: "pending" | "failed";
  failureReason?: string;
}

export interface WithdrawalNotification {
  id: string;
  withdrawalId: string;
  status: WithdrawalTx["status"];
  amount: number;
  method: string;
  createdAt: string;
  read: boolean;
}

interface WithdrawalContextType {
  withdrawals: WithdrawalTx[];
  notifications: WithdrawalNotification[];
  addWithdrawal: (w: Omit<WithdrawalTx, "id" | "date" | "expiresAt" | "status">) => WithdrawalTx;
  markFailed: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearAll: () => void;
}

const STORAGE_KEY = "crypto_withdrawals_v4";
const NOTIFICATIONS_STORAGE_KEY = "crypto_withdrawal_notifications_v1";

const PRESEEDED: WithdrawalTx[] = [];

const WithdrawalContext = createContext<WithdrawalContextType | null>(null);

function migrateWithdrawals(value: unknown): WithdrawalTx[] {
  if (!Array.isArray(value)) return PRESEEDED;

  const now = Date.now();
  return value.map((withdrawal) => {
    const submittedAt = new Date(withdrawal.date).getTime();
    const storedExpiry = new Date(withdrawal.expiresAt).getTime();
    const expiresAt = Number.isFinite(submittedAt)
      ? submittedAt + WITHDRAWAL_REVIEW_DURATION_MS
      : Number.isFinite(storedExpiry)
        ? storedExpiry
        : now;
    const expired = expiresAt <= now;

    return {
      ...withdrawal,
      accountHolder: typeof withdrawal.accountHolder === "string"
        ? withdrawal.accountHolder.replace(/\bWilliam(?: Nicholson)?\b/gi, "Francisca")
        : "Francisca",
      expiresAt: new Date(expiresAt).toISOString(),
      status: withdrawal.status === "failed" || expired ? "failed" : "pending",
      failureReason:
        withdrawal.status === "failed" || expired ? FAILURE_REASON : undefined,
    };
  });
}

function readNotifications(value: string | null): WithdrawalNotification[] {
  try {
    const parsed: unknown = JSON.parse(value || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((notification): notification is WithdrawalNotification =>
      notification !== null &&
      typeof notification === "object" &&
      typeof notification.id === "string" &&
      typeof notification.withdrawalId === "string" &&
      (notification.status === "pending" || notification.status === "failed") &&
      typeof notification.amount === "number" &&
      typeof notification.method === "string" &&
      typeof notification.createdAt === "string" &&
      typeof notification.read === "boolean"
    );
  } catch {
    return [];
  }
}

export function WithdrawalProvider({ children, storageScope }: { children: ReactNode; storageScope: string }) {
  const storageKey = `${STORAGE_KEY}:${storageScope}`;
  const notificationsStorageKey = `${NOTIFICATIONS_STORAGE_KEY}:${storageScope}`;
  const [withdrawals, setWithdrawals] = useState<WithdrawalTx[]>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || "null");
      return migrateWithdrawals(stored);
    } catch {
      return PRESEEDED;
    }
  });
  const [notifications, setNotifications] = useState<WithdrawalNotification[]>(() =>
    readNotifications(localStorage.getItem(notificationsStorageKey))
  );

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(withdrawals));
  }, [withdrawals, storageKey]);

  useEffect(() => {
    localStorage.setItem(notificationsStorageKey, JSON.stringify(notifications));
  }, [notifications, notificationsStorageKey]);

  useEffect(() => {
    setNotifications((current) => {
      const knownIds = new Set(current.map((notification) => notification.id));
      const additions = withdrawals.flatMap((withdrawal) => {
        const id = `${withdrawal.id}:${withdrawal.status}`;
        if (knownIds.has(id)) return [];
        knownIds.add(id);
        return [{
          id,
          withdrawalId: withdrawal.id,
          status: withdrawal.status,
          amount: withdrawal.amount,
          method: withdrawal.method,
          createdAt: withdrawal.status === "pending"
            ? withdrawal.date
            : new Date().toISOString(),
          read: false,
        }];
      });
      return additions.length ? [...additions, ...current] : current;
    });
  }, [withdrawals]);

  useEffect(() => {
    const syncFromStorage = (event: StorageEvent) => {
      if (event.key === storageKey) {
        try {
          setWithdrawals(migrateWithdrawals(JSON.parse(event.newValue || "null")));
        } catch {
          setWithdrawals(PRESEEDED);
        }
      } else if (event.key === notificationsStorageKey) {
        setNotifications(readNotifications(event.newValue));
      }
    };
    window.addEventListener("storage", syncFromStorage);
    return () => window.removeEventListener("storage", syncFromStorage);
  }, [storageKey, notificationsStorageKey]);

  useEffect(() => {
    const expirePendingWithdrawals = () => {
      const now = Date.now();
      setWithdrawals((prev) => {
        let changed = false;
        const next = prev.map((withdrawal) => {
          if (withdrawal.status !== "pending" || new Date(withdrawal.expiresAt).getTime() > now) {
            return withdrawal;
          }
          changed = true;
          return { ...withdrawal, status: "failed" as const, failureReason: FAILURE_REASON };
        });
        return changed ? next : prev;
      });
    };

    const expiries = withdrawals
      .filter((withdrawal) => withdrawal.status === "pending")
      .map((withdrawal) => new Date(withdrawal.expiresAt).getTime())
      .filter(Number.isFinite);
    const nextExpiry = Math.min(...expiries);
    if (!Number.isFinite(nextExpiry)) return;

    const timeout = setTimeout(expirePendingWithdrawals, Math.max(0, nextExpiry - Date.now()));
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") expirePendingWithdrawals();
    };
    window.addEventListener("focus", expirePendingWithdrawals);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener("focus", expirePendingWithdrawals);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [withdrawals]);

  const addWithdrawal = (w: Omit<WithdrawalTx, "id" | "date" | "expiresAt" | "status">) => {
    const now = new Date();
    const withdrawal: WithdrawalTx = {
      ...w,
      id: `wd-${Date.now()}`,
      date: now.toISOString(),
      expiresAt: new Date(now.getTime() + WITHDRAWAL_REVIEW_DURATION_MS).toISOString(),
      status: "pending",
    };
    setWithdrawals((prev) => [withdrawal, ...prev]);
    return withdrawal;
  };

  const markFailed = (id: string) => {
    setWithdrawals((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, status: "failed", failureReason: FAILURE_REASON } : w
      )
    );
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((notification) =>
        notification.id === id ? { ...notification, read: true } : notification
      )
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) =>
      prev.map((notification) => notification.read ? notification : { ...notification, read: true })
    );
  };

  const clearAll = () => setWithdrawals(PRESEEDED);

  return (
    <WithdrawalContext.Provider
      value={{
        withdrawals,
        notifications,
        addWithdrawal,
        markFailed,
        markNotificationRead,
        markAllNotificationsRead,
        clearAll,
      }}
    >
      {children}
    </WithdrawalContext.Provider>
  );
}

export function useWithdrawals() {
  const ctx = useContext(WithdrawalContext);
  if (!ctx) throw new Error("useWithdrawals must be used within WithdrawalProvider");
  return ctx;
}
