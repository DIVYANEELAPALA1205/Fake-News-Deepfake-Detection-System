import express from 'express';
import path from 'path';
import multer from 'multer';
import * as dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

// Relative imports with explicit file extensions for ESM
import { db } from './src/db/index.ts';
import { verifications, feedback, users } from './src/db/schema.ts';
import { requireAuth, optionalAuth, AuthRequest } from './src/middleware/auth.ts';
import { eq, desc } from 'drizzle-orm';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Initialize Google GenAI
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Configure Multer for in-memory file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

// Middleware for parsing JSON and URLencoded bodies
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

/**
 * Endpoint: Verify News Article Text
 * Uses Google Search Grounding to verify claims and provide NLP styling, bias level, and credibility score.
 */
app.post('/api/verify/text', optionalAuth, async (req: AuthRequest, res) => {
  const { text, title } = req.body;

  if (!text) {
    return res.status(400).json({ error: 'Text content is required for verification.' });
  }

  const articleTitle = title || text.substring(0, 60) + '...';

  try {
    const prompt = `
You are an expert AI fact-checking and news analysis system.
Please analyze the following news article or statement for factual accuracy, bias, logical fallacies, and misinformation.

Article Title: ${articleTitle}
Article Text:
${text}

You MUST utilize Google Search grounding to verify the specific claims made in this text.
Look for matches, counter-claims, or consensus in reputable news publications, scientific literature, or official government portals.

Respond strictly with a JSON object containing the following keys (do not wrap in markdown blocks other than JSON):
{
  "score": <number between 0 and 100 where 100 is fully credible/authentic and 0 is complete fabrication/hoax>,
  "status": "<one of 'genuine', 'suspicious', 'manipulated', 'fake'>",
  "biasLevel": "<one of 'low', 'medium', 'high'>",
  "explanation": "<a detailed markdown summary explaining why the article received this score, listing key facts, logical fallacies if any, and general truthfulness>",
  "findings": ["<finding 1>", "<finding 2>", "..."],
  "sourceCheck": "<a short summary of how the claims align with mainstream reports or trusted sources>"
}
`;

    // Call Gemini with Search Grounding
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        tools: [{ googleSearch: {} }],
      },
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error('Gemini failed to return a response.');
    }

    // Parse the JSON result from the model
    let parsedResult;
    try {
      parsedResult = JSON.parse(resultText.trim());
    } catch (parseErr) {
      console.error('Failed to parse Gemini JSON:', resultText);
      // Fallback response structure
      parsedResult = {
        score: 50,
        status: 'suspicious',
        biasLevel: 'medium',
        explanation: resultText,
        findings: ['Failed to format standard JSON. Raw analysis returned.'],
        sourceCheck: 'Grounding search conducted but format check failed.',
      };
    }

    // Extract search grounding metadata
    const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
    const sources: Array<{ title: string; url: string }> = [];

    if (groundingMetadata && groundingMetadata.groundingChunks) {
      for (const chunk of groundingMetadata.groundingChunks) {
        if (chunk.web) {
          sources.push({
            title: chunk.web.title || 'Source',
            url: chunk.web.uri || '',
          });
        }
      }
    }

    // Prepare full analysis details
    const analysisDetails = {
      biasLevel: parsedResult.biasLevel,
      findings: parsedResult.findings,
      sourceCheck: parsedResult.sourceCheck,
      sources: sources, // Actual grounding links
      queries: groundingMetadata?.webSearchQueries || [],
    };

    // Save to the database
    const saved = await db.insert(verifications)
      .values({
        userId: req.dbUser ? req.dbUser.id : null,
        contentType: 'news',
        title: articleTitle,
        content: text,
        mediaUrl: null,
        score: parsedResult.score,
        status: parsedResult.status,
        explanation: parsedResult.explanation,
        analysisDetails: JSON.stringify(analysisDetails),
      })
      .returning();

    res.json({
      ...saved[0],
      analysisDetails, // return hydrated details
    });
  } catch (error: any) {
    console.error('Error in news verification:', error);
    res.status(500).json({ error: error.message || 'Verification process failed.' });
  }
});

/**
 * Endpoint: Verify Uploaded Image or Video (Deepfake / Manipulation Detection)
 * Accepts a file and analyzes it for editing, AI artifacts, deepfake traits, or synthetic voice.
 */
app.post('/api/verify/media', optionalAuth, upload.single('file'), async (req: AuthRequest, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No media file uploaded.' });
  }

  const { title } = req.body;
  const fileName = title || req.file.originalname;
  const mimeType = req.file.mimetype;
  const isImage = mimeType.startsWith('image/');
  const isVideo = mimeType.startsWith('video/');

  if (!isImage && !isVideo) {
    return res.status(400).json({ error: 'Only image and video files are supported.' });
  }

  try {
    const base64Data = req.file.buffer.toString('base64');
    const mediaPart = {
      inlineData: {
        mimeType: mimeType,
        data: base64Data,
      },
    };

    let promptText = '';
    if (isImage) {
      promptText = `
You are an expert AI Forensic Image Analyst.
Please analyze this uploaded image to determine if it is:
1. Genuine/Untouched photograph.
2. Photoshop edited/manipulated (splicing, clone-stamping, color-filtering, element removal).
3. Completely AI-Generated (Midjourney, Stable Diffusion, DALL-E, etc.).

Analyze specific visual signals:
- Noise consistency across the image.
- Light direction and shadow matching of subjects.
- Edge artifacts, blur discrepancies, or pixelation anomalies.
- AI artifacts (unnatural finger shapes, strange eyes, text gibberish, asymmetrical glasses, background melting).

Respond strictly with a JSON object containing:
{
  "score": <number between 0 and 100 where 100 is fully genuine photo and 0 is fully fake/AI-generated>,
  "status": "<one of 'genuine', 'suspicious', 'manipulated', 'fake'>",
  "manipulationType": "<e.g., 'AI Generated', 'Photoshop Spliced', 'Genuine Photo', 'Metadata altered'>",
  "explanation": "<a detailed markdown forensic explanation of your visual analysis, pointing out specific parts of the image and why they look manipulated or real>",
  "findings": ["<visual cue 1, e.g., Unnatural blending on facial edges>", "<visual cue 2>", "..."],
  "sourceCheck": "<summary of reverse search logic or contextual likelihood>"
}
`;
    } else {
      promptText = `
You are an expert AI forensic Video & Audio Deepfake Analyst.
Please analyze this video file or sequence to identify if it is:
1. Real and unaltered video.
2. Face-swapped deepfake (manipulated facial boundaries, double eyebrows, eye-blinking mismatch).
3. Lip-synced deepfake (mouth movements not matching speech, voice cloning artifacts).
4. Full AI-generated video (Sora, Veo, Runaway, etc.) or synthetically voiced.

Analyze specific cues:
- Facial boundary transitions, skin texture gradients, and unnatural lighting on the cheeks.
- Blinking rate and pupil shape consistency.
- Lip synchronization and vocal timber patterns (for any voice tracks).
- Temporal coherence between consecutive frames.

Respond strictly with a JSON object containing:
{
  "score": <number between 0 and 100 where 100 is fully authentic camera capture and 0 is synthetic deepfake>,
  "status": "<one of 'genuine', 'suspicious', 'manipulated', 'fake'>",
  "manipulationType": "<e.g., 'Face-Swap Deepfake', 'Lip-Sync AI', 'Synthesized Audio', 'Authentic Video'>",
  "explanation": "<a detailed markdown technical explanation of the face-tracking, voice cadence, eye blinking, or temporal consistency analysis>",
  "findings": ["<temporal anomaly 1, e.g., Double edges around chin boundaries>", "<audio anomaly 2>", "..."],
  "sourceCheck": "<contextual verification of deepfake pattern matching>"
}
`;
    }

    // Call Gemini with multimodal media input
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: {
        parts: [
          mediaPart,
          { text: promptText },
        ],
      },
      config: {
        responseMimeType: 'application/json',
      },
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error('Gemini failed to analyze the media.');
    }

    let parsedResult;
    try {
      parsedResult = JSON.parse(resultText.trim());
    } catch (parseErr) {
      console.error('Failed to parse media analysis JSON:', resultText);
      parsedResult = {
        score: 50,
        status: 'suspicious',
        manipulationType: isImage ? 'Edited/AI Image' : 'Deepfake Video',
        explanation: resultText,
        findings: ['Failed to format standard JSON. Raw forensic summary returned.'],
        sourceCheck: 'Digital scan completed with errors.',
      };
    }

    // Store media content as inline data URL so the user can see it in their history list!
    // For images, we can save the base64 URL. For videos, we can store a small thumbnail or reference.
    const mediaUrl = isImage ? `data:${mimeType};base64,${base64Data}` : `/assets/video-icon.png`;

    const analysisDetails = {
      manipulationType: parsedResult.manipulationType,
      findings: parsedResult.findings,
      sourceCheck: parsedResult.sourceCheck,
      fileName: fileName,
      fileSize: req.file.size,
      mimeType: mimeType,
    };

    // Save to the database
    const saved = await db.insert(verifications)
      .values({
        userId: req.dbUser ? req.dbUser.id : null,
        contentType: isImage ? 'image' : 'video',
        title: fileName,
        content: `Forensic scan of ${fileName} (${(req.file.size / 1024 / 1024).toFixed(2)} MB)`,
        mediaUrl: isImage ? mediaUrl : null, // Store only for images to prevent oversized DB, or we can save video path
        score: parsedResult.score,
        status: parsedResult.status,
        explanation: parsedResult.explanation,
        analysisDetails: JSON.stringify(analysisDetails),
      })
      .returning();

    res.json({
      ...saved[0],
      analysisDetails,
    });
  } catch (error: any) {
    console.error('Error in media verification:', error);
    res.status(500).json({ error: error.message || 'Media analysis failed.' });
  }
});

/**
 * Endpoint: Get user's scan/verification history
 */
app.get('/api/history', requireAuth, async (req: AuthRequest, res) => {
  try {
    const list = await db.select()
      .from(verifications)
      .where(eq(verifications.userId, req.dbUser!.id))
      .orderBy(desc(verifications.createdAt));

    // Hydrate analysisDetails JSON
    const hydrated = list.map((item) => {
      let analysisObj = null;
      if (item.analysisDetails) {
        try {
          analysisObj = JSON.parse(item.analysisDetails);
        } catch {
          // ignore
        }
      }
      return {
        ...item,
        analysisDetails: analysisObj,
      };
    });

    res.json(hydrated);
  } catch (error: any) {
    console.error('Error fetching history:', error);
    res.status(500).json({ error: 'Failed to fetch verification history.' });
  }
});

/**
 * Endpoint: Submit report/feedback on correct/incorrect results
 */
app.post('/api/feedback', optionalAuth, async (req: AuthRequest, res) => {
  const { verificationId, isCorrect, userNotes } = req.body;

  if (verificationId === undefined || isCorrect === undefined) {
    return res.status(400).json({ error: 'verificationId and isCorrect are required.' });
  }

  try {
    const saved = await db.insert(feedback)
      .values({
        verificationId: Number(verificationId),
        userId: req.dbUser ? req.dbUser.id : null,
        isCorrect: Boolean(isCorrect),
        userNotes: userNotes || null,
      })
      .returning();

    res.json({ success: true, feedback: saved[0] });
  } catch (error: any) {
    console.error('Error submitting feedback:', error);
    res.status(500).json({ error: 'Failed to submit feedback.' });
  }
});

// Configure Vite or Static Assets serving
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
