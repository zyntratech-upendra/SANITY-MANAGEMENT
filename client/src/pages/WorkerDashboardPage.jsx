import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSanitation } from '../context/SanitationContext';
import { api } from '../services/api';
import confetti from 'canvas-confetti';
import AdminGisMapPanel from '../components/admin/AdminGisMapPanel';
import {
  Wrench,
  Play,
  CheckCircle2,
  Clock,
  Sparkles,
  Droplets,
  Wind,
  CheckSquare,
  Square,
  QrCode,
  Building2,
  MapPin,
  RefreshCw,
  Database,
  Lock,
  ArrowRight,
  Award,
  ClipboardCheck,
} from 'lucide-react';

const VALID_TABS = new Set(['tasks', 'centers', 'map', 'history']);

export default function WorkerDashboardPage() {
  const navigate = useNavigate();
  const { tab } = useParams();
  const { user, isAuthenticated, isWorker, isLead, isAdmin, login, quickLoginAs } = useAuth();
  const {
    facilities,
    selectedFacility,
    setSelectedFacility,
    setQrModalFacility,
    loadData,
    quickClean,
  } = useSanitation();

  const activeTab = VALID_TABS.has(tab) ? tab : 'tasks';
  const goToTab = (nextTab) => {
    if (nextTab === 'tasks') navigate('/worker');
    else navigate(`/worker/${nextTab}`);
  };

  const canAccessWorker = isAuthenticated && (isWorker || isLead || isAdmin);

  const [tasks, setTasks] = useState([]);
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [activeTaskId, setActiveTaskId] = useState(null);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [currentChecklist, setCurrentChecklist] = useState([]);
  const [soapRefilled, setSoapRefilled] = useState(true);
  const [waterRefilled, setWaterRefilled] = useState(true);
  const [completionNotes, setCompletionNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  // Embedded Worker Auth Gate state
  const [gateEmail, setGateEmail] = useState('worker@gmail.com');
  const [gatePassword, setGatePassword] = useState('worker123');
  const [gateLoading, setGateLoading] = useState(false);
  const [gateError, setGateError] = useState('');

  // Facilities assigned to this worker (fallback to ward/city if none allotted yet)
  const allottedFacilities = useMemo(() => {
    if (!user) return facilities;
    const matched = facilities.filter(
      (f) =>
        f.assignedWorker?.userId === user?._id ||
        f.assignedStaff?.staffId === user?._id?.toString() ||
        user?.allottedFacilities?.some((af) => (af._id || af) === f._id)
    );
    return matched.length > 0 ? matched : facilities;
  }, [facilities, user]);

  const fetchTasks = useCallback(async () => {
    if (!canAccessWorker) return;
    try {
      const res = await api.getTasks();
      if (res?.success) {
        const facilityCodes = new Set(allottedFacilities.map((f) => f.code));
        const relevantTasks = (res.data || []).filter(
          (t) =>
            t.assignedWorker?.userId === user?._id ||
            t.assignedStaff?.staffId === user?._id?.toString() ||
            facilityCodes.has(t.facilityCode) ||
            t.status !== 'COMPLETED'
        );
        setTasks(relevantTasks);

        // Resume active in-progress task automatically
        const inProgress = relevantTasks.find((t) => t.status === 'IN_PROGRESS');
        if (inProgress && !activeTaskId) {
          setActiveTaskId(inProgress._id);
          setCurrentChecklist(inProgress.checklist || []);
          if (inProgress.startedAt) {
            const elapsed = Math.floor((Date.now() - new Date(inProgress.startedAt).getTime()) / 1000);
            setTimerSeconds(Math.max(0, elapsed));
            setIsTimerRunning(true);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching worker tasks:', err);
    }
  }, [canAccessWorker, allottedFacilities, user?._id, activeTaskId]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Digital Stopwatch Interval
  useEffect(() => {
    let interval = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const formatTimer = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleGateLogin = async (e) => {
    e.preventDefault();
    setGateError('');
    setGateLoading(true);
    try {
      await login(gateEmail, gatePassword);
    } catch (err) {
      setGateError(err.message || 'Sign in failed');
    } finally {
      setGateLoading(false);
    }
  };

  const handleRefreshAll = async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadData(), fetchTasks()]);
      setStatusMessage({ type: 'success', text: 'Synced latest duty roster & cleaning queue from MongoDB.' });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Sync failed' });
    } finally {
      setRefreshing(false);
    }
  };

  const handleStartTask = async (task) => {
    try {
      setLoading(true);
      await api.startTask(task._id, { staffName: user?.name });
      setActiveTaskId(task._id);
      setCurrentChecklist(
        task.checklist?.length > 0
          ? task.checklist
          : [
              { taskItem: 'Inspect target block & reported issues', completed: false },
              { taskItem: 'Perform sanitary scrub and disinfection', completed: false },
              { taskItem: 'Replenish consumables (Soap, Paper, Sanitizer)', completed: false },
              { taskItem: 'Verify water supply pressure & flush mechanism', completed: false },
              { taskItem: 'Log air freshening / odor clearance check', completed: false },
            ]
      );
      setTimerSeconds(0);
      setIsTimerRunning(true);
      setStatusMessage({ type: 'success', text: `Cleaning shift started for ${task.facilityName}. Stopwatch live!` });
      await Promise.all([fetchTasks(), loadData()]);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to start task' });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleChecklist = (index) => {
    setCurrentChecklist((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, completed: !item.completed } : item))
    );
  };

  const handleCompleteTask = async () => {
    if (!activeTaskId) return;
    try {
      setLoading(true);
      const res = await api.completeTask(activeTaskId, {
        checklist: currentChecklist,
        soapRefilled,
        waterRefilled,
        notes: completionNotes || 'Cleaned and sanitized per Swachh protocols',
      });

      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });

      setStatusMessage({
        type: 'success',
        text: `Shift verified & completed in ${res.durationMinutes || 1} mins! Complex restored to 100% Clean.`,
      });
      setIsTimerRunning(false);
      setActiveTaskId(null);
      setTimerSeconds(0);
      setCompletionNotes('');
      await Promise.all([fetchTasks(), loadData()]);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to complete task' });
    } finally {
      setLoading(false);
    }
  };

  // Auth Gate when visiting /worker unauthenticated
  if (!canAccessWorker) {
    return (
      <div className="max-w-lg mx-auto py-8 sm:py-12 px-2 animate-in fade-in duration-300">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
          <div className="bg-gradient-to-br from-slate-900 via-amber-950 to-orange-950 p-6 sm:p-8 text-white relative">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center shrink-0">
                <Lock className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                  Field Sanitation Operations
                </span>
                <h1 className="text-xl font-black leading-tight mt-0.5">
                  Sanitation Worker Duty App
                </h1>
              </div>
            </div>
            <p className="text-xs text-slate-300 mt-3 leading-relaxed">
              Sign in to view allotted restroom complexes, run live cleaning stopwatches, complete 5-point inspections, and verify resets.
            </p>
          </div>

          <div className="p-6 sm:p-7 space-y-5">
            {gateError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-bold">
                {gateError}
              </div>
            )}

            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div>
                <span className="font-black text-amber-950 block">Demo Field Crew Login</span>
                <span className="notranslate text-[11px] font-mono text-amber-800" translate="no">
                  worker@gmail.com / worker123
                </span>
              </div>
              <button
                type="button"
                disabled={gateLoading}
                onClick={async () => {
                  setGateLoading(true);
                  setGateError('');
                  try {
                    await quickLoginAs('WORKER');
                  } catch (err) {
                    setGateError(err.message || 'Sign in failed');
                  } finally {
                    setGateLoading(false);
                  }
                }}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-sm cursor-pointer transition-colors flex items-center justify-center gap-1.5 shrink-0"
              >
                <span>Enter Duty App</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <form onSubmit={handleGateLogin} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Worker Email</label>
                <input
                  type="email"
                  required
                  value={gateEmail}
                  onChange={(e) => setGateEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={gatePassword}
                  onChange={(e) => setGatePassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={gateLoading}
                className="w-full py-3 bg-slate-900 hover:bg-amber-600 text-white font-bold text-sm rounded-xl shadow-md transition-colors cursor-pointer"
              >
                {gateLoading ? 'Signing In...' : 'Start Field Shift'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const pendingTasks = tasks.filter((t) => t.status === 'PENDING');
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED');
  const openQueue = tasks.filter((t) => {
    if (t.status === 'COMPLETED') return false;
    if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
    return true;
  });

  const avgDuration = completedTasks.length
    ? Math.round(completedTasks.reduce((s, t) => s + (t.durationMinutes || 15), 0) / completedTasks.length)
    : 15;

  const activeTask = tasks.find((t) => t._id === activeTaskId);

  const navTabs = [
    { id: 'tasks', label: 'Tasks & Stopwatch', icon: Wrench, badge: pendingTasks.length, badgeHot: pendingTasks.length > 0 },
    { id: 'centers', label: 'My Complexes', icon: Building2, badge: allottedFacilities.length },
    { id: 'map', label: 'Route GIS Map', icon: MapPin },
    { id: 'history', label: 'Shift History', icon: Clock, badge: completedTasks.length },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-300">
      {/* SIMPLE CLEAN WORKER HEADER */}
      <div className="bg-white rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-sm shrink-0">
            <Wrench className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                On Duty • {user?.ward || 'Field Roster'}
              </span>
              <span className="hidden xs:inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
            </div>
            <h1 className="text-base sm:text-lg lg:text-xl font-black text-slate-900 mt-0.5 truncate">
              {user?.name || 'Sanitation Specialist'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700">
              <span className="notranslate text-slate-900 font-black" translate="no">{allottedFacilities.length}</span> Complexes
            </span>
            <span className="px-2.5 py-1.5 bg-amber-50 border border-amber-200 rounded-xl font-bold text-amber-900">
              <span className="notranslate font-black" translate="no">{pendingTasks.length}</span> Pending
            </span>
            <span className="px-2.5 py-1.5 bg-emerald-50 border border-emerald-200 rounded-xl font-bold text-emerald-800">
              <span className="notranslate font-black" translate="no">{completedTasks.length}</span> Done
            </span>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={handleRefreshAll}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl cursor-pointer transition-colors"
            title="Refresh Roster & Tasks"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Status Toast Notification */}
      {statusMessage && (
        <div
          className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border flex items-center justify-between gap-2 text-xs sm:text-sm font-bold animate-in fade-in duration-200 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="break-words">{statusMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-slate-400 hover:text-slate-700 cursor-pointer font-bold shrink-0 px-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* ROUTE-SYNCED WORKER NAVIGATION TABS */}
      <div className="bg-white rounded-2xl p-1.5 sm:p-2 border border-slate-200/90 shadow-xs overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-max sm:min-w-0 sm:flex-wrap">
          {navTabs.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => goToTab(t.id)}
                className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-[13px] font-bold transition-all cursor-pointer flex items-center gap-1.5 sm:gap-2 whitespace-nowrap ${
                  isActive
                    ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
                {typeof t.badge === 'number' && (
                  <span
                    className={`notranslate px-1.5 py-0.5 text-[10px] font-black rounded-full ${
                      t.badgeHot
                        ? 'bg-rose-500 text-white animate-pulse'
                        : isActive
                        ? 'bg-white/25 text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                    translate="no"
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ============================ TAB 1: TASKS & STOPWATCH ============================ */}
      {activeTab === 'tasks' && (
        <div className="space-y-5 animate-in fade-in duration-300">
          {/* Active Stopwatch Card */}
          {activeTaskId && activeTask && (
            <div className="bg-gradient-to-br from-amber-500 via-amber-600 to-orange-700 text-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 shadow-2xl shadow-amber-600/25 space-y-5">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-b border-amber-300/40 pb-4 sm:pb-5">
                <div>
                  <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest bg-white/20 px-3 py-1 rounded-full inline-block">
                    ● Live Cleaning Shift in Progress
                  </span>
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-black mt-2">{activeTask.facilityName}</h2>
                  <p className="text-xs sm:text-sm text-amber-100 mt-1 font-medium">
                    Target Section:{' '}
                    <span className="font-bold underline text-white">{activeTask.targetBlock || 'Entire Complex'}</span>{' '}
                    • Code: <span className="notranslate font-mono" translate="no">{activeTask.facilityCode}</span>
                  </p>
                </div>

                <div className="w-full sm:w-auto bg-slate-950/60 backdrop-blur-md px-5 sm:px-8 py-3 sm:py-4 rounded-2xl sm:rounded-3xl border border-white/25 text-center shadow-2xl">
                  <span className="block text-[10px] sm:text-xs uppercase font-extrabold text-amber-200 tracking-widest mb-0.5">
                    Live Shift Stopwatch
                  </span>
                  <span className="notranslate font-mono text-4xl sm:text-5xl lg:text-6xl font-black tracking-wider text-white" translate="no">
                    {formatTimer(timerSeconds)}
                  </span>
                </div>
              </div>

              {/* 5-Point Checklist */}
              <div className="space-y-3">
                <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-amber-100 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0" /> 5-Point Quality Verification Checklist (Tap to Verify)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
                  {currentChecklist.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleToggleChecklist(idx)}
                      className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border flex items-center gap-3 text-left transition-all cursor-pointer min-h-[50px] ${
                        item.completed
                          ? 'bg-white text-slate-900 border-white font-bold shadow-md'
                          : 'bg-black/25 text-amber-50 border-white/15 hover:bg-black/35 font-semibold'
                      }`}
                    >
                      {item.completed ? (
                        <CheckSquare className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <Square className="w-5 h-5 opacity-60 shrink-0" />
                      )}
                      <span className="text-xs sm:text-sm leading-snug">{item.taskItem}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes + Refill Toggles + Complete */}
              <div className="pt-4 border-t border-amber-300/40 space-y-4">
                <input
                  type="text"
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  placeholder="Optional completion note (e.g. Disinfected urinals, replaced soap cartridge)..."
                  className="w-full px-4 py-2.5 rounded-xl bg-white/95 text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:outline-none"
                />

                <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-5 text-xs sm:text-sm">
                    <label className="flex items-center gap-2 cursor-pointer font-bold">
                      <input
                        type="checkbox"
                        checked={soapRefilled}
                        onChange={(e) => setSoapRefilled(e.target.checked)}
                        className="w-4 h-4 accent-white rounded cursor-pointer"
                      />
                      <span>Liquid Soap Restocked (100%)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer font-bold">
                      <input
                        type="checkbox"
                        checked={waterRefilled}
                        onChange={(e) => setWaterRefilled(e.target.checked)}
                        className="w-4 h-4 accent-white rounded cursor-pointer"
                      />
                      <span>Overhead Water Tank Verified</span>
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={handleCompleteTask}
                    disabled={loading}
                    className="w-full lg:w-auto px-6 py-3.5 bg-white text-amber-950 hover:bg-amber-50 font-black text-sm rounded-xl shadow-xl flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>Complete &amp; Restore Center</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Open Maintenance & Cleaning Queue */}
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-black text-slate-900">
                  Assigned Maintenance &amp; Cleaning Queue ({openQueue.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Start any queued task to initiate the cleaning SLA stopwatch and mark your complex in-service.
                </p>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
                {['ALL', 'URGENT', 'HIGH', 'MEDIUM'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriorityFilter(p)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                      priorityFilter === p ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {openQueue.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <p className="text-sm font-black text-slate-900">Queue Clear — All Complexes Compliant</p>
                <p className="text-xs text-slate-500">
                  No pending cleaning or plumbing tasks right now. Check My Complexes or Shift History.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {openQueue.map((task) => (
                  <div
                    key={task._id}
                    className="p-3.5 sm:p-4 bg-slate-50/80 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-amber-300 hover:bg-white transition-all"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`notranslate font-mono text-[11px] font-black px-2 py-1 rounded-lg shrink-0 ${
                          task.priority === 'URGENT'
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : task.priority === 'HIGH'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-sky-100 text-sky-800 border border-sky-200'
                        }`}
                        translate="no"
                      >
                        {task.taskId}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-bold text-xs sm:text-sm text-slate-900">{task.title}</h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          <span className="font-semibold text-slate-800">{task.facilityName}</span> ({task.facilityCode}) •{' '}
                          {task.targetBlock || 'Entire Center'}
                        </p>
                        {task.notes && <p className="text-[11px] italic text-slate-500 mt-1">"{task.notes}"</p>}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {task.status === 'IN_PROGRESS' ? (
                        <button
                          type="button"
                          onClick={() => setActiveTaskId(task._id)}
                          className="w-full sm:w-auto px-4 py-2 bg-amber-500 text-white text-xs font-bold rounded-xl animate-pulse flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" /> Resume Timer
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStartTask(task)}
                          disabled={isTimerRunning || loading}
                          className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-white" /> Start Cleaning
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================ TAB 2: MY COMPLEXES ============================ */}
      {activeTab === 'centers' && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm space-y-4 animate-in fade-in duration-300">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              My Allotted Restroom Complexes ({allottedFacilities.length})
            </h2>
            <p className="text-xs text-slate-500">
              Inspect live tank &amp; soap gauges, verify instant clean resets, or display entrance QR signage.
            </p>
          </div>

          {allottedFacilities.length === 0 ? (
            <div className="p-8 sm:p-12 bg-slate-50 border border-dashed border-slate-300 rounded-3xl text-center space-y-3">
              <img
                src="/illustrations/portal_worker.jpg"
                alt="No facilities"
                className="h-36 sm:h-44 w-auto mx-auto rounded-2xl object-contain mix-blend-multiply"
              />
              <h3 className="text-base sm:text-lg font-black text-slate-900">No Restroom Complexes Allotted Yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Your Municipal Ward Lead will allot restroom facilities to your daily duty roster.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
              {allottedFacilities.map((facility) => (
                <div
                  key={facility._id}
                  className="p-4 bg-slate-50/80 border border-slate-200 rounded-2xl flex flex-col justify-between hover:bg-white hover:border-amber-300 transition-all shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="notranslate font-mono text-xs font-black text-amber-900 bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-lg" translate="no">
                        {facility.code}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          facility.status?.cleanliness === 'EXCELLENT'
                            ? 'bg-emerald-100 text-emerald-800'
                            : facility.status?.cleanliness === 'SATISFACTORY'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {facility.status?.cleanliness}
                      </span>
                    </div>

                    <h3 className="font-bold text-sm text-slate-900 mt-2.5">{facility.name}</h3>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {facility.zone} • {facility.address}
                    </p>

                    <div className="mt-3 p-2.5 bg-white rounded-xl border border-slate-200/70 grid grid-cols-3 gap-1.5 text-center text-xs">
                      <div>
                        <Droplets className="w-3.5 h-3.5 text-sky-600 mx-auto" />
                        <span className="notranslate font-bold text-slate-800 block mt-0.5" translate="no">
                          {facility.telemetry?.waterLevel ?? 90}%
                        </span>
                      </div>
                      <div>
                        <Wind className="w-3.5 h-3.5 text-emerald-600 mx-auto" />
                        <span className="notranslate font-bold text-slate-800 block mt-0.5" translate="no">
                          {facility.telemetry?.odorLevelPpm ?? 12} ppm
                        </span>
                      </div>
                      <div>
                        <Sparkles className="w-3.5 h-3.5 text-amber-500 mx-auto" />
                        <span className="notranslate font-bold text-slate-800 block mt-0.5" translate="no">
                          {facility.telemetry?.soapLevel ?? 85}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/70 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => quickClean(facility)}
                      className="flex-1 py-1.5 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Clean Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFacility(facility);
                        goToTab('map');
                      }}
                      className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <MapPin className="w-3 h-3" /> Map
                    </button>
                    <button
                      type="button"
                      onClick={() => setQrModalFacility(facility)}
                      className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" /> QR
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============================ TAB 3: ROUTE GIS MAP ============================ */}
      {activeTab === 'map' && (
        <AdminGisMapPanel
          facilities={allottedFacilities}
          selectedFacility={selectedFacility}
          onSelectFacility={setSelectedFacility}
          onOpenReport={(code) => navigate(`/report/${code}`)}
          onOpenQR={(facility) => setQrModalFacility(facility)}
          onQuickClean={quickClean}
          onDispatchTask={async (payload) => {
            await api.createTask(payload);
            await Promise.all([fetchTasks(), loadData()]);
            setStatusMessage({ type: 'success', text: 'Logged maintenance inspection task on route.' });
          }}
        />
      )}

      {/* ============================ TAB 4: SHIFT HISTORY ============================ */}
      {activeTab === 'history' && (
        <div className="space-y-4 animate-in fade-in duration-300">
          <div className="grid grid-cols-1 xs:grid-cols-3 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs text-center">
              <Award className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
              <div className="notranslate text-2xl font-black text-slate-900" translate="no">
                {completedTasks.length}
              </div>
              <div className="text-[11px] font-bold text-slate-500">Completed Shifts</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs text-center">
              <Clock className="w-5 h-5 text-amber-600 mx-auto mb-1" />
              <div className="notranslate text-2xl font-black text-slate-900" translate="no">
                {avgDuration}m
              </div>
              <div className="text-[11px] font-bold text-slate-500">Avg. SLA Duration</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs text-center">
              <ClipboardCheck className="w-5 h-5 text-indigo-600 mx-auto mb-1" />
              <div className="notranslate text-2xl font-black text-emerald-700" translate="no">
                {tasks.length ? Math.round((completedTasks.length / tasks.length) * 100) : 100}%
              </div>
              <div className="text-[11px] font-bold text-slate-500">Completion Rate</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm space-y-3">
            <h2 className="text-base font-black text-slate-900">Verified Shift Completion Log</h2>
            {completedTasks.length === 0 ? (
              <div className="p-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
                Complete a cleaning task to record verified shift logs here.
              </div>
            ) : (
              <div className="space-y-2.5">
                {completedTasks.map((t) => (
                  <div
                    key={t._id}
                    className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="notranslate font-mono text-[11px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded" translate="no">
                          {t.taskId}
                        </span>
                        <span className="font-bold text-xs sm:text-sm text-slate-900 truncate">{t.facilityName}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 truncate">{t.notes || t.title}</p>
                    </div>
                    <span className="notranslate text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full shrink-0 self-start sm:self-center" translate="no">
                      ✓ {t.durationMinutes || 15} mins
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
