import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export const FAILURE_REASON =
  "Demonstration message: The reference screen claims AML/account verification and a $1,000 fee are needed to release a withdrawal. No fee is due or should be paid; this app does not process withdrawals.";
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
  addWithdrawal: (w: Omit<WithdrawalTx, "id" | "date" | "expiresAt" | "status">) => void;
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
    const expiries = withdrawals
      .filter((withdrawal) => withdrawal.status === "pending")
      .map((withdrawal) => new Date(withdrawal.expiresAt).getTime())
      .filter(Number.isFinite);
    const nextExpiry = Math.min(...expiries);
    if (!Number.isFinite(nextExpiry)) return;

    const timeout = setTimeout(() => {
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
    }, Math.max(0, nextExpiry - Date.now()));
    return () => clearTimeout(timeout);
  }, [withdrawals]);

  const addWithdrawal = (w: Omit<WithdrawalTx, "id" | "date" | "expiresAt" | "status">) => {
    const now = new Date();
    setWithdrawals((prev) => [
      {
        ...w,
        id: `wd-${Date.now()}`,
        date: now.toISOString(),
        expiresAt: new Date(now.getTime() + WITHDRAWAL_REVIEW_DURATION_MS).toISOString(),
        status: "pending",
      },
      ...prev,
    ]);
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
