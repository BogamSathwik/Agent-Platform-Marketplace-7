import React from 'react';

/**
 * Metric summary card component for displaying key ROI indicators (AgentVise Theme)
 */
export const RoiMetricsCard = ({ title, value, subtitle, icon, highlight = false, trend = null, currency = '' }) => {
  const formattedValue = typeof value === 'number' 
    ? (currency ? `${currency} ${value.toLocaleString('en-IN')}` : value.toLocaleString('en-IN'))
    : value;

  return (
    <div className={`p-5 rounded-2xl border transition-all duration-200 ${
      highlight 
        ? 'bg-gradient-to-br from-purple-950/50 via-slate-900 to-indigo-950/60 border-purple-500/30 shadow-xl' 
        : 'bg-slate-900/90 border-slate-800 shadow-lg hover:border-purple-500/30'
    }`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</span>
        {icon && <span className="text-xl text-purple-400">{icon}</span>}
      </div>
      
      <div className="mt-3 flex items-baseline gap-2">
        <span className={`text-2xl font-bold tracking-tight ${highlight ? 'text-emerald-400' : 'text-white'}`}>
          {formattedValue || '--'}
        </span>
        {trend && (
          <span className="text-xs font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2 py-0.5 rounded-full">
            {trend}
          </span>
        )}
      </div>

      {subtitle && (
        <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
      )}
    </div>
  );
};

export default RoiMetricsCard;
