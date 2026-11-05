import { seedState } from './demo-data';
import type { Answer, DemoState, FeedFilters, Person, Question, Report } from '../types';

const STATE_KEY = 'asklocals-demo-state-v1';
const SESSION_KEY = 'asklocals-demo-user-v1';
const sampleUser: Person = { id: 'u-you', username: 'you', displayName: 'You', initials: 'YO', avatarColor: 'teal', reputation: 12, verifiedLocal: false, area: 'Indiranagar', bio: 'A curious neighbour, learning the city one answer at a time.' };

function cloneSeed(): DemoState { return structuredClone(seedState); }
export function readState(): DemoState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return cloneSeed();
    const value = JSON.parse(raw) as DemoState;
    return { ...cloneSeed(), ...value, questions: Array.isArray(value.questions) ? value.questions : cloneSeed().questions };
  } catch { return cloneSeed(); }
}
export function writeState(state: DemoState) { localStorage.setItem(STATE_KEY, JSON.stringify(state)); }
export function readSession(): Person | null {
  try { const raw = localStorage.getItem(SESSION_KEY); return raw ? JSON.parse(raw) as Person : null; } catch { return null; }
}
export function signInDemo(email: string, displayName?: string): Person {
  const name = displayName?.trim() || email.split('@')[0]?.replace(/[._-]+/g, ' ').replace(/\b\w/g, x => x.toUpperCase()) || 'Neighbour';
  const user = { ...sampleUser, displayName: name, username: email.split('@')[0] || 'you', initials: name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase() };
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return user;
}
export function signOutDemo() { localStorage.removeItem(SESSION_KEY); }
export function listQuestions(filters: FeedFilters = {}): Question[] {
  let items = readState().questions.filter(item => item.status !== 'HIDDEN');
  if (filters.placeSlug) items = items.filter(item => item.placeSlug === filters.placeSlug);
  if (filters.tag) items = items.filter(item => item.tags.includes(filters.tag!));
  if (filters.query?.trim()) {
    const tokens = filters.query.toLowerCase().trim().split(/\s+/);
    items = items.filter(item => tokens.some(token => `${item.title} ${item.body} ${item.tags.join(' ')} ${item.placeName}`.toLowerCase().includes(token)));
  }
  if (filters.sort === 'top') items.sort((a, b) => b.score - a.score);
  else if (filters.sort === 'unanswered') items = items.filter(item => item.answers.length === 0).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  else items.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return items;
}
export function getQuestion(id: string): Question | undefined { return readState().questions.find(item => item.id === id); }
export function getBookmarks(): string[] { return readState().bookmarks; }
export function getReports(): Report[] { return readState().reports; }
export function getVote(key: string): number { return readState().votes[key] ?? 0; }
const id = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
const slug = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export function createQuestion(input: { title: string; body: string; tags: string[]; placeName: string; placeSlug: string; coordinates: [number, number] }, author: Person): Question {
  const state = readState();
  const question: Question = { id: id('q'), slug: slug(input.title), ...input, distanceKm: 0.8, score: 0, answerCount: 0, acceptedAnswerId: null, author, createdAt: new Date().toISOString(), answers: [], status: 'OPEN', viewCount: 0 };
  writeState({ ...state, questions: [question, ...state.questions] });
  return question;
}
export function addAnswer(questionId: string, body: string, author: Person): Answer {
  const state = readState();
  let result!: Answer;
  const questions = state.questions.map(question => {
    if (question.id !== questionId) return question;
    result = { id: id('a'), body, author, createdAt: new Date().toISOString(), score: 0, accepted: false, comments: [] };
    return { ...question, answers: [...question.answers, result], answerCount: question.answerCount + 1 };
  });
  writeState({ ...state, questions });
  return result;
}
export function addComment(questionId: string, answerId: string, body: string, author: Person) {
  const state = readState();
  const questions = state.questions.map(question => question.id !== questionId ? question : { ...question, answers: question.answers.map(answer => answer.id !== answerId ? answer : { ...answer, comments: [...answer.comments, { id: id('c'), body, author, createdAt: new Date().toISOString() }] }) });
  writeState({ ...state, questions });
}
export function toggleVote(questionId: string, targetType: 'QUESTION' | 'ANSWER', targetId: string, value: number, userId: string) {
  const state = readState();
  const key = `${userId}:${targetType}:${targetId}`;
  const previous = state.votes[key] ?? 0;
  const next = previous === value ? 0 : value;
  const diff = next - previous;
  const questions = state.questions.map(question => {
    if (question.id !== questionId) return question;
    if (targetType === 'QUESTION' && question.id === targetId) return { ...question, score: question.score + diff };
    return { ...question, answers: question.answers.map(answer => answer.id === targetId ? { ...answer, score: answer.score + diff } : answer) };
  });
  const votes = { ...state.votes };
  if (next === 0) delete votes[key]; else votes[key] = next;
  writeState({ ...state, questions, votes });
}
export function toggleBookmark(questionId: string) {
  const state = readState();
  const bookmarks = state.bookmarks.includes(questionId) ? state.bookmarks.filter(id => id !== questionId) : [...state.bookmarks, questionId];
  writeState({ ...state, bookmarks });
  return bookmarks.includes(questionId);
}
export function acceptAnswer(questionId: string, answerId: string) {
  const state = readState();
  const questions = state.questions.map(question => question.id !== questionId ? question : { ...question, acceptedAnswerId: answerId, answers: question.answers.map(answer => ({ ...answer, accepted: answer.id === answerId })) });
  writeState({ ...state, questions });
}
export function reportQuestion(question: Question, reason: string) {
  const state = readState();
  const report: Report = { id: id('r'), targetId: question.id, targetTitle: question.title, reason, reportedBy: 'You', createdAt: new Date().toISOString(), status: 'OPEN' };
  writeState({ ...state, reports: [report, ...state.reports] });
}
export function resolveReport(reportId: string, status: 'RESOLVED' | 'REJECTED') {
  const state = readState();
  writeState({ ...state, reports: state.reports.map(report => report.id === reportId ? { ...report, status } : report) });
}
export function hideQuestion(questionId: string) {
  const state = readState();
  writeState({ ...state, questions: state.questions.map(question => question.id === questionId ? { ...question, status: 'HIDDEN' } : question) });
}
export function markNotificationRead(notificationId: string) {
  const state = readState();
  writeState({ ...state, readNotifications: [...new Set([...state.readNotifications, notificationId])] });
}
export function isNotificationRead(notificationId: string) { return readState().readNotifications.includes(notificationId); }
