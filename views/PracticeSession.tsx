
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { db } from '../db';
import { Sentence } from '../types';
import { fetchKoreanAudio, generateCloze } from '../services/aiService';
import { getSimilarity, getDiff } from '../utils/compare';
import { updateSRS, markAsMastered } from '../services/srsService';
import { CheckCircle, XCircle, ChevronRight, Mic, Heart, FastForward, Pause, Play as PlayIcon, RotateCcw, Loader2, MicOff } from 'lucide-react';

interface PracticeSessionProps {
  sentenceIds: number[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
  onFinish: () => void;
}

const audioCache = new Map<number, AudioBuffer>();

const PracticeSession: React.FC<PracticeSessionProps> = ({ 
    sentenceIds, 
    currentIndex, 
    onIndexChange, 
    onFinish 
}) => {
  const [currentSentence, setCurrentSentence] = useState<Sentence | null>(null);
  const [mode, setMode] = useState<'dictation' | 'cloze'>('dictation');
  const [userInput, setUserInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<{ success: boolean; similarity: number } | null>(null);
  
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [audioStatus, setAudioStatus] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [repeatCount, setRepeatCount] = useState(0);
  const [isListening, setIsListening] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const currentSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const recognitionRef = useRef<any>(null);
  
  const playbackIdRef = useRef<number>(0);
  const loadTimeoutRef = useRef<number | null>(null);

  const stopAudioImmediate = useCallback(() => {
    playbackIdRef.current++; 
    
    if (currentSourceRef.current) {
      try { 
        currentSourceRef.current.stop(); 
        currentSourceRef.current.disconnect();
      } catch(e) {}
      currentSourceRef.current = null;
    }
    
    window.speechSynthesis.cancel();
    setAudioStatus('idle');
    setRepeatCount(0);
  }, []);

  useEffect(() => {
    audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = 'ko-KR';
      recognition.continuous = true;
      recognition.interimResults = true; // Crucial for real-time display
      
      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        // Combine and filter only Korean/Spaces
        const combined = (finalTranscript || interimTranscript).replace(/[^ㄱ-ㅎㅏ-ㅣ가-힣\s]/g, '');
        if (combined) {
            setUserInput(combined);
        }
      };
      
      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);
      recognitionRef.current = recognition;
    }
    return () => {
        stopAudioImmediate();
        if (loadTimeoutRef.current) window.clearTimeout(loadTimeoutRef.current);
        audioCtxRef.current?.close();
    };
  }, [stopAudioImmediate]);

  const playSentenceAudio = useCallback(async (sentenceToPlay: Sentence) => {
    if (!audioCtxRef.current) return;
    const currentPlaybackId = ++playbackIdRef.current;
    
    setAudioStatus('playing');
    setRepeatCount(1);

    try {
      let buffer = audioCache.get(sentenceToPlay.id!);
      if (!buffer) {
        setIsAudioLoading(true);
        if (currentPlaybackId !== playbackIdRef.current) return;
        buffer = await fetchKoreanAudio(sentenceToPlay.content, audioCtxRef.current);
        audioCache.set(sentenceToPlay.id!, buffer);
        if (currentPlaybackId !== playbackIdRef.current) return;
        setIsAudioLoading(false);
      }

      for (let i = 0; i < 3; i++) {
        if (currentPlaybackId !== playbackIdRef.current) return;
        setRepeatCount(i + 1);
        const source = audioCtxRef.current.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtxRef.current.destination);
        currentSourceRef.current = source;
        source.start(0);
        await new Promise<void>(res => { 
            source.onended = () => { source.disconnect(); res(); }; 
        });
        if (currentPlaybackId !== playbackIdRef.current) return;
        if (i < 2) await new Promise(res => setTimeout(res, 1800));
      }
      if (currentPlaybackId === playbackIdRef.current) setAudioStatus('idle');
    } catch (err) {
      if (currentPlaybackId === playbackIdRef.current) {
        setIsAudioLoading(false);
        setAudioStatus('idle');
        const utt = new SpeechSynthesisUtterance(sentenceToPlay.content);
        utt.lang = 'ko-KR';
        window.speechSynthesis.speak(utt);
      }
    }
  }, []);

  const loadSentence = useCallback(async () => {
    stopAudioImmediate();
    if (loadTimeoutRef.current) window.clearTimeout(loadTimeoutRef.current);
    if (recognitionRef.current) try { recognitionRef.current.abort(); } catch(e) {}
    
    setIsListening(false);
    setUserInput('');
    setSubmitted(false);
    setResult(null);

    const s = await db.sentences.get(sentenceIds[currentIndex]);
    if (s) {
      setCurrentSentence(s);
      loadTimeoutRef.current = window.setTimeout(() => {
        playSentenceAudio(s);
      }, 50);
    }
  }, [currentIndex, sentenceIds, playSentenceAudio, stopAudioImmediate]);

  useEffect(() => { loadSentence(); }, [currentIndex, loadSentence]);

  const handleToggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      // 1. Mandatory: Stop any ongoing audio playback first
      stopAudioImmediate();
      
      // 2. Clear input for fresh dictation
      setUserInput('');
      
      // 3. Start recognition
      try {
        recognitionRef.current?.start();
      } catch (e) {
        console.error("Speech recognition failed to start", e);
      }
    }
  };

  const handleSubmit = async () => {
    if (!currentSentence || submitted) return;
    if (isListening) recognitionRef.current?.stop();
    
    const similarity = getSimilarity(currentSentence.content, userInput);
    const success = similarity >= 0.9;
    setResult({ success, similarity });
    setSubmitted(true);

    await db.sentences.update(currentSentence.id!, { 
        practiceCount: (currentSentence.practiceCount || 0) + 1,
        failCount: success ? (currentSentence.failCount || 0) : (currentSentence.failCount || 0) + 1
    });
    await updateSRS(currentSentence.id!, success);
    await db.practiceLogs.add({
        sentenceId: currentSentence.id!,
        type: mode,
        success,
        userInput,
        timestamp: Date.now()
    });
  };

  const nextItem = () => {
    if (currentIndex < sentenceIds.length - 1) onIndexChange(currentIndex + 1);
    else onFinish();
  };

  if (!currentSentence) return <div className="p-10 text-center text-gray-400">Loading Session...</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
            <span className="bg-white border border-gray-200 px-3 py-1 rounded-full text-xs font-bold text-gray-400">
                {currentIndex + 1} / {sentenceIds.length}
            </span>
            <button onClick={() => setMode(m => m === 'dictation' ? 'cloze' : 'dictation')} className="text-xs bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full font-bold">
                {mode.toUpperCase()}
            </button>
        </div>
        <div className="flex gap-2">
            {!submitted && (
                <button onClick={() => { markAsMastered(currentSentence.id!); nextItem(); }} className="text-xs font-bold text-gray-400 hover:text-indigo-500 px-3 py-1">
                    Skip
                </button>
            )}
            <button onClick={async () => {
                const newState = !currentSentence.isFavorite;
                await db.sentences.update(currentSentence.id!, { isFavorite: newState });
                setCurrentSentence({ ...currentSentence, isFavorite: newState });
            }} className={`p-2 rounded-full ${currentSentence.isFavorite ? 'text-rose-500' : 'text-gray-300'}`}>
              <Heart fill={currentSentence.isFavorite ? "currentColor" : "none"} size={22} />
            </button>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] p-10 shadow-xl border border-gray-100 flex flex-col items-center gap-8 min-h-[480px] justify-center relative">
        <div className="absolute top-8 left-0 right-0 flex justify-center gap-1.5">
             {[1,2,3].map(i => (
                 <div key={i} className={`h-1.5 rounded-full transition-all duration-500 ${repeatCount >= i ? 'w-10 bg-indigo-500' : 'w-3 bg-gray-100'}`} />
             ))}
        </div>

        <div className="flex flex-col items-center gap-4 mt-4">
            <button 
                onClick={() => {
                    if (audioStatus === 'playing') audioCtxRef.current?.suspend().then(() => setAudioStatus('paused'));
                    else if (audioStatus === 'paused') audioCtxRef.current?.resume().then(() => setAudioStatus('playing'));
                    else playSentenceAudio(currentSentence);
                }}
                disabled={isAudioLoading}
                className="w-20 h-20 bg-indigo-600 rounded-full flex items-center justify-center text-white shadow-xl shadow-indigo-100 hover:scale-105 transition-all"
            >
              {isAudioLoading ? <Loader2 className="animate-spin" size={32} /> : 
               audioStatus === 'playing' ? <Pause size={32} /> : <PlayIcon fill="currentColor" size={32} />}
            </button>
            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">
                {isAudioLoading ? 'Loading Audio...' : audioStatus === 'playing' ? `Playing Loop ${repeatCount}/3` : 'Click to Play'}
            </p>
        </div>

        {submitted ? (
          <div className="w-full space-y-6 text-center">
            <div className="korean text-2xl font-bold text-gray-900 leading-relaxed">{currentSentence.content}</div>
            <div className="korean text-2xl font-medium flex flex-wrap justify-center gap-0.5">
                {getDiff(currentSentence.content, userInput).map((part, i) => (
                    <span key={i} className={part.type === 'match' ? 'text-gray-400' : part.type === 'added' ? 'text-red-500 line-through' : 'text-indigo-500 font-bold'}>{part.value}</span>
                ))}
            </div>
            <div className={`inline-flex items-center gap-2 px-6 py-2 rounded-full font-bold ${result?.success ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                {result?.success ? <CheckCircle size={20} /> : <XCircle size={20} />}
                {result?.success ? "Correct!" : "Mistake Recorded"}
            </div>
          </div>
        ) : (
          <div className="w-full max-w-lg space-y-4">
            <textarea
              autoFocus
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              className={`w-full text-center korean text-2xl p-6 bg-gray-50 border-2 rounded-3xl outline-none min-h-[140px] transition-all ${isListening ? 'border-red-400 ring-4 ring-red-50 bg-white shadow-inner' : 'border-transparent focus:bg-white focus:border-indigo-500'}`}
              placeholder={isListening ? "Listening..." : "Type or use Voice"}
            />
            <div className="flex gap-4">
                <button onClick={handleToggleVoice} className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl font-bold transition-all ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                    {isListening ? <MicOff size={20} /> : <Mic size={20} />} 
                    {isListening ? "Stop" : "Voice"}
                </button>
                <button onClick={handleSubmit} disabled={!userInput.trim() || isAudioLoading} className="flex-[2] py-4 rounded-2xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 disabled:opacity-50">
                    Check Answer
                </button>
            </div>
            {isListening && (
                <p className="text-center text-[10px] text-red-400 font-bold uppercase animate-bounce">Recording active - Audio stopped</p>
            )}
          </div>
        )}
      </div>

      {submitted && (
        <div className="flex justify-center pt-4">
            <button onClick={nextItem} className="flex items-center gap-2 bg-gray-900 text-white px-10 py-4 rounded-2xl font-bold text-lg hover:scale-105 transition-transform">
                {currentIndex < sentenceIds.length - 1 ? 'Next' : 'Finish'} <ChevronRight size={22} />
            </button>
        </div>
      )}
    </div>
  );
};

export default PracticeSession;
