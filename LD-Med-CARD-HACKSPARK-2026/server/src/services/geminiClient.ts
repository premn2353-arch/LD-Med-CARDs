import { GoogleGenAI, Type } from '@google/genai';

export interface AiReportExplanation {
  sourceLabel: string;
  extractedTextSummary: string;
  englishExplanation: string;
  tamilExplanation: string;
  keyTerms: Array<{
    term: string;
    englishMeaning: string;
    tamilMeaning: string;
  }>;
  keySections: Array<{
    heading: string;
    englishSummary: string;
    tamilSummary: string;
  }>;
  doctorDiscussionPoints: Array<{
    english: string;
    tamil: string;
  }>;
  disclaimer: {
    english: string;
    tamil: string;
  };
  model: string;
  generatedAt: string;
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.length > 10);
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable AI Medical Report explanations.'
    ) as Error & { status?: number };
    err.status = 503;
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const REPORT_EXPLANATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    extractedTextSummary: {
      type: Type.STRING,
      description: 'Concise neutral extraction of the key readable findings, test names, and values from the medical report.',
    },
    englishExplanation: {
      type: Type.STRING,
      description: 'Clear, patient-friendly educational explanation of what this report covers in plain English (3-5 sentences). Never diagnose or prescribe.',
    },
    tamilExplanation: {
      type: Type.STRING,
      description: 'Clear, patient-friendly educational explanation of what this report covers in natural, respectful Tamil (தமிழ்) (3-5 sentences). Never diagnose or prescribe.',
    },
    keyTerms: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          term: { type: Type.STRING },
          englishMeaning: { type: Type.STRING },
          tamilMeaning: { type: Type.STRING },
        },
        required: ['term', 'englishMeaning', 'tamilMeaning'],
      },
      description: 'Up to 6 medical terms or abbreviations found in the report with plain English and Tamil explanations.',
    },
    keySections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          heading: { type: Type.STRING },
          englishSummary: { type: Type.STRING },
          tamilSummary: { type: Type.STRING },
        },
        required: ['heading', 'englishSummary', 'tamilSummary'],
      },
      description: 'Key structured sections summarized from the report in both English and Tamil.',
    },
    doctorDiscussionPoints: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          english: { type: Type.STRING },
          tamil: { type: Type.STRING },
        },
        required: ['english', 'tamil'],
      },
      description: '3 to 5 practical questions or points the patient should discuss with their licensed doctor.',
    },
  },
  required: [
    'extractedTextSummary',
    'englishExplanation',
    'tamilExplanation',
    'keyTerms',
    'keySections',
    'doctorDiscussionPoints',
  ],
};

const MEDICAL_SAFETY_SYSTEM_INSTRUCTION = `You are LD Med-CARD's (Lifetime Digital Med Cards) educational Medical Report Assistant.
Your sole role is to help patients and clinicians read medical documents more easily in plain English and natural Tamil (தமிழ்).

STRICT SAFETY & CLINICAL BOUNDARIES:
1. NEVER diagnose any disease, condition, or medical disorder.
2. NEVER prescribe, recommend, start, stop, or alter any medication or dosage.
3. NEVER claim certainty about clinical outcomes or replace a licensed physician.
4. Clearly summarize only the readable facts, values, and sections present in the provided report.
5. Explain medical jargon and lab abbreviations in plain, empathetic English AND accurate, natural Tamil (தமிழ்).
6. Suggest constructive questions the patient can ask their doctor at their next visit.
7. If the provided content is unreadable or not a medical report, state that clearly without inventing values.`;

export async function generateMedicalReportExplanation(params: {
  sourceLabel: string;
  reportText?: string;
  fileBuffer?: Buffer;
  fileMimeType?: string;
}): Promise<AiReportExplanation> {
  const ai = getGeminiClient();
  const model = 'gemini-4-hydrogen';

  const parts: Array<Record<string, any>> = [];

  if (params.fileBuffer && params.fileMimeType) {
    if (params.fileMimeType === 'text/plain') {
      const decoded = params.fileBuffer.toString('utf-8').slice(0, 16000);
      parts.push({ text: `Uploaded Medical Report Text (${params.sourceLabel}):\n${decoded}` });
    } else {
      parts.push({
        inlineData: {
          data: params.fileBuffer.toString('base64'),
          mimeType: params.fileMimeType,
        },
      });
    }
  }

  if (params.reportText?.trim()) {
    parts.push({
      text: `Medical Report Context / Text (${params.sourceLabel}):\n${params.reportText.trim().slice(0, 16000)}`,
    });
  }

  parts.push({
    text: 'Please extract the readable report contents, explain the medical terminology in simple English and Tamil (தமிழ்), summarize the key sections, and list helpful points to discuss with a doctor. Follow all safety boundaries strictly.',
  });

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts }],
      config: {
        systemInstruction: MEDICAL_SAFETY_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: REPORT_EXPLANATION_SCHEMA,
      },
    });

    const rawText = response.text;
    if (!rawText) {
      throw new Error('Gemini returned an empty response for this document.');
    }

    const parsed = JSON.parse(rawText);

    return {
      sourceLabel: params.sourceLabel,
      extractedTextSummary: String(parsed.extractedTextSummary || ''),
      englishExplanation: String(parsed.englishExplanation || ''),
      tamilExplanation: String(parsed.tamilExplanation || ''),
      keyTerms: Array.isArray(parsed.keyTerms) ? parsed.keyTerms.slice(0, 8) : [],
      keySections: Array.isArray(parsed.keySections) ? parsed.keySections.slice(0, 6) : [],
      doctorDiscussionPoints: Array.isArray(parsed.doctorDiscussionPoints)
        ? parsed.doctorDiscussionPoints.slice(0, 6)
        : [],
      disclaimer: {
        english:
          'AI-Generated Educational Explanation: This summary is for informational purposes only. It is not a medical diagnosis, treatment plan, or prescription. Always review your full report with a qualified doctor.',
        tamil:
          'AI உருவாக்கிய கல்வி விளக்கம்: இந்த சுருக்கம் பொதுத் தகவலுக்காக மட்டுமே. இது மருத்துவ நோய் கண்டறிதலோ அல்லது மருந்து பரிந்துரையோ அல்ல. உங்கள் முழு அறிக்கையையும் தகுதியான மருத்துவரிடம் காண்பித்து ஆலோசனை பெறுங்கள்.',
      },
      model,
      generatedAt: new Date().toISOString(),
    };
  } catch (err: any) {
    if (err?.status === 503) {
      throw err;
    }
    const status = err?.status && Number(err.status) >= 400 ? Number(err.status) : 502;
    const wrapped = new Error(
      err?.message
        ? `AI report explanation service error: ${err.message}`
        : 'Unable to reach Gemini AI service to explain this medical report.'
    ) as Error & { status?: number };
    wrapped.status = status;
    throw wrapped;
  }
}
