import React, { useState } from 'react';
import ComplaintsView from '../ComplaintsView';
import {
  ShieldAlert,
  Droplets,
  Wind,
  Sparkles,
  CheckCircle2,
  MapPin,
  Wrench,
  Clock,
  Play,
  Send,
} from 'lucide-react';

export default function AdminAlertsPanel({
  facilities = [],
  complaints = [],
  tasks = [],
  onResolveComplaint,
  onDispatchTask,
  onStartTask,
  onCompleteTask,
  onRestoreTelemetry,
  onQuickClean,
  onFocusMap,
}) {
  const [subView, setSubView] = useState('all'); // 'all' | 'iot' | 'complaints' | 'tasks'
  const [busyId, setBusyId] = useState(null);

  // Derive live IoT / hygiene alerts from facilities collection
  const iotAlerts = facilities.flatMap((f) => {
    const items = [];
    if ((f.telemetry?.waterLevel ?? 100) <= 20) {
      items.push({
        id: `${f._id}-water`,
        facility: f,
        severity: 'URGENT',
        category: 'PLUMBING_WATER',
        title: `Critical Low Water Tank (${f.telemetry?.waterLevel}%)`,
        detail: 'Overhead reserve dropped below 20% minimum operational threshold.',
      });
    }
    if ((f.telemetry?.odorLevelPpm ?? 0) >= 45) {
      items.push({
        id: `${f._id}-odor`,
        facility: f,
        severity: 'HIGH',
        category: 'CLEANING',
        title: `Ammonia / Odor Threshold Breach (${f.telemetry?.odorLevelPpm} PPM)`,
        detail: 'Air quality telemetry exceeded 45 PPM safe sanitation baseline.',
      });
    }
    if ((f.telemetry?.soapLevel ?? 100) <= 15) {
      items.push({
        id: `${f._id}-soap`,
        facility: f,
        severity: 'MEDIUM',
        category: 'DISPENSER_REFILL',
        title: `Empty Handwash Dispenser (${f.telemetry?.soapLevel}%)`,
        detail: 'Touchless soap dispenser requires immediate replenishment.',
      });
    }
    if (
      f.status?.availability === 'MAINTENANCE_REQUIRED' &&
      (f.telemetry?.waterLevel ?? 100) > 20 &&
      (f.telemetry?.odorLevelPpm ?? 0) < 45
    ) {
      items.push({
        id: `${f._id}-maint`,
        facility: f,
        severity: 'HIGH',
        category: 'CLEANING',
        title: `Facility Flagged Maintenance Required`,
        detail: `Status is ${f.status?.availability} • Cleanliness: ${f.status?.cleanliness}.`,
      });
    }
    return items;
  });

  const activeTasks = tasks.filter((t) => t.status !== 'COMPLETED');
  const openComplaints = complaints.filter((c) => c.status !== 'RESOLVED');

  const handleAction = async (id, fn) => {
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Sub-navigation & Summary Strip */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
            <span>Alerts, Citizen Grievances & Dispatch Command</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor live sensor threshold breaches, citizen QR complaints, and active field sanitation SLAs.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          {[
            { id: 'all', label: 'All Queues' },
            { id: 'iot', label: `IoT Alerts (${iotAlerts.length})` },
            { id: 'tasks', label: `SLA Tasks (${activeTasks.length})` },
            { id: 'complaints', label: `Complaints (${openComplaints.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubView(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                subView === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: LIVE IOT SENSOR & HYGIENE ALERTS */}
      {(subView === 'all' || subView === 'iot') && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
              <span>Real-Time IoT Threshold Alerts ({iotAlerts.length})</span>
            </h3>
            <span className="text-[11px] font-bold text-slate-500">Live MongoDB Telemetry Watch</span>
          </div>

          {iotAlerts.length === 0 ? (
            <div className="p-6 rounded-2xl bg-emerald-50/60 border border-emerald-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-black text-emerald-950">All Monitored Complexes Nominal</div>
                  <div className="text-xs text-emerald-800">
                    Zero water drops, zero odor violations, and zero empty dispensers detected across city units.
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {iotAlerts.map((alert) => {
                const existingTask = activeTasks.find(
                  (t) =>
                    (t.facilityCode === alert.facility.code || t.facilityId === alert.facility._id) &&
                    t.type === alert.category
                );
                const isBusy = busyId === alert.id;

                return (
                  <div
                    key={alert.id}
                    className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 shadow-xs transition-colors ${
                      existingTask
                        ? 'border-indigo-200 bg-gradient-to-br from-indigo-50/40 to-white'
                        : 'border-rose-200 bg-gradient-to-br from-rose-50/70 to-white'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="notranslate font-mono text-[11px] font-black px-2 py-0.5 rounded bg-slate-900 text-white" translate="no">
                          {alert.facility.code}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {existingTask && (
                            <span className="notranslate text-[10px] font-black px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200" translate="no">
                              {existingTask.taskId} • {existingTask.status}
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                              alert.severity === 'URGENT'
                                ? 'bg-rose-100 text-rose-800 border-rose-300'
                                : 'bg-amber-100 text-amber-800 border-amber-300'
                            }`}
                          >
                            {alert.severity}
                          </span>
                        </div>
                      </div>

                      <div className="text-sm font-black text-slate-900">{alert.facility.name}</div>
                      <div className="text-xs font-bold text-rose-700 flex items-center gap-1.5">
                        {alert.category === 'PLUMBING_WATER' ? (
                          <Droplets className="w-3.5 h-3.5 shrink-0" />
                        ) : alert.category === 'CLEANING' ? (
                          <Wind className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{alert.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-600">{alert.detail}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
                      {existingTask ? (
                        <button
                          type="button"
                          disabled
                          className="px-3 py-1.5 bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-bold rounded-xl flex items-center gap-1 cursor-not-allowed"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Dispatched (<span className="notranslate" translate="no">{existingTask.taskId}</span>)</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleAction(alert.id, () =>
                              onDispatchTask({
                                facilityCode: alert.facility.code,
                                title: `[Directorate Dispatch] ${alert.title}`,
                                type: alert.category,
                                priority: alert.severity === 'URGENT' ? 'URGENT' : 'HIGH',
                                notes: `Dispatched from Alerts Console for ${alert.facility.name}.`,
                              })
                            )
                          }
                          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-[11px] font-bold rounded-xl flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Send className="w-3 h-3" />
                          <span>{isBusy ? 'Dispatching...' : 'Dispatch Crew'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAction(alert.id, () => onRestoreTelemetry(alert.facility._id))}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold rounded-xl flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Wrench className="w-3 h-3" /> Restore Nominal
                      </button>

                      <button
                        type="button"
                        onClick={() => onFocusMap(alert.facility)}
                        className="px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-[11px] font-bold rounded-xl flex items-center gap-1 cursor-pointer transition-colors ms-auto"
                      >
                        <MapPin className="w-3 h-3 text-emerald-600" /> Map
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: ACTIVE SANITATION SLA TASKS */}
      {(subView === 'all' || subView === 'tasks') && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              <span>Active Cleaning & Maintenance Tasks ({activeTasks.length} Open / {tasks.length} Total)</span>
            </h3>
          </div>

          {tasks.length === 0 ? (
            <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
              No sanitation or maintenance tasks logged in the database yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[...activeTasks, ...tasks.filter((t) => t.status === 'COMPLETED')].slice(0, 10).map((t) => (
                <div
                  key={t._id}
                  className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white transition-all flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="notranslate font-mono text-[11px] font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200" translate="no">
                        {t.taskId}
                      </span>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                          t.status === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : t.status === 'IN_PROGRESS'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">{t.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {t.facilityName} • Crew: {t.assignedStaff?.name || 'Unassigned'} • Source: {t.source}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Priority: {t.priority}</span>
                    {t.status === 'PENDING' && (
                      <button
                        type="button"
                        disabled={busyId === t._id}
                        onClick={() => handleAction(t._id, () => onStartTask(t._id, t.assignedStaff?.name))}
                        className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3" /> Start SLA
                      </button>
                    )}
                    {t.status === 'IN_PROGRESS' && (
                      <button
                        type="button"
                        disabled={busyId === t._id}
                        onClick={() =>
                          handleAction(t._id, () =>
                            onCompleteTask(t._id, {
                              notes: 'Verified complete via Admin Command Console',
                              soapRefilled: true,
                              waterRefilled: true,
                            })
                          )
                        }
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Verify Clean
                      </button>
                    )}
                    {t.status === 'COMPLETED' && (
                      <span className="notranslate text-[11px] font-bold text-emerald-700" translate="no">
                        ✓ {t.durationMinutes || 15} mins
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: CITIZEN GRIEVANCE HUB */}
      {(subView === 'all' || subView === 'complaints') && (
        <ComplaintsView complaints={complaints} onResolveComplaint={onResolveComplaint} />
      )}
    </div>
  );
}
