import type { User } from "firebase/auth";
import { LogOut } from "lucide-react";
import type { AppPage } from "../types/factlens";
import type { AuthModalMode } from "./AuthModal";

interface HeaderProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  user: User | null;
  onOpenAuth: (mode: AuthModalMode) => void;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{ key: AppPage; label: string }> = [
  { key: "cover", label: "표지" },
  { key: "workspace", label: "크로스체크 에디터" },
  { key: "report", label: "상세 검증 리포트" },
  { key: "citations", label: "학술 인용구 생성" },
  { key: "guide", label: "검증 기준 안내" },
];

export function Header({
  activePage,
  onNavigate,
  user,
  onOpenAuth,
  onLogout,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate("cover")}
          className="flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap text-lg font-bold tracking-tight text-[#1B365D]"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="24" height="24" rx="6" fill="#1B365D" />
            <circle cx="11" cy="11" r="4.5" stroke="#FFFFFF" strokeWidth="1.75" />
            <path
              d="M14.5 14.5L18 18"
              stroke="#FFFFFF"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            <path
              d="M9.5 11L10.6 12.1L12.8 9.8"
              stroke="#86EFAC"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>FactLens</span>
        </button>

        {/* Zone 2: 5 Dedicated Pages Navigation */}
        <nav
          aria-label="주요 메뉴"
          className="hidden items-center gap-6 text-sm font-medium text-slate-600 lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active = activePage === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate(item.key)}
                className={`shrink-0 cursor-pointer whitespace-nowrap transition-colors hover:text-[#1B365D] ${
                  active
                    ? "font-semibold text-[#1B365D] underline underline-offset-8 decoration-2"
                    : "hover:underline hover:underline-offset-8"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Auth Actions */}
        <div className="flex shrink-0 items-center gap-2.5">
          {user ? (
            <div className="flex items-center gap-3">
              <span className="max-w-[160px] truncate text-xs font-medium text-slate-700 sm:text-sm">
                {user.displayName || user.email}
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:text-sm"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>로그아웃</span>
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth("login")}
                className="shrink-0 cursor-pointer whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D] sm:text-sm"
              >
                로그인
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth("signup")}
                className="shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-[#1B365D] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#142947] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D] sm:text-sm"
              >
                회원가입
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
