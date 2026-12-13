import type { Metadata, Viewport } from "next";
import { Archivo, Hanken_Grotesk } from "next/font/google";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { ClassBelt } from "@/components/class-belt";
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

const SITE_NAME = "Santa’s Knights";

// Every page title ends with the site name: "Sign in · Santa’s Knights". No metadataBase is set:
// on Vercel, Next resolves the share image against the deployment's own address.
export const metadata: Metadata = {
  title: {
    default: `Free martial arts and fitness in NYC · ${SITE_NAME}`,
    template: `%s · ${SITE_NAME}`,
  },
  description:
    "Find, join and organize free martial arts and fitness classes across New York City.",
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

// The phone's address bar takes the colour of the dark header (--cover in globals.css).
export const viewport: Viewport = { themeColor: "#16120f" };

// A link on a dark band: 36px tall for a thumb, with a rule that inks in under it.
const bandLink =
  "inline-block border-y-2 border-transparent py-1.5 transition-colors duration-150 hover:border-b-cover-foreground active:border-b-cover-foreground";

async function SessionButton() {
  return (await currentAccount()) ? (
    <form action={signOut}>
      <Button type="submit" variant="cover" size="lg">
        Sign out
      </Button>
    </form>
  ) : (
    <Link href="/sign-in" className={buttonVariants({ size: "lg" })}>
      Sign in
    </Link>
  );
}

function FooterLinks({ label, children }: { label: string; children: ReactNode }) {
  return (
    <nav aria-label={label}>
      <p className="type-label text-cover-foreground/60">{label}</p>
      <ul className="mt-2 flex flex-col items-start">{children}</ul>
    </nav>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Jumps inside a page (a map pin to its listing, "Map", "ongoing programs") glide. The data
    // attribute lets Next switch that off while it changes route, so a new page starts at the top.
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${archivo.variable} ${hanken.variable} h-full motion-safe:scroll-smooth`}
    >
      <body className="flex min-h-full flex-col">
        <header className="bg-cover text-cover-foreground on-cover">
          <div className="shell flex flex-wrap items-center justify-between gap-x-2 gap-y-1 py-3 sm:gap-x-6 sm:py-4">
            <Link href="/" className="type-wordmark">
              Santa&rsquo;s Knights
            </Link>
            <div className="w-16 sm:hidden">
              <ClassBelt />
            </div>
            {/* On a phone the links take a row of their own, with the session button at its end. */}
            <nav
              aria-label="Site"
              className="flex w-full flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold sm:w-auto sm:gap-x-5"
            >
              <Link href="/" className={bandLink}>
                Events
              </Link>
              <Link href="/tickets" className={bandLink}>
                My events
              </Link>
              <Link href="/organize" className={bandLink}>
                Organize
              </Link>
              {/* The session is only known per request. The placeholder keeps the links in place. */}
              <span className="ml-auto sm:ml-0">
                <Suspense fallback={<span className="block h-10 w-20" />}>
                  <SessionButton />
                </Suspense>
              </span>
            </nav>
          </div>
        </header>
        {children}
        <footer className="bg-cover text-cover-foreground on-cover">
          <div className="shell grid gap-x-8 gap-y-10 py-12 text-sm sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="type-wordmark">Santa&rsquo;s Knights</p>
              <p className="mt-2 type-label text-amber">Free martial arts & fitness · NYC</p>
              <p className="mt-4 max-w-xs text-cover-foreground/75">
                Santa&rsquo;s Knights, Inc. is a registered 501(c)(3) nonprofit in Harlem.
              </p>
              <ul className="mt-2 flex flex-col items-start">
                <li>
                  <a href="https://www.santasknights.org" className={bandLink}>
                    About Santa&rsquo;s Knights
                  </a>
                </li>
                <li>
                  <a href="mailto:contact@santasknights.org" className={bandLink}>
                    contact@santasknights.org
                  </a>
                </li>
              </ul>
            </div>
            <div className="lg:col-span-2">
              <FooterLinks label="Find">
                <li>
                  <Link href="/" className={bandLink}>
                    This week
                  </Link>
                </li>
                <li>
                  <Link href="/#map" className={bandLink}>
                    On the map
                  </Link>
                </li>
                <li>
                  <Link href="/tickets" className={bandLink}>
                    My events
                  </Link>
                </li>
              </FooterLinks>
            </div>
            <div className="lg:col-span-2">
              <FooterLinks label="Organize">
                <li>
                  <Link href="/organize/new" className={bandLink}>
                    List an event
                  </Link>
                </li>
                <li>
                  <Link href="/organize" className={bandLink}>
                    Events you organize
                  </Link>
                </li>
              </FooterLinks>
            </div>
            <div className="lg:col-span-4">
              <p className="type-label text-cover-foreground/60">How listings get here</p>
              <p className="mt-3 max-w-sm text-cover-foreground/75">
                Organizers post their own events here. Others are found on public sources such as
                NYC Parks, and appear only with the source&rsquo;s own words saying they are free.
                Times and places change, so check with the organizer before you go.
              </p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
