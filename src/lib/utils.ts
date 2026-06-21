/**
 * Shared utility helpers for InkFlow AI
 */

/**
 * Custom client-side markdown to HTML compiler
 * Parses headers, bold, italics, blockquotes, lists, links, images, and code blocks
 */
export function renderMarkdown(md: string): string {
  if (!md) return '';
  
  let html = md;
  
  // Replace HTML special characters to avoid XSS injections
  html = html.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  
  // Headings
  html = html.replace(/^# (.*$)/gim, '<h1 class="text-3xl font-black border-b border-white/5 pb-3 mb-6 mt-8 text-white tracking-tight">$1</h1>');
  html = html.replace(/^## (.*$)/gim, '<h2 class="text-2xl font-bold mb-4 mt-6 text-gray-100">$1</h2>');
  html = html.replace(/^### (.*$)/gim, '<h3 class="text-xl font-semibold mb-3 mt-5 text-gray-200">$1</h3>');
  
  // Bold & Italic
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  
  // Blockquotes
  html = html.replace(/^\&gt;\s(.*$)/gim, '<blockquote class="border-l-4 border-neon-fuchsia pl-4 italic text-gray-400 my-5 bg-white/2 py-1.5 pr-4 rounded-r-lg">$1</blockquote>');
  
  // Lists
  html = html.replace(/^\-\s(.*$)/gim, '<li class="ml-5 list-disc text-gray-300 mb-1.5">$1</li>');
  
  // Images
  html = html.replace(/\!\[(.*?)\]\((.*?)\)/g, '<img src="$2" alt="$1" class="rounded-2xl max-w-full my-6 shadow-[0_0_40px_rgba(0,0,0,0.6)] border border-white/10" />');
  
  // Links
  html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" class="text-neon-cyan hover:underline" target="_blank">$1</a>');
  
  // Code blocks
  html = html.replace(/\`\`\`([\s\S]*?)\`\`\`/g, '<pre class="bg-cyber-dark border border-white/5 p-4 rounded-xl font-mono text-xs overflow-x-auto my-5 text-gray-300 scrollbar">$1</pre>');
  html = html.replace(/\`(.*?)\`/g, '<code class="bg-white/10 px-1.5 py-0.5 rounded font-mono text-xs text-neon-cyan">$1</code>');
  
  // Process normal text lines into paragraphs
  return html.split('\n').map(line => {
    const trimmed = line.trim();
    if (
      trimmed.startsWith('<h') || 
      trimmed.startsWith('<blockquote') || 
      trimmed.startsWith('<pre') || 
      trimmed.startsWith('<li') || 
      trimmed.startsWith('<img')
    ) {
      return line;
    }
    return line ? `<p class="mb-4 leading-relaxed text-gray-300 text-[15px]">${line}</p>` : '<br/>';
  }).join('');
}

/**
 * Format timestamp to readable string
 */
export function formatDate(dateString: string): string {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}
