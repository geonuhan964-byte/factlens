import { useState } from "react";
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  ChevronDown,
  FileCheck2,
  HelpCircle,
  Play,
  Quote,
  Scale,
  ScanSearch,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type { AppPage } from "../types/factlens";

interface CoverPageProps {
  onStartDemo: () => void;
  onNavigate: (page: AppPage) => void;
  isScanning: boolean;
}

const BASE_URL = import.meta.env.BASE_URL.replace(/\/?$/, "/");

const COVER_IMAGE_PATH = `${BASE_URL}src/assets/images/factlens_academic_cover_1795494254554.jpg`;
const ANNOTATION_IMAGE_PATH = `${BASE_URL}src/assets/images/factlens_source_annotation_1796050203123.jpg`;
const CITATION_IMAGE_PATH = `${BASE_URL}src/assets/images/factlens_citation_desk_1796050202920.jpg`;

const PAGE_DIRECTORY: Array<{
  num: string;
  page: AppPage;
  title: string;
  description: string;
  actionLabel: string;
  Icon: typeof ScanSearch;
}> = [
  {
    num: "01",
    page: "workspace",
    title: "크로스체크 에디터",
    description:
      "좌측 1차 문헌과 우측 AI 초안을 나란히 두고 문장별 일치·유추·왜곡 상태를 실시간으로 스캔합니다.",
    actionLabel: "에디터 열기",
    Icon: ScanSearch,
  },
  {
    num: "02",
    page: "report",
    title: "상세 검증 리포트",
    description:
      "판별 사유와 대조 원문을 문장별로 집중 검토하고 원클릭 수정 제안으로 초안을 즉시 교정합니다.",
    actionLabel: "리포트 보기",
    Icon: FileCheck2,
  },
  {
    num: "03",
    page: "citations",
    title: "학술 인용구 생성",
    description:
      "APA · MLA · Chicago 각주 · KCI 양식의 참고문헌과 본문 내 인용 표기를 자동 생성해 모아둡니다.",
    actionLabel: "인용구 만들기",
    Icon: Quote,
  },
  {
    num: "04",
    page: "guide",
    title: "검증 기준 안내",
    description:
      "신호등 3단계 판별 기준, 검증 모드별 엄격도 차이, 신뢰도 점수 산출 공식을 확인합니다.",
    actionLabel: "기준 살펴보기",
    Icon: Scale,
  },
];

const USE_CASES: Array<{
  num: string;
  tag: string;
  title: string;
  description: string;
  highlight: string;
  imagePath: string;
  imageAlt: string;
  targetPage: AppPage;
  ctaLabel: string;
}> = [
  {
    num: "CASE 01",
    tag: "인문·문학 리포트",
    title: "원전 발췌문과 AI 요약의 연도·고유명사 대조",
    description:
      "조지 오웰 《1984》의 탈고·출간 연도나 작중 용어(신어, 이중사고)를 AI가 임의로 혼동해 작성했는지 1차 문헌 문단과 직접 대조합니다.",
    highlight: "원문 문단 자동 스크롤 포커싱",
    imagePath: ANNOTATION_IMAGE_PATH,
    imageAlt:
      "형광펜으로 주석이 달린 인쇄 논문과 팩트 검증 노트가 놓인 학술 책상",
    targetPage: "workspace",
    ctaLabel: "에디터에서 원문 대조하기",
  },
  {
    num: "CASE 02",
    tag: "PDF·논문 & 참고문헌",
    title: "수업 PDF 업로드부터 4대 학술 인용구 완성까지",
    description:
      "강의 자료 PDF나 Word(.docx) 초안을 끌어다 놓으면 페이지 번호([p.1])를 자동 인식해 검증하고, 검증된 출처 메타데이터를 APA·MLA·KCI 양식으로 즉시 변환합니다.",
    highlight: "PDF · DOCX 직접 업로드 및 인용구 저장",
    imagePath: CITATION_IMAGE_PATH,
    imageAlt:
      "참고문헌 카드와 태블릿 교정본이 가지런히 정리된 연구자 작업 책상",
    targetPage: "citations",
    ctaLabel: "인용구 생성기 살펴보기",
  },
];

const PREVIEW_SENTENCES: Array<{
  symbol: string;
  label: string;
  statusClass: string;
  text: string;
  reason: string;
  revision?: string;
}> = [
  {
    symbol: "!",
    label: "할루시네이션",
    statusClass: "bg-[#FEE2E2] text-[#991B1B]",
    text: "조지 오웰의 대표작 《1984》는 1984년에 완성되어 출간된 미래 예측 소설이다.",
    reason:
      "원문 1문단에는 '1948년에 탈고 · 1949년 6월 출간'으로 명시되어 있어 출간 연도 왜곡이 발생했습니다.",
    revision:
      "조지 오웰의 대표작 《1984》는 1948년에 탈고되어 1949년 6월 초판이 출간된 디스토피아 소설이다.",
  },
  {
    symbol: "△",
    label: "유추/해석",
    statusClass: "bg-[#FEF9C3] text-[#854D0E]",
    text: "이 작품은 현대 디지털 플랫폼의 개인정보 수집 알고리즘을 직접적으로 비판한다.",
    reason:
      "원문의 감시 사회 개념에서 확장한 해석으로, 디지털 알고리즘에 대한 직접 언급은 원문에 없습니다.",
  },
  {
    symbol: "✓",
    label: "원문 일치",
    statusClass: "bg-[#DCFCE7] text-[#166534]",
    text: "작중 전체주의 정권은 신어(Newspeak)를 보급하여 시민의 사고 범위를 통제한다.",
    reason: "원문 2문단의 '신어(Newspeak)를 통해 사유의 범위 자체를 축소한다'와 정확히 일치합니다.",
  },
];

const FAQ_ITEMS: Array<{
  question: string;
  answer: string;
}> = [
  {
    question:
      "Q1. AI가 써 준 리포트를 그대로 내지 않고 왜 팩트렌즈로 대조해야 하나요?",
    answer:
      "생성형 AI는 문장을 유창하게 구성하는 과정에서 1차 문헌에 없는 출간 연도, 수치, 인용구를 그럴듯하게 지어내는 할루시네이션을 일으킬 수 있습니다. 팩트렌즈는 과제 제출 전 학생이 직접 원문 문단과 AI 초안을 문장 단위로 검증해 사실 오류와 표절·왜곡 위험을 스스로 책임 있게 교정하도록 돕습니다.",
  },
  {
    question:
      "Q2. 샘플 텍스트 외에 내 수업 PDF나 Word 논문 파일도 직접 넣을 수 있나요?",
    answer:
      "네. 크로스체크 에디터 좌측 [1차 문헌]과 우측 [AI 생성 초안] 패널 모두 PDF(.pdf), Word(.docx), 텍스트(.txt, .md, .csv) 파일 드래그 앤 드롭 업로드를 지원합니다. PDF는 페이지 태그([p.1])가 자동 부여되며, 출처 정보를 입력해 브라우저 내 자료 목록에 저장할 수 있습니다.",
  },
  {
    question:
      "Q3. ‘엄격한 원문 대조’와 ‘논리적 유추 허용’ 모드는 무엇이 다른가요?",
    answer:
      "‘엄격한 원문 대조’는 원문에 직접 명시된 사실만 일치(✓)로 인정하고 확장 해석이나 추론은 유추(△) 또는 왜곡(!)으로 엄격히 분류합니다. ‘논리적 유추 허용’은 원문 맥락상 자연스러운 요약은 관대하게 평가하되, 연도·수치·사실관계를 날조한 문장은 동일하게 할루시네이션(!)으로 판별합니다.",
  },
  {
    question:
      "Q4. 공개 웹사이트에서 방문자가 AI 검증을 쓸 때 사용량 제한이 있나요?",
    answer:
      "네. 실시간 Gemini AI 검증은 방문자당 과도한 API 호출과 비용 발생을 막기 위해 서버 측에서 IP 기준 15분당 최대 10회, 일일 전체 200회 안전 상한 및 입력 길이 제한(원문 15,000자 · 초안 5,000자)을 적용하고 있으며, 동일 문장 재검증은 캐시로 처리됩니다. 시연·테스트 목적이라면 API 호출이 전혀 발생하지 않는 ‘데모 데이터로 즉시 시연’ 버튼을 횟수 제한 없이 이용하실 수 있습니다.",
  },
  {
    question: "Q5. 회원가입 및 로그인을 하면 어떤 데이터가 저장되나요?",
    answer:
      "로그인하지 않아도 표지, 크로스체크 에디터, 상세 리포트, 인용구 생성, 기준 안내 페이지를 모두 이용할 수 있습니다. Google 계정 또는 이메일로 로그인하면 학술 인용구 생성기에서 저장한 참고문헌 목록이 계정에 안전하게 동기화되어 다른 기기에서도 이어서 확인할 수 있습니다.",
  },
];

export function CoverPage({
  onStartDemo,
  onNavigate,
  isScanning,
}: CoverPageProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const [annotationImgError, setAnnotationImgError] = useState(false);
  const [citationImgError, setCitationImgError] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number>(0);

  return (
    <div className="space-y-10">
      {/* Section 1: Main Cover Hero */}
      <section
        aria-label="팩트렌즈 서비스 표지"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7 lg:p-10">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                <span className="font-semibold text-[#1B365D]">FactLens</span>
                <span aria-hidden="true">·</span>
                <span>대학생 학술 리포트 1차 문헌 대조</span>
                <span aria-hidden="true">·</span>
                <span>AI 할루시네이션 실시간 검증</span>
              </div>

              <h1
                className="mt-5 font-bold tracking-tight text-slate-900 text-balance"
                style={{
                  fontSize: "clamp(1.85rem, 3.2vw, 2.75rem)",
                  lineHeight: 1.2,
                }}
              >
                1차 문헌을 근거로,
                <br />
                AI 초안의 사실 여부를 한눈에 검증하세요.
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                참고 논문과 도서 발췌문을 기준으로 생성형 AI가 작성한 리포트
                초안을 문장 단위로 교차 대조합니다. 수치·연도·인명 왜곡을 즉시
                탐지하고 정확한 학술 인용구까지 한 번에 완성할 수 있습니다.
              </p>
            </div>

            <div className="mt-8 space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onStartDemo}
                  disabled={isScanning}
                  className="inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[#1B365D] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#142947] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>데모 데이터로 바로 체험하기</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate("workspace")}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <span>크로스체크 에디터 시작</span>
                  <ArrowRight className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span>문장 단위 3단계 신호등 스캔</span>
                <span aria-hidden="true">·</span>
                <span>원문 문단 자동 스크롤 포커싱</span>
                <span aria-hidden="true">·</span>
                <span>APA · MLA · Chicago 각주 · KCI 지원</span>
              </div>
            </div>
          </div>

          <div className="relative min-h-[260px] border-t border-slate-200 bg-[#1B365D]/5 lg:col-span-5 lg:min-h-[380px] lg:border-t-0 lg:border-l">
            {!heroImgError ? (
              <img
                src={COVER_IMAGE_PATH}
                alt="대학 도서관 책상 위에 펼쳐진 학술 서적과 노트북"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center bg-gradient-to-br from-[#1B365D]/10 via-[#F4F6F9] to-slate-200 p-6 text-center">
                <BookOpenCheck
                  className="h-10 w-10 text-[#1B365D]"
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-semibold text-[#1B365D]">
                  FactLens Academic Cross-Check
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  1차 문헌 대조 및 AI 할루시네이션 검증 솔루션
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 2: Workspace Pages Directory */}
      <section aria-label="팩트렌즈 주요 페이지 안내" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              팩트렌즈 워크스페이스 구성
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              학술 검증의 각 단계가 독립된 전용 페이지로 구성되어 있습니다.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PAGE_DIRECTORY.map((item) => {
            const Icon = item.Icon;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => onNavigate(item.page)}
                className="group flex h-full cursor-pointer flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#1B365D]/40 hover:bg-slate-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-xs font-semibold text-[#1B365D]">
                      {item.num}
                    </span>
                    <Icon
                      className="h-4 w-4 text-slate-400 transition-colors group-hover:text-[#1B365D]"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#1B365D]">
                  <span>{item.actionLabel}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Academic Use Cases (Includes 2 additional original visual assets -> 3 total assets) */}
      <section aria-label="학술 활용 예시" className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 sm:text-lg">
            학술 과제에서의 실제 사용 예시
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            수업 에세이부터 학술 논문 요약, 참고문헌 정리까지 대학생 과제 흐름에 맞춰 설계했습니다.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {USE_CASES.map((item, index) => {
            const hasImgErr = index === 0 ? annotationImgError : citationImgError;
            const setImgErr =
              index === 0 ? setAnnotationImgError : setCitationImgError;

            return (
              <article
                key={item.num}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <div className="aspect-[16/10] w-full overflow-hidden border-b border-slate-200 bg-[#F4F6F9]">
                  {!hasImgErr ? (
                    <img
                      src={item.imagePath}
                      alt={item.imageAlt}
                      referrerPolicy="no-referrer"
                      onError={() => setImgErr(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1B365D]/10 to-slate-200 p-6 text-center">
                      <BookOpenCheck
                        className="h-8 w-8 text-[#1B365D]"
                        aria-hidden="true"
                      />
                      <span className="mt-2 text-xs font-semibold text-[#1B365D]">
                        {item.title}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono-tabular font-semibold text-[#1B365D]">
                        {item.num}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.tag}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-700 font-medium">
                        {item.highlight}
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-base font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => onNavigate(item.targetPage)}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#1B365D] hover:underline"
                    >
                      <span>{item.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 4: Concrete Verification Result Preview */}
      <section
        aria-label="실제 검증 결과 예시"
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span className="font-semibold text-[#1B365D]">
                검증 결과 미리보기
              </span>
              <span aria-hidden="true">·</span>
              <span>샘플 문헌: 조지 오웰 《1984》 발췌문</span>
            </div>
            <h2 className="mt-1.5 text-base font-bold text-slate-900 sm:text-lg">
              AI 초안의 거짓 연도를 잡아내고 원문 기반으로 교정하는 과정
            </h2>
          </div>

          <button
            type="button"
            onClick={onStartDemo}
            disabled={isScanning}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 self-start whitespace-nowrap rounded-lg bg-[#1B365D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#142947] disabled:opacity-60 sm:self-auto"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>이 예시를 에디터에서 직접 실행</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Primary Source Reference */}
          <div className="rounded-xl border border-slate-200 bg-[#F4F6F9]/70 p-5 lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-[#1B365D]">
                  1차 문헌 원문 (기준 데이터)
                </span>
                <span className="font-mono-tabular">문단 1 · 2</span>
              </div>
              <p className="font-academic-serif mt-3 text-sm leading-[1.85] text-slate-800">
                &ldquo;조지 오웰의 《1984》는 제2차 세계대전 직후인{" "}
                <mark className="rounded-xs bg-[#1B365D]/15 px-1 py-0.5 font-semibold text-[#1B365D]">
                  1948년에 탈고된 디스토피아 소설로, 1949년 6월 세커 앤드 워버그에서
                  초판이 출간되었다.
                </mark>
                &rdquo;
              </p>
              <p className="font-academic-serif mt-3 text-sm leading-[1.85] text-slate-700">
                &ldquo;작중 당국은 신어(Newspeak)를 보급하여 반체제적 개념을
                언어로 표현할 수 없도록 사유의 범위 자체를 축소한다.&rdquo;
              </p>
            </div>

            <div className="mt-5 border-t border-slate-200/80 pt-3 flex items-center justify-between text-xs">
              <span className="text-slate-500">교정 전 신뢰도 점수</span>
              <div className="flex items-center gap-2 font-mono-tabular">
                <span className="font-semibold text-[#991B1B]">52%</span>
                <span aria-hidden="true" className="text-slate-400">
                  →
                </span>
                <span className="font-semibold text-[#166534]">
                  원클릭 수정 후 100%
                </span>
              </div>
            </div>
          </div>

          {/* Right: Sentence-by-sentence Scanner Output */}
          <div className="space-y-3 lg:col-span-7">
            {PREVIEW_SENTENCES.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono-tabular font-semibold ${item.statusClass}`}
                  >
                    <span>[{item.symbol}]</span>
                    <span>{item.label}</span>
                  </span>
                  <span className="text-slate-800 font-medium leading-relaxed">
                    {item.text}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-600">
                  판별 사유: {item.reason}
                </p>

                {item.revision && (
                  <div className="flex items-start gap-2 rounded-lg border border-[#166534]/20 bg-[#DCFCE7]/40 px-3 py-2 text-xs text-[#166534]">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-semibold">원클릭 수정 제안: </strong>
                      {item.revision}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: FAQ Accordion */}
      <section aria-label="자주 묻는 질문" className="space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-[#1B365D]" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              자주 묻는 질문 (FAQ)
            </h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              학술 검증 방식, 파일 업로드, 공개 AI 사용량 보호 정책에 대한 안내입니다.
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50"
                >
                  <span className="text-sm font-semibold text-slate-900">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                      isOpen ? "rotate-180 text-[#1B365D]" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 bg-[#F4F6F9]/50 px-5 py-4 text-sm leading-relaxed text-slate-600">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 6: Credits & Transparency (AI Usage, Visual Assets, Sources, Ethics) */}
      <section
        aria-label="Credits 및 출처 안내"
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#1B365D]" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              Credits · AI 사용 내역 및 출처
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            투명한 AI 활용 · 학술 윤리 준수
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold text-[#1B365D]">
              1. 실시간 AI 검증 엔진
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              문장별 사실 대조 및 판별 사유 분석에{" "}
              <span className="font-medium text-slate-800">Google Gemini</span>{" "}
              모델을 서버 측 프록시(/api/cross-check)로 호출합니다. API 키는
              브라우저에 노출되지 않습니다.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-bold text-[#1B365D]">
              2. 공개 전 AI 사용량 보호
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              방문자 과금 남용 방지를 위해 IP 기준{" "}
              <span className="font-mono-tabular font-medium text-slate-800">
                15분당 10회
              </span>{" "}
              · 일일 안전 상한 · 글자 수 제한(원문 15,000자 / 초안 5,000자) ·
              클라이언트 캐싱 및 무과금 데모 모드를 제공합니다.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-bold text-[#1B365D]">
              3. 시각 창작물 및 문헌 출처
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              본 페이지의 에디토리얼 일러스트 3점(도서관 책상, 주석 논문,
              인용구 데스크)은 서비스 전용으로 제작된 AI 생성 이미지이며,
              예시 원문은 조지 오웰 《1984》(1949) 교육용 발췌 요약 및
              학술 시연 초록을 사용했습니다.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-bold text-[#1B365D]">
              4. 학술 윤리 및 인용 원칙
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              팩트렌즈는 과제 대필 도구가 아니라 1차 문헌 근거 확인과 정확한
              출전 표기(APA 7th · MLA 9th · Chicago 17th · KCI)를 돕는
              검증 보조 솔루션입니다.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F4F6F9] px-4 py-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <ShieldAlert
              className="h-4 w-4 shrink-0 text-[#1B365D]"
              aria-hidden="true"
            />
            <span>
              API 사용량 부담 없이 과제 시연만 원하신다면{" "}
              <strong className="text-slate-800">데모 데이터로 바로 체험하기</strong>
              를 이용해 주세요.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("guide")}
            className="cursor-pointer font-semibold text-[#1B365D] hover:underline whitespace-nowrap"
          >
            검증 기준 안내 보기 →
          </button>
        </div>
      </section>
    </div>
  );
}
