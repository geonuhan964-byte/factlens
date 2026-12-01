import { useState } from "react";
import {
  ArrowLeft,
  BookMarked,
  Check,
  Copy,
  FileText,
  Globe,
  Plus,
  Quote,
  Trash2,
} from "lucide-react";
import type {
  CitationMetadata,
  CitationStyle,
  DocumentType,
  SampleDocument,
  SavedCitationItem,
} from "../types/factlens";
import { formatCitation, formatInTextCitation } from "../utils/citation";

interface CitationPageProps {
  citationMeta: CitationMetadata;
  onCitationMetaChange: (next: CitationMetadata) => void;
  savedCitations: SavedCitationItem[];
  onAddSavedCitation: (item: SavedCitationItem) => void;
  onRemoveSavedCitation: (id: string) => void;
  onClearSavedCitations: () => void;
  samples: SampleDocument[];
  onBackToWorkspace: () => void;
}

const STYLE_INFO: Array<{
  style: CitationStyle;
  name: string;
  usage: string;
}> = [
  {
    style: "APA",
    name: "APA 7판",
    usage: "사회과학 · 심리학 · 교육학 · 경영학",
  },
  {
    style: "MLA",
    name: "MLA 9판",
    usage: "영문학 · 어문학 · 문화연구",
  },
  {
    style: "Footnote",
    name: "Chicago 각주",
    usage: "역사학 · 철학 · 인문학 각주 표기",
  },
  {
    style: "KCI",
    name: "KCI 학술지 표준",
    usage: "국내 학회지 · 대학 교양/전공 리포트",
  },
];

export function CitationPage({
  citationMeta,
  onCitationMetaChange,
  savedCitations,
  onAddSavedCitation,
  onRemoveSavedCitation,
  onClearSavedCitations,
  samples,
  onBackToWorkspace,
}: CitationPageProps) {
  const [paragraphRef, setParagraphRef] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);

  const docType: DocumentType = citationMeta.docType ?? "journal";
  const parsedParaNum =
    paragraphRef.trim() && Number(paragraphRef) > 0
      ? Number(paragraphRef)
      : undefined;

  const handleCopyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleCopyAll = async () => {
    if (savedCitations.length === 0) return;
    const bundle = savedCitations.map((item) => item.formatted).join("\n\n");
    await navigator.clipboard.writeText(bundle);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 1800);
  };

  const handleLoadSampleMeta = (sampleId: string) => {
    const found = samples.find((s) => s.id === sampleId);
    if (!found) return;
    onCitationMetaChange({
      ...found.citation,
      docType: found.id === "orwell-1984" ? "book" : "journal",
      volumeIssue: found.id === "orwell-1984" ? "" : undefined,
    });
  };

  const handleAddToList = (style: CitationStyle) => {
    const formatted = formatCitation(citationMeta, style, parsedParaNum);
    const inText = formatInTextCitation(citationMeta, style, parsedParaNum);
    onAddSavedCitation({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      style,
      formatted,
      inText,
      title: citationMeta.title || "제목 미상 문헌",
    });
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
            학술 인용구 & 참고문헌 생성기
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            문헌 유형에 맞는 서지 정보를 입력하면 APA, MLA, Chicago 각주, KCI
            양식과 본문 내 인용 표기를 동시에 생성합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">
            샘플 서지 불러오기:
          </span>
          {samples.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => handleLoadSampleMeta(s.id)}
              className="cursor-pointer whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#1B365D]/40 hover:text-[#1B365D]"
            >
              {s.discipline}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-Column Builder */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left 7 Cols: Input Form + All 4 Style Previews */}
        <div className="space-y-5 lg:col-span-7">
          {/* Bibliography Form Card */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <BookMarked
                  className="h-4 w-4 text-[#1B365D]"
                  aria-hidden="true"
                />
                <h2 className="text-base font-semibold text-slate-900">
                  1차 문헌 서지 정보 입력
                </h2>
              </div>

              {/* Document Type Selector */}
              <div
                role="group"
                aria-label="문헌 유형 선택"
                className="flex items-center rounded-lg bg-[#F4F6F9] p-1"
              >
                {(
                  [
                    { key: "journal", label: "학술 논문", Icon: FileText },
                    { key: "book", label: "단행본/도서", Icon: BookMarked },
                    { key: "web", label: "웹 보고서", Icon: Globe },
                  ] as const
                ).map(({ key, label, Icon }) => {
                  const active = docType === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        onCitationMetaChange({ ...citationMeta, docType: key })
                      }
                      className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        active
                          ? "bg-white text-[#1B365D] shadow-xs font-semibold"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pg-author"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  저자 / 역자
                </label>
                <input
                  id="pg-author"
                  type="text"
                  value={citationMeta.author}
                  onChange={(e) =>
                    onCitationMetaChange({
                      ...citationMeta,
                      author: e.target.value,
                    })
                  }
                  placeholder="예: 김도현, 이수진"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-[#F4F6F9]/50 px-3 text-sm text-slate-800 focus:border-[#1B365D] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="pg-year"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  발행 연도
                </label>
                <input
                  id="pg-year"
                  type="text"
                  value={citationMeta.year}
                  onChange={(e) =>
                    onCitationMetaChange({
                      ...citationMeta,
                      year: e.target.value,
                    })
                  }
                  placeholder="예: 2025"
                  className="font-mono-tabular h-9 w-full rounded-lg border border-slate-200 bg-[#F4F6F9]/50 px-3 text-sm text-slate-800 focus:border-[#1B365D] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="pg-title"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  {docType === "book"
                    ? "도서명"
                    : docType === "web"
                      ? "웹 문서 / 보고서 제목"
                      : "논문 제목"}
                </label>
                <input
                  id="pg-title"
                  type="text"
                  value={citationMeta.title}
                  onChange={(e) =>
                    onCitationMetaChange({
                      ...citationMeta,
                      title: e.target.value,
                    })
                  }
                  placeholder="문헌의 전체 제목을 입력하세요"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-[#F4F6F9]/50 px-3 text-sm text-slate-800 focus:border-[#1B365D] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="pg-pub"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  {docType === "book"
                    ? "출판사"
                    : docType === "web"
                      ? "기관 / 사이트명"
                      : "학술지명"}
                </label>
                <input
                  id="pg-pub"
                  type="text"
                  value={citationMeta.publisherOrJournal}
                  onChange={(e) =>
                    onCitationMetaChange({
                      ...citationMeta,
                      publisherOrJournal: e.target.value,
                    })
                  }
                  placeholder={
                    docType === "book"
                      ? "예: 문예출판사"
                      : "예: 한국정보과학회논문지"
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-[#F4F6F9]/50 px-3 text-sm text-slate-800 focus:border-[#1B365D] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="pg-pages"
                    className="mb-1 block text-xs font-medium text-slate-600"
                  >
                    페이지
                  </label>
                  <input
                    id="pg-pages"
                    type="text"
                    value={citationMeta.pages}
                    onChange={(e) =>
                      onCitationMetaChange({
                        ...citationMeta,
                        pages: e.target.value,
                      })
                    }
                    placeholder="214-228"
                    className="font-mono-tabular h-9 w-full rounded-lg border border-slate-200 bg-[#F4F6F9]/50 px-3 text-sm text-slate-800 focus:border-[#1B365D] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pg-para"
                    className="mb-1 block text-xs font-medium text-slate-600"
                  >
                    문단 번호 (선택)
                  </label>
                  <input
                    id="pg-para"
                    type="number"
                    min={1}
                    value={paragraphRef}
                    onChange={(e) => setParagraphRef(e.target.value)}
                    placeholder="예: 2"
                    className="font-mono-tabular h-9 w-full rounded-lg border border-slate-200 bg-[#F4F6F9]/50 px-3 text-sm text-slate-800 focus:border-[#1B365D] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="pg-vol"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  권·호 (선택)
                </label>
                <input
                  id="pg-vol"
                  type="text"
                  value={citationMeta.volumeIssue ?? ""}
                  onChange={(e) =>
                    onCitationMetaChange({
                      ...citationMeta,
                      volumeIssue: e.target.value,
                    })
                  }
                  placeholder="예: 52(3)"
                  className="font-mono-tabular h-9 w-full rounded-lg border border-slate-200 bg-[#F4F6F9]/50 px-3 text-sm text-slate-800 focus:border-[#1B365D] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="pg-doi"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  DOI 또는 URL (선택)
                </label>
                <input
                  id="pg-doi"
                  type="text"
                  value={citationMeta.doiOrUrl ?? ""}
                  onChange={(e) =>
                    onCitationMetaChange({
                      ...citationMeta,
                      doiOrUrl: e.target.value,
                    })
                  }
                  placeholder="https://doi.org/..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-[#F4F6F9]/50 px-3 text-sm text-slate-800 focus:border-[#1B365D] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Simultaneous Style Output Matrix */}
          <section className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
            <div className="px-5 py-4 sm:px-6">
              <h2 className="text-base font-semibold text-slate-900">
                양식별 실시간 인용구 변환 결과
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                본문 내 인용(In-text)과 참고문헌 목록을 바로 복사하거나 우측
                목록에 담아 일괄 관리할 수 있습니다.
              </p>
            </div>

            {STYLE_INFO.map(({ style, name, usage }) => {
              const formatted = formatCitation(
                citationMeta,
                style,
                parsedParaNum
              );
              const inText = formatInTextCitation(
                citationMeta,
                style,
                parsedParaNum
              );
              const fullKey = `${style}-full`;
              const inlineKey = `${style}-inline`;

              return (
                <div key={style} className="p-5 sm:px-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-[#1B365D] text-sm">
                        {name}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-slate-500">{usage}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddToList(style)}
                      className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-[#1B365D]/30 bg-white px-2.5 py-1 text-xs font-semibold text-[#1B365D] transition-colors hover:bg-[#1B365D]/5"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>목록에 추가</span>
                    </button>
                  </div>

                  {/* Full Reference */}
                  <div className="flex flex-col gap-2 rounded-lg bg-[#F4F6F9] p-3.5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <span className="block text-[11px] font-medium text-slate-500">
                        참고문헌 / 각주 표기
                      </span>
                      <p className="mt-1 text-sm leading-relaxed text-slate-800 break-keep">
                        {formatted}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyText(fullKey, formatted)}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 self-start whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {copiedKey === fullKey ? (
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

                  {/* In-Text Citation */}
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                    <div className="min-w-0 truncate">
                      <span className="font-medium text-slate-500 mr-2">
                        본문 내 괄호 인용:
                      </span>
                      <span className="font-mono-tabular font-medium text-slate-800">
                        {inText}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyText(inlineKey, inText)}
                      className="shrink-0 cursor-pointer whitespace-nowrap text-xs font-semibold text-[#1B365D] hover:underline"
                    >
                      {copiedKey === inlineKey ? "복사 완료" : "본문 표기 복사"}
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        </div>

        {/* Right 5 Cols: Saved Bibliography Builder */}
        <aside className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5 lg:sticky lg:top-24">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Quote className="h-4 w-4 text-[#1B365D]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-slate-900">
                  내 참고문헌 목록
                </h2>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono-tabular text-xs font-semibold text-slate-600">
                  {savedCitations.length}건
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                과제 말미에 붙일 참고문헌을 모아 한 번에 복사하세요.
              </p>
            </div>

            {savedCitations.length > 0 && (
              <button
                type="button"
                onClick={onClearSavedCitations}
                className="cursor-pointer whitespace-nowrap text-xs font-medium text-slate-500 hover:text-[#991B1B]"
              >
                전체 비우기
              </button>
            )}
          </div>

          {savedCitations.length === 0 ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-lg bg-[#F4F6F9] px-5 py-8 text-center">
              <p className="text-sm font-medium text-slate-700">
                저장된 참고문헌이 없습니다
              </p>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
                좌측에서 원하는 인용 스타일의 [+ 목록에 추가] 버튼을 누르면
                이곳에 참고문헌 목록이 누적됩니다.
              </p>
              <button
                type="button"
                onClick={() => handleAddToList("APA")}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1B365D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#142947]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>현재 문헌 APA 형식으로 추가</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
                {savedCitations.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-slate-200 bg-[#F4F6F9]/60 p-3.5"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono-tabular font-semibold text-[#1B365D]">
                        #{idx + 1} ·{" "}
                        {item.style === "Footnote" ? "각주" : item.style}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveSavedCitation(item.id)}
                        aria-label="참고문헌 삭제"
                        className="cursor-pointer rounded p-1 text-slate-400 hover:bg-white hover:text-[#991B1B]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="text-[13px] leading-relaxed text-slate-800 break-keep">
                      {item.formatted}
                    </p>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCopyAll}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#1B365D] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#142947]"
              >
                {copiedAll ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>전체 참고문헌 목록 복사 완료</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>
                      전체 참고문헌 일괄 복사 ({savedCitations.length}건)
                    </span>
                  </>
                )}
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
