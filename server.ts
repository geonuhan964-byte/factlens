import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import mammoth from "mammoth";
import { extractText as extractPdfText } from "unpdf";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const RATE_WINDOW_MS = 15 * 60 * 1000; // 15분
const RATE_WINDOW_MINUTES = 15;
const MAX_REQUESTS_PER_IP_WINDOW = 10;
const MAX_DAILY_GLOBAL_REQUESTS = 200;
const MAX_SOURCE_CHARS = 15000;
const MAX_DRAFT_CHARS = 5000;

const ipRequestTimestamps = new Map<string, number[]>();
const dailyGlobalCounter = {
  dateKey: new Date().toISOString().slice(0, 10),
  count: 0,
};

function syncDailyCounter() {
  const today = new Date().toISOString().slice(0, 10);
  if (dailyGlobalCounter.dateKey !== today) {
    dailyGlobalCounter.dateKey = today;
    dailyGlobalCounter.count = 0;
  }
}

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim().length > 0) {
    return forwarded.split(",")[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return forwarded[0].trim();
  }
  return req.ip || req.socket.remoteAddress || "unknown";
}

function getActiveTimestamps(ip: string, now: number): number[] {
  const list = ipRequestTimestamps.get(ip) ?? [];
  const active = list.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (active.length === 0) {
    ipRequestTimestamps.delete(ip);
  } else {
    ipRequestTimestamps.set(ip, active);
  }
  if (ipRequestTimestamps.size > 5000) {
    for (const [key, timestamps] of ipRequestTimestamps.entries()) {
      const valid = timestamps.filter((ts) => now - ts < RATE_WINDOW_MS);
      if (valid.length === 0) {
        ipRequestTimestamps.delete(key);
      }
    }
  }
  return active;
}

function getQuotaSnapshot(req: Request) {
  syncDailyCounter();
  const now = Date.now();
  const ip = getClientIp(req);
  const active = getActiveTimestamps(ip, now);
  const remainingRequests = Math.max(0, MAX_REQUESTS_PER_IP_WINDOW - active.length);
  const dailyRemaining = Math.max(
    0,
    MAX_DAILY_GLOBAL_REQUESTS - dailyGlobalCounter.count
  );
  const oldest = active[0];
  const resetMinutes =
    oldest && remainingRequests === 0
      ? Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 60000))
      : RATE_WINDOW_MINUTES;

  return {
    remainingRequests,
    limitPerWindow: MAX_REQUESTS_PER_IP_WINDOW,
    windowMinutes: RATE_WINDOW_MINUTES,
    dailyRemaining,
    dailyLimit: MAX_DAILY_GLOBAL_REQUESTS,
    maxSourceChars: MAX_SOURCE_CHARS,
    maxDraftChars: MAX_DRAFT_CHARS,
    resetMinutes,
    ip,
    active,
    now,
  };
}

interface CrossCheckRequestBody {
  sourceText?: string;
  draftText?: string;
  mode?: "strict" | "logical";
}

interface ParsedParagraph {
  index: number;
  text: string;
}

function splitParagraphs(text: string): ParsedParagraph[] {
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line, idx) => ({
      index: idx + 1,
      text: line,
    }));
}

async function createServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/ai-status", (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    const liveAiConfigured = Boolean(apiKey && apiKey !== "MY_GEMINI_API_KEY");
    const quota = getQuotaSnapshot(req);

    res.json({
      liveAiConfigured,
      remainingRequests: quota.remainingRequests,
      limitPerWindow: quota.limitPerWindow,
      windowMinutes: quota.windowMinutes,
      dailyRemaining: quota.dailyRemaining,
      dailyLimit: quota.dailyLimit,
      maxSourceChars: quota.maxSourceChars,
      maxDraftChars: quota.maxDraftChars,
      resetMinutes: quota.resetMinutes,
    });
  });

  app.post("/api/extract-document", async (req: Request, res: Response) => {
    try {
      const body = req.body as { fileName?: string; base64Data?: string };
      const fileName = (body.fileName ?? "").trim();
      const base64Data = (body.base64Data ?? "").trim();

      if (!fileName || !base64Data) {
        res.status(400).json({ error: "파일 이름과 파일 데이터가 필요합니다." });
        return;
      }

      const ext = path.extname(fileName).toLowerCase();
      const buffer = Buffer.from(base64Data, "base64");

      if (buffer.byteLength > 10 * 1024 * 1024) {
        res.status(400).json({
          error: "파일 크기가 너무 큽니다. 10MB 이하의 문서를 업로드해 주세요.",
        });
        return;
      }

      if (ext === ".pdf") {
        const result = await extractPdfText(new Uint8Array(buffer), {
          mergePages: false,
        });
        const pages = Array.isArray(result.text)
          ? result.text
          : [String(result.text ?? "")];
        const formattedPages = pages
          .map((pageText, idx) => {
            const cleaned = pageText.replace(/\s+/g, " ").trim();
            return cleaned ? `[p.${idx + 1}] ${cleaned}` : "";
          })
          .filter(Boolean)
          .join("\n\n");

        if (!formattedPages) {
          res.status(422).json({
            error:
              "PDF에서 텍스트를 추출하지 못했습니다. 스캔된 이미지 PDF인 경우 OCR 처리 후 다시 시도해 주세요.",
          });
          return;
        }

        res.json({
          text: formattedPages,
          pageCount: result.totalPages ?? pages.length,
        });
        return;
      }

      if (ext === ".docx") {
        const result = await mammoth.extractRawText({ buffer });
        const cleaned = (result.value ?? "")
          .split(/\n+/)
          .map((line) => line.trim())
          .filter(Boolean)
          .join("\n\n");

        if (!cleaned) {
          res.status(422).json({
            error: "Word(.docx) 문서에 추출할 수 있는 텍스트가 없습니다.",
          });
          return;
        }

        res.json({ text: cleaned, pageCount: 1 });
        return;
      }

      if (ext === ".txt" || ext === ".md" || ext === ".csv") {
        const text = buffer.toString("utf-8").trim();
        res.json({ text, pageCount: 1 });
        return;
      }

      res.status(400).json({
        error:
          "지원하지 않는 파일 형식입니다. PDF(.pdf), Word(.docx), 텍스트(.txt, .md, .csv) 파일을 업로드해 주세요.",
      });
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "문서 파싱 중 알 수 없는 오류";
      console.error("Extract document error:", error);
      res.status(500).json({
        error: `문서 텍스트 추출 중 오류가 발생했습니다: ${msg}`,
      });
    }
  });

  app.post("/api/cross-check", async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        res.status(400).json({
          error:
            "서버에 GEMINI_API_KEY가 설정되어 있지 않습니다. API 사용량이 발생하지 않는 '데모 데이터로 즉시 시연' 버튼을 이용해 주세요.",
        });
        return;
      }

      const body = req.body as CrossCheckRequestBody;
      const sourceText = (body.sourceText ?? "").trim();
      const draftText = (body.draftText ?? "").trim();
      const mode = body.mode === "logical" ? "logical" : "strict";

      if (!sourceText || !draftText) {
        res.status(400).json({
          error: "1차 문헌 원문과 AI 생성 초안을 모두 입력해 주세요.",
        });
        return;
      }

      if (sourceText.length > MAX_SOURCE_CHARS) {
        res.status(400).json({
          error: `과도한 AI 토큰 사용을 방지하기 위해 1차 문헌은 최대 ${MAX_SOURCE_CHARS.toLocaleString("ko-KR")}자까지 검증할 수 있습니다. (현재 ${sourceText.length.toLocaleString("ko-KR")}자)`,
        });
        return;
      }

      if (draftText.length > MAX_DRAFT_CHARS) {
        res.status(400).json({
          error: `과도한 AI 토큰 사용을 방지하기 위해 검증 대상 초안은 최대 ${MAX_DRAFT_CHARS.toLocaleString("ko-KR")}자까지 입력할 수 있습니다. (현재 ${draftText.length.toLocaleString("ko-KR")}자)`,
        });
        return;
      }

      const quota = getQuotaSnapshot(req);
      if (quota.dailyRemaining <= 0) {
        res.status(429).json({
          error:
            "금일 공개 AI 검증 일일 안전 상한에 도달했습니다. API 비용이 들지 않는 '데모 데이터로 즉시 시연' 모드로 모든 기능을 체험해 보세요.",
        });
        return;
      }

      if (quota.remainingRequests <= 0) {
        res.status(429).json({
          error: `방문자 보호를 위해 ${RATE_WINDOW_MINUTES}분당 최대 ${MAX_REQUESTS_PER_IP_WINDOW}회까지 실시간 AI 검증을 제공합니다. 약 ${quota.resetMinutes}분 후 다시 시도하거나 '데모 데이터로 즉시 시연' 버튼을 이용해 주세요.`,
        });
        return;
      }

      ipRequestTimestamps.set(quota.ip, [...quota.active, quota.now]);
      dailyGlobalCounter.count += 1;

      const paragraphs = splitParagraphs(sourceText);
      const numberedSource = paragraphs
        .map((p) => `[문단 ${p.index}] ${p.text}`)
        .join("\n\n");

      const modeInstruction =
        mode === "strict"
          ? "검증 모드: [엄격한 원문 대조 (Strict Mode)]. 원문에 직접적으로 명시되지 않은 추론, 확장 해석, 과장은 모두 'inferred' 또는 'hallucination'으로 엄격히 분류하세요. 숫자, 연도, 고유명사, 인과관계가 원문과 다르면 반드시 'hallucination'으로 판별하세요."
          : "검증 모드: [논리적 유추 허용 (Logical Inference Mode)]. 원문 문맥상 타당하고 자연스러운 논리적 요약은 'verified' 또는 'inferred'로 관대하게 판단하되, 원문과 모순되거나 원문에 없는 구체적 수치·연도·사실을 날조한 경우에는 'hallucination'으로 판별하세요.";

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const prompt = `당신은 대학생의 학술 리포트 및 논문 초안을 1차 문헌과 대조하여 할루시네이션(환각)을 검증하는 전문 학술 검증기입니다.

${modeInstruction}

[1차 문헌 / 원문 데이터]
${numberedSource}

[AI 생성 초안 / 검증 대상]
${draftText}

지시사항:
1. [AI 생성 초안]을 의미 단위의 모든 개별 문장으로 누락 없이 순서대로 분리하세요. 각 문장의 원문 텍스트를 그대로 유지하세요.
2. 각 문장을 [1차 문헌]과 대조하여 아래 3가지 상태 중 하나로 분류하세요:
   - "verified": 원문에 명시된 사실과 정확히 일치하는 문장
   - "inferred": 원문의 맥락에서 유추·해석 가능하나 직접적인 표현이나 세부 근거가 원문에 명시되지 않은 문장
   - "hallucination": 원문에 전혀 없는 내용을 날조했거나, 원문의 수치·연도·인물·사실관계를 왜곡하거나 모순되는 문장
3. paragraphIndex: 가장 관련성이 높은 원문 문단 번호(1부터 시작하는 정수). 원문에 전혀 근거가 없더라도 주제가 가장 가까운 문단 번호를 적고, 완전히 무관한 경우 1을 넣으세요.
4. sourceQuote: 해당 문단에서 근거로 대조한 원문의 핵심 구절을 원문 그대로 발췌하세요 (없으면 빈 문자열 "").
5. reason: 학생이 바로 이해할 수 있도록 구체적인 판별 사유를 한국어로 작성하세요 (예: "원문 2문단에서는 '1948년'으로 명시되어 있으나 초안에서는 '1984년'으로 작성되어 연도 왜곡이 발생했습니다.").
6. suggestedRevision: "verified"인 경우 원 문장을 유지하거나 빈 문자열을 반환하고, "inferred" 또는 "hallucination"인 경우 원문 사실에 정확히 부합하도록 수정한 제안 문장을 한국어로 작성하세요.`;

      const generateWithRetry = async (attempts = 3) => {
        let lastError: unknown;
        for (let i = 0; i < attempts; i++) {
          try {
            return await ai.models.generateContent({
              model: "gemini-4-hydrogen",
              contents: prompt,
              config: {
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                systemInstruction:
                  "정확한 JSON 배열 구조로만 응답하세요. 초안의 모든 문장을 순서대로 빠짐없이 검증해야 합니다.",
                responseMimeType: "application/json",
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    sentences: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          sentence: {
                            type: Type.STRING,
                            description: "초안에서 분리한 개별 문장 원문",
                          },
                          status: {
                            type: Type.STRING,
                            description:
                              "verified, inferred, 또는 hallucination 중 하나",
                          },
                          paragraphIndex: {
                            type: Type.INTEGER,
                            description:
                              "근거가 되는 1차 문헌의 문단 번호 (1부터 시작)",
                          },
                          sourceQuote: {
                            type: Type.STRING,
                            description: "1차 문헌에서 인용한 근거 문구 원문",
                          },
                          reason: {
                            type: Type.STRING,
                            description: "구체적인 판별 사유",
                          },
                          suggestedRevision: {
                            type: Type.STRING,
                            description: "원문 사실에 맞게 교정된 수정 제안 문장",
                          },
                        },
                        required: [
                          "sentence",
                          "status",
                          "paragraphIndex",
                          "sourceQuote",
                          "reason",
                          "suggestedRevision",
                        ],
                      },
                    },
                  },
                  required: ["sentences"],
                },
              },
            });
          } catch (err) {
            lastError = err;
            const errMsg = err instanceof Error ? err.message : String(err);
            const isTransient =
              errMsg.includes("503") ||
              errMsg.includes("UNAVAILABLE") ||
              errMsg.includes("429");
            if (!isTransient || i === attempts - 1) {
              throw err;
            }
            await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
          }
        }
        throw lastError;
      };

      const response = await generateWithRetry(3);

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({
          error: "Gemini API로부터 빈 응답을 받았습니다. 다시 시도해 주세요.",
        });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        sentences?: Array<{
          sentence: string;
          status: string;
          paragraphIndex: number;
          sourceQuote: string;
          reason: string;
          suggestedRevision: string;
        }>;
      };

      const normalizedSentences = (parsed.sentences ?? []).map((item, idx) => {
        const normalizedStatus =
          item.status === "verified" ||
          item.status === "inferred" ||
          item.status === "hallucination"
            ? item.status
            : "inferred";
        const safeParagraphIndex =
          typeof item.paragraphIndex === "number" &&
          item.paragraphIndex >= 1 &&
          item.paragraphIndex <= paragraphs.length
            ? item.paragraphIndex
            : 1;

        return {
          id: `sent-${idx + 1}`,
          sentence: item.sentence,
          status: normalizedStatus,
          paragraphIndex: safeParagraphIndex,
          sourceQuote: item.sourceQuote ?? "",
          reason: item.reason,
          suggestedRevision: item.suggestedRevision || item.sentence,
          applied: false,
        };
      });

      res.json({ sentences: normalizedSentences });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "알 수 없는 서버 오류";
      console.error("Cross-check API error:", error);
      res.status(500).json({
        error: `팩트 체크 분석 중 오류가 발생했습니다: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`FactLens server running at http://localhost:${PORT}`);
  });
}

createServer();
