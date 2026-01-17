
import React, { useState, useEffect } from 'react';
import { db } from '../db';
import { Sentence } from '../types';
import { Volume2, Heart } from 'lucide-react';
import { speakKoreanSimple } from '../services/aiService';

const Favorites: React.FC = () => {
  const [sentences, setSentences] = useState<Sentence[]>([]);

  useEffect(() => {
    db.sentences.where('isFavorite').equals(1 as any).toArray().then(setSentences);
  }, []);

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-3xl font-bold text-gray-900">Favorites</h2>
        <p className="text-gray-500">Your curated list of sentences.</p>
      </header>
      <div className="grid gap-4">
        {sentences.map(s => (
          <div key={s.id} className="bg-white p-6 rounded-2xl border border-gray-100 flex items-center gap-4">
            <button onClick={() => speakKoreanSimple(s.content)} className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center">
                <Volume2 size={18} />
            </button>
            <p className="flex-1 korean text-lg font-medium">{s.content}</p>
            <Heart className="text-rose-500" fill="currentColor" size={20} />
          </div>
        ))}
        {sentences.length === 0 && (
            <div className="py-20 text-center text-gray-400 border-2 border-dashed rounded-3xl">No favorite sentences yet.</div>
        )}
      </div>
    </div>
  );
};

export default Favorites;
