import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-md p-6">
      <h1 className="font-display text-3xl font-extrabold text-accent">
        About
      </h1>
      <p className="mt-2 text-muted">Coming soon.</p>
    </div>
  );
}
