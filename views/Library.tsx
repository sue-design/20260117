
import React, { useState, useEffect } from 'react';
import { db } from '../db';
import { Sentence } from '../types';
import { Search, Heart, Trash2, Volume2, Filter } from 'lucide-react';
import { speakKoreanSimple } from '../services/aiService';

const Library: React.FC = () => {
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterUnpracticed, setFilterUnpracticed] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      let query = db.sentences.orderBy('createdAt').reverse();
      let data = await query.toArray();
      
      if (searchTerm) {
          data = data.filter(s => s.content.includes(searchTerm));
      }
      
      if (filterUnpracticed) {
          data = data.filter(s => !s.practiceCount || s.practiceCount === 0);
      }
      
      setSentences(data);
    };
    fetch();
  }, [searchTerm, filterUnpracticed]);

  const handleDelete = async (id: number) => {
      if (confirm("Delete this sentence?")) {
          await db.sentences.delete(id);
          await db.srsStates.where('sentenceId').equals(id).delete();
          setSentences(prev => prev.filter(s => s.id !== id));
      }
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Sentence Library</h2>
          <p className="text-gray-500">Managing {sentences.length} items.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setFilterUnpracticed(!filterUnpracticed)}
            className={`flex items-center gap-2 px-4 py-3 rounded-xl border font-bold text-sm transition-all ${filterUnpracticed ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-500 border-gray-200'}`}
          >
            <Filter size={18} />
            Unpracticed Only
          </button>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl outline-none w-64 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </header>

      <div className="grid gap-4">
        {sentences.map(s => (
          <div key={s.id} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-6 group hover:border-indigo-200 transition-all">
            <button onClick={() => speakKoreanSimple(s.content)} className="w-12 h-12 flex-shrink-0 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-colors">
                <Volume2 size={20} />
            </button>
            <div className="flex-1">
                <p className="korean text-xl text-gray-800 font-medium mb-1">{s.content}</p>
                <div className="flex gap-4 items-center">
                    <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded uppercase font-bold tracking-wider">
                        Practiced: {s.practiceCount || 0}
                    </span>
                    {s.failCount! > 0 && (
                        <span className="text-[10px] bg-red-50 text-red-500 px-2 py-0.5 rounded uppercase font-bold tracking-wider">
                            Mistakes: {s.failCount}
                        </span>
                    )}
                </div>
            </div>
            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button className={`p-2 rounded-lg ${s.isFavorite ? 'text-rose-500 bg-rose-50' : 'text-gray-300'}`}>
                    <Heart size={20} fill={s.isFavorite ? "currentColor" : "none"} />
                </button>
                <button onClick={() => handleDelete(s.id!)} className="p-2 text-gray-300 hover:text-red-500">
                    <Trash2 size={20} />
                </button>
            </div>
          </div>
        ))}
        {sentences.length === 0 && (
            <div className="text-center py-20 text-gray-400 border-2 border-dashed border-gray-100 rounded-3xl">No sentences match your criteria.</div>
        )}
      </div>
    </div>
  );
};

export default Library;
