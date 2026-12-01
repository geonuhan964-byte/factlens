import type {
  CitationMetadata,
  CitationStyle,
  SourceParagraph,
  VerifiedSentence,
} from "../types/factlens";

export function parseSourceParagraphs(sourceText: string): SourceParagraph[] {
  return sourceText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line, idx) => {
      const pageMatch = line.match(/^\[(p\.?\s*\d+(?:-\d+)?)\]\s*/i);
      if (pageMatch) {
        return {
          index: idx + 1,
          pageTag: pageMatch[1],
          text: line.slice(pageMatch[0].length),
        };
      }
      return {
        index: idx + 1,
        text: line,
      };
    });
}

export function formatCitation(
  meta: CitationMetadata,
  style: CitationStyle,
  paragraphIndex?: number
): string {
  const author = meta.author.trim() || "저자 미상";
  const year = meta.year.trim() || "연도 미상";
  const title = meta.title.trim() || "제목 미상";
  const publisher = meta.publisherOrJournal.trim() || "출판사 미상";
  const pages = meta.pages.trim();
  const volumeIssue = meta.volumeIssue?.trim() ?? "";
  const doiOrUrl = meta.doiOrUrl?.trim() ?? "";
  const docType = meta.docType ?? "journal";

  const paraRef = paragraphIndex ? `문단 ${paragraphIndex}` : "";
  const locationPart = [pages ? `p. ${pages}` : "", paraRef]
    .filter(Boolean)
    .join(", ");
  const volPart = volumeIssue ? `, ${volumeIssue}` : "";
  const linkPart = doiOrUrl ? ` ${doiOrUrl}` : "";

  switch (style) {
    case "APA": {
      if (docType === "book") {
        return `${author} (${year}). ${title}. ${publisher}.${
          locationPart ? ` (${locationPart})` : ""
        }${linkPart}`;
      }
      if (docType === "web") {
        return `${author} (${year}). ${title}. ${publisher}.${
          paraRef ? ` (${paraRef})` : ""
        }${linkPart}`;
      }
      return `${author} (${year}). ${title}. ${publisher}${volPart}${
        pages ? `, ${pages}` : ""
      }.${paraRef ? ` (${paraRef})` : ""}${linkPart}`;
    }
    case "MLA": {
      if (docType === "book") {
        return `${author}. ${title}. ${publisher}, ${year}${
          pages ? `, pp. ${pages}` : ""
        }${paraRef ? ` (${paraRef})` : ""}.${linkPart}`;
      }
      return `${author}. "${title}." ${publisher}${volPart}, ${year}${
        pages ? `, pp. ${pages}` : ""
      }${paraRef ? ` (${paraRef})` : ""}.${linkPart}`;
    }
    case "Footnote": {
      if (docType === "book") {
        return `${author}, 『${title}』, ${publisher}, ${year}${
          locationPart ? `, ${locationPart}` : ""
        }.${linkPart}`;
      }
      return `${author}, 「${title}」, 『${publisher}』${volPart}, ${year}${
        locationPart ? `, ${locationPart}` : ""
      }.${linkPart}`;
    }
    case "KCI": {
      if (docType === "book") {
        return `${author} (${year}). 『${title}』. ${publisher}${
          pages ? `, ${pages}` : ""
        }.${linkPart}`;
      }
      return `${author} (${year}). ${title}. ${publisher}${volPart}${
        pages ? `, ${pages}` : ""
      }.${linkPart}`;
    }
  }
}

export function formatInTextCitation(
  meta: CitationMetadata,
  style: CitationStyle,
  paragraphIndex?: number
): string {
  const rawAuthor = meta.author.trim() || "저자 미상";
  const primaryAuthor = rawAuthor.split(",")[0].split("(")[0].trim();
  const year = meta.year.trim() || "연도 미상";
  const pages = meta.pages.trim();
  const paraRef = paragraphIndex ? `문단 ${paragraphIndex}` : "";

  switch (style) {
    case "APA":
      return `(${primaryAuthor}, ${year}${pages ? `, p. ${pages}` : ""}${
        paraRef ? `, ${paraRef}` : ""
      })`;
    case "MLA":
      return `(${primaryAuthor}${pages ? ` ${pages}` : ""}${
        !pages && paraRef ? `, ${paraRef}` : ""
      })`;
    case "Footnote":
      return `각주 표기: ${primaryAuthor}, 앞의 글${
        pages ? `, p. ${pages}` : ""
      }${paraRef ? ` (${paraRef})` : ""}.`;
    case "KCI":
      return `(${primaryAuthor}, ${year}${pages ? `, ${pages}` : ""})`;
  }
}

export function calculateTrustMetrics(sentences: VerifiedSentence[]) {
  const total = sentences.length;
  if (total === 0) {
    return {
      score: 0,
      verifiedCount: 0,
      inferredCount: 0,
      hallucinationCount: 0,
      verifiedPct: 0,
      inferredPct: 0,
      hallucinationPct: 0,
    };
  }

  let verifiedCount = 0;
  let inferredCount = 0;
  let hallucinationCount = 0;

  for (const s of sentences) {
    if (s.status === "verified") verifiedCount += 1;
    else if (s.status === "inferred") inferredCount += 1;
    else hallucinationCount += 1;
  }

  const weighted = verifiedCount * 1.0 + inferredCount * 0.55;
  const score = Math.round((weighted / total) * 100);

  return {
    score,
    verifiedCount,
    inferredCount,
    hallucinationCount,
    verifiedPct: Math.round((verifiedCount / total) * 100),
    inferredPct: Math.round((inferredCount / total) * 100),
    hallucinationPct: Math.max(
      0,
      100 -
        Math.round((verifiedCount / total) * 100) -
        Math.round((inferredCount / total) * 100)
    ),
  };
}
