import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  BookOpen,
  BookmarkPlus,
  Check,
  Edit3,
  Eye,
  FilePlus2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  CitationMetadata,
  CustomMaterial,
  SampleDocument,
  SourceParagraph,
} from "../types/factlens";
import { extractDocumentFromFile } from "../utils/documentUpload";

interface SourcePanelProps {
  sourceText: string;
  onSourceChange: (value: string) => void;
  paragraphs: SourceParagraph[];
  activeParagraphIndex: number | null;
  activeQuote: string;
  isSerif: boolean;
  onToggleSerif: () => void;
  viewMode: "edit" | "reader";
  onViewModeChange: (mode: "edit" | "reader") => void;
  samples: SampleDocument[];
  customMaterials: CustomMaterial[];
  selectedSampleId: string;
  onSelectSample: (sampleId: string) => void;
  onStartBlankSource: () => void;
  citationMeta: CitationMetadata;
  onCitationMetaChange: (next: CitationMetadata) => void;
  onSaveCustomMaterial: (material: CustomMaterial, isUpdate?: boolean) => void;
  onDeleteCustomMaterial: (id: string) => void;
  focusNonce?: number;
  isCloudSynced?: boolean;
}

function renderHighlightedParagraph(text: string, quote: string) {
  const cleanQuote = quote.trim();
  if (!cleanQuote) return text;

  const idx = text.indexOf(cleanQuote);
  if (idx !== -1) {
    const before = text.slice(0, idx);
    const match = text.slice(idx, idx + cleanQuote.length);
    const after = text.slice(idx + cleanQuote.length);
    return (
      <>
        {before}
        <mark className="rounded-xs bg-[#1B365D]/15 px-1 py-0.5 font-semibold text-[#1B365D]">
          {match}
        </mark>
        {after}
      </>
    );
  }

  if (cleanQuote.length >= 12) {
    const snippet = cleanQuote.slice(0, Math.min(20, cleanQuote.length));
    const partialIdx = text.indexOf(snippet);
    if (partialIdx !== -1) {
      const before = text.slice(0, partialIdx);
      const match = text.slice(partialIdx, partialIdx + snippet.length);
      const after = text.slice(partialIdx + snippet.length);
      return (
        <>
          {before}
          <mark className="rounded-xs bg-[#1B365D]/15 px-1 py-0.5 font-semibold text-[#1B365D]">
            {match}
          </mark>
          {after}
        </>
      );
    }
  }

  return text;
}

export function SourcePanel({
  sourceText,
  onSourceChange,
  paragraphs,
  activeParagraphIndex,
  activeQuote,
  isSerif,
  onToggleSerif,
  viewMode,
  onViewModeChange,
  samples,
  customMaterials,
  selectedSampleId,
  onSelectSample,
  onStartBlankSource,
  citationMeta,
  onCitationMetaChange,
  onSaveCustomMaterial,
  onDeleteCustomMaterial,
  focusNonce = 0,
  isCloudSynced = false,
}: SourcePanelProps) {
  const paragraphRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [appendMode, setAppendMode] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [showMetaDrawer, setShowMetaDrawer] = useState(false);

  useEffect(() => {
    if (viewMode === "reader" && activeParagraphIndex !== null) {
      const targetEl = paragraphRefs.current[activeParagraphIndex];
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [activeParagraphIndex, viewMode, focusNonce]);

  const handleStartBlankClick = () => {
    onStartBlankSource();
    setUploadNotice(null);
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 50);
  };

  const processFile = async (file: File) => {
    setUploadNotice(null);
    setIsExtracting(true);
    try {
      const extracted = await extractDocumentFromFile(file);
      const nextText =
        appendMode && sourceText.trim().length > 0
          ? `${sourceText.trim()}\n\n${extracted.text}`
          : extracted.text;

      onSourceChange(nextText);
      onViewModeChange("edit");

      if (!appendMode || !citationMeta.title.trim()) {
        onCitationMetaChange({
          ...citationMeta,
          title: extracted.baseTitle.slice(0, 300),
        });
      }

      setUploadNotice({
        type: "success",
        text: `${extracted.fileName} 자료를 불러왔습니다 (${extracted.pageCount}페이지 · ${
          appendMode && sourceText.trim() ? "기존 원문 아래에 추가됨" : "새 원문으로 적용됨"
        }).`,
      });
    } catch (err) {
      setUploadNotice({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "파일을 읽는 중 오류가 발생했습니다.",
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
      void processFile(file);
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
      void processFile(file);
    }
  };

  const selectedCustom = customMaterials.find(
    (m) => m.id === selectedSampleId
  );

  const handleSaveCurrentMaterial = (updateExisting = false) => {
    const trimmedSource = sourceText.trim();
    if (!trimmedSource) {
      setUploadNotice({
        type: "error",
        text: "저장할 1차 문헌 원문 내용을 먼저 입력하거나 파일을 불러와 주세요.",
      });
      return;
    }

    if (trimmedSource.length > 50000) {
      setUploadNotice({
        type: "error",
        text: "저장 가능한 원문 길이는 최대 50,000자입니다. 일부 문단을 나누어 저장해 주세요.",
      });
      return;
    }

    const title = (
      citationMeta.title.trim() ||
      trimmedSource.slice(0, 28).replace(/\n+/g, " ") +
        (trimmedSource.length > 28 ? "…" : "")
    ).slice(0, 300);

    const materialId =
      updateExisting && selectedCustom
        ? selectedCustom.id
        : `mat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const newMaterial: CustomMaterial = {
      id: materialId,
      title,
      author: citationMeta.author.trim().slice(0, 200),
      year: citationMeta.year.trim().slice(0, 40),
      publisherOrJournal: citationMeta.publisherOrJournal.trim().slice(0, 300),
      pages: citationMeta.pages.trim().slice(0, 80),
      docType: citationMeta.docType ?? "journal",
      volumeIssue: (citationMeta.volumeIssue ?? "").trim().slice(0, 80),
      doiOrUrl: (citationMeta.doiOrUrl ?? "").trim().slice(0, 500),
      sourceText: trimmedSource,
      createdAt:
        updateExisting && selectedCustom
          ? selectedCustom.createdAt
          : new Date().toISOString(),
    };

    onSaveCustomMaterial(newMaterial, Boolean(updateExisting && selectedCustom));
    setShowMetaDrawer(false);
    setUploadNotice({
      type: "success",
      text: `‘${title}’ 자료가 ${
        isCloudSynced ? "내 계정 클라우드 자료실" : "브라우저 내 자료 목록"
      }에 ${updateExisting && selectedCustom ? "수정 반영" : "저장"}되었습니다.`,
    });
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative flex h-full min-h-[500px] flex-col rounded-xl border bg-white transition-colors ${
        isDragging
          ? "border-[#1B365D] ring-2 ring-[#1B365D]/20"
          : "border-slate-200"
      }`}
    >
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,.txt,.md,.csv"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="1차 문헌 파일 선택"
      />

      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center rounded-xl bg-[#1B365D]/8 backdrop-blur-[1px]">
          <div className="rounded-xl border border-[#1B365D]/30 bg-white px-6 py-5 text-center shadow-sm">
            <Upload className="mx-auto h-6 w-6 text-[#1B365D]" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-[#1B365D]">
              여기에 파일을 놓아 1차 문헌으로 불러오기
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
          <BookOpen
            className="h-4 w-4 shrink-0 text-[#1B365D]"
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-slate-900 whitespace-nowrap">
            1차 문헌 / 원문 데이터
          </h2>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
            {paragraphs.length}개 문단
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Material Selector (Custom + Saved + Built-in Samples) */}
          <label htmlFor="sample-select" className="sr-only">
            1차 문헌 자료 선택
          </label>
          <select
            id="sample-select"
            value={selectedSampleId}
            onChange={(e) => onSelectSample(e.target.value)}
            className="h-8 max-w-[210px] cursor-pointer truncate rounded-lg border border-slate-200 bg-[#F4F6F9] px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-[#1B365D]"
          >
            <option value="custom">직접 입력 중인 자료</option>
            {customMaterials.length > 0 && (
              <optgroup label="내가 저장한 자료">
                {customMaterials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="기본 샘플 문헌">
              {samples.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </optgroup>
          </select>

          {selectedCustom && (
            <button
              type="button"
              onClick={() => onDeleteCustomMaterial(selectedCustom.id)}
              title="저장된 내 자료 삭제"
              aria-label="저장된 내 자료 삭제"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-[#991B1B]/30 hover:text-[#991B1B]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          {/* Academic Serif Toggle */}
          <button
            type="button"
            onClick={onToggleSerif}
            aria-pressed={isSerif}
            title="학술 명조체(Noto Serif KR) 전환"
            className={`h-8 cursor-pointer whitespace-nowrap shrink-0 rounded-lg border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#1B365D] ${
              isSerif
                ? "border-[#1B365D] bg-[#1B365D]/10 text-[#1B365D] font-semibold"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            명조체 {isSerif ? "ON" : "OFF"}
          </button>

          {/* Edit / Reader Toggle */}
          <div className="flex items-center rounded-lg bg-[#F4F6F9] p-0.5">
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
              <span>원문 편집</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("reader")}
              className={`inline-flex h-7 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors ${
                viewMode === "reader"
                  ? "bg-white text-[#1B365D] shadow-xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Eye className="h-3 w-3" aria-hidden="true" />
              <span>문단 뷰</span>
            </button>
          </div>
        </div>
      </div>

      {/* Direct Material Input Sub-Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#F4F6F9]/60 px-4 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleStartBlankClick}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#1B365D]/40 hover:text-[#1B365D]"
          >
            <FilePlus2 className="h-3.5 w-3.5 text-[#1B365D]" aria-hidden="true" />
            <span>새 자료 직접 입력</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isExtracting}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#1B365D]/30 bg-white px-2.5 text-xs font-semibold text-[#1B365D] transition-colors hover:bg-[#1B365D]/5 disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isExtracting ? "문서 추출 중..." : "파일 불러오기 (PDF·Word·TXT)"}
            </span>
          </button>

          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 select-none">
            <input
              type="checkbox"
              checked={appendMode}
              onChange={(e) => setAppendMode(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 accent-[#1B365D]"
            />
            <span>기존 원문 아래에 이어붙이기</span>
          </label>
        </div>

        <button
          type="button"
          onClick={() => setShowMetaDrawer((v) => !v)}
          className={`inline-flex h-7 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 text-xs font-medium transition-colors ${
            showMetaDrawer
              ? "border-[#1B365D] bg-[#1B365D] text-white"
              : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
          }`}
        >
          <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>출처 입력 · 내 자료 저장</span>
        </button>
      </div>

      {/* Inline Metadata & Save Drawer */}
      {showMetaDrawer && (
        <div className="border-b border-slate-200 bg-[#F4F6F9] px-4 py-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">
              직접 넣은 자료의 출처 정보 (인용구 자동 생성과 연동됩니다)
            </span>
            <button
              type="button"
              onClick={() => setShowMetaDrawer(false)}
              aria-label="출처 입력 닫기"
              className="cursor-pointer rounded p-0.5 text-slate-500 hover:text-slate-800"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <input
              type="text"
              value={citationMeta.title}
              onChange={(e) =>
                onCitationMetaChange({ ...citationMeta, title: e.target.value })
              }
              placeholder="자료 제목"
              aria-label="자료 제목"
              className="col-span-2 h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-[#1B365D] focus:outline-none"
            />
            <input
              type="text"
              value={citationMeta.author}
              onChange={(e) =>
                onCitationMetaChange({ ...citationMeta, author: e.target.value })
              }
              placeholder="저자"
              aria-label="저자"
              className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-[#1B365D] focus:outline-none"
            />
            <input
              type="text"
              value={citationMeta.year}
              onChange={(e) =>
                onCitationMetaChange({ ...citationMeta, year: e.target.value })
              }
              placeholder="연도 (예: 2025)"
              aria-label="출판 연도"
              className="font-mono-tabular h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-[#1B365D] focus:outline-none"
            />
            <input
              type="text"
              value={citationMeta.publisherOrJournal}
              onChange={(e) =>
                onCitationMetaChange({
                  ...citationMeta,
                  publisherOrJournal: e.target.value,
                })
              }
              placeholder="학술지 또는 출판사"
              aria-label="학술지 또는 출판사"
              className="col-span-2 h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-[#1B365D] focus:outline-none"
            />
            <input
              type="text"
              value={citationMeta.pages}
              onChange={(e) =>
                onCitationMetaChange({ ...citationMeta, pages: e.target.value })
              }
              placeholder="페이지 (예: 12-18)"
              aria-label="페이지 범위"
              className="font-mono-tabular h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-[#1B365D] focus:outline-none"
            />
            {selectedCustom ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSaveCurrentMaterial(true)}
                  className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md bg-[#1B365D] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#142947]"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>덮어쓰기</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveCurrentMaterial(false)}
                  className="inline-flex h-8 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-[#1B365D]/30 bg-white px-2.5 text-xs font-semibold text-[#1B365D] transition-colors hover:bg-[#1B365D]/5"
                >
                  새로 저장
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleSaveCurrentMaterial(false)}
                className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-[#1B365D] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#142947]"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>내 자료 목록에 저장</span>
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            {isCloudSynced
              ? "로그인된 계정의 클라우드 자료실에 안전하게 동기화됩니다."
              : "로그인하면 직접 넣은 자료를 여러 기기에서 이어서 불러올 수 있습니다."}
          </p>
        </div>
      )}

      {/* Upload / Save Notice */}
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

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 max-h-[520px]">
        {viewMode === "edit" ? (
          <div className="flex h-full flex-col gap-2">
            <textarea
              ref={textareaRef}
              value={sourceText}
              onChange={(e) => onSourceChange(e.target.value)}
              placeholder="참고 논문, 도서 발췌문, 강의 자료 등 검증의 기준이 되는 1차 문헌 원문을 직접 붙여넣거나 PDF·Word(.docx)·TXT 파일을 이 영역에 끌어다 놓으세요."
              aria-label="1차 문헌 원문 입력창"
              className={`h-full min-h-[360px] w-full resize-none rounded-lg border border-slate-200 bg-[#F4F6F9]/50 p-4 text-[15px] leading-[1.75] text-slate-800 placeholder:text-slate-400 focus:border-[#1B365D] focus:bg-white focus:outline-none ${
                isSerif ? "font-academic-serif" : ""
              }`}
            />
            <p className="text-xs text-slate-500">
              Tip: 파일을 드래그 앤 드롭하면 텍스트가 자동 추출되며, PDF는{" "}
              <span className="font-mono-tabular">[p.1]</span> 페이지 번호가
              자동으로 부여됩니다.
            </p>
          </div>
        ) : paragraphs.length === 0 ? (
          <div className="flex h-full min-h-[340px] flex-col items-center justify-center text-center text-slate-500">
            <p className="text-sm font-medium text-slate-700">
              입력된 1차 문헌이 없습니다.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              &lsquo;원문 편집&rsquo;으로 전환해 직접 입력하거나 PDF · Word ·
              TXT 파일을 불러오세요.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleStartBlankClick}
                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                직접 입력하기
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer rounded-lg bg-[#1B365D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#142947]"
              >
                파일 불러오기
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {paragraphs.map((para) => {
              const isFocused = activeParagraphIndex === para.index;
              return (
                <div
                  key={para.index}
                  ref={(el) => {
                    paragraphRefs.current[para.index] = el;
                  }}
                  className={`rounded-lg border p-4 transition-all duration-200 ${
                    isFocused
                      ? "border-[#1B365D] bg-[#1B365D]/[0.04] ring-2 ring-[#1B365D]/15"
                      : "border-slate-200/80 bg-[#F4F6F9]/40"
                  }`}
                >
                  <div className="mb-2 flex items-center gap-2 text-xs">
                    <span
                      className={`font-mono-tabular font-semibold ${
                        isFocused ? "text-[#1B365D]" : "text-slate-500"
                      }`}
                    >
                      문단 {para.index}
                    </span>
                    {para.pageTag && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono-tabular text-slate-500">
                          {para.pageTag}
                        </span>
                      </>
                    )}
                    {isFocused && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-semibold text-[#1B365D]">
                          선택된 문장 근거 위치
                        </span>
                      </>
                    )}
                  </div>
                  <p
                    className={`text-[15px] leading-[1.8] text-slate-800 ${
                      isSerif ? "font-academic-serif" : ""
                    }`}
                  >
                    {isFocused
                      ? renderHighlightedParagraph(para.text, activeQuote)
                      : para.text}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
