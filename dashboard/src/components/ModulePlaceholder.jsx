import React from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';

const ModulePlaceholder = ({ title, moduleNumber, description, features = [] }) => {
  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-8 max-w-3xl">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium mb-4">
        <Sparkles className="h-3.5 w-3.5" />
        Module {moduleNumber} Architecture
      </div>
      <h2 className="text-2xl font-bold text-white mb-2">{title}</h2>
      <p className="text-sm text-slate-400 mb-6">{description}</p>

      <div className="border-t border-slate-800 pt-6">
        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
          Module Features & Roadmap
        </h3>
        <ul className="space-y-2.5">
          {features.map((feat, idx) => (
            <li key={idx} className="flex items-center gap-2.5 text-xs text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default ModulePlaceholder;
