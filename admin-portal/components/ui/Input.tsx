'use client';

import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export default function Input({ label, error, className = '', ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-sm font-semibold text-slate-700">{label}</label>}
      <input
        className={`w-full px-4 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-slate-800
          placeholder-slate-400 text-sm focus:outline-none focus:border-slate-500
          disabled:bg-slate-50 disabled:text-slate-400 transition-colors
          ${error ? 'border-red-400 focus:border-red-500' : ''}
          ${className}`}
        {...props}
      />
      {error && <p className="text-red-500 text-xs">{error}</p>}
    </div>
  );
}