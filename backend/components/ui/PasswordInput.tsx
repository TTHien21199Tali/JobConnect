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