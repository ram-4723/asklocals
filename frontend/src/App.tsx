import { Suspense, lazy } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { Shell } from './components/Shell';
const FeedPage = lazy(() => import('./pages/FeedPage').then(module => ({ default: module.FeedPage })));
const PlaceDirectory = lazy(() => import('./pages/FeedPage').then(module => ({ default: module.PlaceDirectory })));
const PlacePage = lazy(() => import('./pages/FeedPage').then(module => ({ default: module.PlacePage })));
const AskPage = lazy(() => import('./pages/QuestionPage').then(module => ({ default: module.AskPage })));
const QuestionPage = lazy(() => import('./pages/QuestionPage').then(module => ({ default: module.QuestionPage })));
const EditQuestionPage = lazy(() => import('./pages/QuestionPage').then(module => ({ default: module.EditQuestionPage })));
const AboutPage = lazy(() => import('./pages/CommunityPages').then(module => ({ default: module.AboutPage })));
const BookmarksPage = lazy(() => import('./pages/CommunityPages').then(module => ({ default: module.BookmarksPage })));
const GuidelinesPage = lazy(() => import('./pages/CommunityPages').then(module => ({ default: module.GuidelinesPage })));
const ModerationPage = lazy(() => import('./pages/CommunityPages').then(module => ({ default: module.ModerationPage })));
const NotificationsPage = lazy(() => import('./pages/CommunityPages').then(module => ({ default: module.NotificationsPage })));
const PeopleDirectory = lazy(() => import('./pages/CommunityPages').then(module => ({ default: module.PeopleDirectory })));
const PersonPage = lazy(() => import('./pages/ProfilePages').then(module => ({ default: module.ProfilePage })));
const ProfileEditPage = lazy(() => import('./pages/ProfilePages').then(module => ({ default: module.ProfileEditPage })));
const FriendsPage = lazy(() => import('./pages/CommunityPages').then(module => ({ default: module.FriendsPage })));
const PrivacyPage = lazy(() => import('./pages/CommunityPages').then(module => ({ default: module.PrivacyPage })));

import { queryClient } from './lib/community';

function NotFound() {
  const navigate = useNavigate();
  return <div className="empty-state not-found-page"><img src="/assets/illustrations/empty-error.svg" alt=""/><span className="eyebrow">A SMALL WRONG TURN</span><h1>This page isn’t on our map.</h1><p>We can help you find your way back to the neighbourhood.</p><button className="button primary-button" onClick={() => navigate('/')}>Back to the feed</button></div>;
}

function AppRoutes() {
  return <Suspense fallback={<div className="route-loading"><span className="route-loading-mark"/><p>Finding your way around…</p></div>}><Routes><Route element={<Shell/>}><Route index element={<FeedPage/>}/><Route path="nearby" element={<FeedPage nearby/>}/><Route path="explore" element={<FeedPage/>}/><Route path="search" element={<FeedPage/>}/><Route path="ask" element={<AskPage/>}/><Route path="q/:id/edit" element={<EditQuestionPage/>}/><Route path="q/:id/:slug?" element={<QuestionPage/>}/><Route path="places" element={<PlaceDirectory/>}/><Route path="places/:slug" element={<PlacePage/>}/><Route path="people" element={<PeopleDirectory/>}/><Route path="people/:username" element={<PersonPage/>}/><Route path="profile/edit" element={<ProfileEditPage/>}/><Route path="friends" element={<FriendsPage/>}/><Route path="bookmarks" element={<BookmarksPage/>}/><Route path="notifications" element={<NotificationsPage/>}/><Route path="moderation" element={<ModerationPage/>}/><Route path="about" element={<AboutPage/>}/><Route path="guidelines" element={<GuidelinesPage/>}/><Route path="privacy" element={<PrivacyPage/>}/><Route path="*" element={<NotFound/>}/></Route></Routes></Suspense>;
}

function App() {
  return <QueryClientProvider client={queryClient}><BrowserRouter><AppRoutes/></BrowserRouter></QueryClientProvider>;
}

export default App;
