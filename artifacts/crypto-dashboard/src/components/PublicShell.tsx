import type { ReactNode } from "react";
import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";

export default function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="auth-bg min-h-[100dvh] flex flex-col items-center justify-center gap-4 px-4 py-8 overflow-x-hidden">
      <Link href="/" className="w-full max-w-[440px] min-h-11 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to home
      </Link>
      {children}
    </div>
  );
}
