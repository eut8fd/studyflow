import { useMemo } from 'react';
import { linkTarget, parseMarkdown } from '../../utils/markdown.js';
import { safeUrl } from '../../utils/content.js';

function Inline({ nodes }) {
  return nodes.map((n, i) => {
    switch (n.t) {
      case 'text':
        return n.v;
      case 'br':
        return <br key={i} />;
      case 'code':
        return <code key={i}>{n.v}</code>;
      case 'strong':
        return (
          <strong key={i}>
            <Inline nodes={n.c} />
          </strong>
        );
      case 'em':
        return (
          <em key={i}>
            <Inline nodes={n.c} />
          </em>
        );
      case 'link': {
        const t = linkTarget(n.href);
        if (!t) return <Inline key={i} nodes={n.c} />;
        return t.internal ? (
          <a key={i} href={t.href}>
            <Inline nodes={n.c} />
          </a>
        ) : (
          <a key={i} href={t.href} target="_blank" rel="noreferrer noopener">
            <Inline nodes={n.c} />
          </a>
        );
      }
      case 'img': {
        const src = safeUrl(n.src);
        return src ? <img key={i} src={src} alt={n.alt} loading="lazy" referrerPolicy="no-referrer" /> : null;
      }
      default:
        return null;
    }
  });
}

function Blocks({ blocks, tight = false }) {
  return blocks.map((b, i) => {
    switch (b.type) {
      case 'heading': {
        // Заголовки текста урока начинаются с h2: h1 — название страницы
        const Tag = `h${Math.min(6, b.level + 1)}`;
        return (
          <Tag key={i}>
            <Inline nodes={b.inline} />
          </Tag>
        );
      }
      case 'paragraph':
        return tight ? (
          <Inline key={i} nodes={b.inline} />
        ) : (
          <p key={i}>
            <Inline nodes={b.inline} />
          </p>
        );
      case 'code':
        return (
          <pre key={i} data-lang={b.lang || undefined}>
            <code>{b.text}</code>
          </pre>
        );
      case 'quote':
        return (
          <blockquote key={i}>
            <Blocks blocks={b.blocks} />
          </blockquote>
        );
      case 'hr':
        return <hr key={i} />;
      case 'list': {
        const Tag = b.ordered ? 'ol' : 'ul';
        return (
          <Tag key={i} start={b.ordered && b.start !== 1 ? b.start : undefined}>
            {b.items.map((item, j) => (
              <li key={j}>
                <Blocks blocks={item.blocks} tight={item.blocks.filter((x) => x.type === 'paragraph').length <= 1} />
              </li>
            ))}
          </Tag>
        );
      }
      default:
        return null;
    }
  });
}

export function Markdown({ text, className = '' }) {
  const blocks = useMemo(() => parseMarkdown(text), [text]);
  return (
    <div className={`md ${className}`}>
      <Blocks blocks={blocks} />
    </div>
  );
}
