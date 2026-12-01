export type VerificationMode = "strict" | "logical";

export type SentenceStatus = "verified" | "inferred" | "hallucination";

export type CitationStyle = "APA" | "MLA" | "Footnote" | "KCI";

export type DocumentType = "journal" | "book" | "web";

export type AppPage = "cover" | "workspace" | "report" | "citations" | "guide";

export interface VerifiedSentence {
  id: string;
  sentence: string;
  status: SentenceStatus;
  paragraphIndex: number;
  sourceQuote: string;
  reason: string;
  suggestedRevision: string;
  applied?: boolean;
}

export interface CitationMetadata {
  author: string;
  year: string;
  title: string;
  publisherOrJournal: string;
  pages: string;
  docType?: DocumentType;
  volumeIssue?: string;
  doiOrUrl?: string;
}

export interface SavedCitationItem {
  id: string;
  style: CitationStyle;
  formatted: string;
  inText: string;
  title: string;
}

export interface CustomMaterial {
  id: string;
  title: string;
  author: string;
  year: string;
  publisherOrJournal: string;
  pages: string;
  docType?: DocumentType;
  volumeIssue?: string;
  doiOrUrl?: string;
  sourceText: string;
  createdAt: string;
}

export interface VerificationHistoryItem {
  id: string;
  title: string;
  mode: VerificationMode;
  score: number;
  sentenceCount: number;
  createdAtLabel: string;
}

export interface SampleDocument {
  id: string;
  label: string;
  discipline: string;
  sourceText: string;
  draftText: string;
  citation: CitationMetadata;
  demoAnalysis: Record<VerificationMode, VerifiedSentence[]>;
}

export interface SourceParagraph {
  index: number;
  text: string;
  pageTag?: string;
}
