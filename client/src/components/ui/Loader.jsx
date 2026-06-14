import React from 'react';
import { Loader2 } from 'lucide-react';

const Loader = ({ size = 24, variant = 'page', className = '', label = 'Loading...' }) => {
  if (variant === 'fullscreen') {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/30 backdrop-blur-sm">
        <div className="bg-white px-6 py-5 rounded-2xl shadow-xl flex flex-col items-center gap-3 border border-slate-100/50">
          <div className="relative flex items-center justify-center">
            <div className="absolute w-12 h-12 rounded-full border-2 border-sky-100 animate-ping opacity-75" />
            <Loader2 size={size} className="text-sky-500 animate-spin relative" />
          </div>
          <span className="text-sm font-semibold text-slate-600 mt-2">{label}</span>
        </div>
      </div>
    );
  }

  if (variant === 'page') {
    return (
      <div className="flex flex-col items-center justify-center py-20 w-full">
        <div className="relative flex items-center justify-center">
          <div className="absolute w-12 h-12 rounded-full border-2 border-sky-100 animate-ping opacity-75" />
          <Loader2 size={size} className="text-sky-500 animate-spin relative" />
        </div>
        {label && <span className="text-xs font-medium text-slate-400 mt-3">{label}</span>}
      </div>
    );
  }

  return (
    <Loader2 size={size} className={`animate-spin text-sky-500 ${className}`} />
  );
};

export default Loader;
