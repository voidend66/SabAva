/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Audiobook, User } from './types';
import { Navbar } from './components/Navbar';
import { HeroScrollVideo } from './components/HeroScrollVideo';
import { CategoryPills } from './components/CategoryPills';
import { FourCornerShowcase } from './components/FourCornerShowcase';
import { StoryFeatures } from './components/StoryFeatures';
import { StickyAudioPlayer } from './components/StickyAudioPlayer';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { AdminPanel } from './components/AdminPanel';
import { audioEngine } from './utils/audioSynth';
import { fetchAudiobooks, getStoredUser, clearAuthSession } from './utils/api';

export default function App() {
  const [audiobooks, setAudiobooks] = useState<Audiobook[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentBook, setCurrentBook] = useState<Audiobook | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [favoritesCount, setFavoritesCount] = useState<number>(3);

  // Auth & Admin state
  const [currentUser, setCurrentUser] = useState<User | null>(() => getStoredUser());
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);

  // Load audiobooks from SQLite database on mount
  useEffect(() => {
    loadBooks();
  }, []);

  const loadBooks = async () => {
    const books = await fetchAudiobooks();
    setAudiobooks(books);
    if (books.length > 0 && !currentBook) {
      setCurrentBook(books[0]);
    }
  };

  // Filter books by category and search query
  const filteredBooks = audiobooks.filter((book) => {
    const matchesCat = activeCategory === 'all' || book.category === activeCategory;
    const matchesSearch =
      searchQuery.trim() === '' ||
      book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.narrator.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handlePlayBook = (book: Audiobook) => {
    setCurrentBook(book);
    setIsPlaying(true);
    if (!book.audioUrl || !book.audioUrl.startsWith('/api/media/')) {
      audioEngine.playMelody(book.sampleAudioFreq || 440);
    }
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      audioEngine.stop();
    } else {
      setIsPlaying(true);
      if (currentBook && (!currentBook.audioUrl || !currentBook.audioUrl.startsWith('/api/media/'))) {
        audioEngine.playMelody(currentBook.sampleAudioFreq || 440);
      }
    }
  };

  const handleNextBook = () => {
    if (!currentBook || audiobooks.length === 0) return;
    const currentIndex = audiobooks.findIndex((b) => b.id === currentBook.id);
    const nextIndex = (currentIndex + 1) % audiobooks.length;
    handlePlayBook(audiobooks[nextIndex]);
  };

  const handlePrevBook = () => {
    if (!currentBook || audiobooks.length === 0) return;
    const currentIndex = audiobooks.findIndex((b) => b.id === currentBook.id);
    const prevIndex = (currentIndex - 1 + audiobooks.length) % audiobooks.length;
    handlePlayBook(audiobooks[prevIndex]);
  };

  const handleExploreScroll = () => {
    const el = document.getElementById('audiobooks-showcase');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleLogout = () => {
    clearAuthSession();
    setCurrentUser(null);
    setIsAdminOpen(false);
  };

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-800 selection:bg-pink-200 selection:text-pink-900 overflow-x-hidden">
      {/* Top Navbar with Auth & Admin triggers */}
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenAdmin={() => setIsAdminOpen(true)}
        onLogout={handleLogout}
      />

      {/* Hero with Interactive Full-Screen Video Scrubbing */}
      <HeroScrollVideo
        onExploreClick={handleExploreScroll}
        onQuickPlay={() => audiobooks.length > 0 && handlePlayBook(audiobooks[0])}
      />

      {/* Main Content Area */}
      <main className="relative z-20 pt-3 sm:pt-8 pb-24 sm:pb-32 flex flex-col justify-between min-h-[160vh] sm:min-h-[220vh] space-y-6 sm:space-y-16">
        {/* Story Section: Floating Category Pills tightly coupled with 4-Corner Showcase */}
        <div className="flex flex-col items-center gap-2 sm:gap-4 w-full">
          <div className="w-full pt-1 sm:pt-2">
            <CategoryPills
              activeCategory={activeCategory}
              onSelectCategory={setActiveCategory}
            />
          </div>

          {/* 4-Corner Interactive Audiobooks Dashboard */}
          <div className="w-full py-1 sm:py-8">
            <FourCornerShowcase
              books={filteredBooks}
              activeBookId={currentBook?.id || null}
              isPlaying={isPlaying}
              onPlayBook={handlePlayBook}
              onTogglePlay={handleTogglePlay}
            />
          </div>
        </div>

        {/* Bottom Story Features & Minimal Footer */}
        <div className="space-y-4 sm:space-y-6 pt-8 sm:pt-16">
          <StoryFeatures />
          <Footer />
        </div>
      </main>

      {/* Sticky Audio Player */}
      <StickyAudioPlayer
        currentBook={currentBook}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onNextBook={handleNextBook}
        onPrevBook={handlePrevBook}
      />

      {/* Auth Modal (Login / Register) */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={(user) => {
          setCurrentUser(user);
          if (user.role === 'admin') {
            setIsAdminOpen(true);
          }
        }}
      />

      {/* Admin Panel (Storage & SQLite Management) */}
      <AdminPanel
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        currentUser={currentUser}
        onAudiobooksChanged={loadBooks}
      />
    </div>
  );
}
