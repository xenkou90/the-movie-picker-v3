"use client";

import { useEffect, useId, useRef, useState } from "react";

/** The film's overview: at most 7 lines, with "Read more" when it's longer. */
export function Overview({ text }: { text: string }) {
  const id = useId();
  const paragraphRef = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [isClamped, setIsClamped] = useState(false);

  // Is the text longer than 7 lines? Measured in the browser, because it
  // depends on the screen width. ResizeObserver also runs once at the start.
  useEffect(() => {
    const paragraph = paragraphRef.current;
    if (!paragraph || expanded) return;
    const observer = new ResizeObserver(() => {
      setIsClamped(paragraph.scrollHeight > paragraph.clientHeight + 1);
    });
    observer.observe(paragraph);
    return () => observer.disconnect();
  }, [expanded]);

  return (
    <div className="mt-3">
      <p
        id={id}
        ref={paragraphRef}
        className={
          expanded ? "leading-relaxed" : "line-clamp-7 leading-relaxed"
        }
      >
        {text}
      </p>
      {(isClamped || expanded) && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded((value) => !value)}
          className="mt-1 rounded-sm font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
