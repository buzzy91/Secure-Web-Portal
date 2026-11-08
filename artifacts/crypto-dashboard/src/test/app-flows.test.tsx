import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route, Router as WouterRouter } from "wouter";
import App from "@/App";
import CoinDetailPage from "@/pages/CoinDetail";
import { DEMO_DEPOSIT_DURATION_MS } from "@/context/PendingDepositContext";
import { FAILURE_REASON, WITHDRAWAL_REVIEW_DURATION_MS } from "@/context/WithdrawalContext";
import { TransactionProvider } from "@/context/TransactionContext";
import { getCoinDetail } from "@/services/coingecko";

const authState = vi.hoisted(() => ({
  isLoaded: true,
  isSignedIn: false,
  userId: null as string | null,
}));
const clerkSpies = vi.hoisted(() => ({
  signOut: vi.fn().mockResolvedValue(undefined),
  addListener: vi.fn(() => () => {}),
}));

vi.mock("@clerk/react", () => ({
  ClerkProvider: ({ children }: { children: ReactNode }) => children,
  useAuth: () => authState,
  useClerk: () => clerkSpies,
  SignIn: ({ path, forceRedirectUrl }: { path: string; forceRedirectUrl: string }) => (
    <div data-testid="clerk-sign-in" data-path={path} data-redirect={forceRedirectUrl} />
  ),
  SignUp: ({ path, forceRedirectUrl }: { path: string; forceRedirectUrl: string }) => (
    <div data-testid="clerk-sign-up" data-path={path} data-redirect={forceRedirectUrl} />
  ),
}));
vi.mock("@clerk/react/internal", () => ({
  publishableKeyFromHost: () => "unit-test-publishable-key",
}));

vi.mock("@/services/coingecko", () => ({
  getMarkets: vi.fn().mockResolvedValue([
    {
      id: "bitcoin",
      symbol: "btc",
      name: "Bitcoin",
      image: "https://example.com/bitcoin.png",
      current_price: 66500,
      market_cap: 1_300_000_000_000,
      market_cap_rank: 1,
      total_volume: 30_000_000_000,
      price_change_percentage_24h: 2.43,
      price_change_percentage_7d_in_currency: 4.2,
      circulating_supply: 19_000_000,
      sparkline_in_7d: { price: [65000, 66000, 66500] },
    },
  ]),
  getCoinChart: vi.fn().mockResolvedValue({
    prices: [
      [Date.now() - 86_400_000, 65000],
      [Date.now(), 66500],
    ],
  }),
  getCoinDetail: vi.fn(),
  getTrendingCoins: vi.fn().mockResolvedValue([]),
  fmt: (value: number) => `$${value.toLocaleString("en-US")}`,
  fmtPct: (value: number) => `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`,
}));

vi.mock("@/components/WelcomeModal", () => ({
  default: () => null,
}));

vi.mock("@/components/PerformanceChart", () => ({
  default: () => <div data-testid="performance-chart" />,
}));

function renderApp(path = "/") {
  window.history.pushState({}, "", path);
  return render(<App />);
}

describe("authentication and navigation flows", () => {
  beforeEach(() => {
    window.history.pushState({}, "", "/");
    window.localStorage.clear();
    authState.isLoaded = true;
    authState.isSignedIn = false;
    authState.userId = null;
    clerkSpies.signOut.mockClear();
    vi.mocked(getCoinDetail).mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("keeps the welcome page public and links Get started to Clerk sign-up", async () => {
    const user = userEvent.setup();
    renderApp();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Crypto recovery\s*starts with care\./);
    expect(window.location.pathname).toBe("/");
    expect(screen.queryByText("Francisca's Portfolio")).not.toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Get started" }));
    expect(screen.getByTestId("clerk-sign-up")).toHaveAttribute("data-path", "/sign-up");
    expect(screen.getByTestId("clerk-sign-up")).toHaveAttribute("data-redirect", "/portfolio");
  });

  it("takes a restored Clerk session directly to the portfolio", async () => {
    authState.isSignedIn = true;
    authState.userId = "user_test_one";
    renderApp();
    expect(await screen.findByText("Francisca's Portfolio")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/portfolio");
    expect(localStorage.getItem("crypto_transactions_v3:user_test_one")).toBe("[]");
    expect(localStorage.getItem("crypto_transactions_v3")).toBeNull();
  });

  it("redirects unauthenticated visitors from protected routes to the public welcome page", async () => {
    renderApp("/markets");

    await waitFor(() => {
      expect(window.location.pathname).toBe("/");
    });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Crypto recovery\s*starts with care\./);
  });

  it("shows a real not-found page for unknown routes", () => {
    renderApp("/not-a-dashboard-page");
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Return home" })).toHaveAttribute("href", "/");
  });

  it.each(["/sign-in", "/sign-in/sso-callback", "/sign-in/factor-one"])(
    "handles Clerk sign-in and callback route %s",
    (path) => {
      renderApp(path);
      expect(screen.getByTestId("clerk-sign-in")).toHaveAttribute("data-path", "/sign-in");
      expect(screen.getByTestId("clerk-sign-in")).toHaveAttribute("data-redirect", "/portfolio");
    },
  );

  it.each(["/sign-up", "/sign-up/sso-callback", "/sign-up/verify-email-address"])(
    "handles Clerk sign-up and callback route %s",
    (path) => {
      renderApp(path);
      expect(screen.getByTestId("clerk-sign-up")).toBeInTheDocument();
    },
  );

  it("waits for session loading before redirecting a protected page", async () => {
    authState.isLoaded = false;
    const view = renderApp("/portfolio");
    expect(screen.getByRole("status")).toHaveTextContent("Loading your session");
    expect(window.location.pathname).toBe("/portfolio");
    authState.isLoaded = true;
    authState.isSignedIn = true;
    authState.userId = "user_test_one";
    view.rerender(<App />);
    expect(await screen.findByText("Francisca's Portfolio")).toBeInTheDocument();
  });

  it("uses Clerk to sign out and returns signed-out users to the welcome page", async () => {
    authState.isSignedIn = true;
    authState.userId = "user_test_one";
    const user = userEvent.setup();
    const view = renderApp("/portfolio");
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    await user.click(screen.getByRole("button", { name: "Log out" }));
    expect(clerkSpies.signOut).toHaveBeenCalledWith({ redirectUrl: "/" });
    authState.isSignedIn = false;
    authState.userId = null;
    view.rerender(<App />);
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent(/Crypto recovery\s*starts with care\./);
    await waitFor(() => expect(window.location.pathname).toBe("/"));
  });

  it("does not overwrite legacy browser data or share storage between accounts", async () => {
    localStorage.setItem("crypto_transactions_v3", "legacy-records");
    authState.isSignedIn = true;
    authState.userId = "user_test_one";
    const view = renderApp("/portfolio");
    await screen.findByText("Francisca's Portfolio");
    authState.userId = "user_test_two";
    view.rerender(<App />);
    await screen.findByText("Francisca's Portfolio");
    expect(localStorage.getItem("crypto_transactions_v3:user_test_one")).toBe("[]");
    expect(localStorage.getItem("crypto_transactions_v3:user_test_two")).toBe("[]");
    expect(localStorage.getItem("crypto_transactions_v3")).toBe("legacy-records");
  });

  it("renders every primary bottom-nav route without crashing", async () => {
    const user = userEvent.setup();
    authState.isSignedIn = true;
    authState.userId = "user_test_one";
    renderApp();
    await screen.findByText("Francisca's Portfolio");

    const routes = [
      { label: "Portfolio", path: "/portfolio", content: "Francisca's Portfolio" },
      { label: "Markets", path: "/markets", content: "Markets" },
      { label: "Watchlist", path: "/watchlist", content: "Watchlist" },
      { label: "Community", path: "/community", content: "Community" },
      { label: "Crypto AI", path: "/crypto-ai", content: "Crypto AI" },
    ];

    for (const route of routes) {
      await user.click(screen.getByRole("button", { name: new RegExp(`^${route.label}$`) }));
      await waitFor(() => {
        expect(window.location.pathname).toBe(route.path);
      });
      expect(screen.getAllByText(route.content, { exact: true }).length).toBeGreaterThan(0);
    }
  });

  it("opens the sell form from the coin detail sell button and records a sell", async () => {
    localStorage.setItem("crypto_transactions_v3:sell_flow_test", JSON.stringify([{
      id: "buy-seed",
      coinId: "bitcoin",
      coinName: "Bitcoin",
      coinSymbol: "btc",
      coinImage: "https://example.com/bitcoin.png",
      type: "buy",
      amount: 1,
      price: 50000,
      total: 50000,
      date: new Date().toISOString(),
    }]));
    vi.mocked(getCoinDetail).mockResolvedValue({
      id: "bitcoin",
      symbol: "btc",
      name: "Bitcoin",
      image: { large: "https://example.com/bitcoin.png" },
      market_data: {
        current_price: { usd: 66500 },
        market_cap: { usd: 1_300_000_000_000 },
        total_volume: { usd: 30_000_000_000 },
        price_change_percentage_24h: 2.43,
        price_change_percentage_7d: 4.2,
        price_change_percentage_30d: 7.1,
        circulating_supply: 19_000_000,
        total_supply: 21_000_000,
        ath: { usd: 73_000 },
        atl: { usd: 67 },
      },
      description: { en: "Bitcoin" },
    });
    const user = userEvent.setup();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <TransactionProvider storageScope="sell_flow_test">
          <WouterRouter hook={() => ["/coin/bitcoin", () => {}]}>
            <Route path="/coin/:id" component={CoinDetailPage} />
          </WouterRouter>
        </TransactionProvider>
      </QueryClientProvider>,
    );

    await user.click(await screen.findByRole("button", { name: "Sell BTC" }));
    expect(screen.getByRole("button", { name: "Confirm Sell" })).toBeInTheDocument();
    expect(screen.getByText("Balance: 1.000000 BTC")).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText("Enter BTC amount"), "0.25");
    await user.click(screen.getByRole("button", { name: "Confirm Sell" }));
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("crypto_transactions_v3:sell_flow_test") || "[]");
      expect(saved[0].type).toBe("sell");
      expect(saved[0].amount).toBe(0.25);
    });
  });

  it("does not claim that an unconfigured recovery service or payment flow is available", () => {
    authState.isSignedIn = true;
    authState.userId = "user_test_one";
    renderApp("/recovery");
    expect(screen.getByRole("heading", { name: "Recovery assistance is unavailable" })).toBeInTheDocument();
    expect(screen.getByText(/No recovery provider or payment service is connected/)).toBeInTheDocument();
    expect(screen.queryByText("$299.99")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Proceed to Payment/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Return to dashboard" })).toBeInTheDocument();
  });

  it("keeps withdrawal disabled before five hours and shows the pending simulated 20,000 USDC transfer", () => {
    authState.isSignedIn = true;
    authState.userId = "user_test_one";
    localStorage.setItem(
      "crypto_pending_deposit_started_at:user_test_one",
      String(Date.now() - DEMO_DEPOSIT_DURATION_MS + 60_000),
    );
    const view = renderApp("/portfolio");
    expect(screen.getByRole("button", { name: /^Withdraw$/ })).toBeDisabled();
    expect(screen.getByText("Available balance")).toBeInTheDocument();
    expect(screen.queryByText("USDC · Simulated balance; no real funds are held")).not.toBeInTheDocument();
    expect(screen.queryByText(/demo/i)).not.toBeInTheDocument();
    view.unmount();
    renderApp("/transactions");
    expect(screen.getByText("$20,000.00 USDC")).toBeInTheDocument();
    expect(screen.getByText("PENDING")).toBeInTheDocument();
    expect(screen.getByText("4/5")).toBeInTheDocument();
    expect(screen.getByText("Sim only · USDC transfer")).toBeInTheDocument();
    expect(screen.queryByText(/demo/i)).not.toBeInTheDocument();
  });

  it("enables withdrawal on the same update that makes the completed balance available", () => {
    authState.isSignedIn = true;
    authState.userId = "user_test_one";
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-08T12:00:00Z"));
    localStorage.setItem(
      "crypto_pending_deposit_started_at:user_test_one",
      String(Date.now() - DEMO_DEPOSIT_DURATION_MS + 1_000),
    );

    const view = renderApp("/portfolio");
    const withdrawButton = screen.getByRole("button", { name: /^Withdraw$/ });
    expect(withdrawButton).toBeDisabled();

    act(() => vi.advanceTimersByTime(1_000));

    expect(withdrawButton).toBeEnabled();
    const availableBalanceLabel = screen.getByText("Available balance");
    expect(availableBalanceLabel.nextElementSibling).toHaveTextContent("$19,930.00");
    expect(screen.getByText("SIM balance adjustment: −$70.00")).toBeInTheDocument();
  });

  it("makes the 20,000 USDC simulated balance and withdrawal option available on returning after five hours", async () => {
    authState.isSignedIn = true;
    authState.userId = "user_test_one";
    localStorage.setItem(
      "crypto_pending_deposit_started_at:user_test_one",
      String(Date.now() - DEMO_DEPOSIT_DURATION_MS - 1_000),
    );
    const user = userEvent.setup();
    renderApp("/portfolio");
    expect(screen.getByRole("button", { name: /^Withdraw$/ })).toBeEnabled();
    expect(screen.getByText("$19,930.00")).toBeInTheDocument();
    expect(screen.queryByText(/demo/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Withdraw$/ }));
    expect(screen.getByRole("heading", { name: "Withdrawal request" })).toBeInTheDocument();
    expect(screen.queryByText("Sim only", { exact: true })).not.toBeInTheDocument();
    expect(screen.queryByText(/demo/i)).not.toBeInTheDocument();
    expect(screen.getAllByText("No fee")).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: /^Bitcoin \(BTC\)/ }));
    expect(screen.getByText("No fee · 5 hours")).toBeInTheDocument();
    expect(screen.getByText("USD Coin (USDC)")).toBeInTheDocument();
    await user.type(screen.getByRole("spinbutton", { name: "Withdrawal amount" }), "20001");
    await user.type(screen.getByPlaceholderText("Enter destination BTC wallet address"), "demo-wallet-address");
    await user.type(screen.getByPlaceholderText("Full name of wallet owner"), "Test User");
    expect(screen.getByRole("button", { name: "Confirm Withdrawal" })).toBeDisabled();
    expect(screen.getByText("Amount exceeds the available balance.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "MAX" }));
    expect(screen.getByRole("button", { name: "Confirm Withdrawal" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Confirm Withdrawal" }));
    expect(await screen.findByText("PENDING.")).toBeInTheDocument();
    await waitFor(() => {
      const withdrawals = JSON.parse(localStorage.getItem("crypto_withdrawals_v4:user_test_one") || "[]");
      expect(withdrawals[0].status).toBe("pending");
      expect(withdrawals[0].amount).toBe(19_930);
    });
  });

  it("validates bank details and creates a five-hour pending request without saving bank data", async () => {
    authState.isSignedIn = true;
    authState.userId = "bank_withdrawal_test";
    localStorage.setItem(
      "crypto_pending_deposit_started_at:bank_withdrawal_test",
      String(Date.now() - DEMO_DEPOSIT_DURATION_MS - 1_000),
    );
    const user = userEvent.setup();
    const view = renderApp("/portfolio");

    await user.click(screen.getByRole("button", { name: /^Withdraw$/ }));
    await user.click(screen.getByRole("button", { name: /^Bank account/ }));
    expect(screen.getByText(/Bank details are only used to validate this form/)).toBeInTheDocument();
    await user.type(screen.getByRole("spinbutton", { name: "Withdrawal amount" }), "250");
    await user.type(screen.getByRole("textbox", { name: "Bank name" }), "Example Bank");
    await user.type(screen.getByRole("textbox", { name: "Account holder name" }), "Test User");
    await user.selectOptions(screen.getByRole("combobox", { name: "Account type" }), "checking");
    await user.type(screen.getByRole("textbox", { name: "Routing number" }), "021000022");
    await user.type(screen.getByRole("textbox", { name: "Account number" }), "123456789");
    expect(screen.getByRole("button", { name: "Confirm Withdrawal" })).toBeDisabled();

    await user.clear(screen.getByRole("textbox", { name: "Routing number" }));
    await user.type(screen.getByRole("textbox", { name: "Routing number" }), "021000021");
    expect(screen.getByRole("button", { name: "Confirm Withdrawal" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Confirm Withdrawal" }));

    expect(await screen.findByText("PENDING.")).toBeInTheDocument();
    expect(screen.getByText("$19,680.00")).toBeInTheDocument();
    const stored = localStorage.getItem("crypto_withdrawals_v4:bank_withdrawal_test") || "";
    const [withdrawal] = JSON.parse(stored);
    expect(withdrawal.status).toBe("pending");
    expect(withdrawal.amount).toBe(250);
    expect(withdrawal.method).toBe("Bank account");
    expect(new Date(withdrawal.expiresAt).getTime() - new Date(withdrawal.date).getTime()).toBe(WITHDRAWAL_REVIEW_DURATION_MS);
    expect(stored).not.toContain("Example Bank");
    expect(stored).not.toContain("Test User");
    expect(stored).not.toContain("021000021");
    expect(stored).not.toContain("123456789");

    view.unmount();
    renderApp("/portfolio");
    await user.click(screen.getByRole("button", { name: /^Withdraw$/ }));
    await user.click(screen.getByRole("button", { name: /^Bank account/ }));
    await user.type(screen.getByRole("spinbutton", { name: "Withdrawal amount" }), "19751");
    await user.type(screen.getByRole("textbox", { name: "Bank name" }), "Example Bank");
    await user.type(screen.getByRole("textbox", { name: "Account holder name" }), "Test User");
    await user.selectOptions(screen.getByRole("combobox", { name: "Account type" }), "checking");
    await user.type(screen.getByRole("textbox", { name: "Routing number" }), "021000021");
    await user.type(screen.getByRole("textbox", { name: "Account number" }), "123456789");
    expect(screen.getByRole("button", { name: "Confirm Withdrawal" })).toBeDisabled();
  });

  it("shows failed withdrawal details and opens dashboard chat", () => {
    authState.isSignedIn = true;
    authState.userId = "expired_withdrawal_test";
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-08T12:00:00Z"));
    const now = Date.now();
    const submittedAt = now - WITHDRAWAL_REVIEW_DURATION_MS - 1;
    localStorage.setItem(
      "crypto_pending_deposit_started_at:expired_withdrawal_test",
      String(now - DEMO_DEPOSIT_DURATION_MS - 1),
    );
    localStorage.setItem("crypto_withdrawals_v4:expired_withdrawal_test", JSON.stringify([{
      id: "expired-withdrawal",
      amount: 250,
      method: "Bank account",
      asset: "usdc",
      accountHolder: "Bank account",
      date: new Date(submittedAt).toISOString(),
      expiresAt: new Date(submittedAt + WITHDRAWAL_REVIEW_DURATION_MS).toISOString(),
      status: "pending",
    }]));

    renderApp("/portfolio");
    fireEvent.click(screen.getByRole("button", { name: "Transactions" }));

    expect(screen.getByText("$19,930.00")).toBeInTheDocument();
    expect(screen.getByTestId("sample-withdrawal-entry")).toBeInTheDocument();
    expect(screen.getByText("Blockchain charge")).toBeInTheDocument();
    expect(screen.getByText("Recipient: bc1q78neev7zgxefm3yq6vajd4jhzas478ygjp0yzj")).toBeInTheDocument();
    expect(screen.getByText("SIM", { exact: true })).toBeInTheDocument();
    expect(screen.queryByText("Sample entry — no funds were moved.")).not.toBeInTheDocument();
    expect(screen.getByText("$70.00")).toBeInTheDocument();
    expect(screen.getByText("Reason for Failure")).toBeInTheDocument();
    expect(screen.getByText(FAILURE_REASON)).toBeInTheDocument();
    const failedWithdrawalAmount = screen.getByRole("button", {
      name: "View failed withdrawal details for $250.00",
    });
    expect(failedWithdrawalAmount).toBeInTheDocument();
    expect(screen.queryByText("-$250.00")).not.toBeInTheDocument();

    const smartsuppCalls = window.smartsupp?._ ?? [];
    smartsuppCalls.length = 0;
    expect(document.getElementById("smartsupp-chat-loader")).toBeInTheDocument();
    fireEvent.click(failedWithdrawalAmount);
    expect(screen.getByRole("dialog")).toHaveTextContent(FAILURE_REASON);
    expect(screen.getByRole("dialog")).toHaveTextContent("Contact support through the chat in your dashboard for help.");
    expect(screen.getByRole("dialog")).toHaveTextContent("$250.00");

    fireEvent.click(screen.getByRole("button", { name: "Contact support in chat" }));
    const queuedCalls = smartsuppCalls.map((call) => Array.from(call));
    expect(queuedCalls).toContainEqual(["chat:message", "I need help with a failed withdrawal."]);
    expect(queuedCalls).toContainEqual(["chat:open"]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});