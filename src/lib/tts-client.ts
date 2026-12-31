import "server-only";

import { chatterbox } from "./chatterbox-client";
import { env } from "./env";
import { getSignedAudioUrl } from "./r2";

const DEFAULT_TURBO_SPACE_URL = "https://resembleai-chatterbox-turbo-demo.hf.space";
const FALLBACK_STANDARD_SPACE_URL = "https://resembleai-chatterbox.hf.space";
const MAX_CHUNK_CHARS = 280;
const REQUEST_TIMEOUT_MS = 90_000;
const INTER_CHUNK_SILENCE_MS = 80;

export interface GenerateSpeechParams {
  text: string;
  voiceKey: string;
  temperature: number;
  topP: number;
  topK: number;
  repetitionPenalty: number;
  normLoudness?: boolean;
}

interface GradioFileData {
  path: string;
  url?: string | null;
  orig_name?: string | null;
  mime_type?: string | null;
  is_stream?: boolean;
  meta: { _type: "gradio.FileData" };
}

interface ParsedWav {
  audioFormat: number;
  numChannels: number;
  sampleRate: number;
  bitsPerSample: number;
  data: Buffer;
}

function normalizeSpaceUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

function buildAuthHeaders(hfToken?: string): Record<string, string> {
  if (!hfToken) return {};
  return { Authorization: `Bearer ${hfToken}` };
}

function splitLongSegment(segment: string, maxChars: number): string[] {
  const words = segment.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  let current = "";

  for (const word of words) {
    if (word.length > maxChars) {
      if (current) {
        chunks.push(current);
        current = "";
      }
      for (let i = 0; i < word.length; i += maxChars) {
        chunks.push(word.slice(i, i + maxChars));
      }
      continue;
    }

    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) chunks.push(current);
      current = word;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

export function splitTextIntoChunks(
  text: string,
  maxChars = MAX_CHUNK_CHARS,
): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxChars) return [trimmed];

  const sentences = trimmed.split(/(?<=[.!?])\s+/).filter(Boolean);
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      if (current) {
        chunks.push(current);
        current = "";
      }
      chunks.push(...splitLongSegment(sentence, maxChars));
      continue;
    }

    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) chunks.push(current);
      current = sentence;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

function parseWav(buffer: Buffer): ParsedWav {
  if (
    buffer.length < 44 ||
    buffer.toString("ascii", 0, 4) !== "RIFF" ||
    buffer.toString("ascii", 8, 12) !== "WAVE"
  ) {
    throw new Error("Invalid WAV audio returned by TTS provider");
  }

  let offset = 12;
  let audioFormat = 1;
  let numChannels = 1;
  let sampleRate = 24000;
  let bitsPerSample = 16;
  let data: Buffer | null = null;

  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString("ascii", offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const chunkStart = offset + 8;
    const chunkEnd = Math.min(chunkStart + chunkSize, buffer.length);

    if (chunkId === "fmt " && chunkSize >= 16 && chunkStart + 16 <= buffer.length) {
      audioFormat = buffer.readUInt16LE(chunkStart);
      numChannels = buffer.readUInt16LE(chunkStart + 2);
      sampleRate = buffer.readUInt32LE(chunkStart + 4);
      bitsPerSample = buffer.readUInt16LE(chunkStart + 14);
    } else if (chunkId === "data") {
      data = buffer.subarray(chunkStart, chunkEnd);
      break;
    }

    // WAV chunks are word-aligned (padded to even byte boundary)
    offset = chunkStart + chunkSize + (chunkSize % 2);
  }

  if (!data) {
    throw new Error("WAV audio is missing data chunk");
  }

  return { audioFormat, numChannels, sampleRate, bitsPerSample, data };
}

function concatenateWavs(buffers: Buffer[]): Buffer {
  if (buffers.length === 1) return buffers[0];

  const parsed = buffers.map(parseWav);
  const first = parsed[0];
  const bytesPerSample = first.bitsPerSample / 8;
  const blockAlign = first.numChannels * bytesPerSample;
  const byteRate = first.sampleRate * blockAlign;
  const silenceBytes =
    Math.round((first.sampleRate * INTER_CHUNK_SILENCE_MS) / 1000) * blockAlign;
  const silence = Buffer.alloc(silenceBytes);

  const segments: Buffer[] = [];
  for (let i = 0; i < parsed.length; i++) {
    const item = parsed[i];
    if (
      item.audioFormat !== first.audioFormat ||
      item.numChannels !== first.numChannels ||
      item.sampleRate !== first.sampleRate ||
      item.bitsPerSample !== first.bitsPerSample
    ) {
      throw new Error("Mismatched WAV chunk formats from TTS provider");
    }
    if (i > 0) segments.push(silence);
    segments.push(item.data);
  }

  const combinedData = Buffer.concat(segments);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + combinedData.length, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(first.audioFormat, 20);
  header.writeUInt16LE(first.numChannels, 22);
  header.writeUInt32LE(first.sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(first.bitsPerSample, 34);
  header.write("data", 36, "ascii");
  header.writeUInt32LE(combinedData.length, 40);

  return Buffer.concat([header, combinedData]);
}

function extensionForMimeType(contentType: string): string {
  const normalized = contentType.split(";")[0]?.trim().toLowerCase();
  switch (normalized) {
    case "audio/mpeg":
    case "audio/mp3":
      return "mp3";
    case "audio/flac":
      return "flac";
    case "audio/ogg":
      return "ogg";
    case "audio/mp4":
    case "audio/m4a":
      return "m4a";
    case "audio/webm":
      return "webm";
    default:
      return "wav";
  }
}

async function fetchReferenceAudio(voiceKey: string): Promise<{
  bytes: ArrayBuffer;
  mimeType: string;
  fileName: string;
}> {
  const signedUrl = await getSignedAudioUrl(voiceKey);
  const response = await fetch(signedUrl, {
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch reference voice audio (${response.status})`);
  }

  const mimeType =
    response.headers.get("content-type")?.split(";")[0]?.trim() || "audio/wav";
  const ext = extensionForMimeType(mimeType);
  const bytes = await response.arrayBuffer();

  return {
    bytes,
    mimeType,
    fileName: `reference.${ext}`,
  };
}

async function uploadFileToGradio(
  spaceUrl: string,
  refAudio: { bytes: ArrayBuffer; mimeType: string; fileName: string },
  headers: Record<string, string>,
): Promise<GradioFileData> {
  const form = new FormData();
  form.append(
    "files",
    new Blob([refAudio.bytes], { type: refAudio.mimeType }),
    refAudio.fileName,
  );

  const response = await fetch(`${spaceUrl}/gradio_api/upload`, {
    method: "POST",
    headers,
    body: form,
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `Gradio upload failed (${response.status}): ${body.slice(0, 200)}`,
    );
  }

  const uploaded = (await response.json()) as string[];
  const path = uploaded[0];
  if (!path) {
    throw new Error("Gradio upload returned no file path");
  }

  return {
    path,
    orig_name: refAudio.fileName,
    mime_type: refAudio.mimeType,
    is_stream: false,
    meta: { _type: "gradio.FileData" },
  };
}

async function callGradioEndpoint(
  spaceUrl: string,
  endpoint: string,
  data: unknown[],
  headers: Record<string, string>,
): Promise<Buffer> {
  const callRes = await fetch(`${spaceUrl}/gradio_api/call/${endpoint}`, {
    method: "POST",
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ data }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!callRes.ok) {
    const body = await callRes.text().catch(() => "");
    throw new Error(
      `Gradio call failed (${callRes.status}): ${body.slice(0, 200)}`,
    );
  }

  const callJson = (await callRes.json()) as { event_id?: string };
  if (!callJson.event_id) {
    throw new Error("Gradio call returned no event_id");
  }

  const sseRes = await fetch(
    `${spaceUrl}/gradio_api/call/${endpoint}/${callJson.event_id}`,
    {
      headers,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );

  if (!sseRes.ok) {
    const body = await sseRes.text().catch(() => "");
    throw new Error(
      `Gradio stream failed (${sseRes.status}): ${body.slice(0, 200)}`,
    );
  }

  const sseText = await sseRes.text();
  let currentEvent = "";
  let completePayload: string | null = null;
  let errorPayload: string | null = null;

  for (const rawLine of sseText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith("event:")) {
      currentEvent = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      const payload = line.slice(5).trim();
      if (currentEvent === "complete") {
        completePayload = payload;
      } else if (currentEvent === "error") {
        errorPayload = payload;
      }
    }
  }

  if (errorPayload) {
    throw new Error(`TTS generation error: ${errorPayload.slice(0, 240)}`);
  }

  if (!completePayload) {
    throw new Error("TTS generation ended without returning audio");
  }

  const result = JSON.parse(completePayload) as Array<{
    url?: string;
    path?: string;
  }>;
  const outputFile = result?.[0];
  const fileUrl =
    outputFile?.url ??
    (outputFile?.path
      ? `${spaceUrl}/gradio_api/file=${outputFile.path}`
      : null);

  if (!fileUrl) {
    throw new Error("TTS provider returned no audio file URL");
  }

  const audioRes = await fetch(fileUrl, {
    headers,
    signal: AbortSignal.timeout(30_000),
  });

  if (!audioRes.ok) {
    throw new Error(`Failed to download generated audio (${audioRes.status})`);
  }

  const buffer = Buffer.from(await audioRes.arrayBuffer());
  parseWav(buffer);
  return buffer;
}

async function generateViaTurboSpace(
  spaceUrl: string,
  chunks: string[],
  refAudio: { bytes: ArrayBuffer; mimeType: string; fileName: string },
  params: GenerateSpeechParams,
  headers: Record<string, string>,
): Promise<Buffer> {
  const uploadedFile = await uploadFileToGradio(spaceUrl, refAudio, headers);
  const audioChunks: Buffer[] = [];

  for (const chunk of chunks) {
    const wav = await callGradioEndpoint(
      spaceUrl,
      "generate",
      [
        chunk,
        uploadedFile,
        Math.max(0.05, Math.min(2.0, params.temperature)),
        0,
        0.0,
        Math.max(0.0, Math.min(1.0, params.topP)),
        Math.max(1, Math.round(params.topK)),
        Math.max(1.0, Math.min(2.0, params.repetitionPenalty)),
        params.normLoudness ?? true,
      ],
      headers,
    );
    audioChunks.push(wav);
  }

  return concatenateWavs(audioChunks);
}

async function generateViaStandardSpace(
  spaceUrl: string,
  chunks: string[],
  refAudio: { bytes: ArrayBuffer; mimeType: string; fileName: string },
  params: GenerateSpeechParams,
  headers: Record<string, string>,
): Promise<Buffer> {
  const uploadedFile = await uploadFileToGradio(spaceUrl, refAudio, headers);
  const audioChunks: Buffer[] = [];

  for (const chunk of chunks) {
    const wav = await callGradioEndpoint(
      spaceUrl,
      "generate_tts_audio",
      [
        chunk,
        uploadedFile,
        0.5,
        Math.max(0.05, Math.min(2.0, params.temperature)),
        0,
        0.5,
        false,
      ],
      headers,
    );
    audioChunks.push(wav);
  }

  return concatenateWavs(audioChunks);
}

export async function generateSpeech(
  params: GenerateSpeechParams,
): Promise<Buffer> {
  // Optional legacy Modal backend when explicitly opted in
  if (env.TTS_PROVIDER === "modal" && chatterbox) {
    const { data, error } = await chatterbox.POST("/generate", {
      body: {
        prompt: params.text,
        voice_key: params.voiceKey,
        temperature: params.temperature,
        top_p: params.topP,
        top_k: params.topK,
        repetition_penalty: params.repetitionPenalty,
        norm_loudness: params.normLoudness ?? true,
      },
      parseAs: "arrayBuffer",
    });

    if (error || !(data instanceof ArrayBuffer)) {
      throw new Error("Failed to generate audio via Modal endpoint");
    }

    return Buffer.from(data);
  }

  const chunks = splitTextIntoChunks(params.text);
  if (!chunks.length) {
    throw new Error("Please enter text to synthesize");
  }

  const refAudio = await fetchReferenceAudio(params.voiceKey);
  const headers = buildAuthHeaders(env.HF_ACCESS_TOKEN);
  const primarySpaceUrl = normalizeSpaceUrl(
    env.HF_TTS_SPACE_URL ?? DEFAULT_TURBO_SPACE_URL,
  );

  try {
    return await generateViaTurboSpace(
      primarySpaceUrl,
      chunks,
      refAudio,
      params,
      headers,
    );
  } catch (primaryError) {
    console.warn(
      "Primary HF ZeroGPU Chatterbox Turbo space failed, trying fallback:",
      primaryError instanceof Error ? primaryError.message : primaryError,
    );

    if (primarySpaceUrl === FALLBACK_STANDARD_SPACE_URL) {
      throw primaryError;
    }

    return await generateViaStandardSpace(
      FALLBACK_STANDARD_SPACE_URL,
      chunks,
      refAudio,
      params,
      headers,
    );
  }
}
