import fs from 'fs';
import path from 'path';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import TableOfContents from '@/components/TableOfContents';

async function getMarkdownContent() {
  const filePath = path.join(process.cwd(), 'src/content/game-rules.md');
  const content = fs.readFileSync(filePath, 'utf-8');
  return content;
}

export default async function Home() {
  const content = await getMarkdownContent();

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-gray-950/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">N</span>
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                  nuva Rulebook
                </h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  v1.0.0 | 全平台遊戲規則
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                Latest
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="lg:grid lg:grid-cols-[1fr_280px] lg:gap-12">
          {/* Article content */}
          <main className="max-w-none">
            <article className="prose-container">
              <MarkdownRenderer content={content} />
            </article>
          </main>

          {/* Table of contents sidebar */}
          <aside className="hidden lg:block">
            <TableOfContents content={content} />
          </aside>
        </div>
      </div>

      {/* Mobile table of contents */}
      <div className="lg:hidden">
        <TableOfContents content={content} />
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-800 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <p className="text-center text-sm text-gray-500 dark:text-gray-400">
            nuva Platform Policy & Game Rules | 最後更新：2024-01-15
          </p>
        </div>
      </footer>
    </div>
  );
}
