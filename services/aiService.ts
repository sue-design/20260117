
import { GoogleGenAI, Modality, Type } from "@google/genai";

// Manual implementation of audio decoding as required by guidelines for raw PCM streams
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

/**
 * Fetches and decodes Korean speech into an AudioBuffer.
 * Uses the latest API key by initializing the client right before the call.
 */
export const fetchKoreanAudio = async (text: string, audioCtx: AudioContext): Promise<AudioBuffer> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Read this Korean sentence clearly: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("No audio returned");

    return await decodeAudioData(decode(base64Audio), audioCtx, 24000, 1);
  } catch (err) {
    console.error("Gemini TTS Failed", err);
    throw err;
  }
};

// Simple wrapper for quick synthesis in library or elsewhere
export const speakKoreanSimple = async (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ko-KR';
    window.speechSynthesis.speak(utterance);
};

export const generateCloze = async (text: string): Promise<string[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Select 1-2 important Korean keywords (vocabulary or particles) from this sentence to create a fill-in-the-blank exercise. Return them as a JSON array of strings. Sentence: "${text}"`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      }
    }
  });
  try {
    // Access .text property directly (not as a method) and handle potential undefined
    const jsonStr = response.text?.trim() || '[]';
    return JSON.parse(jsonStr);
  } catch {
    return [];
  }
};

export async function* splitSentencesStream(text: string) {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const responseStream = await ai.models.generateContentStream({
    model: "gemini-3-flash-preview",
    contents: `Task: Split the following Korean text into individual sentences. 
Rules:
1. Return ONLY the sentences.
2. Separate each sentence with exactly "|||".
3. Do not add numbers, translations, or notes.
Text: ${text}`,
  });

  let buffer = '';
  for await (const chunk of responseStream) {
    // Safely access .text from streaming chunks
    const textPart = chunk.text || '';
    if (textPart) {
      buffer += textPart;
      const parts = buffer.split('|||');
      buffer = parts.pop() || '';
      for (const part of parts) {
        const trimmed = part.trim();
        if (trimmed) yield trimmed;
      }
    }
  }
  if (buffer.trim()) {
    yield buffer.trim();
  }
}
