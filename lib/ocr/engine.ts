// Server-only local OCR engine (ported from invoflow_desktop_app/server/index.js).
// Do not import from client components. No cloud/AI services: pdf-parse + jimp + tesseract.js.
import os from "os";
import path from "path";
import fs from "fs";
import { createHash } from "crypto";
import { createWorker, type Worker } from "tesseract.js";
import { Jimp } from "jimp";
import { PDFParse } from "pdf-parse";
import { parseInvoiceText, type OcrInvoiceResult } from "./parser";

export type { OcrInvoiceResult, OcrLineItem } from "./parser";

// On Vercel the project folder is read-only; only the temp dir is writable.
const CACHE_ROOT = process.env.VERCEL
  ? path.join(os.tmpdir(), "stockline-cache")
  : path.join(process.cwd(), ".cache");
const OCR_CACHE_DIR = path.join(CACHE_ROOT, "ocr");
const TESSDATA_DIR = path.join(CACHE_ROOT, "tessdata");

const g = globalThis as unknown as {
  __ocrWorkers?: Worker[];
  __ocrWorkersPromise?: Promise<Worker[]>;
  __ocrIdle?: ReturnType<typeof setTimeout> | null;
};

async function getTesseractWorkers(): Promise<Worker[]> {
  if (g.__ocrIdle) {
    clearTimeout(g.__ocrIdle);
    g.__ocrIdle = null;
  }
  if (g.__ocrWorkers && g.__ocrWorkers.length > 0) return g.__ocrWorkers;
  if (!g.__ocrWorkersPromise) {
    fs.mkdirSync(TESSDATA_DIR, { recursive: true });
    const opts = { cacheMethod: "write", cachePath: TESSDATA_DIR };
    g.__ocrWorkersPromise = (async () => {
      const w1 = await createWorker("bul", 1, opts);
      const w2 = await createWorker("bul", 1, opts);
      g.__ocrWorkers = [w1, w2];
      return g.__ocrWorkers;
    })().catch((err) => {
      g.__ocrWorkersPromise = undefined;
      throw err;
    });
  }
  return g.__ocrWorkersPromise;
}

function resetTesseractIdleTimeout() {
  if (g.__ocrIdle) clearTimeout(g.__ocrIdle);
  g.__ocrIdle = setTimeout(async () => {
    const ws = g.__ocrWorkers ?? [];
    g.__ocrWorkers = [];
    g.__ocrWorkersPromise = undefined;
    g.__ocrIdle = null;
    for (const w of ws) {
      try {
        await w.terminate();
      } catch {}
    }
  }, 5 * 60 * 1000);
  g.__ocrIdle.unref?.();
}

export async function recognizeText(buffer: Buffer, mimeType: string): Promise<string> {
  let text = "";
  const imageBuffers: Buffer[] = [];

  if (mimeType === "application/pdf") {
    try {
      const parser = new PDFParse({ data: new Uint8Array(buffer) });
      const pdfData = await parser.getText();
      text = pdfData.text || "";
      if (!text.trim()) {
        const imageObj = await parser.getImage({ imageBuffer: true });
        for (const page of imageObj?.pages ?? []) {
          for (const img of page.images ?? []) {
            if (img.data && img.data.length > 0) imageBuffers.push(Buffer.from(img.data));
          }
        }
      }
    } catch (e) {
      console.warn("[OCR] pdf-parse failed:", (e as Error).message);
    }
  } else {
    imageBuffers.push(buffer);
  }

  if (!text.trim()) {
    if (imageBuffers.length === 0) {
      throw new Error("Файлът не съдържа текстови слой или изображение за разпознаване.");
    }
    const optimized = await Promise.all(
      imageBuffers.map(async (buf) => {
        try {
          const src = await Jimp.read(buf);
          // Flatten transparency onto white (transparent PNGs would otherwise turn black as JPEG)
          const img = new Jimp({ width: src.width, height: src.height, color: 0xffffffff });
          img.composite(src, 0, 0);
          if (img.width > 1200) img.resize({ w: 1200 });
          img.greyscale();
          return await img.getBuffer("image/jpeg");
        } catch {
          return buf;
        }
      })
    );
    try {
      const workers = await getTesseractWorkers();
      const pages = await Promise.all(
        optimized.map(async (buf, idx) => {
          const worker = workers[idx % workers.length];
          const { data } = await worker.recognize(buf);
          return data.text || "";
        })
      );
      text = pages.join("\n");
    } catch (e) {
      console.error("[OCR] Tesseract failed:", e);
      throw new Error("Неуспешно разпознаване на файла.");
    } finally {
      resetTesseractIdleTimeout();
    }
  }
  return text;
}

export async function analyzeInvoice(
  buffer: Buffer,
  mimeType = "application/pdf"
): Promise<{ text: string; result: OcrInvoiceResult }> {
  const hash = createHash("sha256").update(buffer).digest("hex");
  const cacheFile = path.join(OCR_CACHE_DIR, `${hash}.json`);
  try {
    if (fs.existsSync(cacheFile)) {
      return JSON.parse(fs.readFileSync(cacheFile, "utf8"));
    }
  } catch {}

  const text = await recognizeText(buffer, mimeType);
  const out = { text, result: parseInvoiceText(text) };

  try {
    fs.mkdirSync(OCR_CACHE_DIR, { recursive: true });
    fs.writeFileSync(cacheFile, JSON.stringify(out), "utf8");
  } catch {}
  return out;
}
