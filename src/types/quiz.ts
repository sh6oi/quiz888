import {
  GROUP_A_QUESTIONS,
  GROUP_B_QUESTIONS,
  GROUP_C_QUESTIONS,
  GROUP_D_QUESTIONS,
  MRI_QUESTIONS,
  MriQuestion,
  OptionKey,
} from '../data/mriQuestions';

export type { MriQuestion, OptionKey };

export const QUIZ_LENGTH = 10;

export interface QuizGroup {
  id: string;
  name: string;
  /** Full 40-question bank (with answers) available for random draws */
  bank: MriQuestion[];
  /** Source label (default lecture or uploaded lecture filename) */
  sourceName: string | null;
  /** The 10 questions assigned to this group's round */
  roundQuestions: MriQuestion[];
  /** Whether this group has completed viewing all 10 questions */
  completed: boolean;
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createDefaultGroups(): QuizGroup[] {
  return [
    {
      id: 'group-a',
      name: 'Group A',
      bank: MRI_QUESTIONS,
      sourceName: null,
      roundQuestions: GROUP_A_QUESTIONS,
      completed: false,
    },
    {
      id: 'group-b',
      name: 'Group B',
      bank: MRI_QUESTIONS,
      sourceName: null,
      roundQuestions: GROUP_B_QUESTIONS,
      completed: false,
    },
    {
      id: 'group-c',
      name: 'Group C',
      bank: MRI_QUESTIONS,
      sourceName: null,
      roundQuestions: GROUP_C_QUESTIONS,
      completed: false,
    },
    {
      id: 'group-d',
      name: 'Group D',
      bank: MRI_QUESTIONS,
      sourceName: null,
      roundQuestions: GROUP_D_QUESTIONS,
      completed: false,
    },
  ];
}
