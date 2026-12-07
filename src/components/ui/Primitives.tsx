import React, { useState } from 'react';
import { Compass } from 'lucide-react';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'navy' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B132B] disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-[#A3E635] text-[#0B132B] shadow-[0_6px_18px_-6px_rgba(132,204,22,0.7)] hover:bg-[#B5F04A] hover:-translate-y-px active:scale-[0.98]',
    navy: 'bg-[#0B132B] text-white hover:bg-[#162244] hover:-translate-y-px active:scale-[0.98]',
    secondary: 'bg-white text-[#0B132B] border border-slate-200 hover:border-slate-300 hover:bg-slate-50',
    ghost: 'bg-transparent text-slate-600 hover:text-[#0B132B] hover:bg-slate-100',
    danger: 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100',
  };

  const sizes = {
    sm: 'text-xs px-3 py-1.5 min-h-[34px]',
    md: 'text-sm px-4 py-2 min-h-[40px]',
    lg: 'text-sm px-5 py-2.5 min-h-[44px]',
  };

  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function OutsyLogo({ dark = false }: { dark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span
        className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-sm ${
          dark ? 'bg-[#A3E635] text-[#0B132B]' : 'bg-[#0B132B] text-[#A3E635]'
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth={2.4}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v4l2.8 2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span
        className={`font-display text-lg font-bold tracking-tight ${
          dark ? 'text-white' : 'text-[#0B132B]'
        }`}
      >
        Outsy
      </span>
    </span>
  );
}

export function Avatar({
  name,
  src,
  size = 'md',
}: {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'U';

  const dims = {
    sm: 'w-7 h-7 text-[11px]',
    md: 'w-9 h-9 text-xs',
    lg: 'w-16 h-16 text-lg',
  };

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${dims[size]} rounded-full object-cover border border-slate-200 shrink-0`}
      />
    );
  }

  return (
    <span
      className={`${dims[size]} rounded-full bg-[#0B132B] text-[#A3E635] font-display font-semibold inline-flex items-center justify-center shrink-0 select-none`}
      aria-label={name}
    >
      {initials}
    </span>
  );
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    return (
      <div
        className={`bg-gradient-to-br from-[#0B132B] via-[#162244] to-[#22325F] text-white flex flex-col items-center justify-center p-4 text-center ${className}`}
      >
        <Compass className="w-6 h-6 text-[#A3E635] mb-2" />
        {fallbackTitle && (
          <span className="text-xs font-medium text-slate-200 line-clamp-2 max-w-[20ch]">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-slate-200" />
      <div className="p-4 space-y-3">
        <div className="h-3 w-2/3 bg-slate-200 rounded" />
        <div className="h-5 w-4/5 bg-slate-200 rounded" />
        <div className="h-3 w-full bg-slate-100 rounded" />
        <div className="h-9 w-full bg-slate-100 rounded-lg" />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl px-6 py-14 text-center max-w-lg mx-auto card-lift">
      <div className="w-12 h-12 rounded-2xl bg-[#F7FEE7] text-[#3F6212] flex items-center justify-center mx-auto mb-4">
        <Compass className="w-5 h-5" />
      </div>
      <h3 className="font-display text-lg font-semibold text-[#0B132B] mb-2">{title}</h3>
      <p className="text-sm text-slate-600 leading-relaxed mb-5">{description}</p>
      {action}
    </div>
  );
}
