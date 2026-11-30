const { GoogleGenerativeAI } = require('@google/generative-ai');
const pdfModule = require('pdf-parse');

/**
 * Extracts plain text from an uploaded PDF file buffer.
 * Supports both pdf-parse v1 and v2 formats.
 */
async function extractTextFromPDF(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer)) {
    throw new Error('Invalid PDF data provided.');
  }

  let text = '';
  try {
    if (typeof pdfModule === 'function') {
      const data = await pdfModule(buffer);
      text = data.text || '';
    } else if (pdfModule.PDFParse) {
      const parser = new pdfModule.PDFParse({ data: buffer });
      const result = await parser.getText();
      text = result.text || '';
      if (typeof parser.destroy === 'function') {
        await parser.destroy();
      }
    } else {
      throw new Error('Unsupported pdf-parse module interface.');
    }
  } catch (err) {
    throw new Error(`Failed to extract text from PDF: ${err.message}`);
  }

  // Clean whitespace and normalize line breaks
  const cleanedText = text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!cleanedText || cleanedText.length < 25) {
    throw new Error(
      'The uploaded PDF appears to be empty, scanned image-only, or encrypted. Please upload a standard text-based PDF resume.'
    );
  }

  return cleanedText;
}

/**
 * Computes exact Cosine Similarity between two numerical vectors:
 * dotProduct(A, B) / (magnitude(A) * magnitude(B))
 * Clamps result and returns a 0-100 integer.
 */
function computeCosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0 || vecA.length !== vecB.length) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
  if (magnitude === 0) return 0;

  const rawSimilarity = dotProduct / magnitude;
  // Normalized to 0 - 100 percentage
  const clamped = Math.max(0, Math.min(1, rawSimilarity));
  return Math.round(clamped * 100);
}

/**
 * Returns an instance of GoogleGenerativeAI if a valid API key is present,
 * or null to trigger deterministic heuristic fallback.
 */
function getGoogleGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey.toLowerCase().includes('placeholder') || apiKey.toLowerCase().includes('your_gemini')) {
    return null;
  }
  return new GoogleGenerativeAI(apiKey.trim());
}

/**
 * Common technical skills vocabulary for skill extraction and heuristic analysis.
 */
const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'React.js', 'Node.js', 'Express', 'Express.js',
  'MongoDB', 'PostgreSQL', 'MySQL', 'Python', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP',
  'Git', 'GitHub', 'CI/CD', 'REST APIs', 'GraphQL', 'Tailwind CSS', 'Redux', 'Next.js',
  'FastAPI', 'Django', 'Flask', 'Java', 'Spring Boot', 'C++', 'C#', '.NET', 'Microservices',
  'System Design', 'Agile', 'Scrum', 'HTML5', 'CSS3', 'Sass', 'Jest', 'Cypress', 'Mocha',
  'PyTorch', 'TensorFlow', 'Machine Learning', 'Deep Learning', 'LLMs', 'LangChain', 'RAG',
  'Vector Databases', 'Pinecone', 'Redis', 'Kafka', 'RabbitMQ', 'Linux', 'Terraform', 'WebSockets'
];

/**
 * Deterministic text tokenizer and term-frequency vectorizer for heuristic fallback.
 */
function buildTermFrequencyVector(text, vocabulary) {
  const words = text.toLowerCase().match(/[a-z0-9#+.]+/g) || [];
  const freqMap = {};
  for (const w of words) {
    freqMap[w] = (freqMap[w] || 0) + 1;
  }
  return vocabulary.map((term) => freqMap[term.toLowerCase()] || 0);
}

/**
 * Robust heuristic evaluation used ONLY when GEMINI_API_KEY is not configured,
 * ensuring zero crashes while delivering realistic and actionable scores.
 */
function performHeuristicEvaluation(resumeText, jobDescription, jobTitle = '') {
  const resumeLower = resumeText.toLowerCase();
  const jdLower = jobDescription.toLowerCase();

  // 1. Skill Gap Analysis
  const foundInJd = KNOWN_SKILLS.filter((skill) =>
    jdLower.includes(skill.toLowerCase())
  );

  // If JD has few recognized skills, extract keywords
  const requiredSkills = foundInJd.length > 0 ? foundInJd : ['Problem Solving', 'Communication', 'Technical Leadership', 'Git'];

  const matchedSkills = [];
  const missingSkills = [];

  for (const skill of requiredSkills) {
    if (resumeLower.includes(skill.toLowerCase())) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  // Also discover any additional tech skills the candidate has that complement the role
  const additionalCandidateSkills = KNOWN_SKILLS.filter(
    (skill) => resumeLower.includes(skill.toLowerCase()) && !matchedSkills.includes(skill)
  );

  // 2. Vector Similarity Approximation (Cosine similarity on term frequency)
  const combinedText = `${resumeText} ${jobDescription}`;
  const uniqueTerms = Array.from(new Set(combinedText.toLowerCase().match(/[a-z]{3,}/g) || [])).slice(0, 300);
  const vecResume = buildTermFrequencyVector(resumeText, uniqueTerms);
  const vecJd = buildTermFrequencyVector(jobDescription, uniqueTerms);
  let embeddingSimilarity = computeCosineSimilarity(vecResume, vecJd);
  // Ensure a realistic, non-zero baseline if there is common tech phrasing
  embeddingSimilarity = Math.max(35, Math.min(95, embeddingSimilarity + (matchedSkills.length * 3)));

  // 3. Role Fit Score
  const matchRatio = requiredSkills.length > 0 ? (matchedSkills.length / requiredSkills.length) : 0.7;
  const roleFitScore = Math.min(98, Math.max(30, Math.round(matchRatio * 75 + (embeddingSimilarity * 0.25))));

  // 4. ATS Score (Checks for quantifiable metrics, action verbs, and section headers)
  const actionVerbs = ['architected', 'spearheaded', 'designed', 'developed', 'deployed', 'optimized', 'reduced', 'increased', 'led', 'engineered', 'implemented', 'scaled'];
  const verbHits = actionVerbs.filter((v) => resumeLower.includes(v)).length;
  const metricHits = (resumeText.match(/(\d+%\s*|\$\d+|\d+\+?\s*(users|clients|ms|seconds|million|billion|queries|requests))/gi) || []).length;
  const hasSummary = /summary|profile|about/i.test(resumeText);
  const hasExperience = /experience|employment|work history/i.test(resumeText);
  const hasEducation = /education|university|degree|bachelor|master/i.test(resumeText);
  const hasSkills = /skills|technologies|proficiencies/i.test(resumeText);

  let atsScore = 50;
  if (hasSummary) atsScore += 5;
  if (hasExperience) atsScore += 10;
  if (hasEducation) atsScore += 5;
  if (hasSkills) atsScore += 10;
  atsScore += Math.min(10, verbHits * 2);
  atsScore += Math.min(10, metricHits * 2);
  atsScore = Math.min(96, Math.max(40, atsScore));

  // 5. Section-Wise Feedback
  const sectionFeedback = {
    summary: hasSummary
      ? `Summary is present. Boost impact by aligning your headline directly with the "${jobTitle || 'Target Role'}" requirements and highlighting 2 flagship achievements.`
      : 'No dedicated executive summary detected. Add a 3-sentence profile at the top detailing years of experience and core technical proficiencies.',
    experience: metricHits >= 3
      ? `Strong demonstration of quantifiable business outcomes with ${metricHits} key metrics detected. Continue using the Google X-Y-Z formula (Accomplished [X], as measured by [Y], by doing [Z]).`
      : 'Work experience needs more quantifiable metrics. Incorporate tangible numbers (e.g., latency reduction, cost savings, user growth percentage).',
    skills: matchedSkills.length > 0
      ? `Detected ${matchedSkills.length} key matching skills: ${matchedSkills.slice(0, 5).join(', ')}. Categorize skills into Frontend, Backend, Databases, and DevOps to streamline ATS scanning.`
      : 'Technical skills section should be reorganized into clear functional tiers (Languages, Frameworks, Cloud, Databases) matching the job description.',
    education: hasEducation
      ? 'Education section is properly structured with academic credentials and relevant coursework or honors.'
      : 'Ensure academic degree, institution name, and graduation year are clearly formatted without ambiguity.',
  };

  // 6. Actionable Improvement Suggestions (4 bullet rewrites)
  const topMissing = missingSkills.length > 0 ? missingSkills.slice(0, 2).join(' and ') : 'Cloud & Microservices architecture';
  const improvementSuggestions = [
    `Explicitly integrate missing keywords (${topMissing}) into your recent project descriptions where applicable.`,
    'Rewrite your top experience bullet points using high-impact action verbs (e.g., "Engineered", "Optimized", "Architected") instead of passive responsibilities.',
    'Add verifiable production metrics to at least 3 bullet points (e.g., "Boosted API throughput by 35% and reduced p99 latency to under 120ms").',
    `Tailor your professional title and skills matrix to mirror the exact terminology specified in the "${jobTitle || 'target'}" job posting.`,
  ];

  // 7. Composite Formula
  const finalMatchScore = Math.round(
    0.4 * embeddingSimilarity + 0.6 * ((atsScore + roleFitScore) / 2)
  );

  return {
    atsScore,
    roleFitScore,
    embeddingSimilarity,
    finalMatchScore,
    matchedSkills,
    missingSkills: missingSkills.length > 0 ? missingSkills : ['System Design at Scale', 'CI/CD Automation Pipelines'],
    sectionFeedback,
    improvementSuggestions,
    isFallback: true,
  };
}

/**
 * Hybrid AI Analysis Pipeline:
 * 1. Computes Vector Embeddings via gemini-embedding-001 (fallback to text-embedding-004 / TF-IDF) + Cosine Similarity
 * 2. Runs Structured LLM Evaluation via gemini-3-flash-preview with JSON schema
 * 3. Applies Composite Formula: Math.round((0.40 * embeddingSimilarity) + (0.60 * ((atsScore + roleFitScore) / 2)))
 */
async function analyzeResumeAgainstJob(resumeText, jobDescription, jobTitle = '') {
  const genAI = getGoogleGenAI();

  // If no API key is provided, execute deterministic heuristic fallback
  if (!genAI) {
    console.log('[AI Service] GEMINI_API_KEY not configured. Running intelligent heuristic evaluation.');
    return performHeuristicEvaluation(resumeText, jobDescription, jobTitle);
  }

  try {
    // Phase 1: Vector Embedding Generation & Cosine Similarity
    let embeddingSimilarity = 75; // Default safe fallback
    try {
      console.log('[AI Service] Generating embeddings via gemini-embedding-001...');
      let embeddingModel = genAI.getGenerativeModel({ model: 'gemini-embedding-001' });
      let resumeEmbedRes, jdEmbedRes;

      try {
        [resumeEmbedRes, jdEmbedRes] = await Promise.all([
          embeddingModel.embedContent(resumeText.slice(0, 8000)),
          embeddingModel.embedContent(jobDescription.slice(0, 8000)),
        ]);
      } catch (geminiEmbedErr) {
        console.warn('[AI Service] gemini-embedding-001 failed, attempting text-embedding-004 fallback:', geminiEmbedErr.message);
        embeddingModel = genAI.getGenerativeModel({ model: 'text-embedding-004' });
        [resumeEmbedRes, jdEmbedRes] = await Promise.all([
          embeddingModel.embedContent(resumeText.slice(0, 8000)),
          embeddingModel.embedContent(jobDescription.slice(0, 8000)),
        ]);
      }

      const resumeVector = resumeEmbedRes.embedding.values;
      const jdVector = jdEmbedRes.embedding.values;
      embeddingSimilarity = computeCosineSimilarity(resumeVector, jdVector);
    } catch (embedError) {
      console.warn('[AI Service] Embedding API error, falling back to deterministic TF-IDF cosine similarity:', embedError.message);
      // If quota issue on embedding, rethrow descriptive error
      if (
        embedError.status === 429 ||
        embedError.message?.includes('429') ||
        embedError.message?.includes('RESOURCE_EXHAUSTED') ||
        embedError.message?.includes('quota')
      ) {
        throw new Error(
          'Gemini API quota exceeded on embedding model. Please verify your Google AI Studio quota limits or retry in a moment.'
        );
      }
      // Local deterministic TF-IDF cosine similarity fallback so it NEVER breaks resume analysis
      const combinedText = `${resumeText} ${jobDescription}`;
      const uniqueTerms = Array.from(new Set(combinedText.toLowerCase().match(/[a-z]{3,}/g) || [])).slice(0, 300);
      const vecResume = buildTermFrequencyVector(resumeText, uniqueTerms);
      const vecJd = buildTermFrequencyVector(jobDescription, uniqueTerms);
      embeddingSimilarity = computeCosineSimilarity(vecResume, vecJd);
      embeddingSimilarity = Math.max(40, Math.min(95, embeddingSimilarity));
    }

    // Phase 2: Structured LLM Analysis via gemini-3-flash-preview
    console.log('[AI Service] Running structured evaluation via gemini-3-flash-preview...');
    const llmModel = genAI.getGenerativeModel({
      model: 'gemini-3-flash-preview',
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.15,
      },
      systemInstruction: `You are an elite Applicant Tracking System (ATS) auditor and Principal Technical Recruiter.
Evaluate the candidate's resume against the Job Description with strict objectivity and actionable depth.

Provide:
- atsScore: Integer (0-100) based on readability, clear sections, impact metrics, action verbs, and ATS compliance.
- roleFitScore: Integer (0-100) assessing depth of experience in required tech stack, seniority alignment, and domain relevance.
- matchedSkills: Array of exact skills/technologies explicitly verified in BOTH the resume and the job description.
- missingSkills: Array of essential skills/technologies/competencies required by the job description that are ABSENT or unproven in the resume.
- sectionFeedback: Object with actionable feedback for:
    "summary": Evaluation of executive positioning and headline.
    "experience": Evaluation of bullet points, quantifiable impact, and STAR methodology.
    "skills": Evaluation of technical breadth, organization, and relevancy.
    "education": Evaluation of academic qualifications and certifications.
- improvementSuggestions: Array of EXACTLY 4 highly specific, actionable bullet-point recommendations or bullet rewrites to increase interview conversion for this role.

Return ONLY a valid JSON object matching this schema.`,
    });

    const userPrompt = `JOB TITLE: ${jobTitle || 'Target Position'}
JOB DESCRIPTION:
${jobDescription}

CANDIDATE RESUME TEXT:
${resumeText}

Analyze the resume against the job requirements and output the complete JSON analysis.`;

    const response = await llmModel.generateContent(userPrompt);
    const responseText = response.response.text();

    let parsed;
    try {
      parsed = JSON.parse(responseText);
    } catch (parseError) {
      console.error('[AI Service] JSON parse error from Gemini output:', responseText);
      throw new Error('Failed to parse Gemini structured JSON analysis.');
    }

    // Validate and normalize fields
    const atsScore = Math.max(0, Math.min(100, Math.round(Number(parsed.atsScore) || 70)));
    const roleFitScore = Math.max(0, Math.min(100, Math.round(Number(parsed.roleFitScore) || 70)));
    const matchedSkills = Array.isArray(parsed.matchedSkills) ? parsed.matchedSkills : [];
    const missingSkills = Array.isArray(parsed.missingSkills) ? parsed.missingSkills : [];
    const sectionFeedback = {
      summary: parsed.sectionFeedback?.summary || 'Review summary alignment with target role.',
      experience: parsed.sectionFeedback?.experience || 'Focus on quantifiable results and business impact.',
      skills: parsed.sectionFeedback?.skills || 'Group technologies by domain expertise.',
      education: parsed.sectionFeedback?.education || 'Ensure degree, school, and dates are clearly stated.',
    };
    const improvementSuggestions = Array.isArray(parsed.improvementSuggestions) && parsed.improvementSuggestions.length > 0
      ? parsed.improvementSuggestions.slice(0, 4)
      : [
          'Add quantifiable outcomes to your most recent achievements.',
          'Incorporate missing keywords directly into project impact statements.',
          'Strengthen action verbs at the start of each bullet point.',
          'Tailor your headline and core skills to match the exact job title.',
        ];

    // Phase 3: Composite Scoring Formula
    // finalMatchScore = Math.round((0.40 * embeddingSimilarity) + (0.60 * ((atsScore + roleFitScore) / 2)))
    const finalMatchScore = Math.round(
      0.4 * embeddingSimilarity + 0.6 * ((atsScore + roleFitScore) / 2)
    );

    return {
      atsScore,
      roleFitScore,
      embeddingSimilarity,
      finalMatchScore,
      matchedSkills,
      missingSkills,
      sectionFeedback,
      improvementSuggestions,
      isFallback: false,
    };
  } catch (error) {
    console.error('[AI Service Error]:', error.message);

    // Explicitly handle quota issues
    if (
      error.status === 429 ||
      error.message?.includes('429') ||
      error.message?.includes('RESOURCE_EXHAUSTED') ||
      error.message?.includes('quota')
    ) {
      throw new Error(
        'Gemini API quota exceeded or rate limit reached. Please check your Google AI Studio plan or retry in a few moments.'
      );
    }

    // Re-throw if error already has custom message
    throw error;
  }
}

module.exports = {
  extractTextFromPDF,
  computeCosineSimilarity,
  analyzeResumeAgainstJob,
  performHeuristicEvaluation,
};
