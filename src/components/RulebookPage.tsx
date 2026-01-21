'use client';

import { useState } from 'react';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import TableOfContents from '@/components/TableOfContents';
import SearchDialog from '@/components/SearchDialog';
import ChatAssistant from '@/components/ChatAssistant';
import ThemeToggle from '@/components/ThemeToggle';
import VersionSwitcher from '@/components/VersionSwitcher';

interface VersionContent {
  version: string;
  content: string;
}

interface RulebookPageProps {
  versions: VersionContent[];
  defaultVersion: string;
}

export default function RulebookPage({ versions, defaultVersion }: RulebookPageProps) {
  const [currentVersion, setCurrentVersion] = useState(defaultVersion);

  const currentContent = versions.find(v => v.version === currentVersion)?.content || versions[0].content;
  const versionList = versions.map(v => v.version).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  const isLatest = currentVersion === versionList[0];

  return (
    <div className="min-h-screen bg-white dark:bg-[#0d0d0d]">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0d0d0d]/95 backdrop-blur-sm border-b border-neutral-200 dark:border-neutral-800">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-black dark:bg-white rounded-lg flex items-center justify-center">
                <span className="text-white dark:text-black font-bold text-sm">N</span>
              </div>
              <div>
                <h1 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                  nuva Rulebook
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <SearchDialog content={currentContent} />
              <VersionSwitcher
                currentVersion={currentVersion}
                versions={versionList}
                onVersionChange={setCurrentVersion}
              />
              {isLatest && (
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                  Latest
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Table of contents sidebar - Fixed position */}
      <TableOfContents content={currentContent} />

      {/* Main content */}
      <div className="lg:pl-64 transition-all duration-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-12 py-8">
          {/* Article content */}
          <main>
            <article className="prose-container">
              <MarkdownRenderer content={currentContent} />
            </article>
          </main>
        </div>
      </div>

      {/* Chat Assistant */}
      <ChatAssistant content={currentContent} />

      {/* Theme Toggle */}
      <ThemeToggle />

      {/* Footer */}
      <footer className="lg:pl-64 border-t border-neutral-200 dark:border-neutral-800 mt-16 transition-all duration-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-12 py-6">
          <p className="text-center text-sm text-neutral-500 dark:text-neutral-500">
            nuva 平台規則手冊
          </p>
        </div>
      </footer>
    </div>
  );
}
