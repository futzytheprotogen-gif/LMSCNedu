"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAppConfirm } from "@/components/ConfirmDialogProvider";
import ThemeSwitchButton from "@/components/ThemeSwitchButton";
import BrandMark from "@/components/BrandMark";
import UiIcon, { type UiIconName } from "@/components/UiIcon";
import MasterActingAsControl from "@/components/MasterActingAsControl";
import styles from "./AdminMasterShell.module.css";

const MENU_MASTER: { label: string; href: string; icon: UiIconName }[] = [
  { label: "Ringkasan", href: "/master", icon: "chart" },
  { label: "Administrator", href: "/master/admins", icon: "user-plus" },
];

export default function AdminMasterShell({ children }: { children: ReactNode }) {
  const [menuTerbuka, setMenuTerbuka] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const konfirmasi = useAppConfirm();

  useEffect(() => {
    if (!menuTerbuka) return;

    const overflowSebelumnya = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function tutupDenganEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuTerbuka(false);
    }
    window.addEventListener("keydown", tutupDenganEscape);

    return () => {
      document.body.style.overflow = overflowSebelumnya;
      window.removeEventListener("keydown", tutupDenganEscape);
    };
  }, [menuTerbuka]);

  async function keluar() {
    const disetujui = await konfirmasi({
      title: "Akhiri sesi Master Admin?",
      message: "Kamu perlu login kembali untuk membuka konsol keamanan.",
      confirmLabel: "Keluar",
      cancelLabel: "Batal",
      tone: "danger",
    });
    if (!disetujui) return;
    const response = await fetch("/api/auth?scope=all", { method: "DELETE" });
    if (!response.ok) return;
    router.replace("/login");
  }

  function tautanMenu(href: string) {
    return pathname === href || (href !== "/master" && pathname.startsWith(`${href}/`));
  }

  return (
    <div className={styles.shell} id="master-admin-shell">
      <header className={styles.topbar}>
        <button
          aria-expanded={menuTerbuka}
          aria-label={menuTerbuka ? "Tutup navigasi" : "Buka navigasi"}
          className={styles.menuToggle}
          onClick={() => setMenuTerbuka((terbuka) => !terbuka)}
          type="button"
        >
          {menuTerbuka ? "×" : "☰"}
        </button>
        <Link className={styles.brand} href="/master">
          <BrandMark className={styles.brandMark} />
          <span>CN EDU <small>CONTROL ROOM</small></span>
        </Link>
        <div className={styles.topActions}>
          <span className={styles.secureBadge}><i /> ENCRYPTED SESSION</span>
          <ThemeSwitchButton />
          <Link className={styles.profile} href="/profil/saya">Profil</Link>
        </div>
      </header>

      {menuTerbuka && (
        <button
          aria-label="Tutup navigasi"
          className={styles.scrim}
          onClick={() => setMenuTerbuka(false)}
          type="button"
        />
      )}

      <aside className={`${styles.sidebar} ${menuTerbuka ? styles.sidebarOpen : ""}`}>
        <div className={styles.sideHeading}>
          <span className={styles.signal}><i /><i /><i /></span>
          <div><strong>MASTER CONSOLE</strong><small>CN EDU / SYSTEMS</small></div>
          <button aria-label="Tutup navigasi" className={styles.closeMenu} onClick={() => setMenuTerbuka(false)} type="button">×</button>
        </div>
        <nav aria-label="Navigasi Master Admin" className={styles.navigation}>
          <span className={styles.navLabel}>KONSOL</span>
          {MENU_MASTER.map((item) => (
            <Link
              aria-current={tautanMenu(item.href) ? "page" : undefined}
              className={`${styles.navLink} ${tautanMenu(item.href) ? styles.active : ""}`}
              href={item.href}
              key={item.href}
              onClick={() => setMenuTerbuka(false)}
            >
              <span className={styles.navIcon}><UiIcon name={item.icon} size={16} /></span>{item.label}
            </Link>
          ))}
        </nav>
        <MasterActingAsControl />
        <div className={styles.sideFooter}>
          <div className={styles.accessNote}><span>●</span><div><strong>Root access active</strong><small>Actions are logged</small></div></div>
          <button className={styles.logout} onClick={keluar} type="button">
            <UiIcon name="logout" size={16} />
            <span>Keluar dengan aman</span>
          </button>
        </div>
      </aside>

      <main className={styles.content}>
        <div className={styles.contentInner}>{children}</div>
      </main>
    </div>
  );
}
