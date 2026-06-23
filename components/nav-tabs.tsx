"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const TABS = [
  { href: "/dashboard", key: "D", label: "My Overview" },
  { href: "/keys",      key: "K", label: "Keys" },
  { href: "/logs",      key: "L", label: "Logs" },
  { href: "/console/docs", key: "?", label: "Docs" },
];

const ADMIN_TABS = [
  { href: "/dashboard",       key: "I", label: "My Overview" },
  { href: "/admin/dashboard", key: "D", label: "Admin Overview" },
  { href: "/users",           key: "U", label: "Users" },
  { href: "/channels",        key: "C", label: "Channels" },
  { href: "/models",          key: "O", label: "Models" },
  { href: "/admin/keys",      key: "K", label: "Keys" },
  { href: "/admin/logs",      key: "L", label: "Logs" },
  { href: "/console/docs",    key: "?", label: "Docs" },
];

const MORE_TABS = [
  { href: "/admin/channel-status", key: "H", label: "Health" },
  { href: "/mappings",        key: "M", label: "Mappings" },
  { href: "/pricing",         key: "P", label: "Pricing" },
  { href: "/gift-cards",      key: "G", label: "Gift Cards" },
  { href: "/rankings",        key: "R", label: "Rankings" },
  { href: "/audit",           key: "A", label: "Audit Log" },
  { href: "/settings",        key: "S", label: "Settings" },
];

export function NavTabs({ isAdmin = false }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const moreRef = useRef<HTMLDetailsElement>(null);
  const moreTabs = isAdmin ? MORE_TABS : [];
  const tabs = isAdmin ? ADMIN_TABS : TABS;
  const moreActive = moreTabs.some(t => pathname === t.href);

  useEffect(() => {
    if (moreRef.current) moreRef.current.open = false;
  }, [pathname]);

  return (
    <nav className="nav">
      {tabs.map(t => {
        const active = pathname === t.href || (t.href === "/dashboard" && pathname === "/");
        return (
          <Link key={t.href} href={t.href} className={active ? "active" : ""}>
            <span className="key">{t.key}</span> {t.label}
          </Link>
        );
      })}
      {moreTabs.length > 0 && <details ref={moreRef} className={`nav-more${moreActive ? " active" : ""}`}>
        <summary>
          <span className="key">··</span> More
        </summary>
        <div className="nav-more-menu">
          {moreTabs.map(t => {
            const active = pathname === t.href;
            return (
              <Link key={t.href} href={t.href} className={active ? "active" : ""} onClick={() => { if (moreRef.current) moreRef.current.open = false; }}>
                <span className="key">{t.key}</span> {t.label}
              </Link>
            );
          })}
        </div>
      </details>}
    </nav>
  );
}
