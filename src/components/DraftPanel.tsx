import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  Check,
  Copy,
  Edit3,
  FilePlus2,
  FileText,
  ScanSearch,
  Upload,
  X,
} from "lucide-react";
import type { SentenceStatus, VerifiedSentence } from "../types/factlens";
import { extractDocumentFromFile } from "../utils/documentUpload";

interface DraftPanelProps {
  draftText: string;
  onDraftChange: (value: string) => void;
  sentences: VerifiedSentence[];
  selectedSentenceId: string | null;
  onSelectSentence: (sentence: VerifiedSentence) => void;
  activeFilter: SentenceStatus | "all";
  isScanning: boolean;
  hasVerified: boolean;
  viewMode: "edit" | "scanner";
  onViewModeChange: (mode: "edit" | "scanner") => void;
}

const STATUS_STYLE: Record<
  SentenceStatus,
  {
    bg: string;
    activeRing: string;
    label: string;
    symbol: string;
  }
> = {
  verified: {
    bg: "bg-[#DCFCE7] text-[#166534] decoration-[#16A34A]/65 decoration-solid",
    activeRing: "ring-2 ring-[#166534]/50 shadow-xs",
    label: "원문 일치",
    symbol: "✓",
  },
  inferred: {
    bg: "bg-[#FEF9C3] text-[#854D0E] decoration-[#CA8A04]/75 decoration-dashed",
    activeRing: "ring-2 ring-[#854D0E]/50 shadow-xs",
    label: "유추/해석",
    symbol: "△",
  },
  hallucination: {
    bg: "bg-[#FEE2E2] text-[#991B1B] decoration-[#DC2626]/80 decoration-wavy",
    activeRing: "ring-2 ring-[#991B1B]/50 shadow-xs",
    label: "할루시네이션",
    symbol: "!",
  },
};

export function DraftPanel({
  draftText,
  onDraftChange,
  sentences,
  selectedSentenceId,
  onSelectSentence,
  activeFilter,
  isScanning,
  hasVerified,
  viewMode,
  onViewModeChange,
}: DraftPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleCopyDraft = async () => {
    const textToCopy =
      hasVerified && sentences.length > 0
        ? sentences.map((s) => s.sentence).join(" ")
        : draftText;
    if (!textToCopy.trim()) return;
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleStartBlankDraft = () => {
    onDraftChange("");
    onViewModeChange("edit");
    setUploadNotice(null);
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 50);
  };

  const processDraftFile = async (file: File) => {
    setUploadNotice(null);
    setIsExtracting(true);
    try {
      const extracted = await extractDocumentFromFile(file);
      onDraftChange(extracted.text);
      onViewModeChange("edit");
      setUploadNotice({
        type: "success",
        text: `${extracted.fileName} 초안을 불러왔습니다. [팩트 체크 실행]을 눌러 검증하세요.`,
      });
    } catch (err) {
      setUploadNotice({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "초안 파일을 읽는 중 오류가 발생했습니다.",
      });
    } finally {
      setIsExtracting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processDraftFile(file);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processDraftFile(file);
    }
  };

  const charCount = draftText.trim().length;

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative flex h-full min-h-[500px] flex-col rounded-xl border bg-white overflow-hidden transition-colors ${
        isDragging
          ? "border-[#1B365D] ring-2 ring-[#1B365D]/20"
          : "border-slate-200"
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,.txt,.md,.csv"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="검증할 초안 파일 선택"
      />

      {isDragging && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#1B365D]/8 backdrop-blur-[1px]">
          <div className="rounded-xl border border-[#1B365D]/30 bg-white px-6 py-5 text-center shadow-sm">
            <Upload className="mx-auto h-6 w-6 text-[#1B365D]" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-[#1B365D]">
              여기에 파일을 놓아 검증 대상 초안으로 불러오기
            </p>
            <p className="mt-1 text-xs text-slate-500">
              PDF · Word(.docx) · TXT · MD 지원
            </p>
          </div>
        </div>
      )}

      {/* Panel Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileText
            className="h-4 w-4 shrink-0 text-[#1B365D]"
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-slate-900 whitespace-nowrap">
            AI 생성 초안 / 검증 대상
          </h2>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
            {hasVerified ? `${sentences.length}개 문장` : `${charCount}자`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyDraft}
            disabled={!draftText.trim()}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copied ? (
              <>
                <Check
                  className="h-3.5 w-3.5 text-[#166534]"
                  aria-hidden="true"
                />
                <span className="text-[#166534]">복사 완료</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>초안 복사</span>
              </>
            )}
          </button>

          {hasVerified && (
            <div className="flex items-center rounded-lg bg-[#F4F6F9] p-0.5">
              <button
                type="button"
                onClick={() => onViewModeChange("scanner")}
                className={`inline-flex h-7 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors ${
                  viewMode === "scanner"
                    ? "bg-white text-[#1B365D] shadow-xs font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <ScanSearch className="h-3 w-3" aria-hidden="true" />
                <span>스캐너 뷰</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange("edit")}
                className={`inline-flex h-7 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors ${
                  viewMode === "edit"
                    ? "bg-white text-[#1B365D] shadow-xs font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Edit3 className="h-3 w-3" aria-hidden="true" />
                <span>초안 편집</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Direct Draft Input Sub-Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#F4F6F9]/60 px-4 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleStartBlankDraft}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#1B365D]/40 hover:text-[#1B365D]"
          >
            <FilePlus2 className="h-3.5 w-3.5 text-[#1B365D]" aria-hidden="true" />
            <span>초안 직접 입력</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isExtracting}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#1B365D]/30 bg-white px-2.5 text-xs font-semibold text-[#1B365D] transition-colors hover:bg-[#1B365D]/5 disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isExtracting ? "문서 추출 중..." : "초안 파일 불러오기"}
            </span>
          </button>
        </div>

        <span className="text-xs text-slate-500">
          PDF · Word(.docx) · TXT 드래그 앤 드롭 지원
        </span>
      </div>

      {uploadNotice && (
        <div
          role={uploadNotice.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-2 border-b px-4 py-2 text-xs ${
            uploadNotice.type === "error"
              ? "border-[#991B1B]/20 bg-[#FEE2E2]/70 text-[#991B1B]"
              : "border-[#166534]/20 bg-[#DCFCE7]/70 text-[#166534]"
          }`}
        >
          <span>{uploadNotice.text}</span>
          <button
            type="button"
            onClick={() => setUploadNotice(null)}
            aria-label="안내 닫기"
            className="cursor-pointer rounded p-0.5 hover:bg-black/5"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Scanning Overlay Animation */}
      {isScanning && (
        <div
          aria-live="polite"
          className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/90 backdrop-blur-[2px]"
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#1B365D]/12 via-[#1B365D]/5 to-transparent animate-scan-sweep" />
          <div className="relative flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white px-7 py-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1B365D] text-white">
              <ScanSearch className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold text-slate-900">
                문장별 1차 문헌 교차 검증 중
              </p>
              <p className="mt-1 text-xs text-slate-500">
                사실 일치 여부와 수치·인명 왜곡 가능성을 스캔하고 있습니다.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 max-h-[520px]">
        {!hasVerified || viewMode === "edit" ? (
          <div className="flex h-full flex-col gap-2">
            <textarea
              ref={textareaRef}
              value={draftText}
              onChange={(e) => onDraftChange(e.target.value)}
              placeholder="ChatGPT, Claude 등 생성형 AI가 작성한 리포트 초안이나 본인의 과제 초안을 직접 붙여넣거나 파일을 끌어다 놓으세요. [팩트 체크 실행] 버튼을 누르면 모든 문장이 신뢰도 색상으로 분석됩니다."
              aria-label="AI 생성 초안 입력창"
              className="h-full min-h-[360px] w-full resize-none rounded-lg border border-slate-200 bg-[#F4F6F9]/50 p-4 text-[15px] leading-[1.8] text-slate-800 placeholder:text-slate-400 focus:border-[#1B365D] focus:bg-white focus:outline-none"
            />
            <p className="text-xs text-slate-500">
              초안을 수정한 뒤 다시 [팩트 체크 실행]을 누르면 변경된 문장이
              재검증됩니다.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Color Legend */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-slate-100 pb-3 text-xs text-slate-600">
              <span className="font-medium text-slate-700">하이라이트 범례:</span>
              <span className="inline-flex items-center gap-1 text-[#166534]">
                <span className="rounded-xs bg-[#DCFCE7] px-1.5 py-0.5 font-mono-tabular font-semibold">
                  ✓
                </span>
                <span>원문 일치</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[#854D0E]">
                <span className="rounded-xs bg-[#FEF9C3] px-1.5 py-0.5 font-mono-tabular font-semibold">
                  △
                </span>
                <span>유추/해석</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[#991B1B]">
                <span className="rounded-xs bg-[#FEE2E2] px-1.5 py-0.5 font-mono-tabular font-semibold">
                  !
                </span>
                <span>거짓/왜곡</span>
              </span>
            </div>

            {/* Interactive Highlighted Prose */}
            <div className="text-[15.5px] leading-[2.05] text-slate-900">
              {sentences.map((item) => {
                const style = STATUS_STYLE[item.status];
                const isSelected = selectedSentenceId === item.id;
                const isDimmed =
                  activeFilter !== "all" && item.status !== activeFilter;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectSentence(item)}
                    aria-label={`${style.label} 문장: ${item.sentence}`}
                    aria-pressed={isSelected}
                    className={`mr-1.5 mb-1 inline cursor-pointer rounded-md px-1.5 py-0.5 text-left underline underline-offset-4 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D] ${
                      style.bg
                    } ${isSelected ? style.activeRing : "hover:brightness-95"} ${
                      isDimmed ? "opacity-30" : "opacity-100"
                    }`}
                  >
                    <span className="mr-1 font-mono-tabular text-xs font-bold opacity-80">
                      [{style.symbol}]
                    </span>
                    <span>{item.sentence}</span>
                  </button>
                );
              })}
            </div>

            <p className="mt-2 text-xs text-slate-500">
              하이라이트된 문장을 클릭하면 좌측 1차 문헌의 근거 문단으로 자동
              이동하며, 상세 검증 리포트 페이지에서 수정 제안과 인용구를 확인할
              수 있습니다.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
