import { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  HelpCircle,
  History,
  Play,
  Quote,
  Sparkles,
  Trash2,
} from "lucide-react";
import type {
  CitationMetadata,
  CitationStyle,
  SentenceStatus,
  VerificationHistoryItem,
  VerifiedSentence,
} from "../types/factlens";
import { formatCitation } from "../utils/citation";
import { TrustScoreBar } from "./TrustScoreBar";

interface ReportPageProps {
  sentences: VerifiedSentence[];
  selectedSentence: VerifiedSentence | null;
  onSelectSentence: (sentence: VerifiedSentence) => void;
  onApplyRevision: (sentenceId: string) => void;
  onJumpToSourceInWorkspace: (paragraphIndex: number) => void;
  onBackToWorkspace: () => void;
  onOpenCitations: () => void;
  onRunDemo: () => void;
  citationMeta: CitationMetadata;
  isDemoResult: boolean;
  isScanning: boolean;
  verificationHistory: VerificationHistoryItem[];
  onDeleteVerification: (id: string) => void;
  isCloudSynced: boolean;
}

const STATUS_BADGE: Record<
  SentenceStatus,
  {
    label: string;
    shortLabel: string;
    symbol: string;
    badgeClass: string;
    Icon: typeof CheckCircle2;
  }
> = {
  verified: {
    label: "원문 일치 (Verified)",
    shortLabel: "원문 일치",
    symbol: "✓",
    badgeClass: "bg-[#DCFCE7] text-[#166534]",
    Icon: CheckCircle2,
  },
  inferred: {
    label: "유추 / 해석 (Inferred)",
    shortLabel: "유추/해석",
    symbol: "△",
    badgeClass: "bg-[#FEF9C3] text-[#854D0E]",
    Icon: HelpCircle,
  },
  hallucination: {
    label: "거짓 / 왜곡 (Hallucination)",
    shortLabel: "거짓/왜곡",
    symbol: "!",
    badgeClass: "bg-[#FEE2E2] text-[#991B1B]",
    Icon: AlertCircle,
  },
};

export function ReportPage({
  sentences,
  selectedSentence,
  onSelectSentence,
  onApplyRevision,
  onJumpToSourceInWorkspace,
  onBackToWorkspace,
  onOpenCitations,
  onRunDemo,
  citationMeta,
  isDemoResult,
  isScanning,
  verificationHistory,
  onDeleteVerification,
  isCloudSynced,
}: ReportPageProps) {
  const [activeFilter, setActiveFilter] = useState<SentenceStatus | "all">(
    "all"
  );
  const [citationStyle, setCitationStyle] = useState<CitationStyle>("APA");
  const [copiedCitation, setCopiedCitation] = useState(false);

  const filteredSentences =
    activeFilter === "all"
      ? sentences
      : sentences.filter((s) => s.status === activeFilter);

  const formattedCitation = formatCitation(
    citationMeta,
    citationStyle,
    selectedSentence?.paragraphIndex
  );

  const handleCopyCitation = async () => {
    await navigator.clipboard.writeText(formattedCitation);
    setCopiedCitation(true);
    setTimeout(() => setCopiedCitation(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBackToWorkspace}
            className="mb-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#1B365D] hover:underline hover:underline-offset-4"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>크로스체크 에디터로 돌아가기</span>
          </button>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl text-balance">
            상세 검증 리포트
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            검증된 모든 문장의 판별 사유, 1차 문헌 대조 근거, 수정 제안을
            한눈에 검토하고 교정할 수 있습니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenCitations}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Quote className="h-3.5 w-3.5 text-[#1B365D]" aria-hidden="true" />
            <span>학술 인용구 페이지</span>
          </button>
          <button
            type="button"
            onClick={onRunDemo}
            disabled={isScanning}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1B365D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#142947] disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>데모 데이터로 다시 시연</span>
          </button>
        </div>
      </div>

      {sentences.length === 0 ? (
        <section className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
          <FileCheck2
            className="h-10 w-10 text-[#1B365D]/70"
            aria-hidden="true"
          />
          <h2 className="mt-4 text-base font-bold text-slate-900">
            아직 실행된 검증 리포트가 없습니다
          </h2>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 sm:text-sm">
            크로스체크 에디터에서 [팩트 체크 실행]을 진행하거나 아래 데모 시연
            버튼을 누르면 문장별 상세 리포트가 생성됩니다.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRunDemo}
              disabled={isScanning}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-[#1B365D] px-4 text-xs font-semibold text-white hover:bg-[#142947]"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>데모 데이터로 즉시 리포트 생성</span>
            </button>
            <button
              type="button"
              onClick={onBackToWorkspace}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <span>에디터에서 직접 입력하기</span>
            </button>
          </div>
        </section>
      ) : (
        <>
          <TrustScoreBar
            sentences={sentences}
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
            isDemoResult={isDemoResult}
          />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
            {/* Left 5 cols: Sentence List */}
            <section
              aria-label="검증 문장 목록"
              className="rounded-xl border border-slate-200 bg-white lg:col-span-5"
            >
              <div className="border-b border-slate-200 px-4 py-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">
                    문장별 판별 목록
                  </h2>
                  <span className="font-mono-tabular text-xs text-slate-500">
                    {filteredSentences.length}건 표시
                  </span>
                </div>
              </div>

              <div className="max-h-[540px] divide-y divide-slate-100 overflow-y-auto">
                {filteredSentences.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    선택한 상태 필터에 해당하는 문장이 없습니다.
                  </div>
                ) : (
                  filteredSentences.map((item, idx) => {
                    const meta = STATUS_BADGE[item.status];
                    const isSelected = selectedSentence?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectSentence(item)}
                        className={`w-full cursor-pointer p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#1B365D] ${
                          isSelected
                            ? "bg-[#1B365D]/[0.05]"
                            : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                          >
                            <span className="font-mono-tabular">
                              [{meta.symbol}]
                            </span>
                            <span>{meta.shortLabel}</span>
                          </span>

                          <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono-tabular">
                            {item.applied && (
                              <span className="font-semibold text-[#166534]">
                                수정됨
                              </span>
                            )}
                            <span>
                              #{idx + 1} · 문단 {item.paragraphIndex}
                            </span>
                          </div>
                        </div>

                        <p className="text-[13px] leading-relaxed text-slate-800 line-clamp-3">
                          {item.sentence}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            </section>

            {/* Right 7 cols: Selected Sentence Inspection */}
            <section
              aria-label="선택된 문장 상세 분석"
              className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7"
            >
              {!selectedSentence ? (
                <div className="flex min-h-[300px] items-center justify-center text-sm text-slate-500">
                  좌측 목록에서 검증 내용을 확인할 문장을 선택해 주세요.
                </div>
              ) : (
                <div className="space-y-5">
                  {(() => {
                    const meta = STATUS_BADGE[selectedSentence.status];
                    const Icon = meta.Icon;
                    return (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                          >
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{meta.label}</span>
                          </span>
                          {selectedSentence.applied && (
                            <span className="text-xs font-semibold text-[#166534]">
                              · 원클릭 수정 반영 완료
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onJumpToSourceInWorkspace(
                              selectedSentence.paragraphIndex
                            )
                          }
                          className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#1B365D] hover:underline hover:underline-offset-4"
                        >
                          <span>
                            에디터에서 원문 문단{" "}
                            {selectedSentence.paragraphIndex} 보기
                          </span>
                          <ArrowRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    );
                  })()}

                  {/* Target Sentence */}
                  <div className="rounded-lg bg-[#F4F6F9] p-4">
                    <span className="block text-[11px] font-semibold text-slate-500">
                      검증 대상 문장
                    </span>
                    <p className="mt-1.5 text-sm leading-relaxed font-medium text-slate-900">
                      {selectedSentence.sentence}
                    </p>
                  </div>

                  {/* Reason & Evidence Quote */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-200 p-4">
                      <span className="block text-[11px] font-semibold text-slate-500">
                        AI 판별 사유
                      </span>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-slate-700">
                        {selectedSentence.reason}
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-200 p-4">
                      <span className="block text-[11px] font-semibold text-slate-500">
                        대조 원문 발췌 (문단 {selectedSentence.paragraphIndex})
                      </span>
                      <p className="mt-1.5 font-academic-serif text-[13px] leading-relaxed text-slate-700">
                        {selectedSentence.sourceQuote
                          ? `“${selectedSentence.sourceQuote}”`
                          : "원문에 직접 일치하는 구절이 확인되지 않았습니다."}
                      </p>
                    </div>
                  </div>

                  {/* Suggested Revision */}
                  {selectedSentence.status !== "verified" && (
                    <div className="flex flex-col gap-3 rounded-lg border border-[#1B365D]/20 bg-[#1B365D]/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B365D]">
                          <Sparkles
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>수정 제안 문장</span>
                        </span>
                        <p className="mt-1 text-sm leading-relaxed text-slate-900">
                          {selectedSentence.suggestedRevision}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onApplyRevision(selectedSentence.id)}
                        className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1B365D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#142947]"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>원클릭 수정 반영</span>
                      </button>
                    </div>
                  )}

                  {/* Quick Citation Snippet for this Paragraph */}
                  <div className="rounded-lg border border-slate-200 bg-[#F4F6F9]/70 p-4">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">
                        근거 문단 기준 빠른 인용구 (문단{" "}
                        {selectedSentence.paragraphIndex})
                      </span>

                      <div className="flex items-center rounded-md bg-white p-0.5 border border-slate-200">
                        {(["APA", "MLA", "Footnote", "KCI"] as const).map(
                          (style) => (
                            <button
                              key={style}
                              type="button"
                              onClick={() => setCitationStyle(style)}
                              className={`cursor-pointer rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                                citationStyle === style
                                  ? "bg-[#1B365D] text-white font-semibold"
                                  : "text-slate-600 hover:text-slate-900"
                              }`}
                            >
                              {style === "Footnote" ? "각주" : style}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs leading-relaxed text-slate-700">
                        {formattedCitation}
                      </p>
                      <button
                        type="button"
                        onClick={handleCopyCitation}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1B365D] hover:bg-slate-50"
                      >
                        {copiedCitation ? (
                          <>
                            <Check
                              className="h-3.5 w-3.5 text-[#166534]"
                              aria-hidden="true"
                            />
                            <span className="text-[#166534]">복사됨</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>복사</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {/* Saved Verification History (Cloud Synced when authenticated) */}
      {isCloudSynced && (
        <section
          aria-label="내 계정 검증 이력"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[#1B365D]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                내 계정 최근 팩트 체크 기록
              </h2>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-tabular text-xs text-slate-500">
                {verificationHistory.length}건
              </span>
            </div>
            <span className="text-xs text-slate-500">
              실제 AI 교차 검증 결과가 자동 기록됩니다
            </span>
          </div>

          {verificationHistory.length === 0 ? (
            <p className="rounded-lg bg-[#F4F6F9] px-4 py-5 text-center text-xs text-slate-500">
              크로스체크 에디터에서 [팩트 체크 실행]을 완료하면 정확도 점수와 검증 이력이 여기에 저장됩니다.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {verificationHistory.map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-[#F4F6F9]/50 p-3.5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {rec.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-mono-tabular">
                      <span
                        className={`font-semibold ${
                          rec.score >= 80
                            ? "text-[#166534]"
                            : rec.score >= 55
                              ? "text-[#854D0E]"
                              : "text-[#991B1B]"
                        }`}
                      >
                        정확도 {rec.score}%
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{rec.sentenceCount}문장</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {rec.mode === "strict" ? "엄격 대조" : "유추 허용"}
                      </span>
                    </div>
                    {rec.createdAtLabel && (
                      <p className="text-[11px] text-slate-400">
                        {rec.createdAtLabel}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteVerification(rec.id)}
                    aria-label="검증 기록 삭제"
                    className="cursor-pointer rounded p-1 text-slate-400 hover:bg-white hover:text-[#991B1B]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
