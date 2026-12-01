"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronRight, Menu, ShieldCheck, X } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import styles from "./admin-content.module.css";

export type StudioNavItem = {
  key: string;
  label: string;
  icon: ReactNode;
  count?: number | string;
  active: boolean;
  onSelect?: () => void;
  href?: string;
};

type StudioChromeProps = {
  nav: StudioNavItem[];
  title: string;
  workspace: string;
  roleLabel: string;
  canManageTeam?: boolean;
  onSignOut?: () => void;
  children: ReactNode;
};

function Brand() {
  return (
    <div className={styles.brandBlock}>
      <span className={styles.brandMark} aria-hidden="true">
        <Image src="/logo.webp" alt="" width={38} height={38} />
      </span>
      <div className={styles.brandText}><strong>IT CLUB</strong><span>CONTENT STUDIO</span></div>
    </div>
  );
}

function navBody(item: StudioNavItem) {
  return (
    <>
      <span className={styles.navIcon} aria-hidden="true">{item.icon}</span>
      <span className={styles.navLabel}>{item.label}</span>
      {item.count !== undefined && item.count !== "" && <span className={styles.navCount}>{item.count}</span>}
      {item.active && <span className={styles.navActiveMark} aria-hidden="true" />}
    </>
  );
}

export function StudioChrome({ nav, title, workspace, roleLabel, canManageTeam, onSignOut, children }: StudioChromeProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      document.body.style.overflow = "hidden";
      closeRef.current?.focus();
      const onKey = (event: globalThis.KeyboardEvent) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          setOpen(false);
        }
      };
      window.addEventListener("keydown", onKey, true);
      return () => {
        window.removeEventListener("keydown", onKey, true);
        document.body.style.overflow = "";
      };
    }
    document.body.style.overflow = "";
    if (wasOpen.current) {
      wasOpen.current = false;
      menuRef.current?.focus();
    }
  }, [open]);

  return (
    <>
      <button type="button" className={`${styles.navBackdrop} ${open ? styles.isOpen : ""}`} aria-label="Close navigation" tabIndex={-1} onClick={close} />
      <aside id="content-sidebar" className={`${styles.sidebar} ${open ? styles.isOpen : ""}`} aria-label="Content studio navigation">
        <div className={styles.sidebarHead}>
          <Brand />
          <button ref={closeRef} type="button" className={styles.sidebarClose} onClick={close} aria-label="Close navigation"><X size={16} /></button>
        </div>
        <div className={styles.workspaceCard}>
          <span>WORKSPACE</span>
          <strong>{workspace}</strong>
          <small><i aria-hidden="true" /> {roleLabel}</small>
        </div>
        <nav className={styles.navGroup} aria-label="Content workspace">
          <span className={styles.navGroupLabel}>CONTENT</span>
          <div className={styles.navList}>
            {nav.map((item) => item.href
              ? <Link key={item.key} href={item.href} className={`${styles.navLink} ${item.active ? styles.navActive : ""}`} aria-current={item.active ? "page" : undefined} onClick={close}>{navBody(item)}</Link>
              : <button key={item.key} type="button" className={`${styles.navLink} ${item.active ? styles.navActive : ""}`} aria-current={item.active ? "page" : undefined} onClick={() => { item.onSelect?.(); close(); }}>{navBody(item)}</button>)}
          </div>
        </nav>
        <div className={styles.sidebarBottom}>
          {canManageTeam && (
            <Link href="/admin/team" className={styles.navLink} onClick={close}>
              <span className={styles.navIcon} aria-hidden="true"><ShieldCheck size={15} /></span>
              <span className={styles.navLabel}>Accounts</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          )}
          <a href="/" target="_blank" rel="noreferrer" className={styles.navLink}>
            <span className={styles.navIcon} aria-hidden="true"><ArrowUpRight size={15} /></span>
            <span className={styles.navLabel}>View public site</span>
          </a>
          <div className={styles.securityBadge}>
            <span aria-hidden="true"><ShieldCheck size={14} /></span>
            <div><strong>{roleLabel}</strong><small>Access verified</small></div>
          </div>
          {onSignOut && <button type="button" className={styles.signOutButton} onClick={onSignOut}><span>Sign out</span><ArrowUpRight size={13} aria-hidden="true" /></button>}
        </div>
      </aside>

      <main className={styles.mainArea}>
        <div className={styles.mobileBar}>
          <Brand />
          <button ref={menuRef} type="button" className={styles.mobileMenu} aria-label="Open navigation" aria-expanded={open} aria-controls="content-sidebar" onClick={() => setOpen(true)}><Menu size={18} /></button>
        </div>
        <header className={styles.topbar}>
          <div className={styles.breadcrumb}><span>Content studio</span><ChevronRight size={12} aria-hidden="true" /><strong>{title}</strong></div>
          <div className={styles.topbarRight}>
            <span className={styles.secureSession}><span aria-hidden="true" /> {roleLabel}</span>
            {onSignOut && <button type="button" onClick={onSignOut} className={styles.signOutLink} aria-label="Sign out">Sign out <ArrowUpRight size={13} aria-hidden="true" /></button>}
          </div>
        </header>
        <div className={styles.mainScroll}>{children}</div>
      </main>
    </>
  );
}
