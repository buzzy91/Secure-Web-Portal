import { useState } from "react";

const dismissedInThisTab = new Set<string>();

export function useWelcomeNotice(storageScope: string | null | undefined) {
  const storageKey = storageScope ? `crypto_welcome_dismissed:${storageScope}` : null;
  const [showWelcome, setShowWelcome] = useState(() => {
    if (!storageKey) return false;
    try {
      return localStorage.getItem(storageKey) !== "true";
    } catch {
      return !dismissedInThisTab.has(storageKey);
    }
  });

  const dismissWelcome = () => {
    setShowWelcome(false);
    if (!storageKey) return;
    try {
      localStorage.setItem(storageKey, "true");
    } catch {
      dismissedInThisTab.add(storageKey);
      console.warn("Welcome notice dismissal could not be saved; it will remain hidden in this tab.");
    }
  };

  return { showWelcome, dismissWelcome };
}
