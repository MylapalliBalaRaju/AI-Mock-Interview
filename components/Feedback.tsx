
import React, { useEffect, useState } from 'react';
import { InterviewHistoryItem, FinalReport } from '../types';
import { generateFinalReport } from '../services/geminiService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface FeedbackProps {
  history: InterviewHistoryItem[];
  resume: string;
  jd: string;
  isTerminated: boolean;
  terminationReason?: string;
  onRestart: () => void;
}

const Feedback: React.FC<FeedbackProps> = ({ history, resume, jd, isTerminated, terminationReason, onRestart }) => {
  const [report, setReport] = useState<FinalReport | null>(null);
  const [loading, setLoading] = useState(true);
  
  // User platform feedback state
  const [userRating, setUserRating] = useState(0);
  const [userComment, setUserComment] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const res = await generateFinalReport(resume, jd, history);
        setReport(res);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, []);

  const handleSubmitUserFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingFeedback(true);
    // Simulate API call
    setTimeout(() => {
      setIsSubmittingFeedback(false);
      setFeedbackSubmitted(true);
    }, 1500);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        <p className="mt-4 text-gray-600 font-medium italic">Analyzing your responses and building your readiness report...</p>
      </div>
    );
  }

  if (!report) return null;

  const chartData = [
    { name: 'Technical', score: report.skillBreakdown.technical },
    { name: 'Comm.', score: report.skillBreakdown.communication },
    { name: 'Logic', score: report.skillBreakdown.problemSolving },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      {isTerminated && (
        <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-r-2xl shadow-sm">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-6 w-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-lg font-bold text-red-800 italic">Interview Terminated Early</h3>
              <p className="text-sm text-red-700">{terminationReason}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 bg-white p-8 rounded-3xl shadow-xl border border-gray-100 flex flex-col items-center justify-center text-center">
          <h3 className="text-xl font-bold text-gray-900 mb-6">Readiness Score</h3>
          <div className="relative h-48 w-48 flex items-center justify-center">
             <svg className="w-full h-full" viewBox="0 0 100 100">
               <circle className="text-gray-100" strokeWidth="10" stroke="currentColor" fill="transparent" r="40" cx="50" cy="50" />
               <circle 
                className={report.overallScore > 75 ? 'text-emerald-500' : report.overallScore > 50 ? 'text-yellow-500' : 'text-red-500'} 
                strokeWidth="10" 
                strokeDasharray={251.2}
                strokeDashoffset={251.2 - (251.2 * report.overallScore) / 100}
                strokeLinecap="round" 
                stroke="currentColor" 
                fill="transparent" 
                r="40" cx="50" cy="50" 
               />
             </svg>
             <div className="absolute inset-0 flex flex-col items-center justify-center">
               <span className="text-5xl font-black text-gray-900">{report.overallScore}</span>
               <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Out of 100</span>
             </div>
          </div>
          <div className={`mt-8 px-6 py-2 rounded-full font-bold text-sm uppercase tracking-wide ${
            report.readinessIndicator === 'Strong' ? 'bg-emerald-100 text-emerald-700' :
            report.readinessIndicator === 'Average' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
          }`}>
            {report.readinessIndicator} Candidate
          </div>
        </div>

        <div className="lg:col-span-2 bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
          <h3 className="text-xl font-bold text-gray-900 mb-6">Skill Breakdown</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} className="text-sm font-medium text-gray-600" />
                <Tooltip 
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                />
                <Bar dataKey="score" radius={[0, 8, 8, 0]} barSize={32}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#6366f1', '#10b981', '#f59e0b'][index]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-emerald-50 p-8 rounded-3xl border border-emerald-100">
          <h4 className="text-lg font-bold text-emerald-900 mb-4 flex items-center">
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
            Key Strengths
          </h4>
          <ul className="space-y-3">
            {report.strengths.map((s, i) => (
              <li key={i} className="text-sm text-emerald-800 font-medium bg-white/50 p-3 rounded-xl border border-emerald-200/50">{s}</li>
            ))}
          </ul>
        </div>

        <div className="bg-orange-50 p-8 rounded-3xl border border-orange-100">
          <h4 className="text-lg font-bold text-orange-900 mb-4 flex items-center">
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd"/></svg>
            Areas for Improvement
          </h4>
          <ul className="space-y-3">
            {report.weaknesses.map((w, i) => (
              <li key={i} className="text-sm text-orange-800 font-medium bg-white/50 p-3 rounded-xl border border-orange-200/50">{w}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
        <h3 className="text-xl font-bold text-gray-900 mb-6">Actionable Roadmap</h3>
        <div className="space-y-4">
          {report.actionableFeedback.map((f, i) => (
            <div key={i} className="flex items-start space-x-4 p-4 rounded-2xl hover:bg-slate-50 transition-colors">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">{i + 1}</div>
              <p className="text-sm text-gray-700 leading-relaxed pt-1">{f}</p>
            </div>
          ))}
        </div>
      </div>

      {/* NEW: Platform Feedback Section */}
      <div className="bg-indigo-900 rounded-3xl shadow-2xl overflow-hidden relative">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <svg className="w-32 h-32 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 12h-2v-2h2v2zm0-4h-2V6h2v4z"/>
          </svg>
        </div>
        
        <div className="p-10 relative z-10">
          <div className="max-w-2xl">
            <h3 className="text-2xl font-bold text-white mb-2">How was your experience?</h3>
            <p className="text-indigo-200 mb-8">Your feedback helps us refine our AI models to provide even better mock interviews.</p>
            
            {feedbackSubmitted ? (
              <div className="bg-white/10 backdrop-blur-md p-8 rounded-2xl border border-white/20 text-center">
                <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4 text-white">
                  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h4 className="text-xl font-bold text-white mb-1">Thank you for your feedback!</h4>
                <p className="text-indigo-100 text-sm">We've received your comments and will use them to improve the platform.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmitUserFeedback} className="space-y-6">
                <div>
                  <label className="block text-indigo-100 text-sm font-semibold mb-3">Rate the AI Interviewer</label>
                  <div className="flex space-x-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setUserRating(star)}
                        className="transition-transform hover:scale-110 focus:outline-none"
                      >
                        <svg 
                          className={`w-10 h-10 ${userRating >= star ? 'text-yellow-400' : 'text-indigo-700'}`} 
                          fill="currentColor" 
                          viewBox="0 0 20 20"
                        >
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-indigo-100 text-sm font-semibold mb-2">Additional Comments (Optional)</label>
                  <textarea
                    className="w-full h-32 p-4 bg-white/10 border border-white/20 rounded-2xl focus:ring-2 focus:ring-indigo-400 focus:border-transparent text-white placeholder:text-indigo-300/50 resize-none transition-all"
                    placeholder="Tell us what you liked or what could be better..."
                    value={userComment}
                    onChange={(e) => setUserComment(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingFeedback || userRating === 0}
                  className={`px-8 py-3 rounded-xl font-bold shadow-lg transition-all flex items-center space-x-2 ${
                    isSubmittingFeedback || userRating === 0
                      ? 'bg-indigo-800 text-indigo-400 cursor-not-allowed'
                      : 'bg-white text-indigo-900 hover:bg-indigo-50 hover:-translate-y-1'
                  }`}
                >
                  {isSubmittingFeedback ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-900"></div>
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <span>Submit Feedback</span>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-center pt-8">
        <button
          onClick={onRestart}
          className="px-10 py-4 bg-gray-900 hover:bg-black text-white font-bold rounded-2xl shadow-xl transition-all transform hover:-translate-y-1"
        >
          Try Another Session
        </button>
      </div>
    </div>
  );
};

export default Feedback;
