"use client";
import { useState } from "react";
import { chapters } from "@/lib/data";
export function ChapterFilter() {
  const [active, setActive] = useState<string>(chapters[0]);
  return (
    <div className="chapter-filter">
      {chapters.map((c, i) => (
        <button
          key={c}
          className={active === c ? "active" : ""}
          onClick={() => setActive(c)}
        >
          {i === 0 ? "✳" : i === 1 ? "◉" : "◉"} {c}
        </button>
      ))}
    </div>
  );
}
