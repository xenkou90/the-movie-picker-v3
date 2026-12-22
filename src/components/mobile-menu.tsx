"use client";

import { useEffect, useRef } from "react";
import { NavItemLink } from "@/components/nav-item-link";
import { NAV_ITEMS } from "@/components/navigation";

export function MobileMenu() {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const openMenu = () => dialogRef.current?.showModal();
  const closeMenu = () => dialogRef.current?.close();

  // If the screen becomes wide (a tablet turned sideways), the menu button
  // disappears, so close the menu too.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 48rem)");
    const onChange = () => {
      if (wide.matches) dialogRef.current?.close();
    };
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, []);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={openMenu}
        aria-label="Open menu"
        aria-haspopup="dialog"
        className="grid size-11 shrink-0 place-items-center rounded-lg text-brand hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-brand"
      >
        <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M4 6h16M4 12h16M4 18h16"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Menu"
        // A click on the dimmed area (outside the box) lands on the dialog itself.
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMenu();
        }}
        className="m-0 h-dvh max-h-none w-full max-w-none items-center justify-center bg-transparent p-4 text-foreground transition-opacity duration-200 backdrop:bg-background/80 open:flex motion-reduce:transition-none starting:opacity-0"
      >
        <div className="relative w-full max-w-sm rounded-2xl border border-line bg-surface px-6 pt-14 pb-8">
          <button
            type="button"
            onClick={closeMenu}
            aria-label="Close menu"
            className="absolute top-2 right-2 grid size-11 place-items-center rounded-lg text-foreground hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </button>

          <nav aria-label="Main">
            <ul className="flex flex-col gap-2">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <NavItemLink
                    item={item}
                    onClick={closeMenu}
                    className="block rounded-lg px-4 py-3 text-center text-xl font-semibold hover:text-accent focus-visible:outline-2 focus-visible:outline-accent aria-[current=page]:text-accent"
                  />
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </dialog>
    </div>
  );
}
