
export interface Sentence {
  id?: number;
  content: string;
  translation?: string;
  clozeKeywords?: string[];
  isFavorite: boolean;
  createdAt: number;
  practiceCount: number; // 练习总次数
  failCount: number;     // 错误次数
}

export interface SRSState {
  id?: number;
  sentenceId: number;
  intervalIndex: number; // 0 to 6
  nextReviewAt: number;
  consecutiveCorrect: number;
  state: 'learning' | 'reviewing' | 'mastered';
}

export interface PracticeLog {
  id?: number;
  sentenceId: number;
  type: 'dictation' | 'cloze';
  success: boolean;
  userInput: string;
  timestamp: number;
}

export const SRS_INTERVALS = [
  10 * 60 * 1000,
  24 * 60 * 60 * 1000,
  2 * 24 * 60 * 60 * 1000,
  4 * 24 * 60 * 60 * 1000,
  7 * 24 * 60 * 60 * 1000,
  15 * 24 * 60 * 60 * 1000,
];

export type View = 'today' | 'session' | 'mistakes' | 'library' | 'favorites' | 'settings';

export interface DailyList {
  id?: number;
  date: string;
  sentenceIds: number[];
}
