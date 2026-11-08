import { useState } from "react";
import { useLocation } from "wouter";
import { Eye, EyeOff, Plus, TrendingUp, TrendingDown, Zap, Gift, ArrowUpRight, ArrowDownLeft, ArrowDown, RefreshCw, MessageCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import TopBar from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";
import WelcomeModal from "@/components/WelcomeModal";
import AssetsModal from "@/components/AssetsModal";
import WithdrawModal from "@/components/WithdrawModal";
import PerformanceChart from "@/components/PerformanceChart";
import SmartsuppChat, { openWithdrawalSupportChat } from "@/components/SmartsuppChat";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getMarkets, fmt, fmtPct } from "@/services/coingecko";
import { useTransactions } from "@/context/TransactionContext";
import { FAILURE_REASON, useWithdrawals, type WithdrawalTx } from "@/context/WithdrawalContext";
import { SIM_BALANCE_ADJUSTMENT, usePendingDeposit } from "@/context/PendingDepositContext";
import { useAuth } from "@/context/AuthContext";
import { useWelcomeNotice } from "@/hooks/useWelcomeNotice";
import { toast } from "sonner";
import WithdrawalNotifications from "@/components/WithdrawalNotifications";

const COIN_COLORS: Record<string, string> = {
  bitcoin: "#f7931a",
};

export default function DashboardPage() {
  const { userId } = useAuth();
  const { showWelcome, dismissWelcome } = useWelcomeNotice(userId);
  const [showAssets, setShowAssets] = useState(false);
  const [hideBalance, setHideBalance] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "transaction">("overview");
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [selectedFailedWithdrawal, setSelectedFailedWithdrawal] = useState<WithdrawalTx | null>(null);
  const [, navigate] = useLocation();
  const { transactions, holdings, totalInvested } = useTransactions();
  const { withdrawals, clearAll: clearWithdrawals } = useWithdrawals();
  const pendingDeposit = usePendingDeposit();
  const pendingWithdrawalTotal = withdrawals.reduce(
    (total, withdrawal) => total + (withdrawal.status === "pending" ? withdrawal.amount : 0),
    0,
  );
  const availableBalance = Math.max(0, pendingDeposit.availableAmount - pendingWithdrawalTotal);
  const canWithdraw = pendingDeposit.completed && availableBalance > 0;

  const { data: markets, isLoading: marketsLoading, isError: marketsError } = useQuery({
    queryKey: ["markets-portfolio"],
    queryFn: () => getMarkets(1, 50),
    refetchInterval: 30_000,
  });

  const marketById = new Map((markets ?? []).map((market) => [market.id, market]));
  const valueOfHolding = (holding: typeof holdings[number]) =>
    holding.amount * (marketById.get(holding.coinId)?.current_price ?? holding.avgBuyPrice);
  const totalPortfolio = holdings.reduce((sum, holding) => sum + valueOfHolding(holding), 0);
  const portfolioChange24h = totalPortfolio > 0
    ? holdings.reduce((sum, holding) => {
        const market = marketById.get(holding.coinId);
        return sum + valueOfHolding(holding) * (market?.price_change_percentage_24h ?? 0) / 100;
      }, 0) / totalPortfolio * 100
    : null;
  const tickerCoins = markets?.slice(0, 12) ?? [];

  return (
    <div className="min-h-screen bg-[#060810] pb-20">
      <TopBar />
      <SmartsuppChat />

      {/* Scrolling ticker bar */}
      <div className="bg-[#0d1117] border-b border-[#1e2530] overflow-hidden py-1.5">
        <div className="flex gap-6 animate-marquee whitespace-nowrap px-4" style={{ animation: "marquee 22s linear infinite" }}>
          {tickerCoins.length > 0 ? tickerCoins.concat(tickerCoins).map((c, i) => {
            const up = c.price_change_percentage_24h >= 0;
            return (
              <span key={i} className="text-[11px] font-medium flex items-center gap-1">
                <span className="text-gray-400">{c.symbol?.toUpperCase()}</span>
                <span className="text-white">${c.current_price?.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                <span className={up ? "text-green-400" : "text-red-400"}>{up ? "▲" : "▼"}{Math.abs(c.price_change_percentage_24h).toFixed(2)}%</span>
              </span>
            );
          }) : (
            <span className="text-[11px] text-gray-500">{marketsError ? "Market prices unavailable" : "Loading market prices…"}</span>
          )}
        </div>
      </div>

      <div className="overflow-y-auto">
        {/* Gradient portfolio hero */}
        <div className="mx-4 mt-4 rounded-3xl overflow-hidden relative" style={{ background: "linear-gradient(135deg, #0f2042 0%, #1a1060 50%, #0d1a38 100%)" }}>
          <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ background: "radial-gradient(circle at 70% 30%, #4f7dfa 0%, transparent 60%)" }} />
          <div className="relative p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#6ea4ff" strokeWidth="2" className="w-4 h-4">
                    <rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
                  </svg>
                </div>
                <div>
                   <p className="text-blue-200 text-xs font-medium">Francisca's Portfolio</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <WithdrawalNotifications variant="icon" />
                <button onClick={() => setHideBalance(!hideBalance)} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                  {hideBalance ? <EyeOff className="w-3.5 h-3.5 text-white" /> : <Eye className="w-3.5 h-3.5 text-white" />}
                </button>
              </div>
            </div>

            <p className="text-blue-200/70 text-xs mb-1 uppercase tracking-wider">Available balance</p>
            <p className="text-white text-4xl font-bold tracking-tight mb-0.5">
              ${availableBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </p>
            {pendingDeposit.completed && (
              <p className="text-blue-200/60 text-xs mb-2">
                SIM balance adjustment: −${SIM_BALANCE_ADJUSTMENT.toFixed(2)}
              </p>
            )}
            <div className="flex items-center gap-3 mb-5">
              {portfolioChange24h !== null ? (
                <div className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${portfolioChange24h >= 0 ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300"}`}>
                  {portfolioChange24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {portfolioChange24h >= 0 ? "+" : ""}{portfolioChange24h.toFixed(2)}% today
                </div>
              ) : (
                <span className="text-blue-300/50 text-xs">No holdings yet</span>
              )}
              <span className="text-blue-300/50 text-xs">Live market prices</span>
            </div>

            {/* Allocation bar */}
            <div className="mb-2">
              <div className="flex h-2 rounded-full overflow-hidden gap-0.5">
                {holdings.length > 0 ? holdings.map((holding) => {
                  const pct = totalPortfolio > 0 ? (valueOfHolding(holding) / totalPortfolio) * 100 : 0;
                  return <div key={holding.coinId} className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: COIN_COLORS[holding.coinId] ?? "#4f7dfa" }} />;
                }) : (
                  <div className="h-full rounded-full bg-[#27303d]" style={{ width: "100%" }} />
                )}
              </div>
              <div className="flex justify-between mt-1.5">
                {holdings.map((holding) => (
                  <span key={holding.coinId} className="text-[10px] text-blue-200/50 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ backgroundColor: COIN_COLORS[holding.coinId] ?? "#4f7dfa" }} />
                    {holding.coinSymbol.toUpperCase()}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="border-t border-white/10 px-5 py-4 grid grid-cols-4 gap-2">
            {[
              { icon: <ArrowUpRight className="w-5 h-5" />, label: "Send", color: "text-gray-500", bg: "bg-gray-500/10", action: undefined },
              { icon: <ArrowDownLeft className="w-5 h-5" />, label: "Receive", color: "text-gray-500", bg: "bg-gray-500/10", action: undefined },
               { icon: <ArrowDown className="w-5 h-5" />, label: "Withdraw", color: canWithdraw ? "text-purple-300" : "text-gray-500", bg: canWithdraw ? "bg-purple-500/20" : "bg-gray-500/10", action: canWithdraw ? () => setShowWithdraw(true) : undefined },
              { icon: <RefreshCw className="w-5 h-5" />, label: "Swap", color: "text-gray-500", bg: "bg-gray-500/10", action: undefined },
            ].map(({ icon, label, color, bg, action }) => (
              <button
                key={label}
                onClick={action}
                disabled={!action}
                aria-disabled={!action}
                className={`flex flex-col items-center gap-1.5 ${!action ? "cursor-not-allowed opacity-60" : ""}`}
              >
                <div className={`w-11 h-11 rounded-full ${bg} flex items-center justify-center`}>
                  <span className={color}>{icon}</span>
                </div>
                <span className="text-white/70 text-xs font-medium">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Rewards / promo strip */}
        <div className="mx-4 mt-3 bg-gradient-to-r from-purple-900/50 to-blue-900/40 rounded-2xl border border-purple-700/30 p-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-purple-600/30 flex items-center justify-center flex-shrink-0">
            <Gift className="w-4 h-4 text-purple-300" />
          </div>
          <div className="flex-1">
            <p className="text-white text-xs font-semibold">Earn up to 14.5% p.a.</p>
            <p className="text-purple-300/70 text-[10px]">Stake USDT and earn daily rewards</p>
          </div>
          <button onClick={() => toast.info("Staking is not available yet.")} className="bg-purple-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg whitespace-nowrap">Stake</button>
        </div>

        {/* Quick stats row */}
        <div className="grid grid-cols-3 gap-3 mx-4 mt-3">
            {[
              { label: "Portfolio", value: `$${totalPortfolio.toLocaleString("en-US", { maximumFractionDigits: 0 })}`, sub: "Market value", color: "text-white" },
              { label: "Invested", value: `$${totalInvested.toLocaleString("en-US", { maximumFractionDigits: 0 })}`, sub: "Cost basis", color: "text-white" },
              { label: "Assets", value: String(holdings.length), sub: "Holdings", color: "text-white" },
          ].map((s) => (
            <div key={s.label} className="bg-[#0d1117] rounded-2xl p-3 border border-[#1e2530]">
              <p className="text-gray-500 text-[9px] font-bold tracking-widest uppercase mb-1.5">{s.label}</p>
              <p className={`text-sm font-bold ${s.color}`}>{s.value}</p>
              <p className="text-gray-600 text-[10px]">{s.sub}</p>
            </div>
          ))}
        </div>

        {/* Tab selector */}
        <div className="mx-4 mt-4 bg-[#0d1117] rounded-full flex p-1 border border-[#1e2530]">
          {(["overview", "transaction"] as const).map((t) => (
            <button key={t} onClick={() => setActiveTab(t)}
              className={`flex-1 py-2 rounded-full text-sm font-semibold capitalize transition-all ${activeTab === t ? "bg-white text-black shadow" : "text-gray-400"}`}>
              {t === "transaction" ? "Transactions" : "Overview"}
            </button>
          ))}
        </div>

        {activeTab === "overview" ? (
          <>
            <div className="mx-4 mt-4">
              <PerformanceChart />
            </div>

            {/* My Assets */}
            <div className="mx-4 mt-5 mb-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-white font-bold text-base">My Assets</p>
                  <p className="text-gray-500 text-xs">{holdings.length} {holdings.length === 1 ? "holding" : "holdings"} · Live prices</p>
                </div>
                <button onClick={() => navigate("/markets")} className="flex items-center gap-1 bg-blue-600/20 border border-blue-600/30 text-blue-400 text-xs px-3 py-1.5 rounded-full">
                  <Plus className="w-3 h-3" /> Add Asset
                </button>
              </div>
              <div className="space-y-2.5">
                {holdings.length > 0 ? holdings.map((holding) => {
                  const market = marketById.get(holding.coinId);
                  const value = valueOfHolding(holding);
                  const alloc = totalPortfolio > 0 ? (value / totalPortfolio) * 100 : 0;
                  const up = (market?.price_change_percentage_24h ?? 0) >= 0;
                  return (
                    <button key={holding.coinId} onClick={() => navigate(`/coin/${holding.coinId}`)}
                      className="w-full bg-[#0d1117] rounded-2xl p-4 border border-[#1e2530] flex items-center gap-3 text-left hover:border-blue-600/30 transition-colors">
                      <div className="relative">
                        <img src={market?.image ?? holding.coinImage} alt={holding.coinName} className="w-11 h-11 rounded-full" />
                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-[#0a0b0f]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-semibold">{holding.coinName}</p>
                        <p className="text-gray-500 text-xs">{holding.amount} {holding.coinSymbol.toUpperCase()}</p>
                        <div className="mt-1.5 w-full h-1 bg-[#1e2530] rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${alloc}%`, backgroundColor: COIN_COLORS[holding.coinId] ?? "#4f7dfa" }} />
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-white text-sm font-bold">${value.toFixed(2)}</p>
                        <p className={`text-xs font-medium mt-0.5 ${up ? "text-green-400" : "text-red-400"}`}>
                          {up ? "▲" : "▼"} {Math.abs(market?.price_change_percentage_24h ?? 0).toFixed(2)}%
                        </p>
                        <p className="text-gray-600 text-[10px] mt-0.5">{alloc.toFixed(0)}% of portfolio</p>
                      </div>
                    </button>
                  );
                }) : (
                  <div className="rounded-2xl border border-[#1e2530] bg-[#0d1117] p-5 text-center">
                    <p className="text-gray-300 text-sm font-medium">{marketsLoading ? "Loading your holdings…" : "No holdings yet"}</p>
                    <p className="text-gray-500 text-xs mt-1">{marketsError ? "Live market data is unavailable. Your saved transactions are unchanged." : "Buy an asset from Markets to see it here."}</p>
                    <button onClick={() => navigate("/markets")} className="mt-3 text-blue-400 text-sm font-semibold">Browse markets</button>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="mx-4 mb-4">
              <p className="text-white font-bold text-base mb-3">Quick Actions</p>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => navigate("/markets")} className="bg-blue-600/10 border border-blue-600/20 rounded-2xl p-4 text-left hover:bg-blue-600/20 transition-colors">
                  <Zap className="w-6 h-6 text-blue-400 mb-2" />
                  <p className="text-white text-sm font-semibold">Buy Crypto</p>
                  <p className="text-gray-500 text-xs mt-0.5">100+ coins available</p>
                </button>
                <button onClick={() => navigate("/crypto-ai")} className="bg-purple-600/10 border border-purple-600/20 rounded-2xl p-4 text-left hover:bg-purple-600/20 transition-colors">
                  <span className="text-2xl block mb-2">🤖</span>
                  <p className="text-white text-sm font-semibold">Ask Crypto AI</p>
                  <p className="text-gray-500 text-xs mt-0.5">Market insights, live</p>
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="mx-4 mt-4 mb-4 space-y-2">
            {withdrawals.some((withdrawal) => withdrawal.status === "failed") && (
              <div className="rounded-2xl border border-red-800/50 bg-red-950/30 p-4">
                <p className="text-red-400 text-xs font-bold uppercase tracking-wider mb-1">Withdrawal notification</p>
                <p className="text-gray-200 text-sm">A withdrawal request failed.</p>
              </div>
            )}
            <div className={`rounded-2xl border p-4 ${pendingDeposit.completed ? "bg-green-950/20 border-green-800/40" : "bg-amber-950/20 border-amber-800/40"}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-white text-sm font-semibold">Incoming transfer</p>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${pendingDeposit.completed ? "bg-green-900/50 text-green-400" : "bg-amber-900/50 text-amber-400"}`}>
                      {pendingDeposit.completed ? "COMPLETED" : "PENDING"}
                    </span>
                  </div>
                  <p className="text-gray-500 text-[10px]">Sim only · USDC transfer</p>
                </div>
                 <p className="text-white text-sm font-black">${pendingDeposit.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })} USDC</p>
              </div>
              <div className="mt-3">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-gray-400">Processing steps</span>
                  <span className={pendingDeposit.completed ? "text-green-400 font-bold" : "text-amber-400 font-bold"}>{pendingDeposit.confirmations}/5</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((confirmation) => (
                    <div key={confirmation} className={`h-1.5 rounded-full ${confirmation <= pendingDeposit.confirmations ? "bg-green-400" : "bg-[#27303d]"}`} />
                  ))}
                </div>
                {pendingDeposit.completed && (
                  <p className="text-gray-500 text-[11px] mt-2">Sim only · Withdrawal is available</p>
                )}
              </div>
            </div>

            {/* Withdrawal transactions */}
            {withdrawals.map((w) => {
              const isFailed = w.status === "failed";
              const isPending = w.status === "pending";
              const dateStr = new Date(w.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
              return (
                <div key={w.id} className={`bg-[#0d1117] rounded-2xl border p-4 ${isFailed ? "border-red-800/40" : "border-amber-800/30"}`}>
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${isFailed ? "bg-red-900/30" : "bg-amber-900/30"}`}>
                      <ArrowUpRight className={`w-5 h-5 ${isFailed ? "text-red-400" : "text-amber-400"}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-white text-sm font-semibold">Withdrawal</p>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${isFailed ? "bg-red-900/50 text-red-400" : "bg-amber-900/50 text-amber-400"}`}>
                          {isFailed ? "FAILED" : "PENDING"}
                        </span>
                      </div>
                      <p className="text-gray-500 text-xs">{w.method} · {dateStr} · {w.accountHolder}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      {isFailed ? (
                        <button
                          type="button"
                          aria-label={`View failed withdrawal details for $${w.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
                          onClick={() => setSelectedFailedWithdrawal(w)}
                          className="text-gray-300 text-sm font-bold hover:text-blue-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded"
                        >
                          ${w.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </button>
                      ) : (
                        <p className="text-red-400 text-sm font-bold">
                          -${w.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </p>
                      )}
                    </div>
                  </div>
                  {isFailed && w.failureReason && (
                    <div className="mt-3 bg-red-950/30 border border-red-800/40 rounded-xl p-3">
                      <p className="text-red-400 text-[10px] font-bold uppercase tracking-wider mb-1">Reason for Failure</p>
                      <p className="text-gray-300 text-xs leading-relaxed">{w.failureReason}</p>
                    </div>
                  )}
                  {isPending && (
                    <div className="mt-3 bg-amber-950/20 border border-amber-800/30 rounded-xl p-3">
                      <p className="text-amber-400 text-xs font-medium">⏳ Withdrawal request pending</p>
                    </div>
                  )}
                </div>
              );
            })}

            <div
              data-testid="sample-withdrawal-entry"
              className="rounded-2xl border border-blue-900/40 bg-[#0d1117] p-4"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-blue-900/30">
                  <ArrowUpRight className="h-5 w-5 text-blue-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-white">Withdrawal</p>
                    <span className="rounded bg-blue-900/50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-blue-300">
                      SIM
                    </span>
                    <span className="rounded bg-green-900/40 px-1.5 py-0.5 text-[10px] font-bold uppercase text-green-300">
                      Withdrawn
                    </span>
                  </div>
                  <p className="text-xs text-gray-400">Blockchain charge</p>
                  <p className="break-all text-[11px] text-gray-500">
                    Recipient: bc1q78neev7zgxefm3yq6vajd4jhzas478ygjp0yzj
                  </p>
                </div>
                <p className="flex-shrink-0 text-sm font-bold text-gray-300">$70.00</p>
              </div>
            </div>

            {/* Coin buy/sell transactions */}
            {transactions.slice(0, 20).map((tx) => (
              <div key={tx.id} className="bg-[#0d1117] rounded-xl p-4 border border-[#1e2530] flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${tx.type === "buy" ? "bg-green-900/30" : "bg-red-900/30"}`}>
                  <img src={tx.coinImage} alt={tx.coinName} className="w-6 h-6 rounded-full" />
                </div>
                <div className="flex-1">
                  <p className="text-white text-sm font-semibold">{tx.coinName}</p>
                  <p className="text-gray-500 text-xs capitalize">{tx.type} · {new Date(tx.date).toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${tx.type === "buy" ? "text-green-400" : "text-red-400"}`}>
                    {tx.type === "buy" ? "+" : "-"}{tx.amount} {tx.coinSymbol.toUpperCase()}
                  </p>
                  <p className="text-gray-500 text-xs">${tx.total.toFixed(2)}</p>
                </div>
              </div>
            ))}

            {/* Clear all */}
            {withdrawals.length > 0 && (
              <button
                onClick={clearWithdrawals}
                className="w-full bg-[#0d1117] border border-[#1e2530] rounded-2xl py-4 text-gray-400 text-sm font-semibold hover:bg-[#1e2530] transition-colors mt-2"
              >
                Clear All Transactions
              </button>
            )}
          </div>
        )}
      </div>

      {/* AI chat bubble */}
      <button onClick={() => navigate("/crypto-ai")} className="fixed bottom-24 right-4 z-30 w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-900/40 relative">
        <span className="text-white text-xl">🤖</span>
        <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-green-400 rounded-full border-2 border-[#060810]" />
      </button>

      <BottomNav />
      {showWelcome && <WelcomeModal onViewAssets={() => { dismissWelcome(); setShowAssets(true); }} onClose={dismissWelcome} />}
      {showAssets && <AssetsModal onProceed={() => setShowAssets(false)} onClose={() => setShowAssets(false)} />}
      {showWithdraw && <WithdrawModal onClose={() => setShowWithdraw(false)} />}

      <Dialog
        open={selectedFailedWithdrawal !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedFailedWithdrawal(null);
        }}
      >
        <DialogContent className="border-[#263242] bg-[#0f1923] text-white sm:rounded-2xl">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="text-white">Withdrawal failed</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-gray-300">
              {selectedFailedWithdrawal?.failureReason || FAILURE_REASON} Contact support through the chat in your dashboard for help.
            </DialogDescription>
          </DialogHeader>
          {selectedFailedWithdrawal && (
            <div className="w-full divide-y divide-[#263242] rounded-xl border border-[#263242] bg-[#0b121b]">
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="text-sm text-gray-400">Amount</span>
                <span className="text-sm font-semibold text-white">
                  ${selectedFailedWithdrawal.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="text-sm text-gray-400">Method</span>
                <span className="text-sm font-semibold text-white">{selectedFailedWithdrawal.method}</span>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="text-sm text-gray-400">Status</span>
                <span className="text-sm font-semibold text-red-400">Failed</span>
              </div>
            </div>
          )}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                openWithdrawalSupportChat();
                setSelectedFailedWithdrawal(null);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
            >
              <MessageCircle className="h-4 w-4" />
              Contact support in chat
            </button>
            <button
              type="button"
              onClick={() => setSelectedFailedWithdrawal(null)}
              className="w-full rounded-xl border border-[#263242] px-4 py-3 text-sm font-semibold text-gray-300 transition-colors hover:bg-[#182330]"
            >
              Close
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <style>{`
        @keyframes marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @keyframes slide-up { from { transform: translateY(100%); } to { transform: translateY(0); } }
        .animate-slide-up { animation: slide-up 0.3s ease-out; }
      `}</style>
    </div>
  );
}
