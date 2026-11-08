import { act, cleanup, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEMO_DEPOSIT_AMOUNT,
  DEMO_DEPOSIT_DURATION_MS,
  PendingDepositProvider,
  SIM_BALANCE_ADJUSTMENT,
  usePendingDeposit,
} from "@/context/PendingDepositContext";
import { useWelcomeNotice } from "@/hooks/useWelcomeNotice";
import {
  FAILURE_REASON,
  WithdrawalProvider,
  useWithdrawals,
  WITHDRAWAL_REVIEW_DURATION_MS,
} from "@/context/WithdrawalContext";

function renderDeposit(scope = "deposit_test_user") {
  return renderHook(usePendingDeposit, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <PendingDepositProvider storageScope={scope}>{children}</PendingDepositProvider>
    ),
  });
}

describe("five-hour simulated USDC transfer", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-08T12:00:00Z"));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("starts with 20,000 USDC pending and no available balance", () => {
    const { result } = renderDeposit();
    expect(result.current).toEqual({
      amount: 20_000,
      asset: "USDC",
      confirmations: 0,
      completed: false,
      availableAmount: 0,
    });
    expect(DEMO_DEPOSIT_AMOUNT).toBe(20_000);
  });

  it("completes at exactly five hours, not before", () => {
    const { result } = renderDeposit();
    act(() => vi.advanceTimersByTime(DEMO_DEPOSIT_DURATION_MS - 1));
    expect(result.current.completed).toBe(false);
    expect(result.current.confirmations).toBe(4);
    expect(result.current.availableAmount).toBe(0);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.completed).toBe(true);
    expect(result.current.confirmations).toBe(5);
    expect(result.current.availableAmount).toBe(19_930);
    expect(SIM_BALANCE_ADJUSTMENT).toBe(70);
  });

  it("preserves its original start and completes on returning after five hours", () => {
    const firstVisit = renderDeposit();
    const key = "crypto_pending_deposit_started_at:deposit_test_user";
    const startedAt = localStorage.getItem(key);
    firstVisit.unmount();
    vi.setSystemTime(Date.now() + DEMO_DEPOSIT_DURATION_MS);
    const returned = renderDeposit();
    expect(localStorage.getItem(key)).toBe(startedAt);
    expect(returned.result.current.completed).toBe(true);
    expect(returned.result.current.availableAmount).toBe(19_930);
  });

  it("refreshes completion when a background tab regains focus", () => {
    const { result } = renderDeposit();
    vi.setSystemTime(Date.now() + DEMO_DEPOSIT_DURATION_MS);
    act(() => window.dispatchEvent(new Event("focus")));
    expect(result.current.completed).toBe(true);
  });

  it("does not reuse another account's transfer start time", () => {
    localStorage.setItem(
      "crypto_pending_deposit_started_at:other_user",
      String(Date.now() - DEMO_DEPOSIT_DURATION_MS),
    );
    const { result } = renderDeposit();
    expect(result.current.completed).toBe(false);
    expect(result.current.availableAmount).toBe(0);
  });
});

describe("welcome notice dismissal", () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it("stays dismissed across dashboard remounts and later logins for the same account", () => {
    const first = renderHook(() => useWelcomeNotice("welcome_test_user"));
    expect(first.result.current.showWelcome).toBe(true);
    act(() => first.result.current.dismissWelcome());
    expect(first.result.current.showWelcome).toBe(false);
    expect(localStorage.getItem("crypto_welcome_dismissed:welcome_test_user")).toBe("true");
    first.unmount();
    const returned = renderHook(() => useWelcomeNotice("welcome_test_user"));
    expect(returned.result.current.showWelcome).toBe(false);
  });

  it("keeps dismissal preferences separate for each account", () => {
    localStorage.setItem("crypto_welcome_dismissed:another_user", "true");
    const { result } = renderHook(() => useWelcomeNotice("welcome_test_user"));
    expect(result.current.showWelcome).toBe(true);
  });
});

describe("saved demo recipient names", () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it("updates the previous sample name in existing withdrawal records", () => {
    const now = Date.now();
    localStorage.setItem("crypto_withdrawals_v4:recipient_test_user", JSON.stringify([{
      id: "saved-demo",
      amount: 100,
      method: "Bitcoin (BTC)",
      asset: "usdc",
      accountHolder: "William Nicholson",
      date: new Date(now).toISOString(),
      expiresAt: new Date(now + 5 * 60 * 60 * 1000).toISOString(),
      status: "pending",
    }]));
    const { result } = renderHook(useWithdrawals, {
      wrapper: ({ children }: { children: ReactNode }) => (
        <WithdrawalProvider storageScope="recipient_test_user">{children}</WithdrawalProvider>
      ),
    });
    expect(result.current.withdrawals[0].accountHolder).toBe("Francisca");
  });
});

describe("simulated withdrawal lifecycle", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-08T12:00:00Z"));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("saves a withdrawal as pending and marks it failed when its review period expires", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <WithdrawalProvider storageScope="withdrawal_test_user">{children}</WithdrawalProvider>
    );
    const { result } = renderHook(useWithdrawals, { wrapper });
    act(() => {
      result.current.addWithdrawal({
        amount: 100,
        method: "Bitcoin (BTC)",
        asset: "usdc",
        accountHolder: "Test User",
      });
    });

    expect(result.current.withdrawals[0].status).toBe("pending");
    act(() => vi.advanceTimersByTime(WITHDRAWAL_REVIEW_DURATION_MS - 1));
    expect(result.current.withdrawals[0].status).toBe("pending");
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.withdrawals[0].status).toBe("failed");
    expect(result.current.withdrawals[0].failureReason).toBe(FAILURE_REASON);
    expect(result.current.withdrawals[0].failureReason).toBe(
      "Withdrawal failed. Account verification could not be completed. No funds were transferred.",
    );
    expect(JSON.parse(localStorage.getItem("crypto_withdrawals_v4:withdrawal_test_user") || "[]")[0].status).toBe("failed");
  });

  it("marks an expired request failed when the user returns to the tab", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <WithdrawalProvider storageScope="returning_user">{children}</WithdrawalProvider>
    );
    const { result } = renderHook(useWithdrawals, { wrapper });
    act(() => {
      result.current.addWithdrawal({
        amount: 100,
        method: "Bank account",
        asset: "usdc",
        accountHolder: "Bank account",
      });
    });

    vi.setSystemTime(Date.now() + WITHDRAWAL_REVIEW_DURATION_MS);
    act(() => window.dispatchEvent(new Event("focus")));

    expect(result.current.withdrawals[0].status).toBe("failed");
    expect(result.current.withdrawals[0].failureReason).toBe(FAILURE_REASON);
  });

  it("syncs withdrawal state from the same account in another tab", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <WithdrawalProvider storageScope="shared_tab_user">{children}</WithdrawalProvider>
    );
    const firstTab = renderHook(useWithdrawals, { wrapper });
    const secondTab = renderHook(useWithdrawals, { wrapper });

    act(() => {
      firstTab.result.current.addWithdrawal({
        amount: 250,
        method: "Bank account",
        asset: "usdc",
        accountHolder: "Bank account",
      });
    });
    const saved = localStorage.getItem("crypto_withdrawals_v4:shared_tab_user");
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", {
        key: "crypto_withdrawals_v4:shared_tab_user",
        newValue: saved,
      }));
    });

    expect(secondTab.result.current.withdrawals).toHaveLength(1);
    expect(secondTab.result.current.withdrawals[0].amount).toBe(250);
  });
});
