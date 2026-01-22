import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

interface MarkdownRendererProps {
  content: string;
  className?: string;
  textColor?: string; 
  accentColor?: string;
  images?: any[];
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className, textColor, accentColor = '#8b5cf6', images = [] }) => {
  // Custom styles for Math rendering
  const mathStyles = `
    .katex-display {
      background: rgba(15, 23, 42, 0.3);
      border: 1px solid ${accentColor}40;
      border-radius: 12px;
      padding: 1.5rem;
      margin: 2rem 0;
      overflow-x: auto;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
      display: flex !important;
      justify-content: center;
      transition: all 0.3s ease;
    }
    .katex-display:hover {
      border-color: ${accentColor}80;
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
      background: rgba(15, 23, 42, 0.5);
    }
    .katex-display > .katex {
      font-size: 1.5em !important;
      white-space: nowrap;
    }
    .katex {
      font-size: 1.15em;
      font-family: 'KaTeX_Main', 'Times New Roman', serif;
    }
  `;

  // Function to split content by [IMAGE_N] tokens
  const renderParts = () => {
    // Regex to find [IMAGE_1], [IMAGE 1], [IMAGE_01], etc.
    const parts = content.split(/(\[IMAGE[_\s]*\d+\])/gi);
    
    return parts.map((part, index) => {
      const imageMatch = part.match(/\[IMAGE[_\s]*(\d+)\]/i);
      
      if (imageMatch) {
        const imgIndex = parseInt(imageMatch[1]) - 1;
        const img = images[imgIndex];
        
        if (img) {
          return (
            <div key={index} className="my-8 page-break-avoid" style={{ breakInside: 'avoid' }}>
              <div style={{ 
                borderRadius: '12px', 
                overflow: 'hidden', 
                border: `2px solid ${accentColor}`,
                boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
                maxWidth: '650px',
                margin: '0 auto',
                background: '#f8fafc'
              }}>
                <img 
                  src={img.link} 
                  alt={img.title}
                  style={{ 
                    width: '100%', 
                    maxHeight: '450px', 
                    objectFit: 'contain',
                    display: 'block',
                    background: '#f8fafc' 
                  }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = img.thumbnail;
                  }}
                />
                <div style={{ 
                  padding: '12px 16px', 
                  background: 'rgba(15, 23, 42, 0.05)', 
                  borderTop: `1px solid ${accentColor}40`,
                  textAlign: 'center'
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    color: accentColor,
                    fontSize: '11px',
                    textTransform: 'uppercase',
                    letterSpacing: '1px',
                    fontWeight: 'bold',
                    marginBottom: '4px'
                  }}>
                    <div style={{ width: '20px', height: '1px', background: accentColor }}></div>
                    FIGURE {imgIndex + 1}
                    <div style={{ width: '20px', height: '1px', background: accentColor }}></div>
                  </div>
                  <div style={{ 
                    fontSize: '12px', 
                    color: '#64748b',
                    fontStyle: 'italic',
                    lineHeight: '1.5'
                  }}>
                    {img.title}
                  </div>
                </div>
              </div>
            </div>
          );
        }
        return null;
      }

      // Render non-image parts with ReactMarkdown
      if (!part.trim()) return null;

      return (
        <ReactMarkdown
          key={index}
          remarkPlugins={[remarkMath]}
          rehypePlugins={[rehypeKatex]}
          components={{
            h1: ({node, ...props}) => <h1 className="text-2xl font-bold mb-4 mt-6 border-b pb-2" style={{ color: textColor }} {...props} />,
            h2: ({node, ...props}) => <h2 className="text-xl font-bold mb-3 mt-5" style={{ color: textColor }} {...props} />,
            h3: ({node, ...props}) => <h3 className="text-lg font-semibold mb-2 mt-4" style={{ color: textColor }} {...props} />,
            p: ({node, ...props}) => <p className="mb-4 leading-relaxed" style={{ color: textColor }} {...props} />,
            ul: ({node, ...props}) => <ul className="list-disc list-inside mb-4 space-y-2" style={{ color: textColor }} {...props} />,
            ol: ({node, ...props}) => <ol className="list-decimal list-inside mb-4 space-y-2" style={{ color: textColor }} {...props} />,
            li: ({node, ...props}) => <li className="ml-4" {...props} />,
            blockquote: ({node, ...props}) => <blockquote className="border-r-4 border-slate-500 pr-4 italic my-4 text-slate-400" {...props} />,
            code: ({node, ...props}) => {
               // @ts-ignore
               const inline = props.inline
               return inline 
                ? <code className="bg-slate-800 rounded px-1 py-0.5 text-sm font-mono text-purple-300" {...props} />
                : <code className="block bg-slate-900 rounded-lg p-4 my-4 overflow-x-auto font-mono text-sm text-purple-300" {...props} />
            },
            table: ({node, ...props}) => <div className="overflow-x-auto my-4"><table className="min-w-full divide-y divide-slate-700 border border-slate-700" {...props} /></div>,
            thead: ({node, ...props}) => <thead className="bg-slate-800" {...props} />,
            th: ({node, ...props}) => <th className="px-6 py-3 text-right text-xs font-medium text-slate-300 uppercase tracking-wider" {...props} />,
            tbody: ({node, ...props}) => <tbody className="bg-slate-900/50 divide-y divide-slate-700" {...props} />,
            td: ({node, ...props}) => <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-300" {...props} />,
          }}
        >
          {part}
        </ReactMarkdown>
      );
    });
  };

  return (
    <div className={`markdown-content ${className || ''}`} dir="auto">
      <style>{mathStyles}</style>
      {renderParts()}
    </div>
  );
};

export default MarkdownRenderer;
