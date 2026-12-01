import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  HelpCircle,
  Play,
  Scale,
  ShieldAlert,
} from "lucide-react";

interface GuidePageProps {
  onBackToWorkspace: () => void;
  onRunDemoAndGoWorkspace: () => void;
}

const HALLUCINATION_PATTERNS = [
  {
    number: "01",
    title: "연도 및 수치 변형",
    wrong: "조지 오웰은 1984년 주라 섬에서 『1984』 원고를 완성하였다.",
    right: "조지 오웰은 1948년 주라 섬에서 『1984』 원고를 탈고하였다.",
    note: "작품 제목이나 인접 숫자에 AI가 현혹되어 집필 연도·통계 수치를 왜곡하는 대표적 오류입니다.",
  },
  {
    number: "02",
    title: "비교 주체 및 인과 역전",
    wrong: "자연과학 분야에서 인문사회 분야보다 유추형 환각이 1.8배 더 빈번했다.",
    right: "자연과학 분야보다 인문사회 분야에서 유추형 환각이 1.8배 높게 나타났다.",
    note: "문장 구조가 비슷해 보이지만 비교 방향(A > B vs B > A)이 정반대로 뒤바뀌는 치명적 오류입니다.",
  },
  {
    number: "03",
    title: "고유명사 · 기관명 혼동",
    wrong: "주인공 윈스턴 스미스는 애정부에서 과거 신문을 날조했다.",
    right: "주인공 윈스턴 스미스는 진리부(Ministry of Truth)에서 근무했다.",
    note: "원문 내 다른 부서명이나 유사 개념을 섞어 잘못 연결하는 문맥 혼선 현상입니다.",
  },
  {
    number: "04",
    title: "출처 없는 외삽 통계 생성",
    wrong: "이로 인해 대학 내 AI 표절 징계 건수가 매년 두 배씩 급증하고 있다.",
    right: "이는 학생들의 참고문헌 교차 검증 비율이 낮음을 보여준다.",
    note: "AI가 설득력을 높이기 위해 원문에 전혀 없는 정책 목표나 통계 추세를 임의로 지어내는 패턴입니다.",
  },
];

export function GuidePage({
  onBackToWorkspace,
  onRunDemoAndGoWorkspace,
}: GuidePageProps) {
  return (
    <div className="space-y-6">
      {/* Header */}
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
            팩트렌즈 검증 기준 및 신뢰도 산출 안내
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            AI 생성 학술 초안의 신호등 판별 체계, 정확도 점수 계산 방식, 검증
            모드별 차이를 확인하세요.
          </p>
        </div>

        <button
          type="button"
          onClick={onRunDemoAndGoWorkspace}
          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[#1B365D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#142947] sm:text-sm"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          <span>데모 데이터로 검증 체험하기</span>
        </button>
      </div>

      {/* Section 1: 3-Tier Traffic Light Criteria */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-slate-900">
            01. 신호등 3단계 문장 판별 기준
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            팩트렌즈는 초안의 모든 문장을 1차 문헌의 문단과 대조해 아래 3가지
            상태로 분류합니다.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Verified */}
          <div className="flex flex-col justify-between rounded-xl border border-[#166534]/20 bg-[#DCFCE7]/40 p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#166534]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>원문 일치 (Verified)</span>
                </span>
                <span className="font-mono-tabular text-xs font-semibold text-[#166534]">
                  신뢰도 가중치 100%
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-700">
                1차 문헌에 직접 명시된 사실, 수치, 연도, 고유명사 및 인과관계와
                초안 문장이 정확히 일치하는 상태입니다.
              </p>
              <div className="mt-3 rounded-lg bg-white/80 p-3 text-xs text-slate-700 border border-[#166534]/15">
                <span className="block font-semibold text-[#166534]">
                  권장 조치
                </span>
                <p className="mt-1">
                  과제나 논문 본문에 그대로 활용 가능하며, 연결된 문단 번호로
                  인용구를 바로 생성할 수 있습니다.
                </p>
              </div>
            </div>
          </div>

          {/* Inferred */}
          <div className="flex flex-col justify-between rounded-xl border border-[#854D0E]/20 bg-[#FEF9C3]/50 p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#854D0E]">
                  <HelpCircle className="h-4 w-4" aria-hidden="true" />
                  <span>유추 / 해석 (Inferred)</span>
                </span>
                <span className="font-mono-tabular text-xs font-semibold text-[#854D0E]">
                  신뢰도 가중치 55%
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-700">
                원문 맥락상 논리적으로 유추할 수는 있으나, 원문에 직접적인
                표현이 없거나 최상급 평가·현대적 확장이 덧붙여진 상태입니다.
              </p>
              <div className="mt-3 rounded-lg bg-white/80 p-3 text-xs text-slate-700 border border-[#854D0E]/15">
                <span className="block font-semibold text-[#854D0E]">
                  권장 조치
                </span>
                <p className="mt-1">
                  리포트의 주장을 학생 본인의 해석으로 분리하거나, 수정 제안을
                  반영해 원문 근거 범위 내로 표현을 절제하세요.
                </p>
              </div>
            </div>
          </div>

          {/* Hallucination */}
          <div className="flex flex-col justify-between rounded-xl border border-[#991B1B]/20 bg-[#FEE2E2]/45 p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#991B1B]">
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  <span>거짓 / 왜곡 (Hallucination)</span>
                </span>
                <span className="font-mono-tabular text-xs font-semibold text-[#991B1B]">
                  신뢰도 가중치 0%
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-700">
                원문에 전혀 존재하지 않는 사실·통계를 날조했거나, 원문의 연도,
                수치, 인명, 비교 방향을 잘못 기술한 상태입니다.
              </p>
              <div className="mt-3 rounded-lg bg-white/80 p-3 text-xs text-slate-700 border border-[#991B1B]/15">
                <span className="block font-semibold text-[#991B1B]">
                  권장 조치
                </span>
                <p className="mt-1">
                  학술 감점 및 연구 윤리 위반 위험이 높으므로 반드시 [원클릭 수정
                  반영] 또는 원문 확인 후 즉시 교정해야 합니다.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Trust Score Formula & Mode Comparison */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7">
          <div className="mb-4 flex items-center gap-2">
            <Scale className="h-4 w-4 text-[#1B365D]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">
              02. 검증 모드별 판별 기준 비교
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">판별 항목</th>
                  <th className="py-2.5 px-3 font-semibold text-[#1B365D]">
                    엄격한 원문 대조
                  </th>
                  <th className="py-2.5 pl-3 font-semibold text-slate-800">
                    논리적 유추 허용
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr>
                  <td className="py-3 pr-4 font-medium text-slate-900">
                    원문 요약 및 패러프레이징
                  </td>
                  <td className="py-3 px-3">
                    원문 어휘·사실과 1:1 대응 시 일치 처리
                  </td>
                  <td className="py-3 pl-3">
                    의미가 보존된 자연스러운 요약은 일치 허용
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-slate-900">
                    맥락 기반 추론 및 결론 도출
                  </td>
                  <td className="py-3 px-3">
                    직접 근거가 없으면 유추(노랑) 또는 왜곡 분류
                  </td>
                  <td className="py-3 pl-3">
                    타당한 범위 내 논리적 확장은 유추(노랑)로 관용
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-slate-900">
                    수치 · 연도 · 고유명사 오류
                  </td>
                  <td className="py-3 px-3 font-semibold text-[#991B1B]">
                    무조건 할루시네이션(빨강)
                  </td>
                  <td className="py-3 pl-3 font-semibold text-[#991B1B]">
                    무조건 할루시네이션(빨강)
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-slate-900">
                    추천 과제 유형
                  </td>
                  <td className="py-3 px-3">
                    선행연구 요약, 실험 결과 보고서, 인용 검증
                  </td>
                  <td className="py-3 pl-3">
                    비평 에세이, 문헌 종합 고찰, 토론 발제문
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <ShieldAlert
              className="h-4 w-4 text-[#1B365D]"
              aria-hidden="true"
            />
            <h2 className="text-base font-semibold text-slate-900">
              03. 전체 신뢰도 점수 산출 공식
            </h2>
          </div>

          <div className="rounded-lg bg-[#F4F6F9] p-4 font-mono-tabular text-xs text-slate-800">
            정확도(%) = (일치 문장 × 1.0 + 유추 문장 × 0.55) / 전체 문장 × 100
          </div>

          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-600">
            <li className="flex items-start gap-2">
              <span className="font-mono-tabular font-bold text-[#166534]">
                80% 이상:
              </span>
              <span>
                높은 문헌 일치도로, 유추 문장만 가볍게 검토 후 제출 가능한
                수준입니다.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-mono-tabular font-bold text-[#854D0E]">
                55% ~ 79%:
              </span>
              <span>
                부분 확인이 필요한 초안으로, 노랑·빨강 문장에 대한 수정 반영을
                권장합니다.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-mono-tabular font-bold text-[#991B1B]">
                55% 미만:
              </span>
              <span>
                사실 왜곡 비중이 높으므로 1차 문헌 대조와 전면 재작성이
                필요합니다.
              </span>
            </li>
          </ul>
        </section>
      </div>

      {/* Section 3: Common Academic AI Hallucination Patterns */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-slate-900">
            04. 대학생 리포트에서 자주 발견되는 AI 할루시네이션 4대 유형
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            실제 팩트렌즈 샘플 문헌에서 탐지되는 대표적 오류 사례입니다.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {HALLUCINATION_PATTERNS.map((item) => (
            <div
              key={item.number}
              className="rounded-xl border border-slate-200 p-4 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <span className="font-mono-tabular text-[#1B365D]">
                  {item.number}.
                </span>
                <span>{item.title}</span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="rounded-md bg-[#FEE2E2]/60 px-3 py-2 text-[#991B1B]">
                  <span className="font-semibold mr-1.5">[오류 예시]</span>
                  <span>{item.wrong}</span>
                </div>
                <div className="rounded-md bg-[#DCFCE7]/60 px-3 py-2 text-[#166534]">
                  <span className="font-semibold mr-1.5">[교정 예시]</span>
                  <span>{item.right}</span>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-600">
                {item.note}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
