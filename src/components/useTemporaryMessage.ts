import { useEffect, useState } from "react";

export function useTemporaryMessage() {
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 2400);
    return () => window.clearTimeout(timer);
  }, [message]);
  return [message, setMessage] as const;
}
