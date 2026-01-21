'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import rehypeHighlight from 'rehype-highlight';
import { Components } from 'react-markdown';

interface MarkdownRendererProps {
  content: string;
}

const components: Components = {
  h1: ({ children, id }) => (
    <h1 id={id} className="text-3xl font-semibold mt-14 mb-6 scroll-mt-20 text-neutral-900 dark:text-white">
      {children}
    </h1>
  ),
  h2: ({ children, id }) => (
    <h2 id={id} className="text-2xl font-semibold mt-12 mb-4 scroll-mt-20 text-neutral-900 dark:text-white">
      {children}
    </h2>
  ),
  h3: ({ children, id }) => (
    <h3 id={id} className="text-xl font-semibold mt-10 mb-3 scroll-mt-20 text-neutral-900 dark:text-white">
      {children}
    </h3>
  ),
  h4: ({ children, id }) => (
    <h4 id={id} className="text-lg font-medium mt-8 mb-2 scroll-mt-20 text-neutral-800 dark:text-neutral-200">
      {children}
    </h4>
  ),
  p: ({ children }) => (
    <p className="my-4 leading-relaxed text-neutral-600 dark:text-neutral-400">
      {children}
    </p>
  ),
  ul: ({ children }) => (
    <ul className="my-4 ml-6 list-disc space-y-2 text-neutral-600 dark:text-neutral-400">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="my-4 ml-6 list-decimal space-y-2 text-neutral-600 dark:text-neutral-400">
      {children}
    </ol>
  ),
  li: ({ children }) => (
    <li className="leading-relaxed">{children}</li>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-6 pl-4 border-l-2 border-neutral-300 dark:border-neutral-700 py-1 text-neutral-600 dark:text-neutral-400">
      {children}
    </blockquote>
  ),
  code: ({ className, children }) => {
    const isInline = !className;
    if (isInline) {
      return (
        <code className="px-1.5 py-0.5 bg-neutral-100 dark:bg-neutral-800 rounded text-[13px] font-mono text-neutral-800 dark:text-neutral-200">
          {children}
        </code>
      );
    }
    return (
      <code className={`${className} block overflow-x-auto`}>
        {children}
      </code>
    );
  },
  pre: ({ children }) => (
    <pre className="my-6 p-4 bg-neutral-900 dark:bg-black rounded-lg overflow-x-auto text-sm">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="my-6 overflow-x-auto">
      <table className="min-w-full divide-y divide-neutral-200 dark:divide-neutral-800">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-neutral-50 dark:bg-neutral-900">
      {children}
    </thead>
  ),
  tbody: ({ children }) => (
    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
      {children}
    </tbody>
  ),
  tr: ({ children }) => (
    <tr className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors">{children}</tr>
  ),
  th: ({ children }) => (
    <th className="px-4 py-3 text-left text-sm font-medium text-neutral-900 dark:text-neutral-100">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="px-4 py-3 text-sm text-neutral-600 dark:text-neutral-400">
      {children}
    </td>
  ),
  hr: () => (
    <hr className="my-10 border-neutral-200 dark:border-neutral-800" />
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      className="text-neutral-900 dark:text-white underline underline-offset-2 decoration-neutral-400 dark:decoration-neutral-600 hover:decoration-neutral-900 dark:hover:decoration-white transition-colors"
      target={href?.startsWith('http') ? '_blank' : undefined}
      rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
    >
      {children}
    </a>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-neutral-900 dark:text-white">
      {children}
    </strong>
  ),
  em: ({ children }) => (
    <em className="italic">{children}</em>
  ),
};

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeSlug, rehypeHighlight]}
      components={components}
    >
      {content}
    </ReactMarkdown>
  );
}
