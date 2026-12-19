"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import Icon from "./Icon";

const routes = [
  { href: "/", label: "Dashboard", icon: "dashboard" },
  { href: "/sales", label: "Sales analytics", icon: "sales" },
  { href: "/products", label: "Products", icon: "products" },
  { href: "/customers", label: "Customers", icon: "customers" },
];

export default function AppShell({ children }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = routes.find(route => route.href === path) || routes[0];
  return <div className="app-shell">
    <aside className={`sidebar ${open ? "is-open" : ""}`}>
      <Link href="/" className="brand" onClick={() => setOpen(false)}>
        <span className="brand-mark"><Icon name="sales" size={25}/></span>
        <span>Retail<span className="brand-iq">IQ</span><small>INTELLIGENCE</small></span>
      </Link>
      <div className="nav-caption">Workspace</div>
      <nav aria-label="Main navigation" className="side-nav">
        {routes.map(route => <Link key={route.href} href={route.href} onClick={() => setOpen(false)} aria-current={path === route.href ? "page" : undefined} className={path === route.href ? "active" : ""}>
          <Icon name={route.icon}/><span>{route.label}</span>
        </Link>)}
      </nav>
      <div className="sidebar-footer"><span className="dataset-icon"><Icon name="map" size={18}/></span><span>Olist workspace<small>Brazil · BRL</small></span></div>
    </aside>
    {open && <button className="nav-backdrop" aria-label="Close navigation" onClick={() => setOpen(false)}/>}
    <div className="main-column">
      <div className="topbar">
        <button className="menu-button" aria-label="Open navigation" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="menu"/></button>
        <span className="breadcrumb">Workspace <span>/</span> <strong>{active.label}</strong></span>
        <span className="workspace-pill"><span className="status-dot"/> Olist dataset</span>
      </div>
      <main className="page-content">{children}</main>
    </div>
  </div>;
}
