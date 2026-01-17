
import React, { useState, useEffect, useCallback } from 'react';
import Layout from './components/Layout';
import TodayInput from './views/TodayInput';
import PracticeSession from './views/PracticeSession';
import Library from './views/Library';
import Mistakes from './views/Mistakes';
import Favorites from './views/Favorites';
import { View, Sentence } from './types';
import { getDueCount, getDueItems } from './services/srsService';
import { db } from './db';
import { Bell, Clock } from 'lucide-react';

const App: React.FC = () => {
  const [activeView, setActiveView] = useState<View>('today');
  const [sessionIds, setSessionIds] = useState<number[]>([]);
  const [sessionIndex, setSessionIndex] = useState(0); // Persistent session progress
  const [dueCount, setDueCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);

  const refreshCounts = useCallback(async () => {
    const due = await getDueCount();
    setDueCount(due);
    const allSRS = await db.srsStates.where('state').notEqual('mastered').count();
    setPendingCount(Math.max(0, allSRS - due));
  }, []);

  useEffect(() => {
    refreshCounts();
    if ("Notification" in window) Notification.requestPermission();
  }, [refreshCounts]);

  const startTodaySession = async (ids: number[]) => {
    const sorted = await sortSessionIds(ids);
    setSessionIds(sorted);
    setSessionIndex(0); // Reset progress for new session
    setActiveView('session');
  };

  const startReviewSession = async () => {
    const due = await getDueItems();
    if (due.length > 0) {
      const sorted = await sortSessionIds(due.map(d => d.sentenceId));
      setSessionIds(sorted);
      setSessionIndex(0); // Reset progress
      setActiveView('session');
    }
  };

  const sortSessionIds = async (ids: number[]) => {
    const sentences = await db.sentences.where('id').anyOf(ids).toArray();
    return sentences.sort((a, b) => {
        if ((a.practiceCount || 0) === 0 && (b.practiceCount || 0) > 0) return -1;
        const aRate = (a.failCount || 0) / (a.practiceCount || 1);
        const bRate = (b.failCount || 0) / (b.practiceCount || 1);
        return bRate - aRate || b.content.length - a.content.length;
    }).map(s => s.id!);
  };

  const handleSessionFinish = () => {
    setSessionIds([]);
    setSessionIndex(0);
    refreshCounts();
    setActiveView('today');
  };

  const renderView = () => {
    switch (activeView) {
      case 'today': return <TodayInput onStartSession={startTodaySession} />;
      case 'session': 
        return (
          <PracticeSession 
            sentenceIds={sessionIds} 
            currentIndex={sessionIndex}
            onIndexChange={setSessionIndex}
            onFinish={handleSessionFinish} 
          />
        );
      case 'library': return <Library />;
      case 'mistakes': return <Mistakes />;
      case 'favorites': return <Favorites />;
      case 'settings':
        return (
          <div className="space-y-10 animate-in fade-in duration-500">
             <header className="flex justify-between items-center">
                <div>
                    <h2 className="text-3xl font-bold text-gray-900">Review Center</h2>
                    <p className="text-gray-500 mt-2">Personalized practice based on the Ebbinghaus curve.</p>
                </div>
                <div className="flex items-center gap-6">
                    <div className="text-right">
                        <span className="text-[10px] font-black text-indigo-500 uppercase block tracking-widest">Due Now</span>
                        <span className="text-2xl font-black text-gray-900">{dueCount} Items</span>
                    </div>
                    {pendingCount > 0 && (
                        <div className="text-right border-l pl-6 border-gray-200">
                            <span className="text-[10px] font-black text-gray-400 uppercase block tracking-widest">In Queue</span>
                            <span className="text-2xl font-black text-gray-400">{pendingCount} Items</span>
                        </div>
                    )}
                    <div className="w-12 h-12 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600"><Bell size={24} /></div>
                </div>
             </header>
             <div className="bg-white rounded-[2.5rem] p-12 shadow-xl border border-gray-100 flex flex-col items-center text-center gap-6">
                <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 mb-2">
                    <Clock size={48} className={dueCount > 0 ? "animate-bounce" : ""} />
                </div>
                <h3 className="text-2xl font-bold text-gray-800">{dueCount > 0 ? 'Ready to Review' : 'Memories are Fresh'}</h3>
                <p className="text-gray-500 max-sm:text-sm max-w-sm">
                    {dueCount > 0 
                      ? `You have ${dueCount} sentences waiting to be strengthened.` 
                      : `Mistakes join the queue automatically and reappear in 10 minutes.`}
                </p>
                <button onClick={startReviewSession} disabled={dueCount === 0} className="mt-4 bg-indigo-600 text-white px-12 py-5 rounded-2xl hover:bg-indigo-700 disabled:opacity-30 transition-all font-bold text-xl shadow-lg shadow-indigo-100">
                    Start Focused Review
                </button>
             </div>
          </div>
        );
      default: return <TodayInput onStartSession={startTodaySession} />;
    }
  };

  return (
    <Layout 
        activeView={activeView} 
        onViewChange={setActiveView} 
        dueCount={dueCount} 
        hasActiveSession={sessionIds.length > 0}
    >
      {renderView()}
    </Layout>
  );
};

export default App;
