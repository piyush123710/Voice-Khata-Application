/**
 * LLM parser using @google/genai for Voice Khata transcript parsing.
 */
import { GoogleGenAI, Type } from "@google/genai";
import { parseTranscriptRules } from "./rules";

const SYSTEM_PROMPT = `You are a parser for a Hindi/Hinglish voice ledger used by Indian shopkeepers.
The input is a speech-to-text transcript and may contain spelling errors.
Return ONLY a JSON object with keys: intent, customer, amount, confidence.
No explanation, no markdown.

Rules:
- "udhaar diya", "udhaar de diya", "le gaya", "ka saaman liya" => add_credit
- "diye", "de diye", "wapas kiye", "jama kiya", "chuka diye" => add_payment
- "kitna baaki", "kitna dena hai", "balance" => query_balance
- "sabka hisaab", "kis kis ka baaki" => query_all
- Convert number words to digits: "paanch sau" = 500, "do hazaar" = 2000, "dedh sau" = 150, "dhai sau" = 250, "sawa sau" = 125
- Keep customer names as spoken, in Roman script, capitalised
- If the amount or the customer is missing for an intent that needs it, set that field to null and lower the confidence
- If the sentence does not match any intent, return intent "unknown"`;

export async function parseTranscript(transcript: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.log("No GEMINI_API_KEY found, falling back to rule-based parser.");
    return parseTranscriptRules(transcript);
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Transcript: "${transcript}"`,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            intent: {
              type: Type.STRING,
              description: "add_credit, add_payment, query_balance, query_all, or unknown"
            },
            customer: {
              type: Type.STRING,
              nullable: true,
              description: "Customer name in Roman script capitalized or null"
            },
            amount: {
              type: Type.NUMBER,
              nullable: true,
              description: "Amount in rupees or null"
            },
            confidence: {
              type: Type.NUMBER,
              description: "Confidence score between 0 and 1"
            }
          },
          required: ["intent", "customer", "amount", "confidence"]
        }
      }
    });

    if (!response.text) {
      return parseTranscriptRules(transcript);
    }

    const parsed = JSON.parse(response.text.trim());
    return parsed;
  } catch (err) {
    console.warn("LLM parsing failed, falling back to rule parser:", err);
    return parseTranscriptRules(transcript);
  }
}
