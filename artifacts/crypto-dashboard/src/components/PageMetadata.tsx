import { useEffect } from "react";
import { useLocation } from "wouter";

export default function PageMetadata() {
  const [location] = useLocation();

  useEffect(() => {
    const route = location.split("/")[1];
    const labels: Record<string, string> = {
      "sign-in": "Sign in",
      "sign-up": "Create account",
      portfolio: "Portfolio",
      markets: "Markets",
      watchlist: "Watchlist",
      community: "Community",
      "crypto-ai": "Crypto AI",
      transactions: "Transactions",
      recovery: "Recovery",
      coin: "Market details",
    };
    const title = route && labels[route]
      ? `${labels[route]} | Recover.com`
      : "Recover.com — Crypto recovery information";
    const description = route === "sign-in" || route === "sign-up"
      ? "Access crypto recovery information while protecting your account and wallet credentials."
      : "Review crypto recovery-assistance information, understand proposed fees, and check wallet-safety precautions.";
    document.title = title;
    for (const [selector, content] of [
      ['meta[name="description"]', description],
      ['meta[property="og:title"]', title],
      ['meta[property="og:description"]', description],
      ['meta[name="twitter:title"]', title],
      ['meta[name="twitter:description"]', description],
    ]) {
      document.querySelector(selector)?.setAttribute("content", content);
    }
  }, [location]);

  return null;
}
