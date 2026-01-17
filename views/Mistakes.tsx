
import React, { useState, useEffect } from 'react';
import { db } from '../db';
import { Sentence } from '../types';
import { Volume2, Trash2, RotateCcw } from 'lucide-react';
import { speakKoreanSimple } from '../services/aiService';

const Mistakes: React.FC = () => {
  const [sentences, setSentences] = useState<Sentence[]>([]);

  useEffect(() => {
    const fetch = async () => {
      const data = await db.sentences.where('failCount').above(0).toArray();
      setSentences(data.sort((a, b) => (b.failCount || 0) - (a.failCount || 0)));
    };
    fetch();
  }, []);

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-3xl font-bold text-gray-900">Mistake Book</h2>
        <p className="text-gray-500">Sentences you've struggled with.</p>
      </header>
      <div className="grid gap-4">
        {sentences.map(s => (
          <div key={s.id} className="bg-white p-6 rounded-2xl border border-rose-100 flex items-center gap-4 group">
            <button onClick={() => speakKoreanSimple(s.content)} className="w-10 h-10 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center">
                <Volume2 size={18} />
            </button>
            <div className="flex-1">
              <p className="korean text-lg font-medium text-gray-800">{s.content}</p>
              <span className="text-[10px] font-bold text-rose-500 uppercase">Fail Count: {s.failCount}</span>
            </div>
          </div>
        ))}
        {sentences.length === 0 && (
            <div className="py-20 text-center text-gray-400 border-2 border-dashed rounded-3xl">No mistakes recorded yet. Keep practicing!</div>
        )}
      </div>
    </div>
  );
};

export default Mistakes;
