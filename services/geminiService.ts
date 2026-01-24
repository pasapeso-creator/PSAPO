import { GoogleGenAI } from "@google/genai";
import { MODELS } from "../constants";

// --- API Key Management ---
const API_KEYS = (import.meta.env.VITE_GEMINI_API_KEY || '').split(',').map(k => k.trim()).filter(k => k);
let currentKeyIndex = 0;

const getClient = () => {
  if (API_KEYS.length === 0) {
    console.error("No API keys found in environment variables!");
    return new GoogleGenAI({ apiKey: '' });
  }
  return new GoogleGenAI({ apiKey: API_KEYS[currentKeyIndex] });
};

const rotateKey = () => {
  if (API_KEYS.length <= 1) return false;
  
  currentKeyIndex = (currentKeyIndex + 1) % API_KEYS.length;
  console.log(`Switched to API Key #${currentKeyIndex + 1}`);
  return true;
};

// Generic retry wrapper that handles rotation
const executeWithRetry = async <T>(operation: (ai: GoogleGenAI) => Promise<T>, description: string): Promise<T> => {
  let attempts = 0;
  // We allow retrying across all keys + some buffer for 503s
  const maxGlobalAttempts = API_KEYS.length * 3 + 3; 
  
  while (attempts < maxGlobalAttempts) {
    try {
      const ai = getClient();
      return await operation(ai);
    } catch (error: any) {
      attempts++;
      const errorMessage = error.message || '';
      console.warn(`${description} Error (Attempt ${attempts}):`, errorMessage);

      // Case 1: API Key Issues (leaked, invalid, permission denied) -> Rotate Key
      if (
        errorMessage.includes('403') || 
        errorMessage.includes('PERMISSION_DENIED') ||
        errorMessage.includes('leaked') ||
        errorMessage.includes('invalid') ||
        errorMessage.includes('API key not valid') ||
        error.status === 403
      ) {
        console.warn("API Key issue detected. Switching to next key...");
        const rotated = rotateKey();
        if (rotated) {
          continue; // Retry with new key
        } else {
          throw new Error("جميع مفاتيح API غير صالحة. يرجى التواصل مع الدعم.");
        }
      }

      // Case 2: Quota Exceeded (429) -> Rotate Key immediately
      if (errorMessage.includes('429') || errorMessage.includes('RESOURCE_EXHAUSTED') || error.status === 429) {
        console.warn("Quota exceeded on current key. Switching key...");
        const rotated = rotateKey();
        if (rotated) {
          continue; // Retry immediately with new key
        } else {
          throw new Error("لقد تجاوزت الحد اليومي. يرجى المحاولة غداً.");
        }
      }

      // Case 3: Server Overloaded (503) -> Wait and Retry (same key)
      if (errorMessage.includes('503') || errorMessage.includes('overloaded') || error.status === 503) {
        console.warn("Server overloaded, waiting 2 seconds...");
        await new Promise(resolve => setTimeout(resolve, 2000));
        continue;
      }

      // Case 4: Network errors -> Retry once
      if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
        console.warn("Network error, retrying...");
        await new Promise(resolve => setTimeout(resolve, 1000));
        continue;
      }

      // Case 5: Other errors -> Throw with user-friendly message
      throw new Error("حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.");
    }
  }

  throw new Error(`فشل ${description} بعد عدة محاولات.`);
};

// --- Helper Functions ---
export const fileToGenerativePart = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const getMimeType = (file: File): string => {
  const type = file.type;
  if (type) return type;
  const ext = file.name.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'jpg': case 'jpeg': return 'image/jpeg';
    case 'png': return 'image/png';
    case 'gif': return 'image/gif';
    case 'webp': return 'image/webp';
    case 'pdf': return 'application/pdf';
    default: return 'image/jpeg';
  }
};

// --- Exported Services ---

// Helper to safely extract text from various SDK response formats
const extractTextFromResponse = (response: any): string => {
  try {
    // Log for debugging
    console.log("Extracting text from response:", response);

    // 1. Try response.text() if it's a function
    if (typeof response.text === 'function') {
      return response.text();
    }
    
    // 2. Try response.text if it's a property (string)
    if (typeof response.text === 'string') {
      return response.text;
    }

    // 3. Try candidates array (Google AI / Vertex AI common structure)
    if (response.candidates && response.candidates.length > 0) {
      const candidate = response.candidates[0];
      if (candidate.content && candidate.content.parts && candidate.content.parts.length > 0) {
        return candidate.content.parts.map((p: any) => p.text).join('');
      }
    }
    
    // 4. Try legacy/alternative paths
    if (response.response && typeof response.response.text === 'function') {
      return response.response.text();
    }

    return "";
  } catch (error) {
    console.error("Error extracting text:", error);
    return "";
  }
};

export const generateTextContent = async (prompt: string, systemInstruction?: string): Promise<string> => {
  return executeWithRetry(async (ai) => {
    const response = await ai.models.generateContent({
      model: MODELS.TEXT,
      contents: prompt,
      ...(systemInstruction && {
        config: { systemInstruction }
      })
    });
    
    const text = extractTextFromResponse(response);
    return text || "عذراً، لم يتم إنشاء محتوى.";
  }, "Generating Text");
};

export const solveQuiz = async (question: string, imageBase64?: string, mimeType: string = 'image/jpeg'): Promise<string> => {
  return executeWithRetry(async (ai) => {
    const parts: any[] = [];
    if (imageBase64) {
      parts.push({
        inlineData: { mimeType, data: imageBase64 }
      });
    }
    parts.push({ text: question });

    const response = await ai.models.generateContent({
      model: MODELS.QUIZ,
      contents: { parts },
    });
    
    const text = extractTextFromResponse(response);
    return text || "لم يتم العثور على إجابة.";
  }, "Solving Quiz");
};

export const solveSheet = async (file: File, prompt: string): Promise<string> => {
  const base64Data = await fileToGenerativePart(file);
  const mimeType = getMimeType(file);
  
  console.log(`Processing file: ${file.name}, Type: ${mimeType}`);

  return executeWithRetry(async (ai) => {
    const parts: any[] = [
      { inlineData: { mimeType, data: base64Data } },
      { text: prompt }
    ];

    const response = await ai.models.generateContent({
      model: MODELS.TEXT,
      contents: { parts },
      config: {
        systemInstruction: "You are an expert academic tutor. Analyze the worksheet/sheet image carefully. Solve ALL questions with EXTENSIVE detailed step-by-step explanations. IMPORTANT: For any mathematical content, YOU MUST USE LaTeX notation ($...$ for inline, $$...$$ for block). Do not use plain text for math. Output must be in English."
      }
    });

    const text = extractTextFromResponse(response);
    return text || "لم يتم العثور على حل.";
  }, "Solving Sheet");
};

