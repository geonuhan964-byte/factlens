import { useEffect, useMemo, useState } from "react";
import {
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
} from "firebase/auth";
import type { User } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Mail,
  Play,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import { AuthModal } from "./components/AuthModal";
import type { AuthModalMode } from "./components/AuthModal";
import { CitationPage } from "./components/CitationPage";
import { CoverPage } from "./components/CoverPage";
import { DraftPanel } from "./components/DraftPanel";
import { GuidePage } from "./components/GuidePage";
import { Header } from "./components/Header";
import { ReportPage } from "./components/ReportPage";
import { SourcePanel } from "./components/SourcePanel";
import { TrustScoreBar } from "./components/TrustScoreBar";
import { SAMPLE_DOCUMENTS } from "./data/samples";
import { auth, db, handleFirestoreError, OperationType } from "./firebase";
import type {
  AppPage,
  CitationMetadata,
  CitationStyle,
  CustomMaterial,
  DocumentType,
  SavedCitationItem,
  SentenceStatus,
  VerificationHistoryItem,
  VerificationMode,
  VerifiedSentence,
} from "./types/factlens";
import { calculateTrustMetrics, parseSourceParagraphs } from "./utils/citation";

const CUSTOM_MATERIALS_STORAGE_KEY = "factlens_custom_materials_v1";

function loadInitialCustomMaterials(): CustomMaterial[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_MATERIALS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CustomMaterial[]) : [];
  } catch {
    return [];
  }
}

const VALID_PAGES: AppPage[] = [
  "cover",
  "workspace",
  "report",
  "citations",
  "guide",
];

function getInitialPageFromHash(): AppPage {
  if (typeof window === "undefined") return "cover";
  const raw = window.location.hash.replace(/^#/, "") as AppPage;
  return VALID_PAGES.includes(raw) ? raw : "cover";
}

export default function App() {
  const initialSample = SAMPLE_DOCUMENTS[0];

  const [activePage, setActivePage] = useState<AppPage>(getInitialPageFromHash);

  // Firebase Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>("login");
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [selectedSampleId, setSelectedSampleId] = useState<string>(
    initialSample.id
  );
  const [sourceText, setSourceText] = useState<string>(
    initialSample.sourceText
  );
  const [draftText, setDraftText] = useState<string>(initialSample.draftText);
  const [citationMeta, setCitationMeta] = useState<CitationMetadata>({
    ...initialSample.citation,
    docType: "book",
  });
  const [savedCitations, setSavedCitations] = useState<SavedCitationItem[]>([]);
  const [customMaterials, setCustomMaterials] = useState<CustomMaterial[]>(
    loadInitialCustomMaterials
  );
  const [verificationHistory, setVerificationHistory] = useState<
    VerificationHistoryItem[]
  >([]);

  const [mode, setMode] = useState<VerificationMode>("strict");
  const [isSerif, setIsSerif] = useState<boolean>(false);
  const [sourceViewMode, setSourceViewMode] = useState<"edit" | "reader">(
    "edit"
  );
  const [draftViewMode, setDraftViewMode] = useState<"edit" | "scanner">(
    "edit"
  );

  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [hasVerified, setHasVerified] = useState<boolean>(false);
  const [isDemoResult, setIsDemoResult] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [sentences, setSentences] = useState<VerifiedSentence[]>([]);
  const [selectedSentenceId, setSelectedSentenceId] = useState<string | null>(
    null
  );
  const [activeFilter, setActiveFilter] = useState<SentenceStatus | "all">(
    "all"
  );
  const [focusNonce, setFocusNonce] = useState<number>(0);

  // Sync browser back/forward hash navigation across the 5 pages
  useEffect(() => {
    const onHashChange = () => {
      const next = getInitialPageFromHash();
      setActivePage(next);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // Firebase Auth listener & User Profile sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setAuthReady(true);

      if (user && user.emailVerified) {
        const userDocPath = `users/${user.uid}`;
        const userRef = doc(db, "users", user.uid);
        const safeName = (
          user.displayName ||
          user.email?.split("@")[0] ||
          "FactLens User"
        ).slice(0, 100);
        const safeEmail = (user.email || "user@example.com").slice(0, 254);

        try {
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              uid: user.uid,
              displayName: safeName,
              email: safeEmail,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(userRef, {
              displayName: safeName,
              email: safeEmail,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, userDocPath);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Firestore Citations, Materials & Verifications listeners (only when auth is ready and user is verified)
  useEffect(() => {
    if (!authReady || !currentUser || !currentUser.emailVerified) {
      return;
    }

    const citationsPath = `users/${currentUser.uid}/citations`;
    const citationsQuery = query(
      collection(db, "users", currentUser.uid, "citations"),
      where("userId", "==", currentUser.uid)
    );

    const unsubCitations = onSnapshot(
      citationsQuery,
      (snapshot) => {
        const loaded = snapshot.docs
          .map((docSnap) => {
            const d = docSnap.data();
            const ts =
              d.createdAt && typeof d.createdAt.toMillis === "function"
                ? (d.createdAt.toMillis() as number)
                : 0;
            return {
              ts,
              item: {
                id: docSnap.id,
                style: d.style as CitationStyle,
                formatted: String(d.formatted ?? ""),
                inText: String(d.inText ?? ""),
                title: String(d.title ?? ""),
              } satisfies SavedCitationItem,
            };
          })
          .sort((a, b) => b.ts - a.ts)
          .map((entry) => entry.item);
        setSavedCitations(loaded);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, citationsPath);
      }
    );

    const materialsPath = `users/${currentUser.uid}/materials`;
    const materialsQuery = query(
      collection(db, "users", currentUser.uid, "materials"),
      where("userId", "==", currentUser.uid)
    );

    const unsubMaterials = onSnapshot(
      materialsQuery,
      (snapshot) => {
        const loaded = snapshot.docs
          .map((docSnap) => {
            const d = docSnap.data();
            const ts =
              d.updatedAt && typeof d.updatedAt.toMillis === "function"
                ? (d.updatedAt.toMillis() as number)
                : d.createdAt && typeof d.createdAt.toMillis === "function"
                  ? (d.createdAt.toMillis() as number)
                  : 0;
            const createdIso =
              d.createdAt && typeof d.createdAt.toDate === "function"
                ? (d.createdAt.toDate() as Date).toISOString()
                : new Date().toISOString();
            const docTypeVal =
              d.docType === "book" || d.docType === "web" ? d.docType : "journal";
            return {
              ts,
              item: {
                id: docSnap.id,
                title: String(d.title ?? ""),
                author: String(d.author ?? ""),
                year: String(d.year ?? ""),
                publisherOrJournal: String(d.publisherOrJournal ?? ""),
                pages: String(d.pages ?? ""),
                docType: docTypeVal as DocumentType,
                volumeIssue: String(d.volumeIssue ?? ""),
                doiOrUrl: String(d.doiOrUrl ?? ""),
                sourceText: String(d.sourceText ?? ""),
                createdAt: createdIso,
              } satisfies CustomMaterial,
            };
          })
          .sort((a, b) => b.ts - a.ts)
          .map((entry) => entry.item);
        setCustomMaterials(loaded);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, materialsPath);
      }
    );

    const verificationsPath = `users/${currentUser.uid}/verifications`;
    const verificationsQuery = query(
      collection(db, "users", currentUser.uid, "verifications"),
      where("userId", "==", currentUser.uid)
    );

    const unsubVerifications = onSnapshot(
      verificationsQuery,
      (snapshot) => {
        const loaded = snapshot.docs
          .map((docSnap) => {
            const d = docSnap.data();
            const ts =
              d.createdAt && typeof d.createdAt.toMillis === "function"
                ? (d.createdAt.toMillis() as number)
                : 0;
            const dateObj =
              d.createdAt && typeof d.createdAt.toDate === "function"
                ? (d.createdAt.toDate() as Date)
                : null;
            const createdAtLabel = dateObj
              ? dateObj.toLocaleString("ko-KR", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "";
            return {
              ts,
              item: {
                id: docSnap.id,
                title: String(d.title ?? "제목 미상 문서"),
                mode: d.mode === "logical" ? "logical" : "strict",
                score: Number(d.score ?? 0),
                sentenceCount: Number(d.sentenceCount ?? 0),
                createdAtLabel,
              } satisfies VerificationHistoryItem,
            };
          })
          .sort((a, b) => b.ts - a.ts)
          .map((entry) => entry.item);
        setVerificationHistory(loaded);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, verificationsPath);
      }
    );

    return () => {
      unsubCitations();
      unsubMaterials();
      unsubVerifications();
    };
  }, [authReady, currentUser]);

  const paragraphs = useMemo(
    () => parseSourceParagraphs(sourceText),
    [sourceText]
  );

  const selectedSentence = useMemo(
    () => sentences.find((s) => s.id === selectedSentenceId) ?? null,
    [sentences, selectedSentenceId]
  );

  const handleNavigate = (page: AppPage) => {
    setActivePage(page);
    if (typeof window !== "undefined") {
      window.history.pushState(null, "", `#${page}`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleOpenAuth = (modalMode: AuthModalMode) => {
    setAuthModalMode(modalMode);
    setAuthModalOpen(true);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setSavedCitations([]);
      setVerificationHistory([]);
      setCustomMaterials(loadInitialCustomMaterials());
      setAuthNotice("로그아웃되었습니다.");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "로그아웃 중 오류가 발생했습니다.";
      setErrorMessage(msg);
    }
  };

  const handleResendVerificationEmail = async () => {
    if (!currentUser) return;
    try {
      await sendEmailVerification(currentUser);
      setAuthNotice(
        `${currentUser.email || "이메일"}로 인증 메일을 다시 발송했습니다. 메일함 확인 후 페이지를 새로고침해 주세요.`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "인증 메일 발송 중 오류가 발생했습니다.";
      setErrorMessage(msg);
    }
  };

  const handleAddSavedCitation = async (item: SavedCitationItem) => {
    if (currentUser && currentUser.emailVerified) {
      const docId = `cit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const path = `users/${currentUser.uid}/citations/${docId}`;
      try {
        await setDoc(doc(db, "users", currentUser.uid, "citations", docId), {
          userId: currentUser.uid,
          style: item.style,
          formatted: item.formatted.slice(0, 2000),
          inText: item.inText.slice(0, 500),
          title: (item.title || "제목 미상 문헌").slice(0, 300),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    } else {
      setSavedCitations((prev) => [item, ...prev]);
    }
  };

  const handleRemoveSavedCitation = async (id: string) => {
    if (currentUser && currentUser.emailVerified) {
      const path = `users/${currentUser.uid}/citations/${id}`;
      try {
        await deleteDoc(doc(db, "users", currentUser.uid, "citations", id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    } else {
      setSavedCitations((prev) => prev.filter((x) => x.id !== id));
    }
  };

  const handleClearSavedCitations = async () => {
    if (currentUser && currentUser.emailVerified) {
      for (const item of savedCitations) {
        const path = `users/${currentUser.uid}/citations/${item.id}`;
        try {
          await deleteDoc(
            doc(db, "users", currentUser.uid, "citations", item.id)
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    } else {
      setSavedCitations([]);
    }
  };

  useEffect(() => {
    if (currentUser && currentUser.emailVerified) return;
    try {
      window.localStorage.setItem(
        CUSTOM_MATERIALS_STORAGE_KEY,
        JSON.stringify(customMaterials)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [customMaterials, currentUser]);

  const handleSelectSample = (sampleId: string) => {
    setSelectedSampleId(sampleId);
    setErrorMessage(null);

    if (sampleId === "custom") {
      return;
    }

    const customFound = customMaterials.find((m) => m.id === sampleId);
    if (customFound) {
      setSourceText(customFound.sourceText);
      setCitationMeta({
        author: customFound.author,
        year: customFound.year,
        title: customFound.title,
        publisherOrJournal: customFound.publisherOrJournal,
        pages: customFound.pages,
        docType: customFound.docType ?? "journal",
        volumeIssue: customFound.volumeIssue ?? "",
        doiOrUrl: customFound.doiOrUrl ?? "",
      });
      setHasVerified(false);
      setIsDemoResult(false);
      setSentences([]);
      setSelectedSentenceId(null);
      setSourceViewMode("edit");
      setActiveFilter("all");
      return;
    }

    const found = SAMPLE_DOCUMENTS.find((s) => s.id === sampleId);
    if (!found) return;

    setSourceText(found.sourceText);
    setDraftText(found.draftText);
    setCitationMeta({
      ...found.citation,
      docType: found.id === "orwell-1984" ? "book" : "journal",
    });
    setHasVerified(false);
    setIsDemoResult(false);
    setSentences([]);
    setSelectedSentenceId(null);
    setSourceViewMode("edit");
    setDraftViewMode("edit");
    setActiveFilter("all");
  };

  const handleStartBlankSource = () => {
    setSelectedSampleId("custom");
    setSourceText("");
    setCitationMeta({
      author: "",
      year: "",
      title: "",
      publisherOrJournal: "",
      pages: "",
      docType: "journal",
    });
    setHasVerified(false);
    setIsDemoResult(false);
    setSentences([]);
    setSelectedSentenceId(null);
    setSourceViewMode("edit");
    setErrorMessage(null);
  };

  const handleSaveCustomMaterial = async (
    material: CustomMaterial,
    isUpdate = false
  ) => {
    const safeId = material.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 128);
    if (currentUser && currentUser.emailVerified) {
      const path = `users/${currentUser.uid}/materials/${safeId}`;
      const docRef = doc(db, "users", currentUser.uid, "materials", safeId);
      const docTypeVal =
        material.docType === "book" || material.docType === "web"
          ? material.docType
          : "journal";
      try {
        if (isUpdate) {
          await updateDoc(docRef, {
            title: material.title.slice(0, 300),
            author: material.author.slice(0, 200),
            year: material.year.slice(0, 40),
            publisherOrJournal: material.publisherOrJournal.slice(0, 300),
            pages: material.pages.slice(0, 80),
            docType: docTypeVal,
            volumeIssue: (material.volumeIssue ?? "").slice(0, 80),
            doiOrUrl: (material.doiOrUrl ?? "").slice(0, 500),
            sourceText: material.sourceText.slice(0, 50000),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            userId: currentUser.uid,
            title: material.title.slice(0, 300),
            author: material.author.slice(0, 200),
            year: material.year.slice(0, 40),
            publisherOrJournal: material.publisherOrJournal.slice(0, 300),
            pages: material.pages.slice(0, 80),
            docType: docTypeVal,
            volumeIssue: (material.volumeIssue ?? "").slice(0, 80),
            doiOrUrl: (material.doiOrUrl ?? "").slice(0, 500),
            sourceText: material.sourceText.slice(0, 50000),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setSelectedSampleId(safeId);
      } catch (err) {
        handleFirestoreError(
          err,
          isUpdate ? OperationType.UPDATE : OperationType.CREATE,
          path
        );
      }
    } else {
      setCustomMaterials((prev) =>
        isUpdate
          ? prev.map((m) => (m.id === material.id ? material : m))
          : [material, ...prev]
      );
      setSelectedSampleId(material.id);
    }
  };

  const handleDeleteCustomMaterial = async (id: string) => {
    if (currentUser && currentUser.emailVerified) {
      const path = `users/${currentUser.uid}/materials/${id}`;
      try {
        await deleteDoc(doc(db, "users", currentUser.uid, "materials", id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    } else {
      setCustomMaterials((prev) => prev.filter((m) => m.id !== id));
    }
    if (selectedSampleId === id) {
      setSelectedSampleId("custom");
    }
  };

  const handleDeleteVerification = async (id: string) => {
    if (!currentUser || !currentUser.emailVerified) return;
    const path = `users/${currentUser.uid}/verifications/${id}`;
    try {
      await deleteDoc(doc(db, "users", currentUser.uid, "verifications", id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleReset = () => {
    setSelectedSampleId("custom");
    setSourceText("");
    setDraftText("");
    setCitationMeta({
      author: "",
      year: "",
      title: "",
      publisherOrJournal: "",
      pages: "",
      docType: "journal",
    });
    setHasVerified(false);
    setIsDemoResult(false);
    setSentences([]);
    setSelectedSentenceId(null);
    setSourceViewMode("edit");
    setDraftViewMode("edit");
    setActiveFilter("all");
    setErrorMessage(null);
  };

  const handleSourceChange = (val: string) => {
    setSourceText(val);
    if (selectedSampleId !== "custom") {
      setSelectedSampleId("custom");
    }
    if (hasVerified) {
      setHasVerified(false);
    }
  };

  const handleDraftChange = (val: string) => {
    setDraftText(val);
    if (hasVerified) {
      setHasVerified(false);
    }
  };

  const finalizeResults = (
    results: VerifiedSentence[],
    demoFlag: boolean
  ) => {
    setSentences(results);
    setHasVerified(true);
    setIsDemoResult(demoFlag);
    setSourceViewMode("reader");
    setDraftViewMode("scanner");
    setActiveFilter("all");

    const firstIssue =
      results.find((s) => s.status === "hallucination") ??
      results.find((s) => s.status === "inferred") ??
      results[0] ??
      null;
    setSelectedSentenceId(firstIssue ? firstIssue.id : null);
  };

  const handleRunCrossCheck = async () => {
    if (!sourceText.trim() || !draftText.trim()) {
      setErrorMessage(
        "1차 문헌 원문과 AI 생성 초안을 모두 입력한 뒤 검증을 실행해 주세요."
      );
      return;
    }

    setErrorMessage(null);
    setIsScanning(true);

    try {
      const response = await fetch("/api/cross-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceText,
          draftText,
          mode,
        }),
      });

      const data = (await response.json()) as {
        sentences?: VerifiedSentence[];
        error?: string;
      };

      if (!response.ok) {
        setErrorMessage(
          data.error || "서버와의 통신 중 오류가 발생했습니다."
        );
        return;
      }

      const verifiedList = data.sentences ?? [];
      if (verifiedList.length === 0) {
        setErrorMessage(
          "초안에서 검증할 문장을 추출하지 못했습니다. 문장 내용을 확인해 주세요."
        );
        return;
      }

      finalizeResults(verifiedList, false);

      if (currentUser && currentUser.emailVerified) {
        const metrics = calculateTrustMetrics(verifiedList);
        const recId = `ver-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const recPath = `users/${currentUser.uid}/verifications/${recId}`;
        const rawTitle =
          citationMeta.title.trim() ||
          draftText.trim().slice(0, 40).replace(/\n+/g, " ") ||
          "학술 문서 크로스체크";
        try {
          await setDoc(doc(db, "users", currentUser.uid, "verifications", recId), {
            userId: currentUser.uid,
            title: rawTitle.slice(0, 200),
            mode,
            score: Math.min(100, Math.max(0, metrics.score)),
            sentenceCount: Math.min(500, Math.max(1, verifiedList.length)),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, recPath);
        }
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "네트워크 연결에 실패했습니다.";
      setErrorMessage(`요청 중 오류가 발생했습니다: ${msg}`);
    } finally {
      setIsScanning(false);
    }
  };

  const handleModeChange = (nextMode: VerificationMode) => {
    setMode(nextMode);
    if (hasVerified && isDemoResult) {
      const activeSample =
        SAMPLE_DOCUMENTS.find((s) => s.id === selectedSampleId) ??
        SAMPLE_DOCUMENTS[0];
      const demoSentences = activeSample.demoAnalysis[nextMode].map((item) => ({
        ...item,
        applied: false,
      }));
      finalizeResults(demoSentences, true);
    }
  };

  const handleRunDemoSimulation = (targetPage: AppPage = "workspace") => {
    handleNavigate(targetPage);
    setErrorMessage(null);
    const activeSample =
      SAMPLE_DOCUMENTS.find((s) => s.id === selectedSampleId) ??
      SAMPLE_DOCUMENTS[0];

    setSelectedSampleId(activeSample.id);
    setSourceText(activeSample.sourceText);
    setDraftText(activeSample.draftText);
    setCitationMeta({
      ...activeSample.citation,
      docType: activeSample.id === "orwell-1984" ? "book" : "journal",
    });
    setIsScanning(true);

    setTimeout(() => {
      const demoSentences = activeSample.demoAnalysis[mode].map((item) => ({
        ...item,
        applied: false,
      }));
      finalizeResults(demoSentences, true);
      setIsScanning(false);
    }, 750);
  };

  const handleApplyRevision = (sentenceId: string) => {
    setSentences((prev) => {
      const next = prev.map((item) => {
        if (item.id !== sentenceId) return item;
        return {
          ...item,
          sentence: item.suggestedRevision,
          status: "verified" as const,
          reason: "제안된 사실 기반 문장으로 교정이 반영되어 원문과 일치합니다.",
          applied: true,
        };
      });
      setDraftText(next.map((s) => s.sentence).join(" "));
      return next;
    });
  };

  const handleJumpToSourceInWorkspace = (_paragraphIndex: number) => {
    handleNavigate("workspace");
    setSourceViewMode("reader");
    setTimeout(() => {
      setFocusNonce((n) => n + 1);
    }, 120);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-slate-900">
      <Header
        activePage={activePage}
        onNavigate={handleNavigate}
        user={currentUser}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(msg) => setAuthNotice(msg)}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {/* Email Verification Pending Notice */}
        {currentUser && !currentUser.emailVerified && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#854D0E]/25 bg-[#FEF9C3]/70 px-4 py-2.5 text-xs text-[#854D0E] sm:text-sm"
          >
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                이메일 인증을 완료하면 저장한 자료, 검증 기록, 참고문헌이
                계정에 자동 동기화됩니다.
              </span>
            </div>
            <button
              type="button"
              onClick={handleResendVerificationEmail}
              className="cursor-pointer whitespace-nowrap rounded-md border border-[#854D0E]/30 bg-white px-3 py-1 text-xs font-semibold text-[#854D0E] hover:bg-amber-50"
            >
              인증 메일 재발송
            </button>
          </div>
        )}

        {/* Auth Status Notice */}
        {authNotice && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl border border-[#166534]/25 bg-[#DCFCE7]/70 px-4 py-2.5 text-xs font-medium text-[#166534] sm:text-sm"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{authNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setAuthNotice(null)}
              aria-label="알림 닫기"
              className="cursor-pointer rounded p-1 hover:bg-[#166534]/10"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Mobile / Tablet 5-Page Switcher */}
        <div
          role="navigation"
          aria-label="페이지 전환"
          className="flex items-center gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1 lg:hidden"
        >
          {(
            [
              { key: "cover", label: "표지" },
              { key: "workspace", label: "크로스체크 에디터" },
              { key: "report", label: "상세 검증 리포트" },
              { key: "citations", label: "학술 인용구 생성" },
              { key: "guide", label: "검증 기준 안내" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNavigate(item.key)}
              className={`shrink-0 cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activePage === item.key
                  ? "bg-[#1B365D] text-white font-semibold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* PAGE 1: 표지 (Cover Page) */}
        {activePage === "cover" && (
          <CoverPage
            onStartDemo={() => handleRunDemoSimulation("workspace")}
            onNavigate={handleNavigate}
            isScanning={isScanning}
          />
        )}

        {/* PAGE 2: 크로스체크 에디터 (Workspace Editor Page) */}
        {activePage === "workspace" && (
          <div className="space-y-5">
            {/* Workspace Title & Action Bar */}
            <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl text-balance">
                  학술 문서 AI 할루시네이션 크로스체크
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  1차 문헌 원문과 AI 생성 초안을 문장 단위로 교차 대조하여 사실
                  왜곡을 판별합니다.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div
                  role="group"
                  aria-label="검증 엄격도 모드 선택"
                  className="flex items-center rounded-lg border border-slate-200 bg-white p-1"
                >
                  <button
                    type="button"
                    onClick={() => handleModeChange("strict")}
                    className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      mode === "strict"
                        ? "bg-[#1B365D] text-white font-semibold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    엄격한 원문 대조
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeChange("logical")}
                    className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      mode === "logical"
                        ? "bg-[#1B365D] text-white font-semibold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    논리적 유추 허용
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  disabled={isScanning}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>초기화</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRunDemoSimulation("workspace")}
                  disabled={isScanning}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#1B365D]/30 bg-white px-3.5 text-xs font-semibold text-[#1B365D] transition-colors hover:bg-[#1B365D]/5 disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>데모 데이터로 즉시 시연</span>
                </button>

                <button
                  type="button"
                  onClick={handleRunCrossCheck}
                  disabled={isScanning}
                  className="inline-flex h-9 cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#1B365D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#142947] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{isScanning ? "검증 스캔 중..." : "팩트 체크 실행"}</span>
                </button>
              </div>
            </section>

            {/* Error Alert */}
            {errorMessage && (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-xl border border-[#991B1B]/25 bg-[#FEE2E2]/60 px-4 py-3 text-sm text-[#991B1B] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{errorMessage}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleRunDemoSimulation("workspace")}
                    className="cursor-pointer whitespace-nowrap rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-[#1B365D] border border-slate-200 hover:bg-slate-50"
                  >
                    데모 시연으로 확인하기
                  </button>
                  <button
                    type="button"
                    onClick={() => setErrorMessage(null)}
                    aria-label="오류 안내 닫기"
                    className="cursor-pointer rounded-md p-1 hover:bg-[#991B1B]/10"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* Trust Score Dashboard */}
            {hasVerified && sentences.length > 0 && (
              <TrustScoreBar
                sentences={sentences}
                activeFilter={activeFilter}
                onFilterChange={setActiveFilter}
                isDemoResult={isDemoResult}
              />
            )}

            {/* Split-Screen Workspace */}
            <section
              aria-label="좌우 분할 크로스체크 에디터"
              className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch"
            >
              <SourcePanel
                sourceText={sourceText}
                onSourceChange={handleSourceChange}
                paragraphs={paragraphs}
                activeParagraphIndex={selectedSentence?.paragraphIndex ?? null}
                activeQuote={selectedSentence?.sourceQuote ?? ""}
                isSerif={isSerif}
                onToggleSerif={() => setIsSerif((v) => !v)}
                viewMode={sourceViewMode}
                onViewModeChange={setSourceViewMode}
                samples={SAMPLE_DOCUMENTS}
                customMaterials={customMaterials}
                selectedSampleId={selectedSampleId}
                onSelectSample={handleSelectSample}
                onStartBlankSource={handleStartBlankSource}
                citationMeta={citationMeta}
                onCitationMetaChange={setCitationMeta}
                onSaveCustomMaterial={handleSaveCustomMaterial}
                onDeleteCustomMaterial={handleDeleteCustomMaterial}
                focusNonce={focusNonce}
                isCloudSynced={Boolean(currentUser && currentUser.emailVerified)}
              />

              <DraftPanel
                draftText={draftText}
                onDraftChange={handleDraftChange}
                sentences={sentences}
                selectedSentenceId={selectedSentenceId}
                onSelectSentence={(s) => {
                  setSelectedSentenceId(s.id);
                  setSourceViewMode("reader");
                }}
                activeFilter={activeFilter}
                isScanning={isScanning}
                hasVerified={hasVerified}
                viewMode={draftViewMode}
                onViewModeChange={setDraftViewMode}
              />
            </section>

            {/* Quick Selected Sentence Action Strip -> links cleanly to Dedicated Report Page */}
            {hasVerified && selectedSentence && (
              <section
                aria-label="선택된 문장 빠른 조치"
                className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#1B365D]">
                      선택된 문장 · 문단 {selectedSentence.paragraphIndex} 근거
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-500">
                      {selectedSentence.status === "verified"
                        ? "원문 일치"
                        : selectedSentence.status === "inferred"
                          ? "유추/해석"
                          : "할루시네이션(왜곡)"}
                    </span>
                  </div>
                  <p className="text-sm text-slate-800 leading-relaxed">
                    {selectedSentence.reason}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {selectedSentence.status !== "verified" && (
                    <button
                      type="button"
                      onClick={() => handleApplyRevision(selectedSentence.id)}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1B365D]/30 bg-white px-3.5 text-xs font-semibold text-[#1B365D] transition-colors hover:bg-[#1B365D]/5"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>원클릭 수정 반영</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleNavigate("report")}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1B365D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#142947]"
                  >
                    <span>상세 검증 리포트 페이지 보기</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </section>
            )}
          </div>
        )}

        {/* PAGE 3: 상세 검증 리포트 (Detailed Verification Report Page) */}
        {activePage === "report" && (
          <ReportPage
            sentences={sentences}
            selectedSentence={selectedSentence}
            onSelectSentence={(s) => setSelectedSentenceId(s.id)}
            onApplyRevision={handleApplyRevision}
            onJumpToSourceInWorkspace={handleJumpToSourceInWorkspace}
            onBackToWorkspace={() => handleNavigate("workspace")}
            onOpenCitations={() => handleNavigate("citations")}
            onRunDemo={() => handleRunDemoSimulation("report")}
            citationMeta={citationMeta}
            isDemoResult={isDemoResult}
            isScanning={isScanning}
            verificationHistory={verificationHistory}
            onDeleteVerification={handleDeleteVerification}
            isCloudSynced={Boolean(currentUser && currentUser.emailVerified)}
          />
        )}

        {/* PAGE 4: 학술 인용구 생성 (Academic Citation Generator Page) */}
        {activePage === "citations" && (
          <CitationPage
            citationMeta={citationMeta}
            onCitationMetaChange={setCitationMeta}
            savedCitations={savedCitations}
            onAddSavedCitation={handleAddSavedCitation}
            onRemoveSavedCitation={handleRemoveSavedCitation}
            onClearSavedCitations={handleClearSavedCitations}
            samples={SAMPLE_DOCUMENTS}
            onBackToWorkspace={() => handleNavigate("workspace")}
          />
        )}

        {/* PAGE 5: 검증 기준 안내 (Verification Guide Page) */}
        {activePage === "guide" && (
          <GuidePage
            onBackToWorkspace={() => handleNavigate("workspace")}
            onRunDemoAndGoWorkspace={() => handleRunDemoSimulation("workspace")}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <span>
            FactLens · 대학생 학술 문서 1차 문헌 크로스체크 워크스페이스
          </span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => handleNavigate("cover")}
              className="cursor-pointer hover:text-[#1B365D] hover:underline"
            >
              표지
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("workspace")}
              className="cursor-pointer hover:text-[#1B365D] hover:underline"
            >
              크로스체크 에디터
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("report")}
              className="cursor-pointer hover:text-[#1B365D] hover:underline"
            >
              상세 검증 리포트
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("citations")}
              className="cursor-pointer hover:text-[#1B365D] hover:underline"
            >
              학술 인용구 생성
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("guide")}
              className="cursor-pointer hover:text-[#1B365D] hover:underline"
            >
              검증 기준 안내
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
