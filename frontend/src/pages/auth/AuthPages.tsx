import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useTranslation } from '../../stores/languageStore';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import { clsx } from 'clsx';
import { formatAuthError } from '../../utils/authErrors';
import { GoogleSignIn } from '../../components/auth/GoogleSignIn';
import { BrandLogo } from '../../components/common/BrandLogo';

function AuthArtwork() {
  const { language } = useTranslation();
  return (
    <aside className="study-hero hidden min-h-[30rem] w-full max-w-md flex-col items-center justify-center px-8 py-10 text-center md:flex">
      <img src="/kangaroo/welcome.webp" width="700" height="700" alt="" className="study-mascot kangaroo-wave w-64" />
      <p className="mt-3 font-display text-2xl font-extrabold text-brand-ink">
        {language === 'vi' ? 'Luyện PTE, từng bước một' : 'Learn PTE, one step at a time'}
      </p>
    </aside>
  );
}

// ── Login Page ─────────────────────────────────────────────────────────────────
export function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading } = useAuthStore();
  const { t, language } = useTranslation();
  const registeredEmail = (useLocation().state as { registeredEmail?: string } | null)?.registeredEmail;
  const [email, setEmail] = useState(() => registeredEmail ?? localStorage.getItem('fly_remember_email') ?? '');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const em = email.trim();
    if (!em) {
      setError(language === 'vi' ? 'Vui lòng nhập Email hoặc Username.' : 'Please enter Email or Username.');
      return;
    }
    if (!password) {
      setError(language === 'vi' ? 'Vui lòng nhập mật khẩu.' : 'Please enter your password.');
      return;
    }
    try {
      await login(em, password);
      if (rememberMe) {
        localStorage.setItem('fly_remember_email', em);
      } else {
        localStorage.removeItem('fly_remember_email');
      }
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      setError(formatAuthError(err, language));
    }
  };

  return (
    <main className="study-shell flex items-center justify-center gap-6 px-4 py-8 sm:py-12 xl:gap-10">

      <AuthArtwork />
      <div className="card w-full max-w-md p-5 sm:p-8">
        <div className="mx-auto w-full">
          {/* Language Switcher on top */}
          <div className="flex justify-end mb-4">
            <LanguageSwitcher variant="pill" />
          </div>

          <div className="mb-6 flex">
            <BrandLogo theme="light" size="md" />
          </div>

          {/* Heading */}
          <div className="mb-6">
            <h1 className="notebook-title">
              {t('auth.login')}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {t('auth.dontHaveAccount')}{' '}
              <Link to="/register" className="font-bold text-brand-gold hover:underline">
                {t('auth.register')}
              </Link>
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                {t('auth.email')}
              </label>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                autoComplete="username"
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/15 transition-all bg-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                  {t('auth.password')}
                </label>
              </div>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full border border-gray-200 rounded-lg px-4 py-3 pr-10 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/15 transition-all bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {registeredEmail && (
              <p role="status" className="rounded-xl bg-brand-mint px-3 py-2 text-sm text-brand-ink">
                {language === 'vi' ? 'Đăng ký thành công. Hãy nhập mật khẩu để đăng nhập.' : 'Account created. Enter your password to sign in.'}
              </p>
            )}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-xs font-medium rounded-lg p-3">
                {error}
              </div>
            )}

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between pt-1 text-xs">
              <label className="flex items-center gap-2 cursor-pointer select-none text-gray-600 font-medium">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-500 accent-brand-primary focus:ring-brand-primary"
                />
                {t('auth.rememberMe')}
              </label>

              <button
                type="button"
                onClick={() => window.alert(language === 'vi' ? 'Vui lòng liên hệ quản trị viên qua Zalo/Email để lấy lại mật khẩu.' : 'Please contact the administrator to reset your password.')}
                className="text-gray-500 hover:text-gray-800 font-semibold"
              >
                {language === 'vi' ? 'Quên mật khẩu?' : 'Forgot password?'}
              </button>
            </div>


            <button
              type="submit"
              disabled={isLoading}
              className="btn-yellow mt-2 min-h-11 w-full"
            >
              {isLoading ? (
                <span className="w-5 h-5 border-2 border-gray-900 border-t-transparent rounded-full animate-spin" />
              ) : (
                t('auth.login')
              )}
            </button>
          </form>

          {/* Social Sign In Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-gray-400 font-medium">{language === 'vi' ? 'hoặc tiếp tục với' : 'or continue with'}</span>
            </div>
          </div>

          {/* Google Sign-in */}
          <div>
            <GoogleSignIn variant="login" onError={setError} />
            <p className="text-[11px] text-gray-400 text-center mt-2.5">
              {language === 'vi'
                ? 'Tài khoản mới sẽ được tạo khi bạn tiếp tục với Google.'
                : 'Continuing with Google creates an account if you don’t already have one.'}
            </p>
          </div>

          {/* Footer Terms */}
          <p className="text-center text-[11px] text-gray-400 mt-8 leading-relaxed">
            By logging in, you agree to PTE Study's{' '}
            <Link to="/terms" className="underline hover:text-gray-600">Terms of Service</Link>{' '}
            and{' '}
            <Link to="/privacy" className="underline hover:text-gray-600">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </main>
  );
}

// ── Register Page ──────────────────────────────────────────────────────────────
export function RegisterPage() {
  const navigate = useNavigate();
  const { register, isLoading } = useAuthStore();
  const { t, language } = useTranslation();
  const [form, setForm] = useState({ email: '', fullName: '', password: '', confirm: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [agree, setAgree] = useState(true);
  const [error, setError] = useState('');

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!agree) {
      setError(language === 'vi' ? 'Vui lòng đồng ý với Điều khoản và Chính sách bảo mật.' : 'Please agree to Terms of Service and Privacy Policy.');
      return;
    }
    if (form.password !== form.confirm) {
      setError(language === 'vi' ? 'Mật khẩu xác nhận không khớp.' : 'Passwords do not match.');
      return;
    }
    if (form.password.length < 6) {
      setError(language === 'vi' ? 'Mật khẩu phải từ 6 ký tự trở lên.' : 'Password must be at least 6 characters.');
      return;
    }
    const em = form.email.trim();
    if (!em || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
      setError(language === 'vi' ? 'Vui lòng nhập email hợp lệ.' : 'Please enter a valid email address.');
      return;
    }
    if (!form.fullName.trim()) {
      setError(language === 'vi' ? 'Vui lòng nhập họ và tên của bạn.' : 'Please enter your full name.');
      return;
    }
    try {
      await register(em, form.fullName.trim(), form.password);
      navigate('/login', { replace: true, state: { registeredEmail: em } });
    } catch (err: unknown) {
      setError(formatAuthError(err, language));
    }
  };

  return (
    <main className="study-shell flex items-center justify-center gap-6 px-4 py-8 sm:py-12 xl:gap-10">

      <AuthArtwork />
      <div className="card w-full max-w-md p-5 sm:p-8">
        <div className="mx-auto w-full">
          {/* Language Switcher on top */}
          <div className="flex justify-end mb-4">
            <LanguageSwitcher variant="pill" />
          </div>

          <div className="mb-6 flex">
            <BrandLogo theme="light" size="md" />
          </div>

          <div className="mb-6">
            <h1 className="notebook-title">
              {t('auth.register')}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {t('auth.alreadyHaveAccount')}{' '}
              <Link to="/login" className="font-bold text-brand-gold hover:underline">
                {t('auth.login')}
              </Link>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                {t('auth.fullName')}
              </label>
              <input
                type="text"
                value={form.fullName}
                onChange={set('fullName')}
                placeholder="Nguyễn Văn A"
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/15 transition-all bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                {t('auth.email')}
              </label>
              <input
                type="email"
                value={form.email}
                onChange={set('email')}
                placeholder="name@example.com"
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/15 transition-all bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                {t('auth.password')}
              </label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={form.password}
                  onChange={set('password')}
                  placeholder={language === 'vi' ? 'Ít nhất 6 ký tự' : 'At least 6 characters'}
                  className="w-full border border-gray-200 rounded-lg px-4 py-3 pr-10 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/15 transition-all bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                {language === 'vi' ? 'Xác nhận mật khẩu' : 'Confirm Password'}
              </label>
              <input
                type={showPwd ? 'text' : 'password'}
                value={form.confirm}
                onChange={set('confirm')}
                placeholder={language === 'vi' ? 'Nhập lại mật khẩu' : 'Re-enter password'}
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/15 transition-all bg-white"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-xs font-medium rounded-lg p-3">
                {error}
              </div>
            )}

            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-gray-600 pt-1">
              <input
                type="checkbox"
                checked={agree}
                onChange={(e) => setAgree(e.target.checked)}
                className="w-4 h-4 rounded text-amber-500 accent-brand-primary mt-0.5"
              />
              <span>
                {language === 'vi' ? 'Tôi đồng ý với ' : 'I agree to PTE Study\'s '}
                <Link to="/terms" className="underline font-bold text-gray-900">{language === 'vi' ? 'Điều khoản sử dụng' : 'Terms of Service'}</Link>{' '}
                {language === 'vi' ? 'và ' : 'and '}
                <Link to="/privacy" className="underline font-bold text-gray-900">{language === 'vi' ? 'Chính sách bảo mật' : 'Privacy Policy'}</Link>.
              </span>
            </label>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-yellow mt-2 min-h-11 w-full"
            >
              {isLoading ? (
                <span className="w-5 h-5 border-2 border-gray-900 border-t-transparent rounded-full animate-spin" />
              ) : (
                t('auth.register')
              )}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-gray-400 font-medium">{language === 'vi' ? 'hoặc tiếp tục với' : 'or continue with'}</span>
            </div>
          </div>

          <div>
            <GoogleSignIn variant="register" onError={setError} />
          </div>
        </div>
      </div>
    </main>
  );
}
