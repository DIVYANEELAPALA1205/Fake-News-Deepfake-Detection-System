export interface User {
  id: number;
  uid: string;
  email: string;
  createdAt: string;
}

export interface Verification {
  id: number;
  userId: number | null;
  contentType: 'news' | 'image' | 'video';
  title: string;
  content: string | null;
  mediaUrl: string | null;
  score: number;
  status: 'genuine' | 'suspicious' | 'manipulated' | 'fake';
  explanation: string;
  analysisDetails: {
    biasLevel?: 'low' | 'medium' | 'high';
    findings?: string[];
    sourceCheck?: string;
    sources?: Array<{ title: string; url: string }>;
    queries?: string[];
    manipulationType?: string;
    fileName?: string;
    fileSize?: number;
    mimeType?: string;
  } | null;
  createdAt: string;
}

export interface FeedbackSubmission {
  verificationId: number;
  isCorrect: boolean;
  userNotes?: string;
}
