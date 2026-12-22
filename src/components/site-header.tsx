import Link from "next/link";
import { MobileMenu } from "@/components/mobile-menu";
import { NavItemLink } from "@/components/nav-item-link";
import { NAV_ITEMS } from "@/components/navigation";

export function SiteHeader() {
  return (
    <header className="bg-accent">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 md:h-18 md:px-6">
        <Link
          href="/"
          aria-label="The Movie Picker, home"
          className="focus:visible:outline-2 block min-w-0 rounded-sm focus-visible:outline-offset-4 focus-visible:outline-brand"
        >
          {/* A plain <img>: SVGs need no image optimisation. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.svg"
            alt=""
            width={3302}
            height={628}
            className="h-auto w-63 max-w-full md:w-74"
          />
        </Link>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-6">
            {NAV_ITEMS.filter((item) => item.inHeader).map((item) => (
              <li key={item.href}>
                <NavItemLink
                  item={item}
                  className="rounded-sm text-lg font-semibold text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand aria-[current=page]:underline"
                />
              </li>
            ))}
          </ul>
        </nav>

        <MobileMenu />
      </div>
    </header>
  );
}
