export interface ExtractedDocumentResult {
  text: string;
  fileName: string;
  baseTitle: string;
  pageCount: number;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export async function extractDocumentFromFile(
  file: File
): Promise<ExtractedDocumentResult> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(
      "파일 크기는 최대 10MB까지 업로드할 수 있습니다."
    );
  }

  const fileName = file.name;
  const dotIdx = fileName.lastIndexOf(".");
  const ext = dotIdx !== -1 ? fileName.slice(dotIdx).toLowerCase() : "";
  const baseTitle = dotIdx !== -1 ? fileName.slice(0, dotIdx) : fileName;

  if (ext === ".txt" || ext === ".md" || ext === ".csv") {
    const raw = await file.text();
    const cleaned = raw.trim();
    if (!cleaned) {
      throw new Error("파일에 추출할 수 있는 텍스트가 없습니다.");
    }
    return {
      text: cleaned,
      fileName,
      baseTitle,
      pageCount: 1,
    };
  }

  if (ext === ".pdf" || ext === ".docx") {
    const arrayBuffer = await file.arrayBuffer();
    const base64Data = arrayBufferToBase64(arrayBuffer);

    const response = await fetch("/api/extract-document", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileName, base64Data }),
    });

    const data = (await response.json()) as {
      text?: string;
      pageCount?: number;
      error?: string;
    };

    if (!response.ok || !data.text) {
      throw new Error(
        data.error || "문서 파일에서 텍스트를 추출하지 못했습니다."
      );
    }

    return {
      text: data.text,
      fileName,
      baseTitle,
      pageCount: data.pageCount ?? 1,
    };
  }

  throw new Error(
    "지원하지 않는 파일 형식입니다. PDF(.pdf), Word(.docx), 텍스트(.txt, .md, .csv) 파일을 선택해 주세요."
  );
}
