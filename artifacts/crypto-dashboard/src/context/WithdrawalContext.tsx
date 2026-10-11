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

interface WithdrawalContextType {
  withdrawals: WithdrawalTx[];
  addWithdrawal: (w: Omit<WithdrawalTx, "id" | "date" | "expiresAt" | "status">) => WithdrawalTx;
  markFailed: (id: string) => void;
  clearAll: () => void;
}

const STORAGE_KEY = "crypto_withdrawals_v4";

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

export function WithdrawalProvider({ children, storageScope }: { children: ReactNode; storageScope: string }) {
  const storageKey = `${STORAGE_KEY}:${storageScope}`;
  const [withdrawals, setWithdrawals] = useState<WithdrawalTx[]>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || "null");
      return migrateWithdrawals(stored);
    } catch {
      return PRESEEDED;
    }
  });

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(withdrawals));
  }, [withdrawals, storageKey]);

  useEffect(() => {
    const syncFromStorage = (event: StorageEvent) => {
      if (event.key !== storageKey) return;
      try {
        setWithdrawals(migrateWithdrawals(JSON.parse(event.newValue || "null")));
      } catch {
        setWithdrawals(PRESEEDED);
      }
    };
    window.addEventListener("storage", syncFromStorage);
    return () => window.removeEventListener("storage", syncFromStorage);
  }, [storageKey]);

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

  const clearAll = () => setWithdrawals(PRESEEDED);

  return (
    <WithdrawalContext.Provider value={{ withdrawals, addWithdrawal, markFailed, clearAll }}>
      {children}
    </WithdrawalContext.Provider>
  );
}

export function useWithdrawals() {
  const ctx = useContext(WithdrawalContext);
  if (!ctx) throw new Error("useWithdrawals must be used within WithdrawalProvider");
  return ctx;
}
