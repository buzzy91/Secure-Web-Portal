import { useState } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, Shield, Lock, CheckCircle, ChevronRight, AlertTriangle } from "lucide-react";

export default function RecoveryPage() {
  const [, navigate] = useLocation();
  const [step, setStep] = useState<"info" | "payment">("info");
  return (
    <div className="min-h-screen bg-[#060810] pb-10">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-4 bg-[#0d1117] border-b border-[#1e2530] sticky top-0 z-10">
        <button onClick={() => navigate("/portfolio")} className="w-8 h-8 rounded-full bg-[#1e2530] flex items-center justify-center">
          <ArrowLeft className="w-4 h-4 text-white" />
        </button>
        <div className="flex-1">
          <h1 className="text-white font-bold text-base">Recovery Assistance</h1>
          <p className="text-gray-500 text-[11px]">Chriscore Cyberhelp Specialists</p>
        </div>
        <div className="flex items-center gap-1 bg-green-900/30 border border-green-700/30 px-2.5 py-1 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse inline-block" />
          <span className="text-green-400 text-[10px] font-bold">SECURE</span>
        </div>
      </div>

      <div className="px-4 pt-5 space-y-4">

        {step === "info" ? (
          <>
            {/* Hero banner */}
            <div className="rounded-3xl overflow-hidden relative" style={{ background: "linear-gradient(135deg, #0f1e40 0%, #0f0a30 100%)" }}>
              <div className="absolute inset-0 opacity-20" style={{ background: "radial-gradient(circle at 30% 50%, #4f7dfa 0%, transparent 60%)" }} />
              <div className="relative p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
                    <Shield className="w-7 h-7 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-white font-bold text-base">Wallet Recovery Service</p>
                    <p className="text-blue-300/70 text-xs">Powered by Chriscore Cyberhelp</p>
                  </div>
                </div>
                <p className="text-gray-300 text-sm leading-relaxed">
                  Our specialists will conduct a full security audit, recover access to your restricted funds, and set up enhanced account protection.
                </p>
              </div>
            </div>

            {/* Service fee card */}
            <div className="bg-[#0d1117] border border-[#1e2530] rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <p className="text-white font-bold text-base">Recovery Assistance Fee</p>
                <p className="text-white text-2xl font-black">$299.99</p>
              </div>

              <div className="space-y-3 mb-5">
                {[
                  { label: "Full Security Audit", desc: "Complete analysis of unusual activity" },
                  { label: "Fund Recovery Process", desc: "Lift restriction on pending $400 transaction" },
                  { label: "Account Protection Setup", desc: "Enhanced 2FA and wallet security" },
                  { label: "Specialist Support", desc: "Dedicated Chriscore agent assigned" },
                ].map((item) => (
                  <div key={item.label} className="flex items-start gap-3">
                    <CheckCircle className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-white text-sm font-semibold">{item.label}</p>
                      <p className="text-gray-500 text-xs">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Important notes */}
              <div className="bg-blue-950/40 border border-blue-800/30 rounded-xl p-3 space-y-2 mb-5">
                <p className="text-blue-300 text-xs font-bold uppercase tracking-wider mb-2">Important Notes</p>
                {[
                  "This is a service fee, not a deposit unlock fee",
                  "Payment is only required if you choose to proceed with recovery",
                  "Full transparency is maintained before and during the process",
                ].map((note) => (
                  <div key={note} className="flex items-start gap-2">
                    <span className="text-blue-400 text-xs mt-0.5 flex-shrink-0">•</span>
                    <p className="text-gray-300 text-xs leading-relaxed">{note}</p>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setStep("payment")}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-2xl text-sm transition-colors flex items-center justify-center gap-2"
              >
                Proceed to Payment <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="bg-[#0d1117] border border-amber-800/40 rounded-2xl p-5">
              <div className="flex items-start gap-3 mb-4">
                <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
                <div>
                  <h2 className="text-white font-bold text-base">Payments unavailable</h2>
                  <p className="text-gray-300 text-sm mt-2">
                    This dashboard cannot accept or verify cryptocurrency payments. Do not send funds to a wallet address from this page.
                  </p>
                </div>
              </div>
              <button onClick={() => setStep("info")} className="w-full bg-[#1e2530] text-gray-300 font-semibold py-3 rounded-xl text-sm hover:bg-[#252d3a] transition-colors">
                ← Back
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
