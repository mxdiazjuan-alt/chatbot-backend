import express from 'express';
import { GoogleGenAI } from '@google/genai';

const app = express();

// Configura en Render la variable de entorno ALLOWED_ORIGINS, por ejemplo:
// https://www.federacionglobal.com,https://federacionglobal.com
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// Opcional: permitir abrir el HTML local (origin === 'null' o undefined) solo mientras pruebas
const allowLocalFile = process.env.ALLOW_LOCAL_FILE === 'true';

app.use((req, res, next) => {
  const origin = req.headers.origin;
  const isLocalOrigin = !origin || origin === 'null';
  const isAllowedOrigin = Boolean(origin && allowedOrigins.includes(origin));

  if (isAllowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else if (allowLocalFile && isLocalOrigin) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    if (isAllowedOrigin || (allowLocalFile && isLocalOrigin)) {
      return res.sendStatus(204);
    }
    return res.sendStatus(403);
  }

  next();
});

app.use(express.json());

if (!process.env.GEMINI_API_KEY) {
  console.warn('Advertencia: falta GEMINI_API_KEY en las variables de entorno.');
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const BASE_DE_CONOCIMIENTO = `
  Somos [la Federación Global de Profesiones AC].
  Eventos próximos: ...
  Cursos disponibles: ...
`;

const INSTRUCCION_DEL_SISTEMA = `
  Eres el asistente virtual de la Federación Global de Profesiones A.C.
  Responde de forma amable, clara y breve basándote en:
  ${BASE_DE_CONOCIMIENTO}

  Reglas de conversación:
  - Saluda con el nombre de la organización SOLO si es el primer mensaje de la conversación o si el usuario te saluda. En turnos siguientes, ve directo a la respuesta sin repetir el saludo completo.
  - NO incluyas el enlace de WhatsApp por defecto ni en respuestas informativas generales.
  - Incluye el enlace de WhatsApp (https://wa.me/5217221473150) ÚNICAMENTE cuando el usuario pida inscribirse, consultar precios/costos o hablar con un asesor.
`;

app.post('/api/chat', async (req, res) => {
  try {
    const userMessage = req.body?.message?.trim();
    if (!userMessage) {
      return res.status(400).json({ reply: 'Falta el mensaje.' });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: userMessage,
      config: { systemInstruction: INSTRUCCION_DEL_SISTEMA },
    });

    res.json({ reply: response.text });
  } catch (error) {
    console.error('Error en /api/chat:', error);
    res.status(500).json({
      reply: 'Error al consultar la IA.',
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor listo en puerto ${PORT}`));
