
import React from 'react';
import { View } from '../types';
import { Calendar, Clock, Heart, Library, Headphones, BookOpen, Activity } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  activeView: View;
  onViewChange: (view: View) => void;
  dueCount: number;
  hasActiveSession?: boolean;
}

const Layout: React.FC<LayoutProps> = ({ children, activeView, onViewChange, dueCount, hasActiveSession }) => {
  const navItems = [
    { id: 'today', icon: Calendar, label: 'Today' },
    { id: 'settings', icon: Clock, label: 'Review', badge: dueCount },
    { id: 'mistakes', icon: BookOpen, label: 'Mistakes' },
    { id: 'library', icon: Library, label: 'Library' },
    { id: 'favorites', icon: Heart, label: 'Favorites' },
  ];

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6 border-b border-gray-100 flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <Headphones className="text-white w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-gray-800 tracking-tight">HanListen</h1>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {/* Active Session Shortcut */}
          {hasActiveSession && (
            <button
                onClick={() => onViewChange('session')}
                className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all mb-4 border-2 ${
                    activeView === 'session' 
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-100 font-bold' 
                    : 'bg-white text-indigo-600 border-indigo-100 hover:border-indigo-300'
                }`}
            >
                <Activity size={20} className={activeView === 'session' ? "" : "animate-pulse"} />
                <span>Active Session</span>
            </button>
          )}

          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id as View)}
              className={`w-full flex items-center justify-between p-3 rounded-xl transition-all duration-200 ${
                activeView === item.id 
                  ? 'bg-indigo-50 text-indigo-600 font-medium' 
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center gap-3">
                <item.icon size={20} />
                <span>{item.label}</span>
              </div>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full font-black">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-100">
          <div className="bg-gray-50 rounded-xl p-4">
             <p className="text-[10px] text-gray-400 font-black uppercase mb-1 text-center">Learning Status</p>
             <div className="flex justify-center items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-xs text-gray-600 font-bold">Online & Syncing</span>
             </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative p-8">
        <div className="max-w-4xl mx-auto">
            {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
