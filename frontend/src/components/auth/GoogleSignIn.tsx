import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useTranslation } from '../../stores/languageStore';
import { formatAuthError } from '../../utils/authErrors';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; callback: (r: { credential: string }) => void }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

const DEFAULT_CLIENT_ID = '571666382924-lk2vss832i2ts8fiumebq5jchm6u8v1h.apps.googleusercontent.com';

function GoogleIcon() {
  return (
    <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

export function GoogleSignIn({
  onError,
  variant = 'login',
}: {
  onError: (msg: string) => void;
  variant?: 'login' | 'register';
}) {
  const navigate = useNavigate();
  const { language } = useTranslation();
  const vi = language === "vi";
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);
  const divRef = useRef<HTMLDivElement>(null);
  const widthRef = useRef<HTMLDivElement>(null);
  const [initError, setInitError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  const clientId =
    (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || DEFAULT_CLIENT_ID;

  useEffect(() => {
    if (!clientId) return;
    setInitError(null);

    const callback = async (response: { credential: string }) => {
      try {
        await loginWithGoogle(response.credential);
        navigate('/dashboard');
      } catch (e: unknown) {
        onError(formatAuthError(e, language));
      }
    };

    const container = widthRef.current;
    if (!container) return;
    let previousWidth = 0;
    let initialized = false;

    const render = () => {
      const el = divRef.current;
      const googleId = window.google?.accounts?.id;
      const width = Math.min(380, Math.floor(container.clientWidth));
      if (!el || !googleId || width <= 0 || width === previousWidth) return;
      try {
        if (!initialized) {
          googleId.initialize({ client_id: clientId, callback });
          initialized = true;
        }
        el.replaceChildren();
        googleId.renderButton(el, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          width,
          text: variant === 'register' ? 'signup_with' : 'signin_with',
          locale: language,
          shape: 'rectangular',
          logo_alignment: 'left',
        });
        previousWidth = width;
        setIsReady(true);
      } catch {
        const msg = vi ? 'Google Sign-In chưa sẵn sàng. Hãy kiểm tra cấu hình tên miền.' : 'Google sign-in is unavailable. Check the authorized site configuration.';
        setInitError(msg);
        onError(msg);
      }
    };

    const onScriptError = () => {
      const msg = vi ? 'Không tải được Google Sign-In. Hãy kiểm tra kết nối hoặc trình duyệt.' : 'Could not load Google sign-in. Check your connection or browser.';
      setInitError(msg);
      onError(msg);
    };
    const src = 'https://accounts.google.com/gsi/client';
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    const script = existing ?? document.createElement('script');
    script.addEventListener('load', render);
    script.addEventListener('error', onScriptError);
    if (!existing) {
      script.src = src;
      script.async = true;
      document.head.appendChild(script);
    }
    const observer = new ResizeObserver(render);
    observer.observe(container);
    render();
    return () => {
      observer.disconnect();
      script.removeEventListener('load', render);
      script.removeEventListener('error', onScriptError);
    };
  }, [clientId, language, loginWithGoogle, navigate, onError, variant, vi]);

  return (
    <div className="w-full">
      <div ref={widthRef} className="relative flex min-h-11 w-full items-center justify-center">
        {/* Placeholder while GIS script downloads */}
        {!isReady && (
          <div className="w-full max-w-[380px] h-[44px] flex items-center justify-center gap-2.5 border border-gray-200 rounded-xl bg-white text-gray-700 font-semibold text-xs shadow-sm">
            <GoogleIcon />
            <span>{vi ? "Tiếp tục với Google" : "Continue with Google"}</span>
          </div>
        )}
        {/* Isolated DOM container exclusively for Google GIS. React NEVER puts children in this div */}
        <div
          ref={divRef}
          className={!isReady ? 'hidden' : 'w-full flex justify-center'}
        />
      </div>
      {initError && (
        <p className="mt-2 text-xs text-amber-700 text-center font-medium">
          {initError}
        </p>
      )}
    </div>
  );
}
