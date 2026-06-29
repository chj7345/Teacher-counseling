export interface Message {
  role: 'user' | 'model';
  content: string;
}

export type CounselingCategory = 'complaints' | 'students' | 'admin' | 'burnout';

export interface HealingLetter {
  id: string;
  title: string;
  letter: string;
  prescription: string[];
  date: string;
  worry: string;
}

export interface WishMessage {
  id: string;
  content: string;
  createdAt: string;
  likes: number;
}

export interface AssessmentQuestion {
  id: number;
  text: string;
}
