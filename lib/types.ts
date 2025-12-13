export interface FeedbackFormData {
  name: string;
  email: string;
  category: 'general' | 'bug' | 'feature' | 'praise' | 'other';
  subject: string;
  message: string;
  rating: number;
  agreeToContact: boolean;
}

export interface StoredFeedback extends FeedbackFormData {
  id: string;
  createdAt: string;
  status: 'new' | 'read' | 'resolved';
}