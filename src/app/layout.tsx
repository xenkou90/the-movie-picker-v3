import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Movie Picker",
  description:
    "Can't decide what to watch? Get a random movie you haven't seen yet.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
