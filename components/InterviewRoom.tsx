
import React, { useState, useEffect, useRef } from 'react';
import { Question, InterviewSession, Difficulty, InterviewHistoryItem } from '../types';
import { generateNextQuestion, evaluateAnswer } from '../services/geminiService';
import Timer from './Timer';

interface DifficultyHistoryEntry {
  questionNumber: number;
  level: Difficulty;
  type: 'Promotion' | 'Demotion' | 'Stabilization' | 'Initial';
  message: string;
}

interface InterviewRoomProps {
  session: InterviewSession;
  onFinished: (history: InterviewHistoryItem[], isTerminated: boolean, reason?: string) => void;
}

const InterviewRoom: React.FC<InterviewRoomProps> = ({ session, onFinished }) => {
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [history, setHistory] = useState<InterviewHistoryItem[]>([]);
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [startTime, setStartTime] = useState<number>(0);
  const [questionCount, setQuestionCount] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [difficultyChangeMsg, setDifficultyChangeMsg] = useState<string | null>(null);
  
  // Real-time speech feedback
  const [interimTranscript, setInterimTranscript] = useState('');

  // Track difficulty changes for the log
  const [difficultyHistory, setDifficultyHistory] = useState<DifficultyHistoryEntry[]>([
    { questionNumber: 1, level: 'Easy', type: 'Initial', message: 'Assessment Started at Easy Tier' }
  ]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const recognitionRef = useRef<any>(null);

  const MAX_QUESTIONS = 8;
  const TERMINATION_THRESHOLD = 30;

  useEffect(() => {
    loadNextQuestion();
    startCamera();
    setupSpeechRecognition();

    return () => {
      stopCamera();
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.warn("Failed to start camera preview:", err);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
  };

  const setupSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        let finalTranscript = '';
        let currentInterim = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            currentInterim += event.results[i][0].transcript;
          }
        }

        if (finalTranscript) {
          setUserAnswer(prev => prev + (prev ? ' ' : '') + finalTranscript);
        }
        setInterimTranscript(currentInterim);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
        if (event.error === 'not-allowed') {
          alert("Microphone access was denied. Please check your browser settings.");
        }
        setIsRecording(false);
      };

      recognitionRef.current.onend = () => {
        // Automatically restart if the user didn't manually stop it
        if (isRecording) {
          try {
            recognitionRef.current.start();
          } catch (e) {
            console.error("Failed to auto-restart recognition", e);
          }
        }
      };
    }
  };

  const toggleRecording = () => {
    if (!recognitionRef.current) {
      alert("Speech-to-text is not supported in this browser.");
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
      setInterimTranscript('');
    } else {
      try {
        recognitionRef.current.start();
        setIsRecording(true);
      } catch (e) {
        console.error("Failed to start recognition:", e);
      }
    }
  };

  const loadNextQuestion = async (targetDiff?: Difficulty) => {
    setLoading(true);
    try {
      const q = await generateNextQuestion(session.resume, session.jobDescription, history, targetDiff || difficulty);
      setCurrentQuestion(q);
      setStartTime(Date.now());
      setQuestionCount(prev => prev + 1);
    } catch (error) {
      console.error("Failed to load question", error);
    } finally {
      setLoading(false);
    }
  };

  const showDifficultyNotification = (msg: string) => {
    setDifficultyChangeMsg(msg);
    setTimeout(() => setDifficultyChangeMsg(null), 4000);
  };

  const handleSubmit = async () => {
    if (!currentQuestion || evaluating) return;

    if (isRecording) {
      setIsRecording(false);
      if (recognitionRef.current) recognitionRef.current.stop();
      setInterimTranscript('');
    }

    setEvaluating(true);
    const timeTaken = Math.round((Date.now() - startTime) / 1000);
    
    // Combine final and any leftover interim text
    const fullAnswer = (userAnswer + (interimTranscript ? ' ' + interimTranscript : '')).trim();

    try {
      const evaluation = await evaluateAnswer(currentQuestion, fullAnswer, timeTaken);
      const newHistoryItem: InterviewHistoryItem = {
        question: currentQuestion,
        answer: fullAnswer,
        evaluation,
        timeTaken
      };

      const updatedHistory = [...history, newHistoryItem];
      setHistory(updatedHistory);

      let nextDifficulty = difficulty;
      const score = evaluation.score;
      let logEntry: DifficultyHistoryEntry | null = null;

      if (score >= 85) {
        if (difficulty === 'Easy') {
          nextDifficulty = 'Medium';
          logEntry = { questionNumber: questionCount, level: 'Medium', type: 'Promotion', message: 'Promoted to Medium' };
          showDifficultyNotification("Mastery detected. Promoting to Medium Tier.");
        } else if (difficulty === 'Medium') {
          nextDifficulty = 'Hard';
          logEntry = { questionNumber: questionCount, level: 'Hard', type: 'Promotion', message: 'Promoted to Hard' };
          showDifficultyNotification("Expert performance! Challenging you with Hard Tier.");
        }
      } else if (score < 50) {
        if (difficulty === 'Hard') {
          nextDifficulty = 'Medium';
          logEntry = { questionNumber: questionCount, level: 'Medium', type: 'Demotion', message: 'Recalibrated to Medium' };
          showDifficultyNotification("Complexity recalibrated to Medium Tier.");
        } else if (difficulty === 'Medium') {
          nextDifficulty = 'Easy';
          logEntry = { questionNumber: questionCount, level: 'Easy', type: 'Demotion', message: 'Recalibrated to Easy' };
          showDifficultyNotification("Returning to fundamentals (Easy Tier) for a moment.");
        }
      } else {
        logEntry = { questionNumber: questionCount, level: difficulty, type: 'Stabilization', message: `Stabilized at ${difficulty}` };
        showDifficultyNotification("Difficulty stabilized. Stay consistent!");
      }
      
      if (logEntry && questionCount < MAX_QUESTIONS) {
        setDifficultyHistory(prev => [...prev, logEntry!]);
      }

      setDifficulty(nextDifficulty);
      setUserAnswer('');
      setInterimTranscript('');

      if (updatedHistory.length >= 3) {
        const avgScore = updatedHistory.slice(-3).reduce((acc, curr) => acc + curr.evaluation.score, 0) / 3;
        if (avgScore < TERMINATION_THRESHOLD) {
          onFinished(updatedHistory, true, "Minimum performance threshold not met for this specific JD.");
          return;
        }
      }

      if (updatedHistory.length >= MAX_QUESTIONS) {
        onFinished(updatedHistory, false);
      } else {
        await loadNextQuestion(nextDifficulty);
      }
    } catch (error) {
      console.error("Evaluation failed", error);
    } finally {
      setEvaluating(false);
    }
  };

  const handleTimeUp = () => {
    if (!evaluating) handleSubmit();
  };

  const getTrajectoryStatus = () => {
    if (history.length === 0) return "Initial Assessment";
    const lastScore = history[history.length - 1].evaluation.score;
    if (lastScore >= 85) return "Ascending";
    if (lastScore < 50) return "Recalibrating";
    return "Stable";
  };

  const getWordCount = () => {
    const text = (userAnswer + (interimTranscript ? ' ' + interimTranscript : '')).trim();
    return text ? text.split(/\s+/).length : 0;
  };

  if (loading && !currentQuestion) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        <p className="mt-4 text-gray-600 font-medium italic">Interviewer is adjusting to your {difficulty} tier performance...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-8 relative">
      {/* Dynamic Difficulty Change Alert */}
      {difficultyChangeMsg && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[60] animate-in fade-in zoom-in duration-300">
          <div className="bg-indigo-900 text-white px-8 py-4 rounded-2xl shadow-2xl flex items-center space-x-4 border border-indigo-500/30 backdrop-blur-xl">
            <div className="p-2 bg-indigo-500/20 rounded-lg">
              <svg className="w-5 h-5 text-indigo-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <span className="font-black text-sm uppercase tracking-wide">{difficultyChangeMsg}</span>
          </div>
        </div>
      )}

      {/* Question and Answer Area */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100 transition-all">
          <div className="bg-indigo-600 px-8 py-6 flex justify-between items-center text-white">
            <div className="flex items-center space-x-4">
               <div className="bg-indigo-500/40 p-3 rounded-2xl">
                 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
               </div>
               <div>
                <span className="text-indigo-200 text-[10px] font-black uppercase tracking-widest">Question {questionCount} of {MAX_QUESTIONS}</span>
                <h3 className="text-xl font-black">AI Assessment Phase</h3>
               </div>
            </div>
            <div className="flex items-center space-x-3 bg-black/20 px-4 py-2 rounded-2xl backdrop-blur-md border border-white/10">
              <span className={`text-[10px] font-black px-3 py-1.5 rounded-xl uppercase tracking-widest shadow-lg ${
                difficulty === 'Easy' ? 'bg-emerald-400 text-emerald-950' : 
                difficulty === 'Medium' ? 'bg-amber-400 text-amber-950' : 
                'bg-rose-500 text-white'
              }`}>
                {difficulty}
              </span>
            </div>
          </div>

          <div className="p-10">
            {currentQuestion && (
              <>
                <Timer initialSeconds={currentQuestion.timeLimit} onTimeUp={handleTimeUp} isActive={!evaluating && !loading} />
                
                <div className="mb-10">
                  <div className="flex items-center space-x-3 mb-4">
                     <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500 text-[10px] font-black uppercase tracking-widest border border-slate-200/50">
                      {currentQuestion.category}
                    </span>
                    <div className="h-1 w-1 bg-slate-300 rounded-full"></div>
                    <span className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Adaptive Logic Active</span>
                  </div>
                  <p className="text-3xl font-black text-slate-900 leading-tight tracking-tight">
                    {currentQuestion.text}
                  </p>
                </div>

                <div className="space-y-6">
                  <div className="relative group">
                    {/* Visual Voice Indicator Badge */}
                    {isRecording && (
                      <div className="absolute top-4 left-8 z-20 flex items-center space-x-2 animate-in fade-in slide-in-from-top-2">
                        <span className="relative flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                        </span>
                        <span className="text-[10px] font-black text-rose-600 uppercase tracking-widest">Voice Analysis Active</span>
                      </div>
                    )}
                    
                    <textarea
                      className={`w-full h-64 p-8 pt-12 bg-slate-50 border-2 border-slate-100 rounded-[2rem] focus:bg-white focus:ring-8 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none resize-none text-xl text-slate-800 placeholder:text-slate-300 transition-all shadow-inner leading-relaxed ${isRecording ? 'border-rose-100 ring-4 ring-rose-500/5' : ''}`}
                      placeholder="Articulate your thought process here..."
                      value={userAnswer + (interimTranscript ? (userAnswer ? ' ' : '') + interimTranscript : '')}
                      onChange={(e) => setUserAnswer(e.target.value)}
                      disabled={evaluating || loading}
                    />

                    {/* Subtle Word Count Indicator */}
                    <div className="absolute bottom-8 left-8 flex items-center space-x-2 text-slate-400">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      <span className="text-[10px] font-black uppercase tracking-widest">
                        {getWordCount()} Words
                      </span>
                    </div>
                    
                    {/* Mic Toggle Button with Soundwave Effect */}
                    <div className="absolute bottom-8 right-8 flex items-center justify-center">
                      {isRecording && (
                        <>
                          <div className="absolute w-16 h-16 bg-rose-500/20 rounded-full animate-ping"></div>
                          <div className="absolute w-20 h-20 bg-rose-500/10 rounded-full animate-ping [animation-delay:0.5s]"></div>
                        </>
                      )}
                      <button
                        onClick={toggleRecording}
                        className={`relative z-10 p-5 rounded-2xl transition-all shadow-2xl flex items-center justify-center ${
                          isRecording 
                            ? 'bg-rose-500 text-white scale-110' 
                            : 'bg-white text-slate-400 hover:text-indigo-600 hover:bg-slate-50 border border-slate-200'
                        }`}
                        title={isRecording ? "Stop Voice Input" : "Start Voice Input"}
                      >
                        {isRecording ? (
                           <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
                           </svg>
                        ) : (
                          <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center bg-slate-50/50 p-6 rounded-[2rem] border border-slate-100">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
                         <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      </div>
                      <p className="text-xs font-bold text-slate-500 max-w-[200px] leading-tight">Focus on technical accuracy to maintain your current tier.</p>
                    </div>
                    <button
                      onClick={handleSubmit}
                      disabled={evaluating || loading || (!userAnswer.trim() && !interimTranscript.trim())}
                      className={`px-12 py-5 rounded-2xl font-black text-sm uppercase tracking-[0.2em] shadow-2xl transition-all flex items-center space-x-4 ${
                        evaluating || loading || (!userAnswer.trim() && !interimTranscript.trim())
                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:-translate-y-2 active:scale-95'
                      }`}
                    >
                      {evaluating ? (
                        <>
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                          <span>Processing...</span>
                        </>
                      ) : (
                        <>
                          <span>Submit Protocol</span>
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Sidebar Controls & Adaptation Log */}
      <div className="lg:col-span-2 flex flex-col space-y-6 h-full">
        {/* Camera Feed Container */}
        <div className="bg-slate-900 rounded-[2.5rem] shadow-2xl overflow-hidden aspect-video relative group border-[6px] border-white ring-1 ring-slate-200">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover grayscale-[30%] group-hover:grayscale-0 transition-all duration-1000"
          />
          <div className="absolute top-6 left-6 flex items-center space-x-3">
            <div className="w-2.5 h-2.5 bg-rose-500 rounded-full animate-ping shadow-[0_0_10px_rgba(244,63,94,0.8)]"></div>
            <span className="text-[9px] font-black text-white uppercase tracking-[0.2em] bg-black/40 px-3 py-1.5 rounded-full backdrop-blur-xl border border-white/10">Live Session</span>
          </div>
        </div>

        {/* Evolution Log Section */}
        <div className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-2xl space-y-6 flex flex-col flex-grow lg:max-h-[500px]">
          <div>
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-6 flex items-center justify-between">
              <span>Evolution Log</span>
              <span className="bg-indigo-50 text-indigo-600 px-2.5 py-1 rounded-full text-[8px] font-bold border border-indigo-100">Live Calibration</span>
            </h4>
            
            <div className="space-y-4 overflow-y-auto pr-3 max-h-[300px] custom-scrollbar">
              {[...difficultyHistory].reverse().map((entry, i) => (
                <div key={i} className="relative pl-7 pb-4 border-l-2 border-slate-100 last:pb-0 group/entry">
                  <div className={`absolute -left-[9px] top-1.5 w-4 h-4 rounded-full border-2 border-white shadow-md transition-transform group-hover/entry:scale-125 ${
                    entry.type === 'Promotion' ? 'bg-emerald-500' : 
                    entry.type === 'Demotion' ? 'bg-rose-500' : 
                    entry.type === 'Stabilization' ? 'bg-amber-400' : 'bg-slate-400'
                  }`}></div>
                  
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Question {entry.questionNumber}</span>
                    <span className={`text-[8px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-tighter ${
                      entry.level === 'Easy' ? 'bg-emerald-100 text-emerald-700' :
                      entry.level === 'Medium' ? 'bg-amber-100 text-amber-700' :
                      'bg-rose-100 text-rose-700'
                    }`}>
                      {entry.level} Tier
                    </span>
                  </div>
                  
                  <div className="bg-slate-50/80 p-3 rounded-2xl border border-slate-100/50 group-hover/entry:bg-white group-hover/entry:border-slate-200 transition-all">
                    <p className="text-xs font-black text-slate-900 leading-tight mb-1">{entry.type}</p>
                    <p className="text-[10px] text-slate-500 font-medium italic leading-snug">{entry.message}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="mt-auto pt-6 border-t border-slate-50">
            <div className="p-5 bg-indigo-50/30 rounded-3xl border border-indigo-100/50">
              <div className="flex justify-between items-center mb-3">
                <span className="text-[10px] font-black text-indigo-900/60 uppercase tracking-[0.2em]">Tier Trajectory</span>
                <span className={`text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-widest shadow-sm ${
                  getTrajectoryStatus() === 'Ascending' ? 'text-white bg-emerald-500' :
                  getTrajectoryStatus() === 'Recalibrating' ? 'text-white bg-rose-500' :
                  'text-white bg-indigo-500'
                }`}>
                  {getTrajectoryStatus()}
                </span>
              </div>
              <div className="h-4 w-full bg-white/80 rounded-full overflow-hidden p-1 border border-indigo-100">
                <div 
                  className={`h-full transition-all duration-1000 ease-out rounded-full ${
                    difficulty === 'Easy' ? 'bg-emerald-400 w-1/3 shadow-[0_0_12px_rgba(52,211,153,0.6)]' : 
                    difficulty === 'Medium' ? 'bg-amber-400 w-2/3 shadow-[0_0_12px_rgba(251,191,36,0.6)]' : 
                    'bg-rose-500 w-full shadow-[0_0_12px_rgba(244,63,94,0.6)]'
                  }`}
                ></div>
              </div>
              <p className="text-[10px] text-indigo-900/40 mt-3 font-bold text-center italic">Currently optimized for {difficulty} level logic.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InterviewRoom;
