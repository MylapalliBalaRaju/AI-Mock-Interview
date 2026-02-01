
import { GoogleGenAI, Type } from "@google/genai";
import { Question, Difficulty, Evaluation, InterviewHistoryItem, FinalReport } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const MODEL_NAME = 'gemini-3-pro-preview';

export const generateNextQuestion = async (
  resume: string,
  jd: string,
  history: InterviewHistoryItem[],
  targetDifficulty: Difficulty
): Promise<Question> => {
  const historyText = history.map(h => `Q: ${h.question.text}\nA: ${h.answer}\nScore: ${h.evaluation.score}`).join('\n\n');
  
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `You are a high-stakes technical interviewer. 
    CONTEXT:
    Candidate Resume: ${resume}
    Job Description: ${jd}
    Interview History: ${historyText || "No questions asked yet."}
    
    REQUIRED DIFFICULTY LEVEL: ${targetDifficulty}

    STRICT DIFFICULTY DEFINITIONS:
    1. EASY: Fundamental syntax, basic data structures, core concepts, and "What is..." or "Explain how X works" questions. Suitable for checking basic literacy in the tech stack.
    2. MEDIUM: Application-level questions. "How would you implement...", scenario-based problems requiring 2-3 steps of logic, and explaining basic tradeoffs between common patterns.
    3. HARD: Deep architectural tradeoffs, optimization under extreme constraints, security edge cases, internal engine mechanics, or complex system design problems.

    INSTRUCTIONS:
    - You MUST generate a question strictly belonging to the ${targetDifficulty} tier.
    - Align the question precisely with the skills found in both the Resume and the JD.
    - If the history shows strong performance, make this ${targetDifficulty} question more nuanced.
    - DO NOT repeat topics already covered in the history.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          text: { type: Type.STRING },
          category: { type: Type.STRING, enum: ['Technical', 'Conceptual', 'Behavioral', 'Scenario'] },
          difficulty: { type: Type.STRING, enum: ['Easy', 'Medium', 'Hard'] },
          timeLimit: { type: Type.NUMBER, description: 'Time limit in seconds (60-300)' }
        },
        required: ['id', 'text', 'category', 'difficulty', 'timeLimit']
      }
    }
  });

  return JSON.parse(response.text || '{}') as Question;
};

export const evaluateAnswer = async (
  question: Question,
  answer: string,
  timeTaken: number
): Promise<Evaluation> => {
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Evaluate this interview answer with extreme technical precision.
    Question: ${question.text} (Tier: ${question.difficulty})
    Max Time allowed: ${question.timeLimit}s
    Actual Time taken: ${timeTaken}s
    Candidate Response: ${answer}

    SCORING RUBRIC:
    - 0-40: Incorrect, incoherent, or missing critical technical components.
    - 41-70: Correct but shallow, or lacking clear explanation of tradeoffs.
    - 71-85: Good depth, accurate details, and clear communication.
    - 86-100: Mastery level. Includes edge cases, optimization insights, or expert-level architectural understanding.

    Return the evaluation in JSON format.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER },
          accuracy: { type: Type.NUMBER },
          clarity: { type: Type.NUMBER },
          depth: { type: Type.NUMBER },
          relevance: { type: Type.NUMBER },
          timeEfficiency: { type: Type.NUMBER },
          feedback: { type: Type.STRING }
        },
        required: ['score', 'accuracy', 'clarity', 'depth', 'relevance', 'timeEfficiency', 'feedback']
      }
    }
  });

  return JSON.parse(response.text || '{}') as Evaluation;
};

export const generateFinalReport = async (
  resume: string,
  jd: string,
  history: InterviewHistoryItem[]
): Promise<FinalReport> => {
  const historyText = history.map(h => `Q: ${h.question.text}\nA: ${h.answer}\nScore: ${h.evaluation.score}`).join('\n\n');
  
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Review the full interview transcript and generate a comprehensive readiness report.
    History: ${historyText}
    JD Context: ${jd}
    
    Synthesize the performance into a hiring recommendation.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallScore: { type: Type.NUMBER },
          readinessIndicator: { type: Type.STRING, enum: ['Strong', 'Average', 'Needs Improvement'] },
          skillBreakdown: {
            type: Type.OBJECT,
            properties: {
              technical: { type: Type.NUMBER },
              communication: { type: Type.NUMBER },
              problemSolving: { type: Type.NUMBER }
            }
          },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
          actionableFeedback: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ['overallScore', 'readinessIndicator', 'skillBreakdown', 'strengths', 'weaknesses', 'actionableFeedback']
      }
    }
  });

  return JSON.parse(response.text || '{}') as FinalReport;
};
