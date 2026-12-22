export type NavItem = {
  label: string;
  href: string;
  /** Another website: opens in a new tab. */
  external?: boolean;
  /** Also shown in the header on wide screens, not only in the phone menu. */
  inHeader: boolean;
};

/** The one list of links, used by the header and by the phone menu. */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: "Home", href: "/", inHeader: false },
  { label: "About", href: "/about", inHeader: true },
  {
    label: "Follow me on Letterboxd!",
    href: "https://letterboxd.com/ne0n/",
    external: true,
    inHeader: true,
  },
];
