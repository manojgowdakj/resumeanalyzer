const { GoogleGenerativeAI } = require('@google/generative-ai');
class ResumeAnalyzer {
  constructor(apiKey) {
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async callAPI(prompt) {
    try {
      if (process.env.DISABLE_AI === 'true') {
        const fallback = {
          summary: 'AI disabled via DISABLE_AI; returning fallback analysis.',
          strengths: [],
          weaknesses: [],
          experience: { totalYears: 0, jobsCount: 0, highlights: [] },
          skills: { technical: [], soft: [] },
          education: { degrees: [], institutions: [], certifications: [] },
          recommendations: [],
          jobMatch: { targetRoles: [], industries: [] },
          atsScore: 0,
          overallScore: 0,
          keywords: []
        };
        return JSON.stringify(fallback);
      }
      if (!this.genAI || typeof this.genAI.getGenerativeModel !== 'function') {
        const fallback = {
          summary: 'AI service unavailable; returning fallback analysis.',
          strengths: [],
          weaknesses: [],
          experience: { totalYears: 0, jobsCount: 0, highlights: [] },
          skills: { technical: [], soft: [] },
          education: { degrees: [], institutions: [], certifications: [] },
          recommendations: [],
          jobMatch: { targetRoles: [], industries: [] },
          atsScore: 0,
          overallScore: 0,
          keywords: []
        };
        return JSON.stringify(fallback);
      }

      let model = this.genAI.getGenerativeModel();
      if (!model || typeof model.generateContent !== 'function') {
        const fallback = {
          summary: 'AI model unavailable; returning fallback analysis.',
          strengths: [],
          weaknesses: [],
          experience: { totalYears: 0, jobsCount: 0, highlights: [] },
          skills: { technical: [], soft: [] },
          education: { degrees: [], institutions: [], certifications: [] },
          recommendations: [],
          jobMatch: { targetRoles: [], industries: [] },
          atsScore: 0,
          overallScore: 0,
          keywords: []
        };
        return JSON.stringify(fallback);
      }

      const result = await model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
      // Try alternative flow if initial call fails
      try {
        if (!this.genAI || typeof this.genAI.getGenerativeModel !== 'function') {
          throw error;
        }

        let model = this.genAI.getGenerativeModel();
        if (!model || typeof model.generateContent !== 'function') {
          throw error;
        }

        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
      } catch (fallbackError) {
        throw new Error(`API call failed: ${error.message || fallbackError.message}`);
      }
    }
  }

  /**
   * Analyze a resume and return structured feedback
   * @param {string} resumeText - The text content of the resume
   * @returns {Promise<Object>} Analysis results
   */
  async analyze(resumeText) {
    const prompt = `You are an expert resume analyzer and career coach. Analyze the following resume comprehensively and provide detailed, actionable feedback. Return your analysis ONLY as a valid JSON object with this exact structure:

{
  "summary": "A 2-3 sentence professional summary of the candidate's profile and overall fit",
  "strengths": [
    "List of key strengths identified from the resume",
    "Include both technical and professional strengths"
  ],
  "weaknesses": [
    "Areas for improvement",
    "Missing or weak sections",
    "Gaps in experience or skills"
  ],
  "experience": {
    "totalYears": "Estimated years of experience",
    "jobsCount": "Number of jobs listed",
    "highlights": [
      "Most impressive accomplishment",
      "Notable career progression",
      "Industry experience level"
    ]
  },
  "skills": {
    "technical": [
      "Programming languages",
      "Tools and technologies",
      "Software and platforms"
    ],
    "soft": [
      "Leadership",
      "Communication",
      "Problem-solving",
      "Project management"
    ]
  },
  "education": {
    "degrees": [
      "List of degrees with fields"
    ],
    "institutions": [
      "Universities or institutions mentioned"
    ],
    "certifications": [
      "Any certifications listed"
    ]
  },
  "recommendations": [
    "Specific action to improve resume impact",
    "Skill to develop or highlight",
    "Format or content suggestions",
    "Career development suggestions"
  ],
  "jobMatch": {
    "targetRoles": [
      "Suggested job titles based on background",
      "Alternative career paths"
    ],
    "industries": [
      "Industries this candidate fits well",
      "Industry recommendation"
    ]
  },
  "atsScore": "Estimate of how well this resume passes ATS (Applicant Tracking System) (0-100)",
  "overallScore": "Overall resume quality score (0-100)",
  "keywords": [
    "Key industry keywords present",
    "High-value search terms"
  ]
}

Resume Text:
${resumeText}`;

    try {
      const text = await this.callAPI(prompt);

      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('Could not extract JSON from AI response');
    } catch (error) {
      throw new Error(`Resume analysis failed: ${error.message}`);
    }
  }
  /**
   * Compare multiple resumes
   * @param {Array<string>} resumes - Array of resume texts
   * @returns {Promise<Object>} Comparison results
   */
  async compareResumes(resumes) {
    if (resumes.length < 2) {
      throw new Error('At least 2 resumes are required for comparison');
    }

    const resumesText = resumes
      .map((resume, index) => `Resume ${index + 1}:\n${resume}`)
      .join('\n\n---\n\n');

    const prompt = `Compare the following resumes and provide a detailed comparison. Return your analysis as a valid JSON object:

{
  "overallComparison": "Summary of how these candidates compare",
  "candidates": [
    {
      "resumeNumber": 1,
      "strengths": ["strength1", "strength2"],
      "weaknesses": ["weakness1", "weakness2"],
      "overallScore": 85
    }
  ],
  "ranking": [
    {
      "rank": 1,
      "resumeNumber": 1,
      "reason": "Why this resume ranks highest"
    }
  ],
  "recommendations": [
    "Comparative insights",
    "Hiring recommendations"
  ]
}

${resumesText}`;

    try {
      const text = await this.callAPI(prompt);

      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('Could not extract JSON from AI response');
    } catch (error) {
      throw new Error(`Resume comparison failed: ${error.message}`);
    }
  }

  /**
   * Get interview preparation tips based on resume
   * @param {string} resumeText - The resume text
   * @param {string} jobDescription - Target job description
   * @returns {Promise<Object>} Interview tips
   */
  async getInterviewTips(resumeText, jobDescription) {
    const prompt = `Based on this resume and job description, provide interview preparation tips. Return as JSON:

{
  "keyPointsToHighlight": ["point1", "point2"],
  "PotentialQuestions": ["question1", "question2"],
  "questionsToPrepare": [
    {
      "question": "Interview question likely to be asked",
      "tipFromResume": "How to answer based on resume experience"
    }
  ],
  "gapsToCover": ["gap1", "gap2"],
  "strengths": ["strength1", "strength2"]
}

Resume:
${resumeText}

Job Description:
${jobDescription}`;

    try {
      const text = await this.callAPI(prompt);

      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('Could not extract JSON from AI response');
    } catch (error) {
      throw new Error(`Interview tips generation failed: ${error.message}`);
    }
  }
}

module.exports = ResumeAnalyzer;
