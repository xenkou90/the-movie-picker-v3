"use client";

import { useEffect, useRef, useState } from "react";
import { copyText } from "@/client/clipboard";

type CopyStatus = "idle" | "copied" | "failed";

/** How long "Copied ✓" or "Couldn't copy" stays on the button. */
const FEEDBACK_MS = 2000;

/** Copies `text` (the title with its year) and says briefly how it went. */
export function CopyTitleButton({
  text,
  className,
}: {
  text: string;
  className: string;
}) {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Don't leave the timer running if the card goes away.
  useEffect(() => () => clearTimeout(resetTimer.current), []);

  async function copy() {
    const copied = await copyText(text);
    setStatus(copied ? "copied" : "failed");
    // A second press restarts the 2 seconds.
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setStatus("idle"), FEEDBACK_MS);
  }

  return (
    <>
      <button type="button" onClick={copy} className={className}>
        {status === "copied" ? (
          <>
            Copied&nbsp;<span aria-hidden="true">✓</span>
          </>
        ) : status === "failed" ? (
          "Couldn't copy"
        ) : (
          "Copy title"
        )}
      </button>
      <span aria-live="polite" className="sr-only">
        {status === "copied"
          ? `Copied: ${text}`
          : status === "failed"
            ? "Couldn't copy the title"
            : ""}
      </span>
    </>
  );
}
