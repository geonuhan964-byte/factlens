import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";
import { AlertCircle, Eye, EyeOff, Lock, Mail, User, X } from "lucide-react";
import { auth, googleProvider } from "../firebase";

export type AuthModalMode = "login" | "signup";

interface AuthModalProps {
  isOpen: boolean;
  initialMode: AuthModalMode;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";

  switch (code) {
    case "auth/popup-closed-by-user":
      return "로그인 창이 닫혔습니다. 다시 시도해 주세요.";
    case "auth/popup-blocked":
      return "브라우저에서 팝업이 차단되었습니다. 팝업 허용 후 다시 시도해 주세요.";
    case "auth/operation-not-allowed":
    case "auth/admin-restricted-operation":
      return "이메일/비밀번호 로그인이 Firebase 콘솔(Authentication > Sign-in method)에서 아직 활성화되지 않았습니다. 위의 'Google 계정으로 계속하기' 버튼을 이용하거나 콘솔에서 이메일 로그인을 활성화해 주세요.";
    case "auth/email-already-in-use":
      return "이미 가입된 이메일 주소입니다. 로그인 탭을 이용해 주세요.";
    case "auth/invalid-email":
      return "올바른 이메일 형식을 입력해 주세요.";
    case "auth/weak-password":
      return "비밀번호는 6자 이상으로 입력해 주세요.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "이메일 또는 비밀번호가 일치하지 않습니다.";
    case "auth/too-many-requests":
      return "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.";
    default:
      return err instanceof Error
        ? `인증 중 오류가 발생했습니다: ${err.message}`
        : "인증 처리 중 오류가 발생했습니다.";
  }
}

export function AuthModal({
  isOpen,
  initialMode,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleGoogleAuth = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const displayLabel = cred.user.displayName || cred.user.email || "사용자";
      onSuccess(`${displayLabel}님, FactLens에 로그인되었습니다.`);
      onClose();
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("이메일과 비밀번호를 모두 입력해 주세요.");
      return;
    }

    if (mode === "signup") {
      if (!name.trim()) {
        setError("이름(닉네임)을 입력해 주세요.");
        return;
      }
      if (password.length < 6) {
        setError("비밀번호는 6자 이상이어야 합니다.");
        return;
      }
      if (password !== passwordConfirm) {
        setError("비밀번호 확인이 일치하지 않습니다.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (mode === "login") {
        const cred = await signInWithEmailAndPassword(
          auth,
          trimmedEmail,
          password
        );
        const displayLabel = cred.user.displayName || cred.user.email || "회원";
        onSuccess(`${displayLabel}님, 로그인되었습니다.`);
        onClose();
      } else {
        const cred = await createUserWithEmailAndPassword(
          auth,
          trimmedEmail,
          password
        );
        await updateProfile(cred.user, {
          displayName: name.trim().slice(0, 100),
        });
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Non-fatal if verification email dispatch fails
        }
        onSuccess(
          `${name.trim()}님, 회원가입이 완료되었습니다. 인증 메일을 확인해 주세요.`
        );
        onClose();
      }
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="창 닫기"
          className="absolute top-4 right-4 cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Brand & Title */}
        <div className="mb-5">
          <div className="mb-3 flex items-center gap-2 text-[#1B365D]">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <rect width="24" height="24" rx="6" fill="#1B365D" />
              <circle
                cx="11"
                cy="11"
                r="4.5"
                stroke="#FFFFFF"
                strokeWidth="1.75"
              />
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
            <span className="text-base font-bold tracking-tight">FactLens</span>
          </div>
          <h2
            id="auth-modal-title"
            className="text-xl font-bold tracking-tight text-slate-900"
          >
            {mode === "login" ? "계정 로그인" : "새 계정 회원가입"}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            학술 검증 기록과 저장한 참고문헌 목록을 안전하게 동기화하세요.
          </p>
        </div>

        {/* Mode Tabs */}
        <div
          role="tablist"
          aria-label="로그인 및 회원가입 전환"
          className="mb-5 grid grid-cols-2 rounded-lg bg-[#F4F6F9] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`cursor-pointer rounded-md py-2 text-xs font-semibold transition-colors ${
              mode === "login"
                ? "bg-white text-[#1B365D] shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            로그인
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`cursor-pointer rounded-md py-2 text-xs font-semibold transition-colors ${
              mode === "signup"
                ? "bg-white text-[#1B365D] shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            회원가입
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-lg border border-[#991B1B]/25 bg-[#FEE2E2]/60 px-3 py-2.5 text-xs leading-relaxed text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Google Sign-In Button */}
        <button
          type="button"
          onClick={handleGoogleAuth}
          disabled={isSubmitting}
          className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#1B365D] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
          </svg>
          <span>
            {mode === "login"
              ? "Google 계정으로 로그인"
              : "Google 계정으로 회원가입"}
          </span>
        </button>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-[11px] font-medium text-slate-400">
            또는 이메일로 계속하기
          </span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        {/* Email / Password Form */}
        <form onSubmit={handleEmailSubmit} className="space-y-3.5">
          {mode === "signup" && (
            <div>
              <label
                htmlFor="auth-name"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                이름
              </label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="홍길동"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-[#F4F6F9]/50 pr-3 pl-9 text-sm text-slate-900 focus:border-[#1B365D] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              이메일 주소
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.ac.kr"
                className="h-10 w-full rounded-lg border border-slate-200 bg-[#F4F6F9]/50 pr-3 pl-9 text-sm text-slate-900 focus:border-[#1B365D] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              비밀번호
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === "signup"
                    ? "6자 이상 입력하세요"
                    : "비밀번호를 입력하세요"
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-[#F4F6F9]/50 pr-10 pl-9 text-sm text-slate-900 focus:border-[#1B365D] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 표시"}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded p-1 text-slate-400 hover:text-slate-700"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {mode === "signup" && (
            <div>
              <label
                htmlFor="auth-password-confirm"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                비밀번호 확인
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="auth-password-confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  placeholder="비밀번호를 한 번 더 입력하세요"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-[#F4F6F9]/50 pr-3 pl-9 text-sm text-slate-900 focus:border-[#1B365D] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 flex h-10 w-full cursor-pointer items-center justify-center rounded-lg bg-[#1B365D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#142947] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting
              ? "처리 중..."
              : mode === "login"
                ? "이메일로 로그인"
                : "회원가입 완료"}
          </button>
        </form>

        {/* Bottom Switch Hint */}
        <p className="mt-4 text-center text-xs text-slate-500">
          {mode === "login" ? (
            <>
              아직 계정이 없으신가요?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                }}
                className="cursor-pointer font-semibold text-[#1B365D] hover:underline"
              >
                회원가입하기
              </button>
            </>
          ) : (
            <>
              이미 계정이 있으신가요?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className="cursor-pointer font-semibold text-[#1B365D] hover:underline"
              >
                로그인하기
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
