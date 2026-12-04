"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";

interface NavLink {
  href: string;
  label: string;
  ink: string;
  icon: string;
}

const NAV_LINKS: NavLink[] = [
  {
    href: "/",
    label: "Accueil",
    ink: "--ink-soft",
    icon: "M3 12l9-9 9 9M5 10v10h14V10",
  },
  {
    href: "/apprentissage",
    label: "Apprentissage",
    ink: "--foret",
    icon: "M12 3l9 5-9 5-9-5 9-5zm-9 9l9 5 9-5M3 16l9 5 9-5",
  },
  {
    href: "/sommaire",
    label: "Sommaire",
    ink: "--outremer",
    icon: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  },
  {
    href: "/revision",
    label: "Révision",
    ink: "--grenat",
    icon: "M12 6.25c-1.5-1.25-3.5-2.25-6-2.25H4v14h2c2.5 0 4.5 1 6 2.25 1.5-1.25 3.5-2.25 6-2.25h2V4h-2c-2.5 0-4.5 1-6 2.25zM12 6.25v14",
  },
  {
    href: "/examen",
    label: "Examen",
    ink: "--foret",
    icon: "M12 8v5l3 3M12 3a9 9 0 0 1 9 9 9 9 0 1 1-18 0 9 9 0 0 1 9-9z",
  },
  {
    href: "/historique",
    label: "Historique",
    ink: "--brule",
    icon: "M5 7h14M5 12h14M5 17h9",
  },
];

export default function Navbar() {
  const pathname = usePathname();

  const isActive = (href: string) => pathname === href;

  return (
    <>
      <header className="sticky top-0 z-50" style={{ background: "var(--ground)" }}>
        <div className="mx-auto w-full max-w-4xl px-4 sm:px-6">
          <div className="flex justify-between items-center h-14">
            <Link href="/" className="font-title text-xl font-bold tracking-tight" style={{ color: "var(--ink)" }}>
              PermiX
            </Link>
            <div className="hidden items-end gap-1 md:flex">
              {NAV_LINKS.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="tab"
                    style={{
                      background: active ? `var(${link.ink})` : "transparent",
                      color: active ? "#ffffff" : "var(--ink-soft)",
                      boxShadow: active ? "none" : "inset 0 -2px 0 var(--leaf-edge)",
                    }}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <ThemeToggle />
            </div>
            <div className="md:hidden">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>
      <nav
        aria-label="Navigation principale"
        className="fixed bottom-0 inset-x-0 z-50 md:hidden"
        style={{ background: "var(--leaf)", borderTop: "1px solid var(--leaf-edge)" }}
      >
        <div className="flex" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className="flex-1 flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold"
                style={{ color: active ? `var(${link.ink})` : "var(--ink-soft)" }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={link.icon} />
                </svg>
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
