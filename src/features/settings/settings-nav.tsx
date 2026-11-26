"use client";

import Link from "next/link";
import { sectionKeys, sections, type SectionKey } from "./sections";

export function SettingsNav({ active }: { readonly active: SectionKey }) {
  return (
    <nav className="settings-nav" aria-label="Settings sections">
      {sectionKeys.map((key) => (
        <Link
          key={key}
          href={`/settings/${key}`}
          className={key === active ? "active" : ""}
          {...(key === active ? { "aria-current": "page" as const } : {})}
        >
          {sections[key].title}
        </Link>
      ))}
    </nav>
  );
}
