'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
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

// FlexSearch index type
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
  const indexRef = useRef<SearchIndex | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
      inputRef.current.focus();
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
      element.scrollIntoView({ behavior: 'smooth' });
    }
    setIsOpen(false);
    setQuery('');
    setResults([]);
  };

  return (
    <>
      {/* Search trigger button */}
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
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
        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-xs bg-gray-200 dark:bg-gray-700 rounded">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      {/* Search modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />

          {/* Dialog */}
          <div className="relative min-h-screen flex items-start justify-center pt-[15vh] px-4">
            <div className="relative w-full max-w-xl bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              {/* Search input */}
              <div className="flex items-center px-4 border-b border-gray-200 dark:border-gray-700">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-gray-400"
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
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="搜尋規則書..."
                  className="flex-1 px-4 py-4 bg-transparent text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none"
                />
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  <kbd className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 rounded">
                    ESC
                  </kbd>
                </button>
              </div>

              {/* Results */}
              <div className="max-h-[60vh] overflow-y-auto">
                {query && results.length === 0 && (
                  <div className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    找不到「{query}」相關的結果
                  </div>
                )}

                {results.length > 0 && (
                  <ul className="py-2">
                    {results.map((result) => (
                      <li key={result.id}>
                        <button
                          onClick={() => handleResultClick(result)}
                          className="w-full px-4 py-3 text-left hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs px-2 py-0.5 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 rounded">
                              {result.section.slice(0, 20)}
                            </span>
                          </div>
                          <h4 className="mt-1 font-medium text-gray-900 dark:text-white">
                            {result.title}
                          </h4>
                          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
                            {result.content}
                          </p>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {!query && (
                  <div className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    <p>輸入關鍵字搜尋規則書內容</p>
                    <p className="mt-2 text-sm">
                      試試搜尋「Gate」、「Season」、「nunu」...
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
