require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const pdfParseImport = require('pdf-parse');
const pdfParse = typeof pdfParseImport === 'function'
  ? pdfParseImport
  : pdfParseImport?.PDFParse || pdfParseImport?.default || pdfParseImport;
const mammoth = require('mammoth');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const PORT = process.env.PORT || 5000;
const AI_MODEL_NAME = process.env.GEINI_MODEL || process.env.GEINI_MODEL_NAME || 'text-bison';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'frontend')));

// Multer setup for file uploads
const upload = multer({
  dest: 'uploads/',
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/msword'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and Word documents are allowed'));
    }
  }
});

// Initialize Google AI
const genAI = new GoogleGenerativeAI(process.env.GEINI_API_KEY);

// Function to extract text from PDF
async function extractTextFromPDF(filePath) {
  const dataBuffer = fs.readFileSync(filePath);

  if (typeof pdfParse === 'function') {
    const data = await pdfParse(dataBuffer);
    return data.text;
  }

  if (pdfParse && typeof pdfParse.parse === 'function') {
    const data = await pdfParse.parse(dataBuffer);
    return data.text;
  }

  // Fallback for alternate export shapes
  const parser = new pdfParse(dataBuffer);
  const data = await parser.parse();
  return data.text;
}

// Function to extract text from Word document
async function extractTextFromWord(filePath) {
  const docBuffer = fs.readFileSync(filePath);
  const result = await mammoth.extractRawText({ buffer: docBuffer });
  return result.value;
}

// Function to extract text based on file type
async function extractText(filePath, mimeType) {
  if (mimeType === 'application/pdf') {
    return await extractTextFromPDF(filePath);
  } else {
    return await extractTextFromWord(filePath);
  }
}

// Function to analyze resume using Google Generative AI
async function analyzeResume(resumeText) {
  if (process.env.DISABLE_AI === 'true') {
    return {
      summary: 'AI disabled via DISABLE_AI; returning fallback analysis.',
      strengths: [],
      weaknesses: [],
      experience: { years: 0, highlights: [] },
      skills: { technical: [], soft: [] },
      education: { degrees: [], institutions: [] },
      recommendations: [],
      score: 0,
      keywords: []
    };
  }

  if (!genAI || typeof genAI.getGenerativeModel !== 'function') {
    return {
      summary: 'AI service unavailable; returning fallback analysis.',
      strengths: [],
      weaknesses: [],
      experience: { years: 0, highlights: [] },
      skills: { technical: [], soft: [] },
      education: { degrees: [], institutions: [] },
      recommendations: [],
      score: 0,
      keywords: []
    };
  }
  let model;
  try {
    console.log('AI init:', { AI_MODEL_NAME, apiKeyPresent: !!process.env.GEINI_API_KEY });
    model = genAI.getGenerativeModel({ model: AI_MODEL_NAME });
    console.log('AI model ready:', { modelType: typeof model, hasGenerateContent: typeof model.generateContent === 'function' });
  } catch (err) {
    console.error('AI model initialization failed:', err);
    return {
      summary: 'AI service unavailable; returning fallback analysis.',
      strengths: [],
      weaknesses: [],
      experience: { years: 0, highlights: [] },
      skills: { technical: [], soft: [] },
      education: { degrees: [], institutions: [] },
      recommendations: [],
      score: 0,
      keywords: []
    };
  }

  const prompt = `You are an expert resume analyzer. Analyze the following resume and provide detailed feedback. Return your analysis in JSON format with the following structure:
{
  "summary": "Overall summary of the candidate's profile",
  "strengths": ["strength1", "strength2", ...],
  "weaknesses": ["weakness1", "weakness2", ...],
  "experience": {
    "years": number,
    "highlights": ["highlight1", "highlight2", ...]
  },
  "skills": {
    "technical": ["skill1", "skill2", ...],
    "soft": ["skill1", "skill2", ...]
  },
  "education": {
    "degrees": ["degree1", "degree2", ...],
    "institutions": ["institution1", "institution2", ...]
  },
  "recommendations": ["recommendation1", "recommendation2", ...],
  "score": number (0-100),
  "keywords": ["keyword1", "keyword2", ...]
}

Resume text:
${resumeText}`;

  try {
    let result = await model.generateContent(prompt);
    let response = await result.response;
    let text = response.text();

    // Parse JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return { error: 'Could not parse AI response', rawResponse: text };
  } catch (error) {
    console.error('analyzeResume primary catch:', error);
    // Try fallback model
    try {
      model = genAI.getGenerativeModel({ model: AI_MODEL_NAME });
      let result = await model.generateContent(prompt);
      let response = await result.response;
      let text = response.text();

      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return { error: 'Could not parse AI response', rawResponse: text };
    } catch (fallbackError) {
      console.error('analyzeResume fallback catch:', fallbackError);
      return { error: 'Resume analysis failed', message: error.message || fallbackError.message };
    }
  }
}

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'Resume Analyzer API is running' });
});

// Resume upload and analysis
app.post('/analyze', upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Extract text from resume
    const resumeText = await extractText(req.file.path, req.file.mimetype);

    if (!resumeText || resumeText.trim().length === 0) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Could not extract text from resume' });
    }

    // Analyze resume with AI
    const analysis = await analyzeResume(resumeText);

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    res.json({
      success: true,
      analysis,
      fileName: req.file.originalname
    });
  } catch (error) {
    // Clean up uploaded file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Error analyzing resume:', error);
    res.status(500).json({ error: error.message || 'Error analyzing resume' });
  }
});

// Endpoint to analyze resume from text
app.post('/analyze-text', async (req, res) => {
  console.log('POST /analyze-text called', { body: req.body });
  try {
    const { resumeText } = req.body;

    if (!resumeText || resumeText.trim().length === 0) {
      return res.status(400).json({ error: 'Resume text is required' });
    }

    const analysis = await analyzeResume(resumeText);

    res.json({
      success: true,
      analysis
    });
  } catch (error) {
    console.error('Error analyzing resume:', error);
    res.status(500).json({ error: error.message || 'Error analyzing resume' });
  }
});

// 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: `${req.method} ${req.path} is not a valid endpoint`,
    availableEndpoints: {
      health: 'GET /health',
      analyze: 'POST /analyze',
      analyzeText: 'POST /analyze-text'
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Resume Analyzer API running on port ${PORT}`);
  
  // Create uploads directory if it doesn't exist
  if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
  }
});
