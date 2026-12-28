import React from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { ClipboardList, CreditCard, FileQuestion, Gauge, History, LogOut, Menu, PenLine, Users, X } from 'lucide-react';
import { clsx } from 'clsx';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuthStore } from '../stores/authStore';
import { useAdminQuery } from './ui';
import type { Dashboard } from './api';
import DashboardPage from './pages/Dashboard';
import Questions from './pages/Questions';
import QuestionEditor from './pages/QuestionEditor';
import QuestionImport from './pages/QuestionImport';
import MockTests from './pages/MockTests';
import MockTestEditor from './pages/MockTestEditor';
import Reviews from './pages/Reviews';
import ReviewDetail from './pages/ReviewDetail';
import MockReport from './pages/MockReport';
import UsersPage from './pages/Users';
import UserDetail from './pages/UserDetail';
import Billing from './pages/Billing';
import Audit from './pages/Audit';

const NAV = [
  { to: '/admin', end: true, label: 'Tổng quan', icon: Gauge },
  { to: '/admin/questions', label: 'Câu hỏi', icon: FileQuestion },
  { to: '/admin/mock-tests', label: 'Đề thi thử', icon: ClipboardList },
  { to: '/admin/reviews', label: 'Bài làm và điểm', icon: PenLine, todo: 'needsReview' },
  { to: '/admin/users', label: 'Người dùng', icon: Users, admin: true },
  { to: '/admin/billing', label: 'Bán lượt chấm', icon: CreditCard, admin: true, todo: 'pendingPayments' },
  { to: '/admin/audit', label: 'Nhật ký', icon: History, admin: true },
] as const;

/** The server checks every request again. Hiding pages here only keeps the menu honest. */
export default function AdminApp() {
  const { user, logout } = useAuthStore();
  const { pathname } = useLocation();
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);
  const admin = user?.role === 'admin';
  const staff = admin || user?.role === 'teacher';
  const { data } = useAdminQuery<Dashboard>('dashboard', undefined, { enabled: staff });
  if (!staff) return <Navigate to="/dashboard" replace />;

  return (
    <div className="study-shell">
      {open && <button type="button" className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setOpen(false)} aria-label="Đóng menu" />}
      <aside id="admin-nav" className={clsx('fixed inset-y-0 left-0 z-50 w-60 flex-col border-r border-green-100 bg-white print:hidden lg:flex', open ? 'flex' : 'hidden')}>
        <div className="flex h-16 items-center justify-between border-b border-gray-200 px-4">
          <Link to="/admin"><BrandLogo theme="light" size="md" /></Link>
          <button type="button" className="p-2 lg:hidden" onClick={() => setOpen(false)} aria-label="Đóng menu"><X size={18} /></button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Quản trị">
          {NAV.filter((n) => admin || !('admin' in n)).map((n) => {
            const count = 'todo' in n ? data?.todo[n.todo] : 0;
            return (
              <NavLink key={n.to} to={n.to} end={'end' in n} className={({ isActive }) => clsx('notebook-nav-link !py-2.5 !text-sm', isActive && 'notebook-nav-active')}>
                <n.icon size={17} aria-hidden="true" /><span className="flex-1">{n.label}</span>
                {!!count && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs tabular-nums text-amber-900">{count}</span>}
              </NavLink>
            );
          })}
        </nav>
        <div className="space-y-1 border-t border-gray-200 p-3">
          <Link to="/dashboard" className="notebook-nav-link !py-2.5 !text-sm">Về trang học</Link>
          <button type="button" onClick={logout} className="notebook-nav-link w-full !py-2.5 text-left !text-sm"><LogOut size={17} /> Đăng xuất</button>
        </div>
      </aside>

      <div className="min-w-0 print:!ml-0 lg:ml-60">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-green-100 bg-white px-4 print:hidden lg:hidden">
          <button type="button" className="inline-flex items-center gap-2 py-2 text-sm font-semibold" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="admin-nav"><Menu size={19} /> Quản trị</button>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
          <Routes>
            <Route index element={<DashboardPage />} />
            <Route path="questions" element={<Questions />} />
            <Route path="questions/import" element={<QuestionImport />} />
            <Route path="questions/:id" element={<QuestionEditor key={pathname} />} />
            <Route path="mock-tests" element={<MockTests />} />
            <Route path="mock-tests/:id" element={<MockTestEditor key={pathname} />} />
            <Route path="reviews" element={<Reviews />} />
            <Route path="reviews/mock/:id" element={<MockReport />} />
            <Route path="reviews/:id" element={<ReviewDetail key={pathname} />} />
            {admin && <>
              <Route path="users" element={<UsersPage />} />
              <Route path="users/:id" element={<UserDetail key={pathname} />} />
              <Route path="billing" element={<Billing />} />
              <Route path="audit" element={<Audit />} />
            </>}
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
