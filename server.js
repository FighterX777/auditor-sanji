import express from 'express';
import cors from 'cors';
import { config } from 'dotenv';
import { GoogleGenAI } from '@google/genai';

config();

const app = express();

// ---- Config (mirrors config.ts for the Node server) ----
const SERVER_PORT = 3001;
const REQUEST_BODY_LIMIT = '50mb';

const GEMINI_MODEL = 'gemini-2.5-pro';

const NVIDIA_TEXT_MODEL = 'meta/llama-3.1-8b-instruct';           // fast, text-only
const NVIDIA_VISION_MODEL = 'meta/llama-4-maverick-17b-128e-instruct';  // fast, vision
const NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';

// --------------------------------------------------------

app.use(cors());
app.use(express.json({ limit: REQUEST_BODY_LIMIT }));

// ---- Gemini setup ----
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
let ai = null;
if (GEMINI_API_KEY) {
  ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  console.log(`✅ Gemini API key loaded (model: ${GEMINI_MODEL})`);
} else {
  console.warn('⚠️  GEMINI_API_KEY not set — /api/gemini will be unavailable');
}

// ---- Nvidia setup ----
const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
if (NVIDIA_API_KEY) {
  console.log(`✅ Nvidia API key loaded (text: ${NVIDIA_TEXT_MODEL} | vision: ${NVIDIA_VISION_MODEL})`);
} else {
  console.warn('⚠️  NVIDIA_API_KEY not set — /api/nvidia will be unavailable');
}

// ---- Helpers ----

// Convert OpenAI-style message content into Gemini parts
const toGeminiParts = (content) => {
  if (typeof content === 'string') {
    return [{ text: content }];
  }
  return content.map((part) => {
    if (part.type === 'text') return { text: part.text };
    if (part.type === 'image_url') {
      const url = part.image_url.url;
      const [meta, data] = url.split(',');
      const mimeType = meta.match(/data:(.*);base64/)?.[1] || 'image/jpeg';
      return { inlineData: { mimeType, data } };
    }
    return { text: '' };
  });
};

// ---- Routes ----

// Gemini 2.5 Pro proxy
app.post('/api/gemini', async (req, res) => {
  if (!ai) {
    return res.status(503).json({ error: 'Gemini API key not configured on server' });
  }

  try {
    const { messages, temperature = 0.3, responseFormat } = req.body;

    const systemInstruction = messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n');

    const contents = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: toGeminiParts(m.content),
      }));

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        ...(systemInstruction && { systemInstruction }),
        temperature,
        ...(responseFormat?.type === 'json_object' && {
          responseMimeType: 'application/json',
        }),
      },
    });

    // Keep an OpenAI-compatible response shape so the frontend stays unchanged
    res.json({ choices: [{ message: { content: response.text } }] });
  } catch (error) {
    console.error('Gemini Server Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Nvidia proxy — uses a fast text model for plan/report, vision model for photos.
// The client passes `vision: true` in the body when sending an image.
app.post('/api/nvidia', async (req, res) => {
  if (!NVIDIA_API_KEY) {
    return res.status(503).json({ error: 'Nvidia API key not configured on server' });
  }

  try {
    const { messages, temperature = 0.3, vision = false } = req.body;
    const model = vision ? NVIDIA_VISION_MODEL : NVIDIA_TEXT_MODEL;

    const body = {
      model,
      messages,
      temperature,
      max_tokens: 4096,
    };

    console.log(`[Nvidia] model: ${model}, messages: ${messages.length}`);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 90000);

    let response;
    try {
      response = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${NVIDIA_API_KEY}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      const errText = await response.text();
      console.error(`[Nvidia] API error ${response.status}:`, errText);
      return res.status(response.status).json({ error: errText });
    }

    const data = await response.json();
    console.log(`[Nvidia] OK — finish_reason: ${data.choices?.[0]?.finish_reason}`);
    res.json(data);
  } catch (error) {
    if (error.name === 'AbortError') {
      console.error('[Nvidia] Request timed out after 90s');
      return res.status(504).json({ error: 'Nvidia API timed out' });
    }
    console.error('[Nvidia] Server Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(SERVER_PORT, () => {
  console.log(`🚀 Proxy server running on http://localhost:${SERVER_PORT}`);
});
