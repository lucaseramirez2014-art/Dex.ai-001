import React, { useState } from 'react';

interface MarkdownRendererProps {
  content: string;
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="dex-code-block">
      <div className="dex-code-header">
        <span className="dex-code-lang">{language || 'code'}</span>
        <button type="button" className="dex-code-copy" onClick={handleCopy}>
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>
      <pre className="dex-code-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}

/**
 * Renders inline formatting: `code`, **bold**, *italic*, and [links](https://...)
 */
function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\))/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(text.slice(lastIdx, match.index));
    }
    const full = match[0];
    if (full.startsWith('`') && full.endsWith('`')) {
      tokens.push(
        <code key={`ic-${keyIdx++}`} className="dex-inline-code">
          {full.slice(1, -1)}
        </code>
      );
    } else if (full.startsWith('**') && full.endsWith('**')) {
      tokens.push(<strong key={`b-${keyIdx++}`}>{full.slice(2, -2)}</strong>);
    } else if (full.startsWith('*') && full.endsWith('*')) {
      tokens.push(<em key={`em-${keyIdx++}`}>{full.slice(1, -1)}</em>);
    } else if (match[2] && match[3]) {
      tokens.push(
        <a
          key={`a-${keyIdx++}`}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="dex-md-link"
        >
          {match[2]}
        </a>
      );
    }
    lastIdx = match.index + full.length;
  }

  if (lastIdx < text.length) {
    tokens.push(text.slice(lastIdx));
  }
  return tokens;
}

function renderTextBlocks(text: string, blockPrefix: string): React.ReactNode[] {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;
  let keyCounter = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      elements.push(<hr key={`${blockPrefix}-hr-${keyCounter++}`} className="dex-md-hr" />);
      i++;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1]?.length ?? 2;
      const content = headingMatch[2] ?? '';
      const Tag = (`h${Math.min(level + 1, 4)}` as 'h2' | 'h3' | 'h4');
      elements.push(
        <Tag key={`${blockPrefix}-h-${keyCounter++}`} className={`dex-md-h${level}`}>
          {renderInline(content)}
        </Tag>
      );
      i++;
      continue;
    }

    // Markdown Table
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\s*\|[\s:-]+\|/.test(lines[i + 1] ?? '')
    ) {
      const parseRow = (rowStr: string) =>
        rowStr
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());

      const headers = parseRow(line);
      i += 2; // Skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('|')) {
        rows.push(parseRow(lines[i] ?? ''));
        i++;
      }

      elements.push(
        <div key={`${blockPrefix}-tbl-${keyCounter++}`} className="dex-md-table-wrap">
          <table className="dex-md-table">
            <thead>
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx}>{renderInline(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, rIdx) => (
                <tr key={rIdx}>
                  {r.map((cell, cIdx) => (
                    <td key={cIdx}>{renderInline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('>')) {
        quoteLines.push((lines[i] ?? '').trim().replace(/^>\s?/, ''));
        i++;
      }
      elements.push(
        <blockquote key={`${blockPrefix}-bq-${keyCounter++}`} className="dex-md-quote">
          {renderInline(quoteLines.join(' '))}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      elements.push(
        <ul key={`${blockPrefix}-ul-${keyCounter++}`} className="dex-md-list">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      elements.push(
        <ol key={`${blockPrefix}-ol-${keyCounter++}`} className="dex-md-list ordered">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Standard paragraph
    const paraLines: string[] = [line];
    i++;
    while (
      i < lines.length &&
      (lines[i] ?? '').trim() !== '' &&
      !/^(#{1,4}\s+|[-*•]\s+|\d+\.\s+|>|\||---|\*\*\*)/.test((lines[i] ?? '').trim())
    ) {
      paraLines.push(lines[i] ?? '');
      i++;
    }
    elements.push(
      <p key={`${blockPrefix}-p-${keyCounter++}`} className="dex-md-p">
        {renderInline(paraLines.join('\n'))}
      </p>
    );
  }

  return elements;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  // Split content into fenced code blocks and prose sections
  const parts: Array<{ type: 'code'; language: string; code: string } | { type: 'text'; text: string }> = [];
  const fenceRegex = /```([a-zA-Z0-9_+-]*)\n([\s\S]*?)(?:```|$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', text: content.slice(lastIndex, match.index) });
    }
    parts.push({
      type: 'code',
      language: match[1] ?? '',
      code: (match[2] ?? '').replace(/\n$/, ''),
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    parts.push({ type: 'text', text: content.slice(lastIndex) });
  }

  return (
    <div className="dex-markdown">
      {parts.map((part, idx) =>
        part.type === 'code' ? (
          <CodeBlock key={`cb-${idx}`} language={part.language} code={part.code} />
        ) : (
          <React.Fragment key={`tx-${idx}`}>
            {renderTextBlocks(part.text, `b${idx}`)}
          </React.Fragment>
        )
      )}
    </div>
  );
}
