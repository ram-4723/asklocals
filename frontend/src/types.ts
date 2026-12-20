export interface Attachment { id: string; type: string; size: number }
export interface Person {
  id: string;
  username: string;
  displayName: string;
  initials: string;
  avatarColor: string;
  reputation: number;
  verifiedLocal: boolean;
  area: string;
  bio: string;
}

export interface FriendRequest {
  id: string;
  person: Person;
  createdAt: string;
}

export interface LocalGroup {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  members: Person[];
  createdAt: string;
}

export interface Answer {
  media?: Attachment[];
  id: string;
  body: string;
  author: Person;
  createdAt: string;
  score: number;
  accepted: boolean;
  comments: { id: string; body: string; author: Person; createdAt: string }[];
}

export interface Question {
  media?: Attachment[];
  id: string;
  slug: string;
  title: string;
  body: string;
  tags: string[];
  placeName: string;
  placeSlug: string;
  distanceKm: number;
  coordinates: [number, number];
  score: number;
  answerCount: number;
  acceptedAnswerId: string | null;
  author: Person;
  createdAt: string;
  answers: Answer[];
  status: 'OPEN' | 'CLOSED' | 'HIDDEN';
  viewCount: number;
}

export interface Report {
  id: string;
  targetId: string;
  targetTitle: string;
  reason: string;
  reportedBy: string;
  createdAt: string;
  status: 'OPEN' | 'RESOLVED' | 'REJECTED';
}

export interface DemoState {
  questions: Question[];
  reports: Report[];
  bookmarks: string[];
  votes: Record<string, number>;
  readNotifications: string[];
}

export interface FeedFilters {
  query?: string;
  placeSlug?: string;
  sort?: 'recent' | 'top' | 'unanswered';
  tag?: string;
}
