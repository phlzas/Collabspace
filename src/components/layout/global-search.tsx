"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";

/** Global search field. Cmd/Ctrl+K focuses it; Enter searches projects. */
export function GlobalSearch() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = value.trim();
    if (query === "") return;
    router.push(`/projects?search=${encodeURIComponent(query)}`);
  }

  function clear(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Escape") return;
    setValue("");
    inputRef.current?.blur();
  }

  return (
    <form className="search-box" role="search" onSubmit={submit}>
      <Search size={16} aria-hidden="true" />
      <input
        ref={inputRef}
        aria-label="Search"
        placeholder="Search anything..."
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={clear}
      />
      <kbd>⌘ K</kbd>
    </form>
  );
}
