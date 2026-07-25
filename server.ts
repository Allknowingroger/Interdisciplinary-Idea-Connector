import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

// API route for generating interdisciplinary ideas
app.post('/api/connect', async (req, res) => {
  try {
    const { field1, field2 } = req.body;
    if (!field1 || !field2 || field1 === field2) {
      return res.status(400).json({ error: 'Please select two different fields.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY environment variable is not set.' });
    }

    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const ideaPrompt = `You are an expert interdisciplinary researcher and visionary innovator.
Analyze the synthesis between the field of "${field1}" and the field of "${field2}".
Generate a unique, visionary interdisciplinary concept that bridges these two domains.

Respond with JSON adhering strictly to the schema provided.
For 'svgDiagram', create a clean, modern, responsive SVG code snippet (viewBox="0 0 600 240", with dark/light gradients, node shapes for ${field1}, ${field2}, and the synthesized concept, connecting lines, and legible text labels).`;

    const ideaSchema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "Title of the interdisciplinary concept" },
        summary: { type: Type.STRING, description: "Concise 1-2 sentence executive summary" },
        description: { type: Type.STRING, description: "Detailed multi-sentence explanation of the concept" },
        keyApplications: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "3 real-world practical applications or future research directions"
        },
        imagePrompt: { type: Type.STRING, description: "Prompt for an AI image generator depicting this concept" },
        svgDiagram: { type: Type.STRING, description: "Standalone valid SVG string representing the concept workflow" },
        url: { type: Type.STRING, description: "A relevant educational or research URL for further exploration" }
      },
      required: ['title', 'summary', 'description', 'keyApplications', 'imagePrompt', 'svgDiagram', 'url'],
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: ideaPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: ideaSchema,
        temperature: 0.85
      },
    });

    if (!response.text) {
      throw new Error("No response returned from the Gemini model.");
    }

    const resultData = JSON.parse(response.text);

    let imageUrl: string | null = null;
    try {
      const imgRes = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts: [{ text: resultData.imagePrompt || `Futuristic conceptual art representing ${field1} and ${field2}` }]
        },
        config: {
          imageConfig: {
            aspectRatio: "16:9"
          }
        }
      });

      if (imgRes.candidates?.[0]?.content?.parts) {
        for (const part of imgRes.candidates[0].content.parts) {
          if (part.inlineData?.data) {
            imageUrl = `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
            break;
          }
        }
      }
    } catch (imgErr) {
      console.warn("Image generation failed or skipped (using SVG visualization as primary visual):", imgErr);
    }

    return res.json({
      ...resultData,
      imageUrl
    });

  } catch (error) {
    console.error("Error in /api/connect:", error);
    const message = error instanceof Error ? error.message : "An error occurred while generating the concept.";
    return res.status(500).json({ error: message });
  }
});

// Configure Vite server middleware in dev mode or serve static files in prod
if (process.env.NODE_ENV !== 'production') {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa'
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
}

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
