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
      : "Recover.com — Your crypto, all in one place";
    const description = "Review your holdings, follow crypto markets, and track account activity in a focused dashboard.";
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
