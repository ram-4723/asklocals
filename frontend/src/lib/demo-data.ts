import type { DemoState, Person, Question } from '../types';

export const people: Person[] = [
  { id: 'u-nisha', username: 'nisharao', displayName: 'Nisha Rao', initials: 'NR', avatarColor: 'coral', reputation: 1280, verifiedLocal: true, area: 'Indiranagar', bio: 'Coffee, old Bengaluru walks, and helping new neighbours find their way.' },
  { id: 'u-arjun', username: 'arjunmenon', displayName: 'Arjun Menon', initials: 'AM', avatarColor: 'blue', reputation: 875, verifiedLocal: true, area: 'Koramangala', bio: 'Local since 2014. I know the quiet cafes and the not-so-quiet roads.' },
  { id: 'u-meera', username: 'meerashah', displayName: 'Meera Shah', initials: 'MS', avatarColor: 'plum', reputation: 642, verifiedLocal: true, area: 'Jayanagar', bio: 'Weekend markets, good dosa, and practical city tips.' },
  { id: 'u-rohan', username: 'rohanpai', displayName: 'Rohan Pai', initials: 'RP', avatarColor: 'green', reputation: 493, verifiedLocal: false, area: 'Ulsoor', bio: 'Cycling around town and finding little-known green spaces.' },
  { id: 'u-tara', username: 'taraiyer', displayName: 'Tara Iyer', initials: 'TI', avatarColor: 'gold', reputation: 318, verifiedLocal: true, area: 'Malleshwaram', bio: 'A lifelong north Bengaluru local. Ask me about bookstores and breakfast.' },
  { id: 'u-dev', username: 'devkapoor', displayName: 'Dev Kapoor', initials: 'DK', avatarColor: 'teal', reputation: 206, verifiedLocal: false, area: 'HSR Layout', bio: 'New in HSR and collecting local recommendations.' },
];

const ago = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
const q = (data: Omit<Question, 'answerCount' | 'status' | 'viewCount'>): Question => ({ ...data, answerCount: data.answers.length, status: 'OPEN', viewCount: Math.floor(34 + Math.random() * 270) });

export const seedState: DemoState = {
  questions: [
    q({ id: 'q-coffee', slug: 'best-filter-coffee-before-work', title: 'Best filter coffee before work around Indiranagar?', body: 'I start early near 100 Feet Road and would love a dependable filter coffee spot that opens before 8. Somewhere I can take away quickly would be perfect.', tags: ['coffee', 'breakfast', 'early-morning'], placeName: 'Indiranagar', placeSlug: 'indiranagar', distanceKm: 0.6, coordinates: [77.6408, 12.9784], score: 18, acceptedAnswerId: 'a-coffee-1', author: people[5], createdAt: ago(2), answers: [
      { id: 'a-coffee-1', body: 'Try Brahmin’s Coffee Bar on Old Airport Road if you are a little flexible on the route. It opens early, the tumbler coffee is excellent, and the takeaway queue moves quickly before 8:15.', author: people[0], createdAt: ago(1), score: 9, accepted: true, comments: [{ id: 'c1', body: 'Went this morning — exactly what I needed. Thank you!', author: people[5], createdAt: ago(.6) }] },
      { id: 'a-coffee-2', body: 'The small counter at Sree Krishna Kafe on 12th Main is another good option. They open at 7:30 and usually have coffee ready before the breakfast rush.', author: people[1], createdAt: ago(.8), score: 5, accepted: false, comments: [] },
    ] }),
    q({ id: 'q-market', slug: 'sunday-market-monsoon-hours', title: 'Is the Sunday flower market worth visiting during monsoon?', body: 'I have friends visiting and want to show them the KR Market flower lanes. Is Sunday morning still lively when it rains, and what time is best to arrive?', tags: ['markets', 'weekend', 'monsoon'], placeName: 'City Market', placeSlug: 'city-market', distanceKm: 5.3, coordinates: [77.5775, 12.9634], score: 24, acceptedAnswerId: null, author: people[2], createdAt: ago(5), answers: [
      { id: 'a-market-1', body: 'Absolutely. Get there around 6:30–7:00 before the bigger crowds. The flower market is mostly covered, but the lanes around it can get slippery, so wear shoes with grip.', author: people[4], createdAt: ago(3), score: 12, accepted: false, comments: [] },
      { id: 'a-market-2', body: 'It stays lively through the monsoon. Bring a small umbrella and use the Avenue Road entrance; it is easier than trying to park right outside.', author: people[2], createdAt: ago(2.5), score: 4, accepted: false, comments: [] },
    ] }),
    q({ id: 'q-auto', slug: 'safe-auto-stand-late-night', title: 'Which auto stand is reliable after 10pm near MG Road?', body: 'I finish a class at the museum side of MG Road around 10:15pm. Looking for a well-lit stand where drivers usually take the meter or UPI.', tags: ['transport', 'safety', 'late-night'], placeName: 'MG Road', placeSlug: 'mg-road', distanceKm: 4.8, coordinates: [77.6066, 12.9756], score: 31, acceptedAnswerId: 'a-auto-1', author: people[3], createdAt: ago(8), answers: [
      { id: 'a-auto-1', body: 'The stand beside Trinity Metro is usually active and well lit. If there is a queue, the prepaid counter at the station is a solid backup. I would avoid waiting alone on the quieter side street.', author: people[1], createdAt: ago(7), score: 16, accepted: true, comments: [] },
    ] }),
    q({ id: 'q-quiet', slug: 'quiet-coworking-koramangala', title: 'Quiet, affordable coworking day pass in Koramangala?', body: 'Need somewhere for a few calls and focused work this Thursday. A day pass under ₹700 would be ideal, with reliable Wi-Fi and a quieter floor.', tags: ['work', 'coworking', 'wifi'], placeName: 'Koramangala', placeSlug: 'koramangala', distanceKm: 2.2, coordinates: [77.6245, 12.9352], score: 8, acceptedAnswerId: null, author: people[0], createdAt: ago(10), answers: [] }),
    q({ id: 'q-dogpark', slug: 'dog-friendly-park-evening', title: 'Dog-friendly parks with lights for an evening walk?', body: 'We recently moved to HSR and are looking for a park where dogs are welcome after 7pm. Bonus if there is a well-lit walking loop.', tags: ['parks', 'dogs', 'evening'], placeName: 'HSR Layout', placeSlug: 'hsr-layout', distanceKm: 7.1, coordinates: [77.6389, 12.9116], score: 7, acceptedAnswerId: null, author: people[5], createdAt: ago(13), answers: [] }),
    q({ id: 'q-dosa', slug: 'best-ragi-dosa-jayanagar', title: 'Where do you go for a really crisp ragi dosa in Jayanagar?', body: 'I grew up eating ragi dosa at home and have not found a neighbourhood place that gets the edges right. Looking for a small local favourite.', tags: ['food', 'dosa', 'vegetarian'], placeName: 'Jayanagar', placeSlug: 'jayanagar', distanceKm: 3.5, coordinates: [77.5838, 12.925], score: 22, acceptedAnswerId: 'a-dosa-1', author: people[4], createdAt: ago(20), answers: [
      { id: 'a-dosa-1', body: 'Mavalli Tiffin Room is the famous pick, but for a smaller spot try Taaza Thindi near 4th Block. Go just before 8 to catch the ragi dosa straight off the pan.', author: people[2], createdAt: ago(18), score: 11, accepted: true, comments: [] },
    ] }),
    q({ id: 'q-bookshop', slug: 'used-books-malleshwaram', title: 'Any hidden used-book shops around Malleshwaram?', body: 'I know the bigger second-hand book stalls on weekends, but I am hoping to find a tiny shop with old Kannada books and a patient owner.', tags: ['books', 'culture', 'hidden-gems'], placeName: 'Malleshwaram', placeSlug: 'malleshwaram', distanceKm: 2.7, coordinates: [77.5643, 13.0031], score: 14, acceptedAnswerId: null, author: people[3], createdAt: ago(26), answers: [
      { id: 'a-books-1', body: 'There is a little upstairs shop off Sampige Road near the old post office. It is not well signed, but the owner keeps a lovely Kannada section. Ask for Ravi uncle at the stationery shop on the corner and he will point it out.', author: people[4], createdAt: ago(22), score: 7, accepted: false, comments: [] },
    ] }),
    q({ id: 'q-water', slug: 'waterlogging-route-ulsoor', title: 'Does Cambridge Road usually flood after heavy evening rain?', body: 'Planning a bicycle route between Ulsoor and Indiranagar. Is Cambridge Road passable during the first hour after a heavy downpour?', tags: ['cycling', 'weather', 'roads'], placeName: 'Ulsoor', placeSlug: 'ulsoor', distanceKm: 1.8, coordinates: [77.6195, 12.9817], score: 4, acceptedAnswerId: null, author: people[1], createdAt: ago(31), answers: [] }),
  ],
  reports: [
    { id: 'r1', targetId: 'q-water', targetTitle: 'Does Cambridge Road usually flood after heavy evening rain?', reason: 'Possibly outdated local information', reportedBy: 'Neighbourhood member', createdAt: ago(3), status: 'OPEN' },
    { id: 'r2', targetId: 'q-auto', targetTitle: 'Which auto stand is reliable after 10pm near MG Road?', reason: 'Needs a safety language review', reportedBy: 'Neighbourhood member', createdAt: ago(28), status: 'OPEN' },
  ],
  bookmarks: ['q-market', 'q-books'],
  votes: {},
  readNotifications: [],
};
