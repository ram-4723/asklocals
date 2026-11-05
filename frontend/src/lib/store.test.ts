import { beforeEach, describe, expect, it } from 'vitest';
import { people } from './demo-data';
import { acceptAnswer, addAnswer, createQuestion, getQuestion, getVote, listQuestions, readState, reportQuestion, resolveReport, toggleBookmark, toggleVote } from './store';

beforeEach(() => localStorage.clear());

describe('AskLocals local preview store', () => {
  it('filters questions by place, tag, text, and unanswered status', () => {
    expect(listQuestions({ placeSlug: 'indiranagar' }).every(item => item.placeSlug === 'indiranagar')).toBe(true);
    expect(listQuestions({ tag: 'coffee' }).map(item => item.id)).toContain('q-coffee');
    expect(listQuestions({ query: 'filter coffee' }).map(item => item.id)).toContain('q-coffee');
    expect(listQuestions({ sort: 'unanswered' }).every(item => item.answers.length === 0)).toBe(true);
  });

  it('creates a question and adds an answer while keeping counters consistent', () => {
    const author = people[0]!;
    const question = createQuestion({ title: 'Where can I find fresh flowers early?', body: 'I need a small local florist that opens before eight on weekdays.', tags: ['flowers'], placeName: 'Indiranagar', placeSlug: 'indiranagar', coordinates: [77.6408, 12.9784] }, author);
    expect(question.slug).toBe('where-can-i-find-fresh-flowers-early');
    expect(getQuestion(question.id)?.answerCount).toBe(0);
    addAnswer(question.id, 'The flower stand by the metro entrance opens early and has fresh jasmine every weekday.', people[1]!);
    expect(getQuestion(question.id)?.answerCount).toBe(1);
    expect(getQuestion(question.id)?.answers[0]?.body).toContain('metro entrance');
  });

  it('toggles a vote without double-counting and accepts one answer', () => {
    const question = getQuestion('q-quiet')!;
    const answer = addAnswer(question.id, 'Try the small second-floor workspace on 80 Feet Road; its day pass is under the amount you mentioned and the back room is quiet.', people[1]!);
    toggleVote(question.id, 'QUESTION', question.id, 1, 'u-you');
    toggleVote(question.id, 'QUESTION', question.id, 1, 'u-you');
    expect(getQuestion(question.id)?.score).toBe(question.score);
    expect(getVote('u-you:QUESTION:q-quiet')).toBe(0);
    toggleVote(question.id, 'ANSWER', answer.id, 1, 'u-you');
    expect(getQuestion(question.id)?.answers[0]?.score).toBe(1);
    acceptAnswer(question.id, answer.id);
    expect(getQuestion(question.id)?.acceptedAnswerId).toBe(answer.id);
    expect(getQuestion(question.id)?.answers[0]?.accepted).toBe(true);
  });

  it('toggles bookmarks and moves reports through the review queue', () => {
    expect(toggleBookmark('q-coffee')).toBe(true);
    expect(toggleBookmark('q-coffee')).toBe(false);
    reportQuestion(getQuestion('q-water')!, 'Outdated or inaccurate information');
    const report = readState().reports[0]!;
    expect(report.status).toBe('OPEN');
    resolveReport(report.id, 'REJECTED');
    expect(readState().reports[0]?.status).toBe('REJECTED');
  });
});
