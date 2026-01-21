'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import FlexSearch from 'flexsearch';

interface SearchResult {
  id: string;
  title: string;
  content: string;
  section: string;
}

interface SearchDialogProps {
  content: string;
}

type SearchIndex = {
  add: (id: number, content: string) => void;
  search: (query: string, options?: { limit?: number }) => number[];
};

function parseMarkdownSections(markdown: string): SearchResult[] {
  const sections: SearchResult[] = [];
  const lines = markdown.split('\n');

  let currentSection = '';
  let currentTitle = '';
  let currentContent: string[] = [];
  let sectionId = 0;

  const saveSection = () => {
    if (currentTitle && currentContent.length > 0) {
      sections.push({
        id: `section-${sectionId++}`,
        title: currentTitle,
        content: currentContent.join(' ').slice(0, 500),
        section: currentSection || currentTitle,
      });
    }
  };

  for (const line of lines) {
    const h1Match = line.match(/^#\s+(.+)$/);
    const h2Match = line.match(/^##\s+(.+)$/);
    const h3Match = line.match(/^###\s+(.+)$/);
    const h4Match = line.match(/^####\s+(.+)$/);

    if (h1Match || h2Match) {
      saveSection();
      currentSection = (h1Match || h2Match)![1];
      currentTitle = currentSection;
      currentContent = [];
    } else if (h3Match || h4Match) {
      saveSection();
      currentTitle = (h3Match || h4Match)![1];
      currentContent = [];
    } else if (line.trim() && !line.startsWith('|') && !line.startsWith('-')) {
      currentContent.push(line.replace(/[*_`#]/g, '').trim());
    }
  }

  saveSection();
  return sections;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s\u4e00-\u9fff-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

export default function SearchDialog({ content }: SearchDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [sections, setSections] = useState<SearchResult[]>([]);
  const [mounted, setMounted] = useState(false);
  const indexRef = useRef<SearchIndex | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const parsedSections = parseMarkdownSections(content);
    setSections(parsedSections);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const Index = (FlexSearch as any).Index || FlexSearch;
    const index = new Index({
      tokenize: 'forward',
      resolution: 9,
    }) as SearchIndex;

    parsedSections.forEach((section, i) => {
      index.add(i, `${section.title} ${section.content}`);
    });

    indexRef.current = index;
  }, [content]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(true);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleSearch = useCallback((searchQuery: string) => {
    setQuery(searchQuery);

    if (!searchQuery.trim() || !indexRef.current) {
      setResults([]);
      return;
    }

    const searchResults = indexRef.current.search(searchQuery, { limit: 10 });
    const matchedSections = searchResults.map((idx) => sections[idx as number]).filter(Boolean);
    setResults(matchedSections);
  }, [sections]);

  const handleResultClick = (result: SearchResult) => {
    const slug = slugify(result.title);
    const element = document.getElementById(slug);
    if (element) {
      const headerOffset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
    }
    setIsOpen(false);
    setQuery('');
    setResults([]);
  };

  const closeModal = () => {
    setIsOpen(false);
    setQuery('');
    setResults([]);
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] overflow-y-auto"
      aria-labelledby="search-modal"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={closeModal}
      />

      {/* Modal container */}
      <div className="flex min-h-full items-start justify-center p-4 pt-[15vh]">
        {/* Modal panel */}
        <div
          className="relative w-full max-w-lg transform rounded-2xl bg-white dark:bg-neutral-900 shadow-2xl transition-all"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Search input */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
            <svg
              className="h-5 w-5 text-neutral-400 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="搜尋規則手冊..."
              className="flex-1 bg-transparent text-neutral-900 dark:text-white placeholder-neutral-400 focus:outline-none text-base"
            />
            <button
              onClick={closeModal}
              className="shrink-0 px-2 py-1 text-xs font-medium text-neutral-500 bg-neutral-100 dark:bg-neutral-800 dark:text-neutral-400 rounded border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
            >
              ESC
            </button>
          </div>

          {/* Results */}
          <div className="max-h-[50vh] overflow-y-auto">
            {/* No results */}
            {query && results.length === 0 && (
              <div className="px-4 py-10 text-center">
                <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center">
                  <svg className="h-6 w-6 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M12 12h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <p className="text-neutral-600 dark:text-neutral-400">找不到「{query}」的結果</p>
                <p className="mt-1 text-sm text-neutral-400 dark:text-neutral-500">試試其他關鍵字</p>
              </div>
            )}

            {/* Results list */}
            {results.length > 0 && (
              <ul className="py-2">
                {results.map((result) => (
                  <li key={result.id}>
                    <button
                      onClick={() => handleResultClick(result)}
                      className="w-full px-4 py-3 text-left hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs px-2 py-0.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 rounded">
                          {result.section.slice(0, 25)}
                        </span>
                      </div>
                      <h4 className="font-medium text-neutral-900 dark:text-white">
                        {result.title}
                      </h4>
                      <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-500 line-clamp-2">
                        {result.content}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Empty state */}
            {!query && (
              <div className="px-4 py-10 text-center">
                <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center">
                  <svg className="h-6 w-6 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <p className="text-neutral-700 dark:text-neutral-300 font-medium">搜尋規則手冊</p>
                <p className="mt-1 text-sm text-neutral-400 dark:text-neutral-500">
                  試試「Gate」、「賽季」、「努努」...
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Search trigger button */}
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-2.5 py-1.5 text-sm text-neutral-500 dark:text-neutral-500 bg-neutral-100 dark:bg-neutral-800 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 border border-neutral-200 dark:border-neutral-700 transition-colors"
      >
        <svg
          className="h-4 w-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <span className="hidden sm:inline">搜尋...</span>
        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-xs font-medium bg-white dark:bg-neutral-900 text-neutral-400 dark:text-neutral-500 rounded border border-neutral-200 dark:border-neutral-700">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      {/* Search modal via portal */}
      {mounted && isOpen && createPortal(modalContent, document.body)}
    </>
  );
}
