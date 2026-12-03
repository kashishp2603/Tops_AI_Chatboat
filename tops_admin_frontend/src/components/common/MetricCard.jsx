import React from 'react';

export default function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  badgeText,
  color,
  badgeColor = 'emerald', // emerald, blue, amber, purple, indigo, rose, slate
  trend,
  className = '',
}) {
  const tone = color || badgeColor;
  
  const badgeClasses = {
    emerald: 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60',
    blue: 'bg-blue-950/60 text-blue-400 border-blue-800/60',
    amber: 'bg-amber-950/60 text-amber-400 border-amber-800/60',
    purple: 'bg-purple-950/60 text-purple-400 border-purple-800/60',
    indigo: 'bg-indigo-950/60 text-indigo-400 border-indigo-800/60',
    rose: 'bg-rose-950/60 text-rose-400 border-rose-800/60',
    slate: 'bg-slate-800/60 text-slate-300 border-slate-700/60',
  };

  const iconBgClasses = {
    emerald: 'bg-emerald-950/50 text-emerald-400 border-emerald-800/50',
    blue: 'bg-blue-950/50 text-blue-400 border-blue-800/50',
    amber: 'bg-amber-950/50 text-amber-400 border-amber-800/50',
    purple: 'bg-purple-950/50 text-purple-400 border-purple-800/50',
    indigo: 'bg-indigo-950/50 text-indigo-400 border-indigo-800/50',
    rose: 'bg-rose-950/50 text-rose-400 border-rose-800/50',
    slate: 'bg-slate-800/50 text-slate-300 border-slate-700/50',
  };

  return (
    <div className={`bg-[#111726] rounded-2xl border border-slate-800 p-5 shadow-sm hover:border-slate-700 transition-all duration-200 ${className}`}>
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{title}</span>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-white">{value}</span>
            {badgeText && (
              <span className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full border ${badgeClasses[tone] || badgeClasses.emerald}`}>
                {badgeText}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
        </div>

        {Icon && (
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center border shadow-sm ${iconBgClasses[tone] || iconBgClasses.blue}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {trend && (
        <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center text-xs text-slate-400">
          {trend}
        </div>
      )}
    </div>
  );
}
