'use client';

import { useEffect, useState, useMemo } from 'react';

interface TocItem {
  id: string;
  text: string;
  level: number;
  children?: TocItem[];
}

interface TableOfContentsProps {
  content: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s\u4e00-\u9fff-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

// Clean markdown formatting from text
function cleanMarkdown(text: string): string {
  return text
    .replace(/\*\*/g, '') // Remove bold **
    .replace(/\*/g, '')   // Remove italic *
    .replace(/\\/g, '')   // Remove escape backslashes
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Remove links, keep text
    .replace(/`([^`]+)`/g, '$1') // Remove code backticks
    .trim();
}

function extractHeadings(markdown: string): TocItem[] {
  // Extract h1-h4 to include x.x.x level headings
  const headingRegex = /^(#{1,4})\s+(.+)$/gm;
  const headings: TocItem[] = [];
  const idCounts: Record<string, number> = {};
  let match;

  while ((match = headingRegex.exec(markdown)) !== null) {
    const level = match[1].length;
    const rawText = match[2].trim();
    const text = cleanMarkdown(rawText);
    let id = slugify(rawText);

    // Handle duplicate IDs by appending a number
    if (idCounts[id] !== undefined) {
      idCounts[id]++;
      id = `${id}-${idCounts[id]}`;
    } else {
      idCounts[id] = 0;
    }

    headings.push({ id, text, level });
  }

  return headings;
}

// Group headings into a tree structure (h1 > h2 > h3 > h4)
function groupHeadings(headings: TocItem[]): TocItem[] {
  const result: TocItem[] = [];
  let currentH1: TocItem | null = null;
  let currentH2: TocItem | null = null;
  let currentH3: TocItem | null = null;

  headings.forEach((heading) => {
    if (heading.level === 1) {
      currentH1 = { ...heading, children: [] };
      result.push(currentH1);
      currentH2 = null;
      currentH3 = null;
    } else if (heading.level === 2) {
      currentH2 = { ...heading, children: [] };
      if (currentH1) {
        currentH1.children = currentH1.children || [];
        currentH1.children.push(currentH2);
      } else {
        result.push(currentH2);
      }
      currentH3 = null;
    } else if (heading.level === 3) {
      currentH3 = { ...heading, children: [] };
      if (currentH2) {
        currentH2.children = currentH2.children || [];
        currentH2.children.push(currentH3);
      } else if (currentH1) {
        currentH1.children = currentH1.children || [];
        currentH1.children.push(currentH3);
      } else {
        result.push(currentH3);
      }
    } else if (heading.level === 4) {
      if (currentH3) {
        currentH3.children = currentH3.children || [];
        currentH3.children.push(heading);
      } else if (currentH2) {
        currentH2.children = currentH2.children || [];
        currentH2.children.push(heading);
      } else if (currentH1) {
        currentH1.children = currentH1.children || [];
        currentH1.children.push(heading);
      } else {
        result.push(heading);
      }
    }
  });

  return result;
}

interface TocSectionProps {
  item: TocItem;
  activeId: string;
  expandedSections: Set<string>;
  toggleSection: (id: string) => void;
  scrollToHeading: (id: string) => void;
  depth?: number;
}

function TocSection({ item, activeId, expandedSections, toggleSection, scrollToHeading, depth = 0 }: TocSectionProps) {
  const hasChildren = item.children && item.children.length > 0;
  const isExpanded = expandedSections.has(item.id);
  const isActive = activeId === item.id;
  const isChildActive = item.children?.some(child =>
    child.id === activeId || child.children?.some(c => c.id === activeId || c.children?.some(d => d.id === activeId))
  );

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    scrollToHeading(item.id);
  };

  return (
    <li className="relative">
      <div className="flex items-center group">
        {hasChildren && (
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleSection(item.id);
            }}
            className="p-1.5 mr-0.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors shrink-0"
            aria-label={isExpanded ? '收合' : '展開'}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className={`h-3 w-3 transition-transform duration-150 ${isExpanded ? 'rotate-90' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}
        {!hasChildren && <span className="w-6 shrink-0" />}
        <button
          onClick={handleClick}
          className={`
            flex-1 text-left py-2 px-2 rounded text-[13px] transition-colors cursor-pointer
            hover:bg-neutral-100 dark:hover:bg-neutral-800
            ${isActive
              ? 'text-neutral-900 dark:text-white font-medium bg-neutral-100 dark:bg-neutral-800'
              : isChildActive
                ? 'text-neutral-700 dark:text-neutral-300'
                : 'text-neutral-500 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
            }
            ${item.level === 1 ? 'font-medium text-neutral-900 dark:text-neutral-100' : ''}
          `}
          title={item.text}
        >
          <span className={`block tRuncate ${isActive ? 'border-l-2 border-neutral-900 dark:border-white pl-2 -ml-2' : ''}`}>
            {item.text}
          </span>
        </button>
      </div>
      {hasChildren && isExpanded && (
        <ul className="ml-[18px] mt-0.5 space-y-0.5">
          {item.children!.map((child) => (
            <TocSection
              key={child.id}
              item={child}
              activeId={activeId}
              expandedSections={expandedSections}
              toggleSection={toggleSection}
              scrollToHeading={scrollToHeading}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

// Get current section info for collapsed view
function getCurrentSectionInfo(activeId: string, headings: TocItem[], groupedHeadings: TocItem[]): { chapter: string; section: string; progress: number } {
  const activeIndex = headings.findIndex(h => h.id === activeId);
  const progress = headings.length > 0 ? ((activeIndex + 1) / headings.length) * 100 : 0;

  // Find the parent h1/h2 for the current active heading
  let chapter = '';
  let section = '';

  for (const h1 of groupedHeadings) {
    if (h1.id === activeId) {
      chapter = h1.text;
      break;
    }
    if (h1.children) {
      for (const h2 of h1.children) {
        if (h2.id === activeId) {
          chapter = h1.text;
          section = h2.text;
          break;
        }
        if (h2.children) {
          for (const h3 of h2.children) {
            if (h3.id === activeId) {
              chapter = h1.text;
              section = h2.text;
              break;
            }
            if (h3.children) {
              for (const h4 of h3.children) {
                if (h4.id === activeId) {
                  chapter = h1.text;
                  section = h2.text;
                  break;
                }
              }
            }
          }
        }
      }
    }
  }

  return { chapter, section, progress };
}

export default function TableOfContents({ content }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>('');
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  const headings = useMemo(() => extractHeadings(content), [content]);
  const groupedHeadings = useMemo(() => groupHeadings(headings), [headings]);
  const currentInfo = useMemo(() => getCurrentSectionInfo(activeId, headings, groupedHeadings), [activeId, headings, groupedHeadings]);

  // Initialize with nothing expanded
  useEffect(() => {
    setExpandedSections(new Set());
  }, [groupedHeadings]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      {
        rootMargin: '-80px 0px -80% 0px',
        threshold: 0,
      }
    );

    headings.forEach(({ id }) => {
      const element = document.getElementById(id);
      if (element) {
        observer.observe(element);
      }
    });

    return () => {
      headings.forEach(({ id }) => {
        const element = document.getElementById(id);
        if (element) {
          observer.unobserve(element);
        }
      });
    };
  }, [headings]);

  // Accordion behavior: only one section expanded at a time (at each level)
  const toggleSection = (id: string) => {
    setExpandedSections(prev => {
      const next = new Set<string>();

      // If clicking on already expanded, just collapse it
      if (prev.has(id)) {
        // Keep parent sections expanded
        prev.forEach(existingId => {
          if (existingId !== id) {
            // Check if existingId is a parent of the clicked id
            const isParent = groupedHeadings.some(h1 => {
              if (h1.id === existingId) return true;
              return h1.children?.some(h2 => {
                if (h2.id === existingId) return true;
                return h2.children?.some(h3 => h3.id === existingId);
              });
            });
            if (isParent) next.add(existingId);
          }
        });
      } else {
        // Expand only this section (accordion behavior)
        next.add(id);

        // Keep parent sections expanded
        groupedHeadings.forEach(h1 => {
          if (h1.children?.some(h2 => h2.id === id || h2.children?.some(h3 => h3.id === id || h3.children?.some(h4 => h4.id === id)))) {
            next.add(h1.id);
          }
          h1.children?.forEach(h2 => {
            if (h2.children?.some(h3 => h3.id === id || h3.children?.some(h4 => h4.id === id))) {
              next.add(h2.id);
            }
            h2.children?.forEach(h3 => {
              if (h3.children?.some(h4 => h4.id === id)) {
                next.add(h3.id);
              }
            });
          });
        });
      }

      return next;
    });
  };

  const scrollToHeading = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      // Use scrollIntoView with offset for header
      const headerOffset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
      setIsOpen(false);
    } else {
      // Fallback: search all headings by ID
      const headings = document.querySelectorAll('h1, h2, h3, h4');
      headings.forEach(h => {
        if (h.id === id) {
          const headerOffset = 80;
          const elementPosition = h.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
          });
          setIsOpen(false);
        }
      });
    }
  };

  const expandAll = () => {
    const allIds = new Set<string>();
    const addIds = (items: TocItem[]) => {
      items.forEach(item => {
        if (item.children && item.children.length > 0) {
          allIds.add(item.id);
          addIds(item.children);
        }
      });
    };
    addIds(groupedHeadings);
    setExpandedSections(allIds);
  };

  const collapseAll = () => {
    setExpandedSections(new Set());
  };

  return (
    <>
      {/* Mobile toggle button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed bottom-20 left-6 z-40 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 p-3 rounded-full shadow-lg hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
        aria-label="切換目錄"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 6h16M4 12h16M4 18h7"
          />
        </svg>
      </button>

      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Desktop Sidebar - Collapsible */}
      <nav
        className={`
          hidden lg:block fixed top-14 left-0 z-40
          h-[calc(100vh-3.5rem)]
          bg-white dark:bg-[#0d0d0d]
          border-r border-neutral-200 dark:border-neutral-800
          transition-all duration-200 ease-out
          pointer-events-auto
          ${isCollapsed ? 'w-12' : 'w-64'}
        `}
      >
        {/* Collapse toggle button */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3 top-4 z-10 w-6 h-6 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-full shadow-sm flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
          aria-label={isCollapsed ? '展開側欄' : '收合側欄'}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className={`h-3 w-3 text-neutral-500 transition-transform duration-200 ${isCollapsed ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {/* Collapsed view - Progress indicator */}
        {isCollapsed && (
          <div className="h-full flex flex-col items-center py-4">
            {/* Progress bar */}
            <div className="flex-1 w-1 bg-neutral-200 dark:bg-neutral-800 rounded-full relative mx-auto">
              <div
                className="absolute top-0 left-0 w-full bg-neutral-900 dark:bg-white rounded-full transition-all duration-300"
                style={{ height: `${currentInfo.progress}%` }}
              />
            </div>
            {/* Current chapter indicator */}
            <div
              className="mt-3 w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center cursor-pointer hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
              onClick={() => setIsCollapsed(false)}
              title={currentInfo.chapter || '目錄'}
            >
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                {currentInfo.chapter ? currentInfo.chapter.match(/\d+/)?.[0] || '?' : '?'}
              </span>
            </div>
          </div>
        )}

        {/* Expanded view - Full TOC */}
        {!isCollapsed && (
          <div className="h-full overflow-y-auto p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-medium text-neutral-400 dark:text-neutral-500 uppercase tracking-wide">
                目錄
              </h2>
              <div className="flex gap-0.5">
                <button
                  onClick={expandAll}
                  className="text-xs text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 px-1.5 py-0.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  全展開
                </button>
                <button
                  onClick={collapseAll}
                  className="text-xs text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 px-1.5 py-0.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  全收合
                </button>
              </div>
            </div>

            <ul className="space-y-0.5">
              {groupedHeadings.map((item) => (
                <TocSection
                  key={item.id}
                  item={item}
                  activeId={activeId}
                  expandedSections={expandedSections}
                  toggleSection={toggleSection}
                  scrollToHeading={scrollToHeading}
                />
              ))}
            </ul>
          </div>
        )}
      </nav>

      {/* Mobile Sidebar */}
      <nav
        className={`
          lg:hidden fixed top-0 left-0 z-50
          h-screen w-72
          bg-white dark:bg-[#0d0d0d]
          transform transition-transform duration-200 ease-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          overflow-y-auto
          border-r border-neutral-200 dark:border-neutral-800
          p-5
        `}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-medium text-neutral-900 dark:text-neutral-100">
            目錄
          </h2>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1.5 text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="flex items-center justify-between mb-3">
          <div className="flex gap-0.5">
            <button
              onClick={expandAll}
              className="text-xs text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 px-1.5 py-0.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              全展開
            </button>
            <button
              onClick={collapseAll}
              className="text-xs text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 px-1.5 py-0.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              全收合
            </button>
          </div>
        </div>

        <ul className="space-y-0.5">
          {groupedHeadings.map((item) => (
            <TocSection
              key={item.id}
              item={item}
              activeId={activeId}
              expandedSections={expandedSections}
              toggleSection={toggleSection}
              scrollToHeading={scrollToHeading}
            />
          ))}
        </ul>
      </nav>
    </>
  );
}
