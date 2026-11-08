import { createContext, ReactNode, useContext, useEffect, useState } from "react";

export const DEMO_DEPOSIT_AMOUNT = 20_000;
export const DEMO_DEPOSIT_DURATION_MS = 5 * 60 * 60 * 1000;
export const SIM_BALANCE_ADJUSTMENT = 70;
const TOTAL_CONFIRMATIONS = 5;
const CONFIRMATION_INTERVAL_MS = DEMO_DEPOSIT_DURATION_MS / TOTAL_CONFIRMATIONS;
const STARTED_AT_KEY = "crypto_pending_deposit_started_at";

interface PendingDepositState {
  amount: number;
  asset: "USDC";
  confirmations: number;
  completed: boolean;
  availableAmount: number;
}

const PendingDepositContext = createContext<PendingDepositState | null>(null);

export function PendingDepositProvider({ children, storageScope }: { children: ReactNode; storageScope: string }) {
  const startedAtKey = `${STARTED_AT_KEY}:${storageScope}`;
  const [startedAt] = useState(() => {
    try {
      const stored = Number(localStorage.getItem(startedAtKey));
      if (Number.isFinite(stored) && stored > 0) return stored;
      const now = Date.now();
      localStorage.setItem(startedAtKey, String(now));
      return now;
    } catch {
      return Date.now();
    }
  });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const interval = window.setInterval(refresh, 60_000);
    const completion = window.setTimeout(
      refresh,
      Math.max(0, startedAt + DEMO_DEPOSIT_DURATION_MS - Date.now()),
    );
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(completion);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [startedAt]);

  const confirmations = Math.min(
    TOTAL_CONFIRMATIONS,
    Math.floor(Math.max(0, now - startedAt) / CONFIRMATION_INTERVAL_MS),
  );
  const completed = confirmations >= TOTAL_CONFIRMATIONS;
  const availableAmount = completed
    ? Math.max(0, DEMO_DEPOSIT_AMOUNT - SIM_BALANCE_ADJUSTMENT)
    : 0;
  const state: PendingDepositState = { amount: DEMO_DEPOSIT_AMOUNT, asset: "USDC", confirmations, completed, availableAmount };

  return <PendingDepositContext.Provider value={state}>{children}</PendingDepositContext.Provider>;
}

export function usePendingDeposit() {
  const context = useContext(PendingDepositContext);
  if (!context) throw new Error("usePendingDeposit must be used within PendingDepositProvider");
  return context;
}