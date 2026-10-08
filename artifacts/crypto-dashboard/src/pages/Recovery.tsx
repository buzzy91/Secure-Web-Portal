import { useLocation } from "wouter";
import { ArrowLeft, AlertTriangle } from "lucide-react";

export default function RecoveryPage() {
  const [, navigate] = useLocation();
  return (
    <div className="min-h-screen bg-[#060810] pb-10">
      <div className="flex items-center gap-3 px-4 py-4 bg-[#0d1117] border-b border-[#1e2530] sticky top-0 z-10">
        <button aria-label="Back to portfolio" onClick={() => navigate("/portfolio")} className="w-8 h-8 rounded-full bg-[#1e2530] flex items-center justify-center">
          <ArrowLeft className="w-4 h-4 text-white" />
        </button>
        <div>
          <h1 className="text-white font-bold text-base">Recovery Assistance</h1>
        </div>
      </div>

      <div className="px-4 pt-5 space-y-4 max-w-lg mx-auto">
        <section role="status" className="bg-[#0d1117] border border-amber-800/40 rounded-2xl p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
            <div>
              <h2 className="text-white font-bold text-base">Recovery assistance is unavailable</h2>
              <p className="text-gray-300 text-sm mt-2">
                No recovery provider or payment service is connected to this dashboard. No recovery fee has been verified.
              </p>
              <p className="text-gray-400 text-sm mt-2">
                Do not send cryptocurrency based on instructions shown here.
              </p>
            </div>
          </div>
        </section>
        <button onClick={() => navigate("/portfolio")} className="w-full bg-[#1e2530] text-gray-300 font-semibold py-3 rounded-xl text-sm hover:bg-[#252d3a] transition-colors">
          Return to dashboard
        </button>
      </div>
    </div>
  );
}
