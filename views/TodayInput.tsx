
import React, { useState, useRef, useEffect } from 'react';
import { db } from '../db';
import { splitSentencesStream } from '../services/aiService';
import { Loader2, Play, Sparkles, Zap } from 'lucide-react';

interface TodayInputProps {
  onStartSession: (ids: number[]) => void;
}

const TodayInput: React.FC<TodayInputProps> = ({ onStartSession }) => {
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [sentences, setSentences] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [sentences]);

  const handleQuickSplit = () => {
    if (!inputText.trim()) return;
    const split = inputText
        .split('\n')
        .map(s => s.trim())
        .filter(s => s.length > 0);
    setSentences(split);
  };

  const handleAISplit = async () => {
    if (!inputText.trim()) return;
    setIsProcessing(true);
    setSentences([]);
    try {
      const paragraphs = inputText.split(/\n\n+/).filter(p => p.trim());
      for (const para of paragraphs) {
        const iterator = splitSentencesStream(para);
        for await (const sentence of iterator) {
          setSentences(prev => [...prev, sentence]);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveAndStart = async () => {
    if (sentences.length === 0) return;
    const ids: number[] = [];
    
    // Use an intelligent sort for the initial session too
    // But since they are all new, just keep order but mark properly
    for (const text of sentences) {
        const id = await db.sentences.add({
            content: text,
            createdAt: Date.now(),
            isFavorite: false,
            practiceCount: 0,
            failCount: 0
        });
        ids.push(id as number);
    }
    
    const todayStr = new Date().toISOString().split('T')[0];
    await db.dailyLists.add({
      date: todayStr,
      sentenceIds: ids
    });

    onStartSession(ids);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="flex justify-between items-end">
        <div>
          <h2 className="text-4xl font-black text-gray-900 tracking-tight">Today's Input</h2>
          <p className="text-gray-500 mt-2">Paste your Korean sentences for today's focus.</p>
        </div>
        {sentences.length > 0 && !isProcessing && (
             <button
                onClick={handleSaveAndStart}
                className="flex items-center gap-3 bg-emerald-600 text-white px-8 py-4 rounded-2xl hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100 font-bold"
             >
               <Play fill="currentColor" size={20} />
               Start Learning
             </button>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 space-y-4">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="粘贴已经整理好的句子（每行一句）..."
            className="w-full h-[400px] p-5 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none text-lg korean leading-relaxed"
          />
          <div className="flex gap-3">
            <button onClick={handleQuickSplit} className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-100"><Zap size={18} fill="currentColor" />Quick Split</button>
            <button onClick={handleAISplit} disabled={isProcessing} className="px-6 flex items-center justify-center gap-2 bg-gray-100 text-gray-600 rounded-2xl font-bold">{isProcessing ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}AI Clean</button>
          </div>
        </div>
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 flex flex-col h-[500px] overflow-hidden">
            <div className="p-5 border-b border-gray-50 bg-gray-50/50 flex justify-between items-center font-bold text-gray-700">{sentences.length} Sentences Prepared</div>
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-3">
                {sentences.map((s, i) => (
                    <div key={i} className="p-4 bg-white border border-gray-100 rounded-2xl hover:border-indigo-100 transition-all group flex gap-3">
                        <span className="text-xs text-gray-300 font-bold mt-1">{i + 1}</span>
                        <p className="korean text-gray-800 leading-relaxed">{s}</p>
                    </div>
                ))}
            </div>
        </div>
      </div>
    </div>
  );
};

export default TodayInput;
