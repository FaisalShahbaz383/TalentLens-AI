# TalentLens AI — AI Evaluation & Scoring Architecture

This document provides a technical specification of the dual-engine AI pipeline, exact prompts, vector cosine similarity mathematics, composite weighting formulas, and evaluation benchmark distributions powering **TalentLens AI**.

---

## 1. System Architecture Diagram (ASCII)

```
+----------------------------------------------------------------------------------------------------+
|                                      TALENTLENS AI ARCHITECTURE                                    |
+----------------------------------------------------------------------------------------------------+

          [ Candidate Resume PDF ]                      [ Job Description / Live Opening ]
                     |                                                   |
                     v                                                   v
        +--------------------------+                         +--------------------------+
        |   Multer Memory Storage  |                         |   Job Pipeline Store     |
        |   (5MB Limit, PDF Guard) |                         |   (MongoDB Collection)   |
        +--------------------------+                         +--------------------------+
                     |                                                   |
                     v                                                   v
        +--------------------------+                         +--------------------------+
        |   pdf-parse Ingestion    |                         | Normalized Text Payload  |
        |   (Text Stream & Cleansing)                        | (Title, Stack, Req Specs)|
        +--------------------------+                         +--------------------------+
                     |                                                   |
                     +-------------------------+-------------------------+
                                               |
                                               v
                 +===========================================================+
                 |              DUAL-ENGINE HYBRID AI PIPELINE               |
                 +===========================================================+
                                 |                           |
                                 |                           |
                 [ Engine 1: Vector Space ]     [ Engine 2: LLM Structured Audit ]
                                 |                           |
                                 v                           v
                    +--------------------------+    +--------------------------+
                    | Google Generative AI     |    | Google Generative AI     |
                    | Model: gemini-embedding- |    | Model:                   |
                    |   001 (or text-embed-004)|    | gemini-3-flash-preview   |
                    | (768-dim Embeddings)     |    | (JSON Schema Mode, T=0.2)|
                    +--------------------------+    +--------------------------+
                                 |                               |
                                 v                               v
                    +--------------------------+    +--------------------------+
                    | Exact Cosine Similarity  |    | - ATS Resume Score (0-100|
                    | (A · B) / (||A|| * ||B||)|    | - Role Fit Score (0-100) |
                    | Clamped to 0 - 100%      |    | - Matched vs Miss Skills |
                    | => embeddingSimilarity   |    | - 4 Section Critiques    |
                    +--------------------------+    | - 4 Actionable Rewrites  |
                                 |                  +--------------------------+
                                 |                               |
                                 +---------------+---------------+
                                                 |
                                                 v
                                 +===============================+
                                 |   COMPOSITE SCORING ENGINE    |
                                 |                               |
                                 |  Score = Math.round(          |
                                 |    0.40 * embeddingSimilarity |
                                 |  + 0.60 * ((ATS + RoleFit)/2) |
                                 |  )                            |
                                 +===============================+
                                                 |
                                                 v
                                  [ Application Record Saved ]
                                                 |
                                                 +--------------------------------+
                                                 |                                |
                                                 v                                v
                                    [ Candidate Dashboard ]            [ Recruiter Dashboard ]
                                    - 3 SVG Progress Gauges            - Ranked Leaderboard (#1, #2, #3)
                                    - Skill Gap Matrix                 - Applicant Pipeline Table
                                    - Section Audits                   - Full AI Report Drawer
                                    - 4 Bullet Point Rewrites
```

---

## 2. Exact System & User Prompts

### 2.1 Gemini 3 Flash Preview System Instruction
The following system prompt is enforced deterministically with `responseMimeType: "application/json"` and `temperature: 0.15`:

```text
You are an elite Applicant Tracking System (ATS) auditor and Principal Technical Recruiter.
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

Return ONLY a valid JSON object matching this schema:
{
  "atsScore": number,
  "roleFitScore": number,
  "matchedSkills": [string],
  "missingSkills": [string],
  "sectionFeedback": {
    "summary": string,
    "experience": string,
    "skills": string,
    "education": string
  },
  "improvementSuggestions": [string, string, string, string]
}
```

### 2.2 User Evaluation Prompt
```text
JOB TITLE: {{jobTitle}}
JOB DESCRIPTION:
{{jobDescription}}

CANDIDATE RESUME TEXT:
{{resumeText}}

Analyze the resume against the job requirements and output the complete JSON analysis.
```

---

## 3. Mathematical Scoring Logic

### 3.1 Cosine Similarity on Text Embeddings (`text-embedding-004`)
Let vector $\mathbf{A} \in \mathbb{R}^d$ be the L2-normalized embedding representation of the candidate resume, and $\mathbf{B} \in \mathbb{R}^d$ be the embedding representation of the target job description.

The raw cosine similarity $\cos(\theta)$ is computed as:

$$\cos(\theta) = \frac{\mathbf{A} \cdot \mathbf{B}}{\|\mathbf{A}\|_2 \|\mathbf{B}\|_2} = \frac{\sum_{i=1}^d A_i B_i}{\sqrt{\sum_{i=1}^d A_i^2} \sqrt{\sum_{i=1}^d B_i^2}}$$

#### Normalization to 0–100 Percentage:
Because high-dimensional text embeddings from `text-embedding-004` produce values predominantly in the interval $[0, 1]$ for real-world English text:

$$\text{embeddingSimilarity} = \text{Math.round}\Big(\max\big(0, \min(1, \cos(\theta))\big) \times 100\Big)$$

### 3.2 Composite Scoring Formula
The hybrid final score reconciles dense semantic representation (preventing keyword gaming) with deterministic ATS rule enforcement:

$$\text{FinalMatchScore} = \text{Math.round}\left( 0.40 \times \text{embeddingSimilarity} + 0.60 \times \left( \frac{\text{atsScore} + \text{roleFitScore}}{2} \right) \right)$$

- **$40\%$ Weight — Semantic Vector Space:** Captures conceptual relevance, latent domain proximity, and holistic document context.
- **$60\%$ Weight — LLM ATS & Role Fit:** Enforces hard skills presence, quantifiable impact metrics (STAR format), action verbs, and seniority requirements.

---

## 4. Evaluation Benchmark Table

The following benchmarks demonstrate expected score distributions across candidate profiles:

| Benchmark Archetype | Target Role | Embedding Similarity | ATS Score | Role Fit Score | Final Match Score | Observed Classification |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Direct Principal / Senior Match** (e.g., Alex Rivera) | Senior Full-Stack MERN Engineer | **90%** | **95** | **95** | **93%** | **Tier 1 (Instant Interview)**: Full stack coverage (React, Node, Mongo, Docker), high impact metrics, high embedding vector alignment. |
| **Strong Lateral Match** (e.g., Sarah Chen) | Senior Full-Stack MERN Engineer | **82%** | **86** | **85** | **84%** | **Tier 2 (Competitive)**: Solid frontend and API foundation, lacks TypeScript / containerization depth. |
| **Adjacent / Junior Match** (e.g., Marcus Johnson) | Senior Full-Stack MERN Engineer | **68%** | **74** | **72** | **71%** | **Tier 3 (Review / Phone Screen)**: Core JavaScript & React present, lacks database scaling and enterprise architecture. |
| **Domain Mismatch / Entry-Level** (e.g., Elena Rostova) | Senior Full-Stack MERN Engineer | **55%** | **62** | **60** | **58%** | **Tier 4 (Unqualified)**: Non-overlapping backend stack, bootcamp projects, low vector proximity. |

---

## 5. Failure Handling & Graceful Fallbacks

1. **Missing `GEMINI_API_KEY`:** Automatically transitions to the deterministic local heuristic engine (computing term-frequency cosine similarity, section inspection, and known tech skill mapping) ensuring uninterrupted UI operation.
2. **Quota Exceeded (HTTP 429):** Explicitly caught and returned with human-readable messaging instructing the user regarding Google AI Studio quotas.
3. **Empty / Scanned PDF:** Detected during text extraction and rejected with an explicit prompt to provide a selectable text PDF.
