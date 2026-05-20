'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

interface PasswordInputProps {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  showStrength?: boolean;
  required?: boolean;
  error?: string;
}

function getStrength(pwd: string) {
  if (pwd.length === 0) return null;
  let score = 0;
  if (pwd.length >= 6) score++;
  if (pwd.length >= 8) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  const map = [
    { label: 'Rất yếu', color: 'bg-red-500' },
    { label: 'Yếu', color: 'bg-orange-400' },
    { label: 'Trung bình', color: 'bg-yellow-400' },
    { label: 'Mạnh', color: 'bg-blue-500' },
    { label: 'Rất mạnh', color: 'bg-green-500' },
  ];
  return { score, ...map[Math.min(score, 4)] };
}

export default function PasswordInput({
  label, placeholder, value, onChange,
  showStrength = false, required = false, error
}: PasswordInputProps) {
  const [show, setShow] = useState(false);
  const strength = showStrength ? getStrength(value) : null;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      <label className="text-base font-semibold text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>

      <div className="relative">
        <input
          key={show ? 'text' : 'password'}
          type={show ? 'text' : 'password'}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          autoComplete="new-password"
          className={cn(
            'w-full px-4 py-3 pr-12 text-base rounded-lg border transition-colors',
            'placeholder:text-gray-400 focus:outline-none',
            error
              ? 'border-red-500 focus:ring-2 focus:ring-red-200'
              : 'border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
          )}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShow(prev => !prev)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
        >
          {show ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          )}
        </button>
      </div>

      {showStrength && strength && (
        <div className="mt-1">
          <div className="flex gap-1 mb-1">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={cn(
                  'h-1.5 flex-1 rounded-full transition-all duration-300',
                  i < strength.score ? strength.color : 'bg-gray-200'
                )}
              />
            ))}
          </div>
          <p className="text-xs text-gray-500">
            Độ mạnh: <span className="font-semibold">{strength.label}</span>
          </p>
        </div>
      )}

      {error && <p className="text-sm text-red-600">⚠️ {error}</p>}
    </div>
  );
}