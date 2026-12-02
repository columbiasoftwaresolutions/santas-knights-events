import type { Metadata } from "next";
import { Archivo, Hanken_Grotesk } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { currentAccount } from "@/server/auth";
import { signOut } from "@/server/auth-actions";

import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Free martial arts in NYC",
  description:
    "Free martial arts classes, open mats and events across New York City, with the source text that says each one is free.",
};

async function SessionButton() {
  return (await currentAccount()) ? (
    <form action={signOut}>
      <Button type="submit" size="lg">
        Sign out
      </Button>
    </form>
  ) : (
    <Link href="/sign-in" className={buttonVariants({ size: "lg" })}>
      Sign in
    </Link>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${hanken.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <header className="bg-cover text-cover-foreground">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4">
            <Link href="/" className="wordmark text-base sm:text-lg">
              Santa&rsquo;s Knights
            </Link>
            <nav aria-label="Site" className="flex items-center gap-5 text-sm font-semibold">
              <Link href="/" className="hover:text-amber">
                Events
              </Link>
              <Link href="/tickets" className="hover:text-amber">
                My tickets
              </Link>
              <Link href="/organize" className="hover:text-amber">
                Organize
              </Link>
              {/* The session is only known per request. The placeholder keeps the links in place. */}
              <Suspense fallback={<span className="h-9 w-20" />}>
                <SessionButton />
              </Suspense>
            </nav>
          </div>
        </header>
        {children}
        <footer className="bg-cover text-cover-foreground">
          <div className="mx-auto w-full max-w-6xl px-5 py-10 text-sm">
            <p className="wordmark text-base">Santa&rsquo;s Knights</p>
            <p className="mt-1 font-semibold text-amber">Free martial arts in New York City</p>
            <p className="mt-3 max-w-prose text-cover-foreground/75">
              A listing is shown as free only when its source says so in words, and that quote is on
              the card. Check with the organizer before you go.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
