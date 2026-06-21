'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Eye, Edit3, Save, Globe, Image as ImageIcon, Tags, Layers, RotateCcw, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

interface CategoryType {
  _id: string;
  name: string;
  slug: string;
}

interface TagType {
  _id: string;
  name: string;
  slug: string;
}

interface EditorProps {
  initialData?: {
    _id?: string;
    title: string;
    content: string;
    summary: string;
    coverImage?: string;
    category?: string;
    tags?: string[];
    status?: 'draft' | 'published';
  };
  onSubmit: (data: any) => Promise<void>;
  loading: boolean;
}

export default function Editor({ initialData, onSubmit, loading }: EditorProps) {
  const [title, setTitle] = useState(initialData?.title || '');
  const [content, setContent] = useState(initialData?.content || '');
  const [summary, setSummary] = useState(initialData?.summary || '');
  const [coverImage, setCoverImage] = useState(initialData?.coverImage || '');
  const [categoryId, setCategoryId] = useState(initialData?.category || '');
  
  // Tags can be input as a comma-separated string
  const [tagsInput, setTagsInput] = useState('');
  
  const [categories, setCategories] = useState<CategoryType[]>([]);
  const [viewMode, setViewMode] = useState<'write' | 'preview' | 'split'>('split');
  
  // Autosave states
  const [hasBackup, setHasBackup] = useState(false);
  const [backupData, setBackupData] = useState<any>(null);
  const [autosaveIndicator, setAutosaveIndicator] = useState('Saved');
  const autosaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  const isEditMode = !!initialData?._id;
  const storageKey = isEditMode 
    ? `inkflow_autosave_edit_${initialData?._id}` 
    : 'inkflow_autosave_create';

  // Fetch categories and format initial tags
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch('/api/categories');
        if (res.ok) {
          const data = await res.json();
          setCategories(data.categories || []);
          if (!categoryId && data.categories?.length > 0) {
            setCategoryId(data.categories[0]._id);
          }
        }
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    };

    fetchCategories();

    // Map initial tag objects/IDs to a comma-separated string
    if (initialData?.tags) {
      // If tags are objects with names, join names; if strings/IDs, join them
      const initialTags = initialData.tags.map((t: any) => t.name || t).join(', ');
      setTagsInput(initialTags);
    }
  }, [initialData]);

  // Check for auto-saved backup on mount
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Only trigger recovery if the saved draft is newer and different
        if (parsed.content !== content || parsed.title !== title) {
          setBackupData(parsed);
          setHasBackup(true);
        }
      } catch (e) {
        console.error('Failed to parse autosave draft:', e);
      }
    }
  }, []);

  // Autosave interval handler (every 4 seconds when typing)
  useEffect(() => {
    // Clear existing timer
    if (autosaveTimerRef.current) clearInterval(autosaveTimerRef.current);

    autosaveTimerRef.current = setInterval(() => {
      if (!title.trim() && !content.trim()) return;

      const draftState = {
        title,
        content,
        summary,
        coverImage,
        categoryId,
        tagsInput,
        savedAt: new Date().toISOString(),
      };

      localStorage.setItem(storageKey, JSON.stringify(draftState));
      setAutosaveIndicator('Autosaved');
      setTimeout(() => setAutosaveIndicator('Saved'), 1000);
    }, 4000);

    return () => {
      if (autosaveTimerRef.current) clearInterval(autosaveTimerRef.current);
    };
  }, [title, content, summary, coverImage, categoryId, tagsInput]);

  // Recover backup handler
  const handleRecoverBackup = () => {
    if (!backupData) return;
    setTitle(backupData.title || '');
    setContent(backupData.content || '');
    setSummary(backupData.summary || '');
    setCoverImage(backupData.coverImage || '');
    setCategoryId(backupData.categoryId || categoryId);
    setTagsInput(backupData.tagsInput || '');
    setHasBackup(false);
    setBackupData(null);
    toast.success('Draft recovered from local backup!');
  };

  const handleDismissBackup = () => {
    localStorage.removeItem(storageKey);
    setHasBackup(false);
    setBackupData(null);
    toast.success('Backup dismissed.');
  };

  // Convert comma separated string to array
  const getProcessedTags = () => {
    return tagsInput
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag !== '');
  };

  const handleSaveDraft = async () => {
    const tags = getProcessedTags();
    await onSubmit({
      title,
      content,
      summary,
      coverImage,
      categoryId,
      tags,
      status: 'draft',
    });
    localStorage.removeItem(storageKey);
  };

  const handlePublish = async () => {
    if (!title.trim() || !content.trim() || !summary.trim() || !categoryId) {
      toast.error('Please fill in Title, Content, Summary and Category.');
      return;
    }
    const tags = getProcessedTags();
    await onSubmit({
      title,
      content,
      summary,
      coverImage,
      categoryId,
      tags,
      status: 'published',
    });
    localStorage.removeItem(storageKey);
  };

  // Custom regex markdown preview parser
  const renderMarkdown = (md: string) => {
    if (!md) return '<p class="text-gray-500 italic">Preview compiles as you type...</p>';
    
    let html = md;
    
    // Replace escape characters
    html = html.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    
    // Headings
    html = html.replace(/^# (.*$)/gim, '<h1 class="text-2xl font-black border-b border-white/5 pb-2 mb-4 mt-6 text-white">$1</h1>');
    html = html.replace(/^## (.*$)/gim, '<h2 class="text-xl font-bold mb-3 mt-5 text-gray-100">$1</h2>');
    html = html.replace(/^### (.*$)/gim, '<h3 class="text-lg font-semibold mb-2 mt-4 text-gray-200">$1</h3>');
    
    // Bold & Italic
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    
    // Blockquotes
    html = html.replace(/^\&gt;\s(.*$)/gim, '<blockquote class="border-l-4 border-neon-fuchsia pl-4 italic text-gray-400 my-4">$1</blockquote>');
    
    // Lists
    html = html.replace(/^\-\s(.*$)/gim, '<li class="ml-4 list-disc text-gray-300">$1</li>');
    
    // Images
    html = html.replace(/\!\[(.*?)\]\((.*?)\)/g, '<img src="$2" alt="$1" class="rounded-lg max-w-full my-4 shadow-[0_0_20px_rgba(0,0,0,0.5)] border border-white/10" />');
    
    // Links
    html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" class="text-neon-cyan hover:underline" target="_blank">$1</a>');
    
    // Code blocks
    html = html.replace(/\`\`\`([\s\S]*?)\`\`\`/g, '<pre class="bg-cyber-dark/80 border border-white/5 p-4 rounded-xl font-mono text-xs overflow-x-auto my-4 text-gray-300">$1</pre>');
    html = html.replace(/\`(.*?)\`/g, '<code class="bg-white/10 px-1.5 py-0.5 rounded font-mono text-xs text-neon-cyan">$1</code>');
    
    // Process newlines into paragraphs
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
      return line ? `<p class="mb-3.5 leading-relaxed text-gray-300 text-sm">${line}</p>` : '<br/>';
    }).join('');
  };

  return (
    <div className="space-y-6">
      
      {/* Recovery alert */}
      {hasBackup && (
        <div className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-xl border border-neon-amber/30 bg-neon-amber/5 text-neon-amber text-xs space-y-3 sm:space-y-0 shadow-[0_0_15px_rgba(255,170,0,0.05)] animate-pulse">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>An autosaved draft from {new Date(backupData?.savedAt).toLocaleString()} was found. Do you want to recover it?</span>
          </div>
          <div className="flex space-x-2 shrink-0">
            <button
              onClick={handleRecoverBackup}
              className="px-3 py-1.5 rounded-lg bg-neon-amber/20 border border-neon-amber/40 font-bold hover:bg-neon-amber/35 transition-all flex items-center space-x-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Recover Draft</span>
            </button>
            <button
              onClick={handleDismissBackup}
              className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/15 text-gray-300 font-bold transition-all"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Editor toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-xl font-black text-gray-100 flex items-center space-x-2">
            <Edit3 className="w-5 h-5 text-neon-fuchsia shrink-0" />
            <span>{isEditMode ? 'Modify Matrix Post' : 'Initiate New Blog Stream'}</span>
          </h2>
          <p className="text-xs text-gray-500 font-mono mt-1">
            Status: <span className="text-neon-cyan uppercase font-bold">{autosaveIndicator}</span>
          </p>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          {/* Split selector */}
          <div className="flex items-center space-x-1 bg-cyber-dark p-1 rounded-lg border border-white/5 font-mono">
            <button
              onClick={() => setViewMode('write')}
              className={`px-3 py-1.5 rounded-md ${viewMode === 'write' ? 'bg-neon-fuchsia/20 text-neon-fuchsia border border-neon-fuchsia/20' : 'text-gray-400'}`}
            >
              Write
            </button>
            <button
              onClick={() => setViewMode('split')}
              className={`hidden sm:inline px-3 py-1.5 rounded-md ${viewMode === 'split' ? 'bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/20' : 'text-gray-400'}`}
            >
              Split View
            </button>
            <button
              onClick={() => setViewMode('preview')}
              className={`px-3 py-1.5 rounded-md ${viewMode === 'preview' ? 'bg-neon-purple/20 text-neon-purple border border-neon-purple/20' : 'text-gray-400'}`}
            >
              Preview
            </button>
          </div>

          <button
            onClick={handleSaveDraft}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 font-bold hover:text-white transition-all flex items-center space-x-1.5 shrink-0 cursor-pointer"
          >
            <Save className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Save Draft</span>
          </button>

          <button
            onClick={handlePublish}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-neon-fuchsia to-neon-purple text-white shadow-[0_0_15px_rgba(255,0,127,0.2)] hover:shadow-[0_0_25px_rgba(255,0,127,0.4)] font-bold transition-all flex items-center space-x-1.5 shrink-0 cursor-pointer hover:scale-102"
          >
            <Globe className="w-4 h-4 shrink-0" />
            <span>Publish Post</span>
          </button>
        </div>
      </div>

      {/* Editor Layout container */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Editor columns */}
        <div className={`lg:col-span-2 space-y-4 ${viewMode === 'preview' ? 'hidden' : ''}`}>
          
          {/* Title */}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Document Title"
            className="w-full text-2xl font-black bg-transparent border-b border-white/10 focus:border-neon-cyan focus:ring-0 outline-none pb-2 text-white placeholder-gray-600"
          />

          {/* Code text area */}
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your article in markdown format here... (e.g. # Header, **bold**, *italics*, `code`, > quote)"
            className="w-full h-[450px] p-4 rounded-2xl bg-cyber-dark/40 border border-white/10 text-gray-200 placeholder-gray-600 font-mono text-sm focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/50 scrollbar"
          />
        </div>

        {/* Compile Preview Column (in preview/split view) */}
        {(viewMode === 'preview' || viewMode === 'split') && (
          <div className={`${viewMode === 'split' ? 'lg:col-span-1 border-l lg:border-white/5 lg:pl-6' : 'lg:col-span-3'} space-y-4 text-left`}>
            {viewMode === 'split' && (
              <div className="text-xs font-bold text-neon-cyan uppercase tracking-wider font-mono flex items-center space-x-1.5">
                <Eye className="w-4 h-4 shrink-0" />
                <span>Realtime Render</span>
              </div>
            )}

            {/* Compiled HTML Area */}
            <div 
              className={`p-6 rounded-2xl border border-white/5 bg-cyber-dark/20 h-[450px] overflow-y-auto prose max-w-none scrollbar`}
              dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
            />
          </div>
        )}

        {/* Sidebar Configuration Metadata */}
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-white/5 pt-6">
          {/* Summary Input */}
          <div className="md:col-span-3 space-y-1.5 text-left">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono">Article Summary</label>
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Provide a short description/summary of this post for listing feeds..."
              className="w-full text-xs p-3 rounded-xl bg-cyber-dark border border-white/10 text-gray-300 focus:outline-none focus:border-neon-cyan/40"
              rows={2}
            />
          </div>

          {/* Cover image Link */}
          <div className="space-y-1.5 text-left">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono flex items-center space-x-1">
              <ImageIcon className="w-3.5 h-3.5 text-neon-cyan shrink-0" />
              <span>Cover Image Link</span>
            </label>
            <input
              type="text"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="https://picsum.photos/..."
              className="w-full text-xs p-3 rounded-xl bg-cyber-dark border border-white/10 text-gray-300 focus:outline-none focus:border-neon-cyan/40"
            />
          </div>

          {/* Category Dropdown Selection */}
          <div className="space-y-1.5 text-left">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono flex items-center space-x-1">
              <Layers className="w-3.5 h-3.5 text-neon-fuchsia shrink-0" />
              <span>Category</span>
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full text-xs p-3 rounded-xl bg-cyber-dark border border-white/10 text-gray-300 focus:outline-none focus:border-neon-cyan/40 cursor-pointer"
            >
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tags Editor */}
          <div className="space-y-1.5 text-left">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono flex items-center space-x-1">
              <Tags className="w-3.5 h-3.5 text-neon-purple shrink-0" />
              <span>Keywords / Tags</span>
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="nextjs, tailwind, artificial intelligence"
              className="w-full text-xs p-3 rounded-xl bg-cyber-dark border border-white/10 text-gray-300 focus:outline-none focus:border-neon-cyan/40"
            />
          </div>
        </div>

      </div>

    </div>
  );
}
