import { AlertCircle, CheckCircle2, HelpCircle } from "lucide-react";
import type { SentenceStatus, VerifiedSentence } from "../types/factlens";
import { calculateTrustMetrics } from "../utils/citation";

interface TrustScoreBarProps {
  sentences: VerifiedSentence[];
  activeFilter: SentenceStatus | "all";
  onFilterChange: (filter: SentenceStatus | "all") => void;
  isDemoResult: boolean;
}

export function TrustScoreBar({
  sentences,
  activeFilter,
  onFilterChange,
  isDemoResult,
}: TrustScoreBarProps) {
  const {
    score,
    verifiedCount,
    inferredCount,
    hallucinationCount,
    verifiedPct,
    inferredPct,
    hallucinationPct,
  } = calculateTrustMetrics(sentences);

  const scoreColorClass =
    score >= 80
      ? "text-[#166534]"
      : score >= 55
        ? "text-[#854D0E]"
        : "text-[#991B1B]";

  const scoreVerdict =
    score >= 80
      ? "높은 문헌 일치도"
      : score >= 55
        ? "부분 확인 필요"
        : "사실 왜곡 주의";

  return (
    <section
      aria-label="전체 신뢰도 스코어 대시보드"
      className="rounded-xl border border-slate-200 bg-white px-5 py-4"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Trust Score & Segmented Progress Bar */}
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
          <div className="flex items-baseline gap-3 shrink-0">
            <div>
              <span className="block text-xs font-medium text-slate-500">
                전체 팩트 정확도
              </span>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span
                  className={`font-mono-tabular text-3xl font-bold tracking-tight ${scoreColorClass}`}
                >
                  {score}%
                </span>
                <span className="text-xs font-semibold text-slate-600">
                  {scoreVerdict}
                </span>
              </div>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#166534]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>원문 일치</span>
                <span className="font-mono-tabular font-semibold">
                  {verifiedCount}개
                </span>
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#854D0E]">
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>유추/해석</span>
                <span className="font-mono-tabular font-semibold">
                  {inferredCount}개
                </span>
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#991B1B]">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>할루시네이션</span>
                <span className="font-mono-tabular font-semibold">
                  {hallucinationCount}개
                </span>
              </span>
              {isDemoResult && (
                <>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-500">데모 시연 데이터 기준</span>
                </>
              )}
            </div>

            {/* Segmented Progress Bar */}
            <div
              role="progressbar"
              aria-valuenow={score}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`팩트 정확도 ${score}%`}
              className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
            >
              {verifiedPct > 0 && (
                <div
                  style={{ width: `${verifiedPct}%` }}
                  className="bg-[#16A34A] transition-all duration-300"
                  title={`원문 일치 ${verifiedPct}%`}
                />
              )}
              {inferredPct > 0 && (
                <div
                  style={{ width: `${inferredPct}%` }}
                  className="bg-[#CA8A04] transition-all duration-300"
                  title={`유추/해석 ${inferredPct}%`}
                />
              )}
              {hallucinationPct > 0 && (
                <div
                  style={{ width: `${hallucinationPct}%` }}
                  className="bg-[#DC2626] transition-all duration-300"
                  title={`할루시네이션 ${hallucinationPct}%`}
                />
              )}
            </div>
          </div>
        </div>

        {/* Right: Interactive Filter Tabs */}
        <div
          role="group"
          aria-label="문장 상태 필터"
          className="flex shrink-0 items-center gap-1 self-start rounded-lg bg-[#F4F6F9] p-1 lg:self-center"
        >
          {(
            [
              { key: "all", label: `전체 (${sentences.length})` },
              { key: "verified", label: `일치 (${verifiedCount})` },
              { key: "inferred", label: `유추 (${inferredCount})` },
              { key: "hallucination", label: `왜곡 (${hallucinationCount})` },
            ] as const
          ).map((tab) => {
            const active = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onFilterChange(tab.key)}
                className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1B365D] ${
                  active
                    ? "bg-white text-[#1B365D] shadow-xs font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
