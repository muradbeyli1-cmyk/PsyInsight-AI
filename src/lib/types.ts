export type RecordType = "test" | "text" | "image" | "observation" | "interview";

export type TestCategory =
  | "attention"
  | "cognitive"
  | "anxiety"
  | "emotional"
  | "behavior"
  | "social"
  | "other";

export type TestData = {
  testName: string;
  category: TestCategory;
  score: number;
  maxScore: number;
  // higher_better: yüksək bal yaxşı nəticədir; higher_concern: yüksək bal narahatlıq göstəricisidir
  direction: "higher_better" | "higher_concern";
};

export type TestAnalysis = {
  percent: number;
  level: "aşağı" | "orta" | "yüksək";
  flagged: boolean;
  interpretation: string;
};

export type TextAnalysis = {
  source: "local" | "ai";
  wordCount: number;
  sentenceCount: number;
  uniqueWords: number;
  lexicalDiversity: number;
  lexicalLevel: string;
  tone: string;
  toneScore: number; // -1 .. 1
  emotions: { positive: number; sadness: number; fear: number; anger: number }; // 100 sözə düşən say
  coherenceScore: number; // 0..100
  coherence: string;
  themes: { name: string; count: number }[];
  repeatedWords: { word: string; count: number }[];
  notablePhrases: string[];
  interviewFocus: string[];
  summary: string;
  limited: boolean;
};

export type ImageStats = {
  width: number;
  height: number;
  brightness: number;
  saturation: number;
  darkRatio: number;
  coverage: number;
  edgeDensity: number;
  palette: { hex: string; share: number }[];
  center: { x: number; y: number };
  quadrants: number[]; // tl, tr, bl, br
};

export type ImageAnalysis = {
  source: "local" | "ai";
  description: string;
  face: string | null;
  gaze: string | null;
  posture: string | null;
  environment: string | null;
  visualFeatures: string[];
  palette: { hex: string; share: number }[];
  notes: string[];
};

export type SpecialistReport = {
  summary: string;
  tests: string[];
  text: string[];
  images: string[];
  observations: string[];
  integrated: string[];
  furtherAreas: string[];
  nextSession: string[];
};

export type ParentReport = {
  intro: string;
  strengths: string[];
  skillsToDevelop: string[];
  attentionBehavior: string;
  homeTips: string[];
  schoolTips: string[];
  closing: string;
};
