
import React, { useState } from 'react';
import { Routes, Route, Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import Setup from './components/Setup';
import InterviewRoom from './components/InterviewRoom';
import Feedback from './components/Feedback';
import GeneralFeedback from './components/GeneralFeedback';
import { InterviewSession, InterviewHistoryItem } from './types';

const App: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [terminationData, setTerminationData] = useState<{ isTerminated: boolean; reason?: string }>({ isTerminated: false });

  const handleStartInterview = (resume: string, jd: string) => {
    setSession({
      resume,
      jobDescription: jd,
      history: [],
      currentDifficulty: 'Easy',
      isTerminated: false
    });
    navigate('/interview');
  };

  const handleInterviewFinished = (history: InterviewHistoryItem[], isTerminated: boolean, reason?: string) => {
    if (session) {
      setSession({ ...session, history });
      setTerminationData({ isTerminated, reason });
      navigate('/results');
    }
  };

  const reset = () => {
    setSession(null);
    setTerminationData({ isTerminated: false });
    navigate('/');
  };

  const isInterviewing = location.pathname === '/interview';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <Link to="/" className="flex items-center space-x-2 cursor-pointer">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black text-xl">AI</div>
            <h1 className="text-xl font-bold tracking-tight text-gray-900">AI Mock Interview</h1>
          </Link>
          
          <nav className="hidden md:flex items-center space-x-8">
            <NavLink 
              to="/" 
              className={({ isActive }) => `text-sm font-bold transition-colors ${isActive ? 'text-indigo-600' : 'text-gray-500 hover:text-indigo-500'}`}
            >
              Home
            </NavLink>
            <NavLink 
              to="/setup" 
              className={({ isActive }) => `text-sm font-bold transition-colors ${isActive || isInterviewing ? 'text-indigo-600' : 'text-gray-500 hover:text-indigo-500'}`}
            >
              Mock Interview
            </NavLink>
            <NavLink 
              to="/general-feedback" 
              className={({ isActive }) => `text-sm font-bold transition-colors ${isActive ? 'text-indigo-600' : 'text-gray-500 hover:text-indigo-500'}`}
            >
              Feedback
            </NavLink>
          </nav>

          <div className="flex items-center space-x-4">
            {isInterviewing ? (
              <div className="flex items-center space-x-2 text-emerald-600">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                <span className="text-xs font-bold uppercase">Recording Live</span>
              </div>
            ) : (
              <Link 
                to="/setup"
                className="hidden sm:block px-5 py-2.5 bg-indigo-600 text-white text-sm font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-md active:scale-95"
              >
                Start Practice
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12 flex-grow w-full">
        <Routes>
          <Route path="/" element={
            <div className="text-center space-y-8 max-w-3xl mx-auto py-12">
              <h2 className="text-5xl md:text-6xl font-black text-gray-900 leading-tight">
                Master Your Next <span className="text-indigo-600">Tech Interview</span>
              </h2>
              <p className="text-xl text-gray-600 leading-relaxed">
                Our AI Mock Interview platform uses adaptive AI to simulate real-world technical interviews. 
                Upload your resume, set the job description, and face challenging, dynamic questions designed to test your limits.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
                <Link 
                  to="/setup"
                  className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl shadow-2xl transition-all transform hover:-translate-y-1 text-lg"
                >
                  Get Started for Free
                </Link>
                <div className="flex items-center justify-center space-x-4 px-6 py-4 bg-white border border-gray-200 rounded-2xl">
                  <div className="flex -space-x-2">
                    <img className="w-8 h-8 rounded-full border-2 border-white" src="https://picsum.photos/32/32?random=1" alt="user" />
                    <img className="w-8 h-8 rounded-full border-2 border-white" src="https://picsum.photos/32/32?random=2" alt="user" />
                    <img className="w-8 h-8 rounded-full border-2 border-white" src="https://picsum.photos/32/32?random=3" alt="user" />
                  </div>
                  <span className="text-sm font-medium text-gray-600">Joined by 2k+ Candidates</span>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-12 text-left">
                {[
                  { title: 'Adaptive Difficulty', desc: 'Questions evolve based on your answers.' },
                  { title: 'Resume Analysis', desc: 'Contextual queries tailored to your experience.' },
                  { title: 'Readiness Scoring', desc: 'Detailed feedback and hiring indicators.' }
                ].map((feature, i) => (
                  <div key={i} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600 mb-4">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/></svg>
                    </div>
                    <h4 className="font-bold text-gray-900 mb-1">{feature.title}</h4>
                    <p className="text-sm text-gray-600">{feature.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          } />

          <Route path="/setup" element={<Setup onStart={handleStartInterview} />} />
          
          <Route path="/interview" element={
            session ? (
              <InterviewRoom session={session} onFinished={handleInterviewFinished} />
            ) : (
              <Setup onStart={handleStartInterview} />
            )
          } />

          <Route path="/results" element={
            session ? (
              <Feedback 
                history={session.history} 
                resume={session.resume} 
                jd={session.jobDescription} 
                isTerminated={terminationData.isTerminated}
                terminationReason={terminationData.reason}
                onRestart={reset}
              />
            ) : (
              <div className="text-center py-20">
                <h3 className="text-2xl font-bold text-gray-900 mb-4">No Session Data Found</h3>
                <Link to="/setup" className="text-indigo-600 font-bold hover:underline">Start a new interview</Link>
              </div>
            )
          } />

          <Route path="/general-feedback" element={<GeneralFeedback onBack={reset} />} />
        </Routes>
      </main>

      <footer className="mt-auto py-8 border-t border-gray-200 text-center text-gray-500 text-sm bg-white">
        <p>@2026 AI Mock interview-powered by BR Solutions</p>
      </footer>
    </div>
  );
};

export default App;
