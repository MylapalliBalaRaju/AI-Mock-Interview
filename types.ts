
export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface Question {
  id: string;
  text: string;
  category: 'Technical' | 'Conceptual' | 'Behavioral' | 'Scenario';
  difficulty: Difficulty;
  timeLimit: number; // in seconds
}

export interface Evaluation {
  score: number; // 0-100
  accuracy: number;
  clarity: number;
  depth: number;
  relevance: number;
  timeEfficiency: number;
  feedback: string;
}

export interface InterviewHistoryItem {
  question: Question;
  answer: string;
  evaluation: Evaluation;
  timeTaken: number;
}

export interface InterviewSession {
  resume: string;
  jobDescription: string;
  history: InterviewHistoryItem[];
  currentDifficulty: Difficulty;
  isTerminated: boolean;
  terminationReason?: string;
}

export interface FinalReport {
  overallScore: number;
  readinessIndicator: 'Strong' | 'Average' | 'Needs Improvement';
  skillBreakdown: {
    technical: number;
    communication: number;
    problemSolving: number;
  };
  strengths: string[];
  weaknesses: string[];
  actionableFeedback: string[];
}
