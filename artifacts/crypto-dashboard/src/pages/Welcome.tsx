import { Link } from "wouter";

const features = [
  ["01", "Portfolio overview", "Balances, allocation and performance across your holdings."],
  ["02", "Market insights", "Prices and movers for the assets you follow."],
  ["03", "Account activity", "A running record of deposits, withdrawals and transactions."],
];

function Mark() {
  return (
    <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-blue-600 flex items-center justify-center shrink-0">
      <svg viewBox="0 0 24 24" fill="white" className="w-4 h-4"><path d="M12 1L3 5.5v6.5c0 5 3.8 9.7 9 10.9 5.2-1.2 9-5.9 9-10.9V5.5L12 1z" /></svg>
    </span>
  );
}

export default function Welcome() {
  return (
    <div className="auth-bg min-h-[100dvh] text-[#f0f6fc] overflow-x-hidden">
      <header className="border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-semibold"><Mark />Recover.com</Link>
          <nav aria-label="Account" className="flex items-center gap-1 sm:gap-4 text-xs sm:text-sm">
            <Link href="/sign-in" className="text-[#a5b1c2] hover:text-white px-2 min-h-11 flex items-center">Sign in</Link>
            <Link href="/sign-up" className="bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg px-2.5 sm:px-3.5 min-h-11 flex items-center">Create account</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-24 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <section>
          <span className="inline-block text-xs text-[#a5b1c2] border border-white/15 rounded-full px-3 py-1 mb-6">Crypto portfolio dashboard</span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08]">
            <span className="block text-white">Your crypto,</span>
            <span className="block bg-gradient-to-r from-blue-500 to-cyan-400 bg-clip-text text-transparent">all in one place.</span>
          </h1>
          <p className="mt-6 text-[#a5b1c2] text-base sm:text-lg max-w-lg">Review your holdings, follow the markets and keep track of account activity from a single, focused dashboard.</p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Link href="/sign-up" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl px-6 py-3.5 text-center">Get started</Link>
            <Link href="/sign-in" className="border border-white/20 hover:bg-white/5 text-[#e6edf3] rounded-xl px-6 py-3.5 text-center">Sign in to your account</Link>
          </div>
          <p className="mt-5 text-xs text-[#8b98a9] max-w-md">This interface does not execute real trades or custody funds. It is for reviewing information only.</p>
        </section>
        <aside className="bg-[#161b22] border border-[#30363d] rounded-2xl p-6 sm:p-8">
          <p className="text-xs uppercase tracking-widest text-cyan-400">Overview</p>
          <h2 className="text-xl font-semibold mt-2 mb-6">Everything you check, in one view</h2>
          <ul className="space-y-5">
            {features.map(([n, t, d]) => (
              <li key={n} className="flex gap-4">
                <span className="text-xs font-mono text-blue-400 border border-blue-500/30 rounded-md h-7 w-8 flex items-center justify-center shrink-0">{n}</span>
                <div><p className="font-medium">{t}</p><p className="text-sm text-[#a5b1c2]">{d}</p></div>
              </li>
            ))}
          </ul>
          <hr className="my-6 border-white/10" />
          <p className="text-xs text-[#8b98a9]">Sign-in is handled by a secure authentication provider. We never ask for your wallet keys or seed phrase.</p>
        </aside>
      </main>
    </div>
  );
}
