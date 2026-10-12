import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import WithdrawalNotifications from "@/components/WithdrawalNotifications";
import {
  WithdrawalProvider,
  useWithdrawals,
  WITHDRAWAL_REVIEW_DURATION_MS,
} from "@/context/WithdrawalContext";

function providerFor(storageScope: string) {
  return ({ children }: { children: ReactNode }) => (
    <WithdrawalProvider storageScope={storageScope}>{children}</WithdrawalProvider>
  );
}

describe("withdrawal notifications", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-08T12:00:00Z"));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("records pending and failed status changes as separate notifications", () => {
    const { result } = renderHook(useWithdrawals, { wrapper: providerFor("notification_user") });

    act(() => {
      result.current.addWithdrawal({
        amount: 250,
        method: "Bank account",
        asset: "usdc",
        accountHolder: "Test User",
      });
    });

    expect(result.current.notifications).toHaveLength(1);
    expect(result.current.notifications[0]).toMatchObject({
      status: "pending",
      amount: 250,
      method: "Bank account",
      read: false,
    });

    act(() => vi.advanceTimersByTime(WITHDRAWAL_REVIEW_DURATION_MS));

    expect(result.current.withdrawals[0].status).toBe("failed");
    expect(result.current.notifications.map(({ status }) => status)).toEqual(["failed", "pending"]);
    expect(JSON.parse(localStorage.getItem("crypto_withdrawal_notifications_v1:notification_user") || "[]"))
      .toHaveLength(2);
  });

  it("keeps notification history and read state separate for each account", () => {
    const firstAccount = renderHook(useWithdrawals, { wrapper: providerFor("first_notification_user") });
    act(() => {
      firstAccount.result.current.addWithdrawal({
        amount: 75,
        method: "Bitcoin (BTC)",
        asset: "btc",
        accountHolder: "First User",
      });
    });
    const notificationId = firstAccount.result.current.notifications[0].id;
    act(() => firstAccount.result.current.markNotificationRead(notificationId));
    firstAccount.unmount();

    const secondAccount = renderHook(useWithdrawals, { wrapper: providerFor("second_notification_user") });
    expect(secondAccount.result.current.notifications).toEqual([]);
    expect(localStorage.getItem("crypto_withdrawal_notifications_v1:first_notification_user")).toContain('"read":true');
  });

  it.each(["icon", "menu"] as const)(
    "lets users filter read notifications and mark unread updates as read from the %s control",
    (variant) => {
    const storageScope = `notification_ui_${variant}_user`;
    const wrapper = providerFor(storageScope);
    localStorage.setItem(`crypto_withdrawals_v4:${storageScope}`, JSON.stringify([{
      id: "ui-withdrawal",
      amount: 125,
      method: "Bank account",
      asset: "usdc",
      accountHolder: "Test User",
      date: new Date().toISOString(),
      expiresAt: new Date(Date.now() + WITHDRAWAL_REVIEW_DURATION_MS).toISOString(),
      status: "pending",
    }]));
    render(<WithdrawalNotifications variant={variant} />, { wrapper });

    fireEvent.click(screen.getByTestId("button-open-notifications"));
    expect(screen.getByText("Withdrawal pending")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mark as read: Withdrawal pending" }));
    fireEvent.click(screen.getByTestId("button-filter-read"));
    expect(screen.getByText("Withdrawal pending")).toBeInTheDocument();
    expect(screen.getByText(/Read$/)).toBeInTheDocument();
    expect(screen.getByTestId("button-open-notifications")).toHaveAttribute("aria-label", "Notifications");
    }
  );
});
