import express from 'express';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(cors());

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (!origin || origin === 'null') {
    res.setHeader('Access-Control-Allow-Origin', '*');
  } else {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json());

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const BASE_DE_CONOCIMIENTO = `
  Somos [Nombre de tu organización].
  Eventos próximos: ...
  Cursos disponibles: ...
`;

const INSTRUCCION_DEL_SISTEMA = `
  Eres el asistente virtual de [Nombre de tu organización].
  Responde de forma amable y breve basándote en:
  ${BASE_DE_CONOCIMIENTO}
  Si el usuario quiere inscribirse o hablar con alguien, invítalo a WhatsApp: https://wa.me/5215500000000
`;

app.post('/api/chat', async (req, res) => {
  try {
    const userMessage = req.body?.message;
    if (!userMessage) {
      return res.status(400).json({ reply: 'Falta el mensaje.' });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: userMessage,
      config: { systemInstruction: INSTRUCCION_DEL_SISTEMA },
    });

    res.json({ reply: response.text });
  } catch (error) {
    console.error(error);
    res.status(500).json({ reply: 'Error al consultar la IA.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor listo en puerto ${PORT}`));
