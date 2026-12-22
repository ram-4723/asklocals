export interface Attachment { id: string; type: string; size: number }
export interface PostLocation { latitude:number; longitude:number; label:string }
export interface Person {
  id: string;
  username: string;
  displayName: string;
  initials: string;
  avatarColor: string;
  avatarUrl?: string | null;
  reputation: number;
  verifiedLocal: boolean;
  area: string;
  bio: string;
}

export interface ProfilePlace { name:string; area:string }
export type ProfileVisibility = Record<string,boolean>
export interface ProfileStats {
  questionsAsked:number;
  answersGiven:number;
  helpfulVotesReceived:number;
  acceptedAnswers:number;
}
export interface ProfileView {
  id:string;
  username:string;
  displayName:string;
  initials:string;
  avatarColor:string;
  avatarUrl:string|null;
  coverUrl:string|null;
  headline:string;
  bio:string;
  homeLocationId:string;
  primaryCommunity:string;
  city:string;
  createdAt:string|null;
  occupationOrStudy:string;
  favouriteFoods:string[];
  favouriteFoodPlaces:ProfilePlace[];
  hobbies:string[];
  interests:string[];
  favouriteLocalPlaces:string[];
  languages:string[];
  localKnowledge:string[];
  websiteUrl:string;
  socialLinks:Record<string,string>;
  owner:boolean;
  profilePublic:boolean;
  visibility:ProfileVisibility;
  statistics:ProfileStats|null;
}

export interface ProfileUpdate {
  displayName:string;
  username:string;
  homeLocationId:string;
  headline:string;
  bio:string;
  favouriteFoods:string[];
  favouriteFoodPlaces:ProfilePlace[];
  hobbies:string[];
  interests:string[];
  favouriteLocalPlaces:string[];
  languages:string[];
  localKnowledge:string[];
  occupationOrStudy:string;
  websiteUrl:string;
  socialLinks:Record<string,string>;
  visibility:ProfileVisibility;
  profilePublic:boolean;
}

export interface FriendRequest {
  id: string;
  person: Person;
  createdAt: string;
}

export interface GroupActivity {
  id:string
  entryId:string
  authorId:string
  createdAt:string
  kind:'chat'|'posts'|'comment'
}

export interface GroupReply {
  id:string
  authorId:string
  body:string
  createdAt:string
}

export interface GroupEntry extends GroupReply {
  media:Attachment[]
  comments:GroupReply[]
}

export interface LocalGroup {
  lastChat?:GroupActivity|null
  lastPost?:GroupActivity|null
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
  coordinates?: [number, number];
  location?: PostLocation | null;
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
  sort?: 'recent' | 'oldest' | 'top' | 'unanswered';
  tag?: string;
}
