import { GoogleGenAI } from "@google/genai";
import {
  geminiAnalysisSchema,
  type GeminiAnalysisPayload,
} from "@/lib/validation/schemas";
import { CIVIC_CATEGORIES, type CivicCategory } from "@/types/civic";

export interface AnalyzeComplaintInput {
  title: string;
  description: string;
  userSelectedCategory: CivicCategory;
  address: string;
  imageBase64?: string | null;
  imageMimeType?: string | null;
}

export type GeminiAnalysisResult =
  | {
      ok: true;
      data: GeminiAnalysisPayload;
      modelName: string;
      rawResponse: Record<string, unknown>;
    }
  | {
      ok: false;
      reason: string;
    };

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && !key.startsWith("your-"));
}

export async function analyzeComplaintWithGemini(
  input: AnalyzeComplaintInput
): Promise<GeminiAnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey.startsWith("your-")) {
    return {
      ok: false,
      reason: "GEMINI_API_KEY is not configured. Complaint saved with AI analysis pending.",
    };
  }

  const modelName = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

  try {
    const ai = new GoogleGenAI({ apiKey });

    const systemInstruction = `You are CivicSignal's urban infrastructure triage AI assistant.
Analyze the citizen-submitted civic issue report (and photograph if provided).
Return ONLY a valid JSON object matching this exact schema:
{
  "category": one of ${JSON.stringify(CIVIC_CATEGORIES)},
  "issue": concise specific issue label (e.g. "Large arterial pothole", "Burst curb water main"),
  "severity_score": integer 0-100 (preliminary triage estimate only),
  "priority": one of ["Critical", "High", "Medium", "Low"],
  "department": one of [
    "Road Maintenance",
    "Solid Waste Management",
    "Water Supply & Mains",
    "Stormwater & Sewage",
    "Street Lighting & Power",
    "Public Infrastructure",
    "Public Safety & Traffic",
    "General Civic Services"
  ],
  "confidence": number between 0 and 1,
  "uncertainty_note": brief explicit note about what cannot be verified remotely or needs field inspection,
  "explanation": 1-2 sentence explanation of the civic impact and safety risk,
  "recommended_action": concise recommended municipal triage/inspection action
}
IMPORTANT RULES:
- Never claim an issue is physically verified or confirmed solely from an image or text.
- If the image is blurry, missing, unrelated, or ambiguous, lower confidence (< 0.65) and state uncertainty clearly.
- Never recommend auto-resolving a complaint.`;

    const promptText = `Citizen Report:
Title: ${input.title}
User-Selected Category: ${input.userSelectedCategory}
Location / Address: ${input.address}
Description: ${input.description}
Image Attached: ${input.imageBase64 ? "Yes (analyze visual evidence carefully)" : "No"}`;

    const contents: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [{ text: promptText }];

    if (input.imageBase64 && input.imageMimeType) {
      contents.push({
        inlineData: {
          mimeType: input.imageMimeType,
          data: input.imageBase64,
        },
      });
    }

    const response = await ai.models.generateContent({
      model: modelName,
      contents,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return {
        ok: false,
        reason: "Gemini returned an empty response.",
      };
    }

    const parsedJson = JSON.parse(rawText) as Record<string, unknown>;
    const validated = geminiAnalysisSchema.safeParse(parsedJson);

    if (!validated.success) {
      return {
        ok: false,
        reason: `Gemini response failed schema validation: ${validated.error.issues[0]?.message ?? "invalid format"}`,
      };
    }

    return {
      ok: true,
      data: validated.data,
      modelName,
      rawResponse: parsedJson,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown Gemini API error";
    return {
      ok: false,
      reason: `Gemini analysis unavailable: ${message}`,
    };
  }
}
