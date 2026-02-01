
import React, { useState } from 'react';

interface SetupProps {
  onStart: (resume: string, jd: string) => void;
}

const Setup: React.FC<SetupProps> = ({ onStart }) => {
  const [resume, setResume] = useState('');
  const [jd, setJd] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (resume && jd) {
      onStart(resume, jd);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-2xl shadow-xl border border-gray-100">
      <div className="mb-8 text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Prepare for your Interview</h2>
        <p className="text-gray-600">Provide your details to customize the AI's questioning strategy.</p>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col">
            <label className="text-sm font-semibold text-gray-700 mb-2">Resume / Experience</label>
            <textarea
              className="w-full h-64 p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none text-sm"
              placeholder="Paste your resume or brief summary of your tech experience..."
              value={resume}
              onChange={(e) => setResume(e.target.value)}
              required
            />
          </div>
          
          <div className="flex flex-col">
            <label className="text-sm font-semibold text-gray-700 mb-2">Job Description</label>
            <textarea
              className="w-full h-64 p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none text-sm"
              placeholder="Paste the job description you are applying for..."
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100">
          <h4 className="text-sm font-bold text-indigo-900 mb-1">How it works:</h4>
          <ul className="text-xs text-indigo-700 list-disc list-inside space-y-1">
            <li>AI will analyze both documents to generate contextual questions.</li>
            <li>Difficulty will adapt (Easy → Hard) based on your answer quality.</li>
            <li>Each question has a strict time limit.</li>
            <li>Poor performance may lead to early interview termination.</li>
          </ul>
        </div>

        <button
          type="submit"
          className="w-full py-4 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg transition-all transform hover:-translate-y-1"
        >
          Start AI Mock Interview
        </button>
      </form>
    </div>
  );
};

export default Setup;
