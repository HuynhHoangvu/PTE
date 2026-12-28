import { useEffect, useState, type ElementType, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard, BarChart3, UserCircle2, Mic2, PenLine, BookOpen, Headphones,
  ClipboardList, Settings2, Bookmark, LogOut, Menu, X,
} from "lucide-react";
import { clsx } from "clsx";
import { useAuthStore } from "../../stores/authStore";
import { useTranslation } from "../../stores/languageStore";
import { LanguageSwitcher } from "../common/LanguageSwitcher";
import { BrandLogo } from "../common/BrandLogo";
import { CreditsChip } from "../common/Credits";

type NavigationItem = { label: string; icon: ElementType; to: string };

function NavigationLink({ label, icon: Icon, to }: NavigationItem) {
  return (
    <NavLink to={to} className={({ isActive }) => clsx("notebook-nav-link", isActive && "notebook-nav-active")}>
      <Icon size={17} aria-hidden="true" />
      {label}
    </NavLink>
  );
}

export function MainLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const { user, logout } = useAuthStore();

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [menuOpen]);

  const skills: NavigationItem[] = [
    { label: t("nav.speaking"), icon: Mic2, to: "/practice/speaking" },
    { label: t("nav.writing"), icon: PenLine, to: "/practice/writing" },
    { label: t("nav.reading"), icon: BookOpen, to: "/practice/reading" },
    { label: t("nav.listening"), icon: Headphones, to: "/practice/listening" },
  ];

  return (
    <div className="study-shell">
      {menuOpen && <button type="button" className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setMenuOpen(false)} aria-label={t("common.close")} />}
      <aside
        id="notebook-navigation"
        className={clsx(
          "fixed inset-y-0 left-0 z-50 w-56 flex-col border-r border-green-100 bg-white lg:flex",
          menuOpen ? "flex" : "hidden",
        )}
      >
        <div className="flex h-[72px] items-center justify-between border-b border-gray-200 px-4">
          <Link to="/dashboard"><BrandLogo theme="light" size="md" /></Link>
          <button type="button" onClick={() => setMenuOpen(false)} className="p-2 text-gray-500 lg:hidden" aria-label={t("common.close")}><X size={18} /></button>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto p-3">
          <div className="space-y-1">
            <NavigationLink label={t("nav.practice")} icon={LayoutDashboard} to="/dashboard" />
            <NavigationLink label={t("nav.mockTest")} icon={ClipboardList} to="/mock-test" />
            <NavigationLink label={t("nav.analytics")} icon={BarChart3} to="/analytics" />
            <NavigationLink label={t("nav.profile")} icon={UserCircle2} to="/profile" />
            <NavigationLink label={t("nav.bookmarks")} icon={Bookmark} to="/bookmarks" />
          </div>
          <div className="space-y-1">
            <p className="px-3 pb-1 text-xs font-semibold text-gray-500">{t("nav.questionBankSection")}</p>
            {skills.map((item) => <NavigationLink key={item.to} {...item} />)}
          </div>
          {(user?.role === "admin" || user?.role === "teacher") && (
            <NavigationLink label={t("nav.admin")} icon={Settings2} to="/admin" />
          )}
        </nav>
        <div className="border-t border-gray-200 p-3">
          <button type="button" onClick={logout} className="notebook-nav-link w-full text-left">
            <LogOut size={17} />{t("nav.logout")}
          </button>
        </div>
      </aside>
      <div className="min-w-0 lg:ml-56">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-green-100 bg-white px-4 sm:px-6">
          <button
            type="button" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 lg:hidden"
            onClick={() => setMenuOpen(true)} aria-expanded={menuOpen} aria-controls="notebook-navigation" aria-label={t("nav.mainSection")}
          >
            <Menu size={19} /><span>PTE Study</span>
          </button>
          <span className="hidden text-sm text-gray-500 lg:inline">{t("nav.pteAcademicPractice")}</span>
          <div className="flex min-w-0 items-center gap-3">
            <CreditsChip />
            <LanguageSwitcher variant="pill" />
            <Link to="/profile" className="max-w-36 truncate text-sm font-semibold text-gray-800 hover:text-brand-gold sm:max-w-52">
              {user?.fullName || t("nav.profile")}
            </Link>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
