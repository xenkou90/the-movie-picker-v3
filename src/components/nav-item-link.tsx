"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/components/navigation";

type NavItemLinkProps = {
  item: NavItem;
  className?: string;
  /** Called when the link is clicked, for example to close the phone menu. */
  onClick?: () => void;
};

export function NavItemLink({ item, className, onClick }: NavItemLinkProps) {
  const pathname = usePathname();

  if (item.external) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noopener"
        className={className}
        onClick={onClick}
      >
        {item.label}
        <span aria-hidden="true">&nbsp;↗</span>
        <span className="sr-only"> (opens in a new tab</span>
      </a>
    );
  }

  return (
    <Link
      href={item.href}
      aria-current={pathname === item.href ? "page" : undefined}
      className={className}
      onClick={onClick}
    >
      {item.label}
    </Link>
  );
}
