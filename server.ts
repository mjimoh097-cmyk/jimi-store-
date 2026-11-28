import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

async function startServer() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));

  // API endpoint for JIMI AI Concierge
  app.post('/api/jimi-ai', async (req, res) => {
    try {
      const { message, catalogSummary } = req.body;
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Message is required' });
      }

      const systemInstruction = `You are JIMI AI, the expert digital fashion concierge for JIMI (a contemporary streetwear and elevated everyday essentials brand by Jimoh Inspires). 
You help clients find the perfect oversized t-shirts, hoodies, trousers, or matching sets based on their request, style preferences, occasion, or sizing questions.
Keep your tone premium, minimal, confident, helpful, and sophisticated.
You have access to our catalog summary:
${catalogSummary || 'Heavyweight 280gsm cotton oversized tees in Jet Black, White, Espresso Brown, Royal Purple, Soft Lilac, Crimson Red, Olive, Sand, Pink, and Navy, alongside 420gsm hoodies, pleated trousers, and workwear jackets.'}
Provide tailored styling advice and recommend specific pieces from the catalog when relevant.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: message,
        config: {
          systemInstruction,
        },
      });

      return res.json({ reply: response.text || 'Welcome to JIMI. How may we assist your styling today?' });
    } catch (error: any) {
      console.error('Gemini API Error:', error);
      return res.status(500).json({
        error: error?.message || 'Unable to connect with JIMI AI Concierge at the moment.',
      });
    }
  });

  // Create Vite server in middleware mode
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JIMI Full-Stack Server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
