import React from 'react';
import {
  BarChart3,
  CheckCircle2,
  Droplets,
  Wind,
  Sparkles,
  Clock,
  Star,
  Download,
  TrendingUp,
  Layers,
  AlertTriangle,
} from 'lucide-react';

export default function AdminAnalyticsPanel({
  facilities = [],
  complaints = [],
  tasks = [],
  leads = [],
  workers = [],
  onExportCsv,
}) {
  const total = facilities.length;
  const excellent = facilities.filter((f) => f.status?.cleanliness === 'EXCELLENT').length;
  const satisfactory = facilities.filter((f) => f.status?.cleanliness === 'SATISFACTORY').length;
  const attention = facilities.filter((f) => f.status?.cleanliness === 'NEEDS_ATTENTION').length;
  const critical = facilities.filter((f) => f.status?.cleanliness === 'CRITICAL_UNHYGIENIC').length;

  const avgWater = total
    ? Math.round(facilities.reduce((s, f) => s + (f.telemetry?.waterLevel ?? 85), 0) / total)
    : 0;
  const avgOdor = total
    ? Math.round(facilities.reduce((s, f) => s + (f.telemetry?.odorLevelPpm ?? 12), 0) / total)
    : 0;
  const avgSoap = total
    ? Math.round(facilities.reduce((s, f) => s + (f.telemetry?.soapLevel ?? 85), 0) / total)
    : 0;
  const avgPaper = total
    ? Math.round(facilities.reduce((s, f) => s + (f.telemetry?.paperLevel ?? 80), 0) / total)
    : 0;
  const totalFootfall = facilities.reduce((s, f) => s + (f.telemetry?.footfallCountToday || 0), 0);
  const totalStalls = facilities.reduce((s, f) => s + (f.totalStallsCount || 0), 0);

  const onlineSensors = facilities.filter((f) => f.telemetry?.sensorOnline !== false).length;
  const sensorUptimePct = total ? Math.round((onlineSensors / total) * 100) : 100;

  const avgRating = total
    ? (facilities.reduce((s, f) => s + (f.ratings?.average || 4.5), 0) / total).toFixed(1)
    : '0.0';

  const hygieneScorePct = total
    ? Math.round(((excellent * 100 + satisfactory * 75 + attention * 45 + critical * 15) / (total * 100)) * 100)
    : 0;

  // Group facilities & complaints by ward
  const wardNames = Array.from(new Set(facilities.map((f) => f.zone || 'Central Ward')));
  const wardStats = wardNames.map((ward) => {
    const wardFacs = facilities.filter((f) => (f.zone || 'Central Ward') === ward);
    const wardCodes = new Set(wardFacs.map((f) => f.code));
    const wardOpenComplaints = complaints.filter(
      (c) => wardCodes.has(c.facilityCode) && c.status !== 'RESOLVED'
    ).length;
    const wWater = wardFacs.length
      ? Math.round(wardFacs.reduce((s, f) => s + (f.telemetry?.waterLevel ?? 80), 0) / wardFacs.length)
      : 0;
    const wOdor = wardFacs.length
      ? Math.round(wardFacs.reduce((s, f) => s + (f.telemetry?.odorLevelPpm ?? 12), 0) / wardFacs.length)
      : 0;
    const wRating = wardFacs.length
      ? (wardFacs.reduce((s, f) => s + (f.ratings?.average || 4.5), 0) / wardFacs.length).toFixed(1)
      : '0.0';
    const wAlerts = wardFacs.filter(
      (f) =>
        f.status?.availability === 'MAINTENANCE_REQUIRED' ||
        f.status?.cleanliness === 'CRITICAL_UNHYGIENIC' ||
        (f.telemetry?.waterLevel ?? 100) <= 20 ||
        (f.telemetry?.odorLevelPpm ?? 0) >= 45
    ).length;

    return {
      ward,
      count: wardFacs.length,
      stalls: wardFacs.reduce((s, f) => s + (f.totalStallsCount || 0), 0),
      water: wWater,
      odor: wOdor,
      rating: wRating,
      openComplaints: wardOpenComplaints,
      alerts: wAlerts,
    };
  });

  // Task breakdown
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED');
  const inProgressTasks = tasks.filter((t) => t.status === 'IN_PROGRESS');
  const pendingTasks = tasks.filter((t) => t.status === 'PENDING');
  const avgSla = completedTasks.length
    ? Math.round(completedTasks.reduce((s, t) => s + (t.durationMinutes || 15), 0) / completedTasks.length)
    : 16;

  const citizenSourceCount = tasks.filter((t) => t.source === 'CITIZEN_COMPLAINT').length;
  const iotSourceCount = tasks.filter((t) => t.source === 'IOT_AUTO_TRIGGER').length;
  const manualSourceCount = tasks.filter((t) => t.source === 'MANUAL_DISPATCH').length;

  const cleanlinessBars = [
    { label: 'Excellent Hygiene', count: excellent, color: 'bg-emerald-500', pill: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    { label: 'Satisfactory', count: satisfactory, color: 'bg-sky-500', pill: 'text-sky-700 bg-sky-50 border-sky-200' },
    { label: 'Needs Attention', count: attention, color: 'bg-amber-500', pill: 'text-amber-700 bg-amber-50 border-amber-200' },
    { label: 'Critical Alert', count: critical, color: 'bg-rose-500', pill: 'text-rose-700 bg-rose-50 border-rose-200' },
  ];

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Analytics Top Summary Bar */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-600 shrink-0" />
            <span>City Sanitation Executive Analytics & Audit</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live database aggregation across {total} facilities, {totalStalls} sanitary stalls, {complaints.length} complaints, and {tasks.length} tasks.
          </p>
        </div>

        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm transition-colors cursor-pointer shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV Audit Report</span>
        </button>
      </div>

      {/* Row 1: City Hygiene Score + Consumable Health + Workforce SLA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Card A: Cleanliness Compliance Index */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-5 border border-slate-200/90 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>City Hygiene Index</span>
            </h3>
            <span className="notranslate text-xs font-black px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200" translate="no">
              {hygieneScorePct}% Score
            </span>
          </div>

          <div className="flex items-center gap-4">
            {/* Conic Ring */}
            <div
              className="w-24 h-24 rounded-full flex items-center justify-center shrink-0 shadow-inner"
              style={{
                background: `conic-gradient(#10b981 ${hygieneScorePct * 3.6}deg, #e2e8f0 0deg)`,
              }}
            >
              <div className="w-16 h-16 rounded-full bg-white flex flex-col items-center justify-center shadow-xs">
                <span className="notranslate text-lg font-black text-slate-900 leading-none" translate="no">
                  {hygieneScorePct}%
                </span>
                <span className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">Index</span>
              </div>
            </div>

            <div className="flex-1 space-y-2 min-w-0">
              {cleanlinessBars.map((b) => {
                const pct = total ? Math.round((b.count / total) * 100) : 0;
                return (
                  <div key={b.label} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-700 truncate">{b.label}</span>
                      <span className="notranslate font-mono font-bold text-slate-800" translate="no">
                        {b.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${b.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
            <div className="bg-slate-50 rounded-xl p-2 border border-slate-100">
              <div className="text-[10px] font-bold text-slate-500">Citizen Rating</div>
              <div className="notranslate text-sm font-black text-amber-600 flex items-center justify-center gap-1 mt-0.5" translate="no">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                {avgRating}
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-2 border border-slate-100">
              <div className="text-[10px] font-bold text-slate-500">Today Footfall</div>
              <div className="notranslate text-sm font-black text-slate-900 mt-0.5" translate="no">
                {totalFootfall.toLocaleString()}
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-2 border border-slate-100">
              <div className="text-[10px] font-bold text-slate-500">Total Stalls</div>
              <div className="notranslate text-sm font-black text-indigo-700 mt-0.5" translate="no">
                {totalStalls}
              </div>
            </div>
          </div>
        </div>

        {/* Card B: Resource & Hardware Telemetry Health */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-5 border border-slate-200/90 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Droplets className="w-4 h-4 text-sky-600" />
              <span>IoT Supply & Air Quality</span>
            </h3>
            <span className="notranslate text-xs font-bold px-2.5 py-1 rounded-full bg-sky-50 text-sky-800 border border-sky-200" translate="no">
              {sensorUptimePct}% Online
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 text-sky-600" /> Avg Water Reservoir
                </span>
                <span className={`notranslate font-mono font-black ${avgWater <= 25 ? 'text-rose-600' : 'text-sky-700'}`} translate="no">
                  {avgWater}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${avgWater <= 25 ? 'bg-rose-500' : 'bg-sky-500'}`} style={{ width: `${avgWater}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Wind className="w-3.5 h-3.5 text-emerald-600" /> Avg Ammonia / Odor Index
                </span>
                <span className={`notranslate font-mono font-black ${avgOdor >= 40 ? 'text-rose-600' : 'text-emerald-700'}`} translate="no">
                  {avgOdor} PPM
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${avgOdor >= 40 ? 'bg-rose-500' : avgOdor >= 25 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                  style={{ width: `${Math.min(100, Math.round((avgOdor / 70) * 100))}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Avg Soap & Sanitizer
                </span>
                <span className="notranslate font-mono font-black text-amber-700" translate="no">
                  {avgSoap}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full bg-amber-500" style={{ width: `${avgSoap}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-600" /> Avg Paper & Disposables
                </span>
                <span className="notranslate font-mono font-black text-indigo-700" translate="no">
                  {avgPaper}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full bg-indigo-500" style={{ width: `${avgPaper}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Card C: SLA Task Performance & Operations Funnel */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-5 border border-slate-200/90 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-purple-600" />
              <span>SLA & Workforce Throughput</span>
            </h3>
            <span className="notranslate text-xs font-black px-2.5 py-1 rounded-full bg-purple-50 text-purple-800 border border-purple-200" translate="no">
              {avgSla}m Avg
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-center">
              <div className="notranslate text-lg font-black text-amber-800" translate="no">{pendingTasks.length}</div>
              <div className="text-[10px] font-bold text-amber-700 uppercase">Pending</div>
            </div>
            <div className="p-2.5 rounded-2xl bg-blue-50/80 border border-blue-200 text-center">
              <div className="notranslate text-lg font-black text-blue-800" translate="no">{inProgressTasks.length}</div>
              <div className="text-[10px] font-bold text-blue-700 uppercase">Active</div>
            </div>
            <div className="p-2.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-center">
              <div className="notranslate text-lg font-black text-emerald-800" translate="no">{completedTasks.length}</div>
              <div className="text-[10px] font-bold text-emerald-700 uppercase">Done</div>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Dispatch Origin Breakdown</div>
            <div className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
              <span className="font-semibold text-slate-700">QR Citizen Complaints</span>
              <span className="notranslate font-mono font-bold text-amber-700" translate="no">{citizenSourceCount}</span>
            </div>
            <div className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
              <span className="font-semibold text-slate-700">IoT Sensor Auto-Triggers</span>
              <span className="notranslate font-mono font-bold text-indigo-700" translate="no">{iotSourceCount}</span>
            </div>
            <div className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
              <span className="font-semibold text-slate-700">Manual Directorate Dispatch</span>
              <span className="notranslate font-mono font-bold text-emerald-700" translate="no">{manualSourceCount}</span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>Registered Officers & Crew</span>
            <span className="notranslate font-black text-slate-900" translate="no">
              {leads.length} Leads • {workers.length} Workers
            </span>
          </div>
        </div>
      </div>

      {/* Row 2: Ward-by-Ward Performance Matrix */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>Ward-by-Ward Infrastructure & Hygiene Scorecard</span>
            </h3>
            <p className="text-xs text-slate-500">Live zonal telemetry comparison across all municipal wards</p>
          </div>
        </div>

        {wardStats.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            Register complexes or load the sample network to populate ward-by-ward scorecards.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            {wardStats.map((w) => (
              <div
                key={w.ward}
                className={`p-4 rounded-2xl border transition-all ${
                  w.alerts > 0 ? 'bg-rose-50/40 border-rose-200' : 'bg-slate-50/80 border-slate-200 hover:bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-black text-slate-900 text-sm">{w.ward}</h4>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {w.count} Complexes • {w.stalls} Stalls
                    </span>
                  </div>
                  {w.alerts > 0 ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 shrink-0">
                      <AlertTriangle className="w-3 h-3" /> {w.alerts} Alert
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> Optimal
                    </span>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-3 gap-1.5 text-center bg-white p-2 rounded-xl border border-slate-200/70">
                  <div>
                    <div className="text-[9px] font-bold text-slate-400 uppercase">Water</div>
                    <div className={`notranslate text-xs font-black ${w.water <= 25 ? 'text-rose-600' : 'text-sky-700'}`} translate="no">
                      {w.water}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] font-bold text-slate-400 uppercase">Odor</div>
                    <div className={`notranslate text-xs font-black ${w.odor >= 40 ? 'text-rose-600' : 'text-emerald-700'}`} translate="no">
                      {w.odor} PPM
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] font-bold text-slate-400 uppercase">Rating</div>
                    <div className="notranslate text-xs font-black text-amber-600" translate="no">★ {w.rating}</div>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px] font-semibold text-slate-600">
                  <span>Open Grievances</span>
                  <span className={`notranslate font-mono font-bold ${w.openComplaints > 0 ? 'text-amber-700' : 'text-emerald-700'}`} translate="no">
                    {w.openComplaints}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
