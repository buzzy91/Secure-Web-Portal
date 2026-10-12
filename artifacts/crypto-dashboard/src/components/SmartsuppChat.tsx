import { useEffect } from "react";

const SMARTSUPP_WIDGET_KEY = "d6859ca061e1560d91a770f1df7c415266f8d478";
const SMARTSUPP_SCRIPT_ID = "smartsupp-chat-loader";
const WITHDRAWAL_SUPPORT_MESSAGE = "I need help with a failed withdrawal.";

type SmartsuppCommand = ((...args: unknown[]) => void) & { _: IArguments[] };

declare global {
  interface Window {
    _smartsupp?: { key?: string };
    smartsupp?: SmartsuppCommand;
  }
}

export function openWithdrawalSupportChat() {
  if (!window.smartsupp) return false;
  window.smartsupp("chat:message", WITHDRAWAL_SUPPORT_MESSAGE);
  window.smartsupp("chat:open");
  return true;
}

export default function SmartsuppChat() {
  useEffect(() => {
    window._smartsupp = { ...window._smartsupp, key: SMARTSUPP_WIDGET_KEY };

    if (!window.smartsupp) {
      const queuedSmartsupp = function () {
        queuedSmartsupp._.push(arguments);
      } as SmartsuppCommand;
      queuedSmartsupp._ = [];
      window.smartsupp = queuedSmartsupp;
    }

    if (document.getElementById(SMARTSUPP_SCRIPT_ID)) return;

    const script = document.createElement("script");
    script.id = SMARTSUPP_SCRIPT_ID;
    script.type = "text/javascript";
    script.charset = "utf-8";
    script.async = true;
    script.src = "https://www.smartsuppchat.com/loader.js?";
    document.head.appendChild(script);
  }, []);

  return null;
}
