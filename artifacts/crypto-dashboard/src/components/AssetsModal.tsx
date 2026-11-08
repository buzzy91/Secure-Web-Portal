import { SIM_BALANCE_ADJUSTMENT, usePendingDeposit } from "@/context/PendingDepositContext";
import { useTransactions } from "@/context/TransactionContext";
import { useWithdrawals } from "@/context/WithdrawalContext";
import { useQuery } from "@tanstack/react-query";
import { getMarkets } from "@/services/coingecko";

interface Props {
  onProceed: () => void;
  onClose: () => void;
}

export default function AssetsModal({ onProceed, onClose }: Props) {
  const { completed, availableAmount } = usePendingDeposit();
  const { withdrawals } = useWithdrawals();
  const { holdings } = useTransactions();
  const pendingWithdrawalTotal = withdrawals.reduce(
    (total, withdrawal) => total + (withdrawal.status === "pending" ? withdrawal.amount : 0),
    0,
  );
  const availableBalance = Math.max(0, availableAmount - pendingWithdrawalTotal);
  const { data: markets = [] } = useQuery({
    queryKey: ["markets-portfolio"],
    queryFn: () => getMarkets(1, 50),
    staleTime: 30_000,
  });
  const assets = [
    ...holdings.map((holding) => {
      const market = markets.find((coin) => coin.id === holding.coinId);
      return {
        id: holding.coinId,
        symbol: holding.coinSymbol.toUpperCase(),
        name: holding.coinName,
        sub: `${holding.amount} ${holding.coinSymbol.toUpperCase()}`,
        value: holding.amount * (market?.current_price ?? holding.avgBuyPrice),
        status: "Tracked",
        color: "#2775ca",
      };
    }),
    {
      id: "usdc",
      symbol: "＄",
      name: "USD Coin",
      sub: "USDC · Sim only",
      value: availableBalance,
      status: completed ? "Available" : "Pending",
      color: "#2775ca",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/70" />
      <div className="relative w-full max-w-sm bg-[#0f1923] rounded-2xl border border-[#1e2530] p-5">
        <button aria-label="Close assets" onClick={onClose} className="absolute top-4 right-4 text-gray-400">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5"><path d="M18 6L6 18M6 6l12 12" /></svg>
        </button>
        <div className="flex items-start gap-3 mb-5">
          <div className="w-10 h-10 rounded-full bg-green-900/60 border border-green-700/40 flex items-center justify-center flex-shrink-0">
            <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
              <circle cx="12" cy="12" r="10" stroke="#22c55e" strokeWidth="1.5" />
              <path d="M8 12l3 3 5-5" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <h2 className="text-white font-bold text-lg">Assets</h2>
             <p className="text-gray-400 text-xs">Sim only · Francisca</p>
          </div>
        </div>
        <div className="space-y-3 mb-4">
          {assets.map((asset) => (
            <div key={asset.id} className="bg-[#0d1117] rounded-xl p-3 flex items-center gap-3 border border-[#1e2530]">
              <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-white text-sm" style={{ backgroundColor: asset.color }}>{asset.symbol}</div>
              <div className="flex-1">
                <p className="text-white text-sm font-medium">{asset.name}</p>
                <p className="text-gray-400 text-xs">{asset.sub}</p>
              </div>
              <div className="text-right">
                <p className="text-white text-sm font-semibold">${asset.value.toLocaleString("en-US", { minimumFractionDigits: 2 })}</p>
                <p className={asset.status === "Pending" ? "text-amber-400 text-xs" : "text-green-400 text-xs"}>{asset.status}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="bg-[#0a1226] rounded-xl p-4 flex items-center justify-between mb-4 border border-blue-900/30">
          <div>
            <p className="text-gray-400 text-xs">Available balance</p>
            {completed && (
              <p className="text-blue-300/70 text-[11px] mt-1">
                SIM adjustment −${SIM_BALANCE_ADJUSTMENT.toFixed(2)}
              </p>
            )}
          </div>
          <p className="text-white font-bold text-lg">${availableBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}</p>
        </div>
        <button onClick={onProceed} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 rounded-xl transition-colors text-sm">
          Proceed to Dashboard
        </button>
      </div>
    </div>
  );
}
