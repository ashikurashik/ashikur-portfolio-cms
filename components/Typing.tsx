"use client";
import { useEffect, useState } from "react";
export default function Typing({ lines }: { lines: string[] }) {
  const [text, setText] = useState("");
  useEffect(() => {
    let li = 0, ci = 0, del = false, t: ReturnType<typeof setTimeout>;
    const tick = () => {
      const full = lines[li % lines.length];
      if (!del) { ci++; if (ci >= full.length) { del = true; t = setTimeout(tick, 1800); setText(full); return; } }
      else { ci--; if (ci <= 0) { del = false; li++; } }
      setText(full.slice(0, ci));
      t = setTimeout(tick, del ? 30 : 55);
    };
    t = setTimeout(tick, 400);
    return () => clearTimeout(t);
  }, [lines]);
  return <span className="border-r-2 border-accent pr-1">{text}</span>;
}
