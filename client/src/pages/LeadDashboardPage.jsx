import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSanitation } from '../context/SanitationContext';
import { api } from '../services/api';
import StatsOverview from '../components/StatsOverview';
import IoTSimulatorView from '../components/IoTSimulatorView';
import AdminAnalyticsPanel from '../components/admin/AdminAnalyticsPanel';
import AdminAlertsPanel from '../components/admin/AdminAlertsPanel';
import AdminGisMapPanel from '../components/admin/AdminGisMapPanel';
import {
  LayoutDashboard,
  BellRing,
  BarChart3,
  MapPin,
  Radio,
  Building2,
  Users,
  PlusCircle,
  CheckCircle,
  AlertCircle,
  Layers,
  QrCode,
  Search,
  Trash2,
  RefreshCw,
  Droplets,
  Wind,
  Sparkles,
  Database,
  Lock,
  ArrowRight,
  UserPlus,
  CheckCircle2,
} from 'lucide-react';

const VALID_TABS = new Set([
  'overview',
  'alerts',
  'analytics',
  'map',
  'iot',
  'centers',
  'workers',
  'create-worker',
]);

export default function LeadDashboardPage() {
  const navigate = useNavigate();
  const { tab } = useParams();
  const { user, role, isAuthenticated, isAdmin, isLead, login, quickLoginAs } = useAuth();
  const {
    facilities,
    complaints,
    tasks,
    staffList,
    selectedFacility,
    setSelectedFacility,
    setQrModalFacility,
    setLiveToast,
    loadData,
    quickClean,
    resolveComplaint,
    startTask,
    completeTask,
    simulateEvent,
    updateTelemetry,
  } = useSanitation();

  const activeTab = VALID_TABS.has(tab) ? tab : 'overview';
  const goToTab = (nextTab) => {
    if (nextTab === 'overview') {
      navigate('/lead');
    } else {
      navigate(`/lead/${nextTab}`);
    }
  };

  const canAccessLead = isAuthenticated && (isLead || isAdmin);

  const [workers, setWorkers] = useState([]);
  const [loadingWorkers, setLoadingWorkers] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Embedded Ward Lead Access Gate state
  const [gateEmail, setGateEmail] = useState('saipavan@gmail.com');
  const [gatePassword, setGatePassword] = useState('lead123');
  const [gateLoading, setGateLoading] = useState(false);
  const [gateError, setGateError] = useState('');

  // Filters & Allotment Editing
  const [centerSearch, setCenterSearch] = useState('');
  const [scopeMode, setScopeMode] = useState('ward'); // 'ward' | 'all'
  const [editingAllotmentWorkerId, setEditingAllotmentWorkerId] = useState(null);

  // Form: Create Field Worker
  const [workerForm, setWorkerForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    ward: user?.ward || 'Central Ward',
  });

  useEffect(() => {
    if (user?.ward) {
      setWorkerForm((prev) => ({ ...prev, ward: user.ward }));
    }
  }, [user?.ward]);

  const fetchWorkers = useCallback(async () => {
    if (!canAccessLead) return;
    setLoadingWorkers(true);
    try {
      const res = await api.getUsers({ role: 'WORKER' });
      if (res?.success) {
        setWorkers(res.data || []);
      }
    } catch (err) {
      console.error('Error fetching workers:', err);
    } finally {
      setLoadingWorkers(false);
    }
  }, [canAccessLead]);

  useEffect(() => {
    if (canAccessLead) {
      fetchWorkers();
    }
  }, [canAccessLead, fetchWorkers]);

  // Filter facilities relevant to this Municipal Lead
  const assignedOrWardFacilities = useMemo(() => {
    if (isAdmin) return facilities;
    const matched = facilities.filter(
      (f) =>
        f.assignedLead?.userId === user?._id ||
        f.assignedLead?.email === user?.email ||
        (user?.ward && f.zone === user.ward)
    );
    return matched.length > 0 ? matched : facilities;
  }, [facilities, isAdmin, user?._id, user?.email, user?.ward]);

  const wardFacilities = scopeMode === 'all' ? facilities : assignedOrWardFacilities;
  const wardCodes = useMemo(() => new Set(wardFacilities.map((f) => f.code)), [wardFacilities]);

  const wardComplaints = useMemo(() => {
    if (scopeMode === 'all' || isAdmin) return complaints;
    const scoped = complaints.filter((c) => wardCodes.has(c.facilityCode));
    return scoped;
  }, [complaints, wardCodes, scopeMode, isAdmin]);

  const wardTasks = useMemo(() => {
    if (scopeMode === 'all' || isAdmin) return tasks;
    return tasks.filter((t) => wardCodes.has(t.facilityCode));
  }, [tasks, wardCodes, scopeMode, isAdmin]);

  // Alert counts scoped to Ward
  const iotAlertCount = wardFacilities.filter(
    (f) =>
      f.status?.availability === 'MAINTENANCE_REQUIRED' ||
      f.status?.cleanliness === 'CRITICAL_UNHYGIENIC' ||
      (f.telemetry?.waterLevel ?? 100) <= 20 ||
      (f.telemetry?.odorLevelPpm ?? 0) >= 45 ||
      (f.telemetry?.soapLevel ?? 100) <= 15
  ).length;
  const openComplaintCount = wardComplaints.filter((c) => c.status !== 'RESOLVED').length;
  const totalAlertCount = iotAlertCount + openComplaintCount;

  // Embedded Gate Login
  const handleGateLogin = async (e) => {
    e.preventDefault();
    setGateError('');
    setGateLoading(true);
    try {
      const res = await login(gateEmail, gatePassword);
      if (res.user?.role !== 'MUNICIPAL_LEAD' && res.user?.role !== 'ADMIN') {
        setGateError(`Signed in as ${res.user?.role}. Municipal Ward Lead authorization is required.`);
      }
    } catch (err) {
      setGateError(err.message || 'Authentication failed');
    } finally {
      setGateLoading(false);
    }
  };

  const handleRefreshAll = async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadData(), fetchWorkers()]);
      setStatusMessage({ type: 'success', text: 'Synchronized ward telemetry, tickets, and worker roster from MongoDB.' });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Sync failed' });
    } finally {
      setRefreshing(false);
    }
  };

  const handleCreateWorker = async (e) => {
    e.preventDefault();
    try {
      await api.createWorker({
        ...workerForm,
        ward: workerForm.ward || user?.ward || 'Central Ward',
      });
      setStatusMessage({ type: 'success', text: `Field Sanitation Worker "${workerForm.name}" created in MongoDB.` });
      setWorkerForm({ name: '', email: '', password: '', phone: '', ward: user?.ward || 'Central Ward' });
      await Promise.all([fetchWorkers(), loadData()]);
      goToTab('workers');
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Worker creation failed' });
    }
  };

  const handleToggleWorkerFacility = async (worker, facilityId) => {
    try {
      const currentIds = (worker.allottedFacilities || []).map((f) => f._id || f);
      const updated = currentIds.includes(facilityId)
        ? currentIds.filter((id) => id !== facilityId)
        : [...currentIds, facilityId];

      await api.allotFacilities({ targetUserId: worker._id, facilityIds: updated });
      await Promise.all([fetchWorkers(), loadData()]);
      setStatusMessage({ type: 'success', text: `Updated unit assignment for ${worker.name}.` });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Allotment failed' });
    }
  };

  const handleRemoveWorker = async (worker) => {
    if (!window.confirm(`Remove field worker ${worker.name} from the roster?`)) return;
    try {
      await api.deleteUser(worker._id);
      await Promise.all([fetchWorkers(), loadData()]);
      setStatusMessage({ type: 'success', text: `Removed ${worker.name} cleanly.` });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Delete failed' });
    }
  };

  const handleDispatchTask = async (payload) => {
    try {
      const res = await api.createTask(payload);
      await loadData();
      const msg = res?.duplicatePrevented
        ? `Crew already dispatched (${res?.data?.taskId}) for ${payload.facilityCode}.`
        : `Dispatched SLA task ${res?.data?.taskId || ''} to ward duty crew.`;
      setStatusMessage({ type: 'success', text: msg });
      if (setLiveToast) {
        setLiveToast({
          title: res?.duplicatePrevented ? 'Already Dispatched' : 'Crew Dispatched',
          message: msg,
          type: 'success',
        });
      }
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Task dispatch failed' });
    }
  };

  const handleRestoreTelemetry = async (facilityId) => {
    try {
      await simulateEvent(facilityId, 'RESTORE_ALL_GOOD');
      setStatusMessage({ type: 'success', text: 'Facility telemetry restored to nominal parameters.' });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Restore failed' });
    }
  };

  const handleExportWardCsv = () => {
    const header = ['Code', 'Name', 'Ward', 'Availability', 'Cleanliness', 'Water%', 'OdorPPM', 'Soap%', 'AssignedWorker'];
    const rows = wardFacilities.map((f) =>
      [
        f.code,
        `"${(f.name || '').replace(/"/g, '""')}"`,
        `"${(f.zone || '').replace(/"/g, '""')}"`,
        f.status?.availability || '',
        f.status?.cleanliness || '',
        f.telemetry?.waterLevel ?? '',
        f.telemetry?.odorLevelPpm ?? '',
        f.telemetry?.soapLevel ?? '',
        `"${(f.assignedWorker?.name || f.assignedStaff?.name || 'Unassigned').replace(/"/g, '""')}"`,
      ].join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Ward_Lead_Report_${(user?.ward || 'Ward').replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusMessage({ type: 'success', text: 'Downloaded Ward Sanitation CSV report.' });
  };

  // Auth Gate when visiting /lead directly before login
  if (!canAccessLead) {
    return (
      <div className="max-w-lg mx-auto py-8 sm:py-12 px-2 animate-in fade-in duration-300">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
          <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-6 sm:p-8 text-white relative">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center shrink-0">
                <Lock className="w-6 h-6 text-blue-300" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-blue-300">
                  Zonal Municipal Access
                </span>
                <h1 className="text-xl font-black leading-tight mt-0.5">
                  Municipal Ward Lead Portal
                </h1>
              </div>
            </div>
            <p className="text-xs text-slate-300 mt-3 leading-relaxed">
              Sign in as a Municipal Ward Lead to inspect allotted complexes, dispatch workers, monitor IoT sensors, and close grievances.
            </p>
          </div>

          <div className="p-6 sm:p-7 space-y-5">
            {gateError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-bold">
                {gateError}
              </div>
            )}

            <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div>
                <span className="font-black text-blue-950 block">Demo Ward Lead Credentials</span>
                <span className="notranslate text-[11px] font-mono text-blue-700" translate="no">
                  saipavan@gmail.com / lead123
                </span>
              </div>
              <button
                type="button"
                disabled={gateLoading}
                onClick={async () => {
                  setGateLoading(true);
                  setGateError('');
                  try {
                    await quickLoginAs('MUNICIPAL_LEAD');
                  } catch (err) {
                    setGateError(err.message || 'Sign in failed');
                  } finally {
                    setGateLoading(false);
                  }
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm cursor-pointer transition-colors flex items-center justify-center gap-1.5 shrink-0"
              >
                <span>Enter Lead Console</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <form onSubmit={handleGateLogin} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Lead Email</label>
                <input
                  type="email"
                  required
                  value={gateEmail}
                  onChange={(e) => setGateEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={gatePassword}
                  onChange={(e) => setGatePassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={gateLoading}
                className="w-full py-3 bg-slate-900 hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-md transition-colors cursor-pointer"
              >
                {gateLoading ? 'Verifying Authorization...' : 'Sign In as Ward Lead'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const filteredCenters = wardFacilities.filter((f) => {
    if (!centerSearch) return true;
    const q = centerSearch.toLowerCase();
    return (
      f.name?.toLowerCase().includes(q) ||
      f.code?.toLowerCase().includes(q) ||
      f.address?.toLowerCase().includes(q)
    );
  });

  const navTabs = [
    { id: 'overview', label: 'Ward Overview', icon: LayoutDashboard },
    { id: 'alerts', label: 'Alerts & Tickets', icon: BellRing, badge: totalAlertCount, badgeHot: totalAlertCount > 0 },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'map', label: 'Ward GIS Map', icon: MapPin, badge: wardFacilities.length },
    { id: 'iot', label: 'IoT Sensors', icon: Radio, badge: iotAlertCount, badgeHot: iotAlertCount > 0 },
    { id: 'centers', label: 'Complexes', icon: Building2, badge: wardFacilities.length },
    { id: 'workers', label: 'Workforce', icon: Users, badge: workers.length },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-300">
      {/* SIMPLE CLEAN WARD LEAD HEADER */}
      <div className="bg-white rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <Building2 className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-blue-800 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                Ward Lead • {user?.ward || 'Central Ward'}
              </span>
              <span className="hidden xs:inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
            </div>
            <h1 className="text-base sm:text-lg lg:text-xl font-black text-slate-900 mt-0.5 truncate">
              {user?.name || 'Municipal Ward Lead'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => goToTab('create-worker')}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5 shrink-0" />
            <span>Add Worker</span>
          </button>

          <button
            type="button"
            onClick={() => setScopeMode((prev) => (prev === 'ward' ? 'all' : 'ward'))}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold rounded-xl cursor-pointer transition-colors"
            title="Switch between allotted ward scope and city-wide view"
          >
            {scopeMode === 'ward' ? `My Ward (${assignedOrWardFacilities.length})` : `All City (${facilities.length})`}
          </button>

          <button
            type="button"
            disabled={refreshing}
            onClick={handleRefreshAll}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl cursor-pointer transition-colors"
            title="Refresh Ward Database"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Status Alert Notification */}
      {statusMessage && (
        <div
          className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border flex items-center justify-between gap-2 text-xs sm:text-sm font-bold animate-in fade-in duration-200 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {statusMessage.type === 'success' ? (
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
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

      {/* ROUTE-SYNCED RESPONSIVE NAVIGATION BAR */}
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
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : ''}`} />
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

      {/* ============================ TAB 1: WARD OVERVIEW ============================ */}
      {activeTab === 'overview' && (
        <div className="space-y-5 animate-in fade-in duration-300">
          <StatsOverview
            facilities={wardFacilities}
            complaints={wardComplaints}
            tasks={wardTasks}
            staffList={staffList}
            onCardClick={(_, idx) => {
              if (idx === 0 || idx === 1) goToTab('centers');
              else if (idx === 2 || idx === 3 || idx === 4) goToTab('alerts');
              else if (idx === 5) goToTab('iot');
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            {/* Ward Alerts & Open Grievances Summary */}
            <div className="lg:col-span-6 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${totalAlertCount > 0 ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'}`} />
                    <span>Ward Priority Alerts & Tickets</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => goToTab('alerts')}
                    className="text-xs font-bold text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    Manage All ({totalAlertCount}) →
                  </button>
                </div>

                {totalAlertCount === 0 ? (
                  <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900 font-semibold flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>All ward facilities optimal — zero open tickets or IoT alerts.</span>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {wardFacilities
                      .filter(
                        (f) =>
                          f.status?.availability === 'MAINTENANCE_REQUIRED' ||
                          (f.telemetry?.waterLevel ?? 100) <= 20 ||
                          (f.telemetry?.odorLevelPpm ?? 0) >= 45
                      )
                      .slice(0, 2)
                      .map((f) => (
                        <div
                          key={f._id}
                          className="p-3 rounded-2xl bg-rose-50/70 border border-rose-200 flex flex-col xs:flex-row xs:items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="notranslate font-mono font-black px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px]" translate="no">
                                {f.code}
                              </span>
                              <span className="font-bold text-slate-900 truncate">{f.name}</span>
                            </div>
                            <div className="text-[11px] text-rose-800 mt-0.5 font-semibold">
                              Water: {f.telemetry?.waterLevel}% • Odor: {f.telemetry?.odorLevelPpm} PPM
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRestoreTelemetry(f._id)}
                            className="px-2.5 py-1.5 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-xl font-bold text-[11px] shrink-0 cursor-pointer"
                          >
                            Restore Normal
                          </button>
                        </div>
                      ))}

                    {wardComplaints
                      .filter((c) => c.status !== 'RESOLVED')
                      .slice(0, 2)
                      .map((c) => (
                        <div
                          key={c._id}
                          className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col xs:flex-row xs:items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="notranslate font-mono font-bold px-1.5 py-0.5 rounded bg-amber-200 text-amber-900 text-[10px]" translate="no">
                                {c.ticketId}
                              </span>
                              <span className="font-bold text-slate-900 truncate">{c.facilityName}</span>
                            </div>
                            <div className="text-[11px] text-slate-600 truncate mt-0.5">
                              ★{c.rating}/5 • {c.issues?.slice(0, 2).join(', ').replace(/_/g, ' ') || 'Inspection'}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => resolveComplaint(c._id, 'Resolved by Municipal Ward Lead')}
                            className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-[11px] shrink-0 cursor-pointer"
                          >
                            Resolve
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => goToTab('map')}
                  className="py-2 px-3 bg-slate-100 hover:bg-blue-50 hover:text-blue-800 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5" /> Open Ward Map
                </button>
                <button
                  type="button"
                  onClick={() => goToTab('iot')}
                  className="py-2 px-3 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-800 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Radio className="w-3.5 h-3.5" /> Live IoT Hub
                </button>
              </div>
            </div>

            {/* Active Ward SLA Tasks & Field Crew Card */}
            <div className="lg:col-span-6 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                    <span>Active Ward Cleaning SLAs & Crew</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => goToTab('workers')}
                    className="text-xs font-bold text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    Workforce ({workers.length}) →
                  </button>
                </div>

                {wardTasks.length === 0 ? (
                  <div className="p-5 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500 text-center">
                    No active tasks queued in this ward.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {wardTasks.slice(0, 3).map((t) => (
                      <div
                        key={t._id}
                        className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col xs:flex-row xs:items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="notranslate font-mono font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px]" translate="no">
                              {t.taskId}
                            </span>
                            <span className="font-bold text-slate-900 truncate">{t.title}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            Crew: {t.assignedStaff?.name || 'Unassigned'} • {t.status}
                          </div>
                        </div>

                        {t.status === 'PENDING' ? (
                          <button
                            type="button"
                            onClick={() => startTask(t._id, t.assignedStaff?.name)}
                            className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-[11px] shrink-0 cursor-pointer"
                          >
                            Start SLA
                          </button>
                        ) : t.status === 'IN_PROGRESS' ? (
                          <button
                            type="button"
                            onClick={() => completeTask(t._id, { soapRefilled: true, waterRefilled: true })}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-[11px] shrink-0 cursor-pointer"
                          >
                            Verify Clean
                          </button>
                        ) : (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 shrink-0">
                            ✓ {t.durationMinutes || 15}m
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => goToTab('analytics')}
                  className="py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <BarChart3 className="w-3.5 h-3.5" /> Ward Analytics
                </button>
                <button
                  type="button"
                  onClick={() => goToTab('create-worker')}
                  className="py-2 px-3 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Add Field Worker
                </button>
              </div>
            </div>
          </div>

          <AdminAnalyticsPanel
            facilities={wardFacilities}
            complaints={wardComplaints}
            tasks={wardTasks}
            leads={user ? [user] : []}
            workers={workers}
            onExportCsv={handleExportWardCsv}
          />
        </div>
      )}

      {/* ============================ TAB 2: WARD ALERTS & TICKETS ============================ */}
      {activeTab === 'alerts' && (
        <AdminAlertsPanel
          facilities={wardFacilities}
          complaints={wardComplaints}
          tasks={wardTasks}
          onResolveComplaint={resolveComplaint}
          onDispatchTask={handleDispatchTask}
          onStartTask={startTask}
          onCompleteTask={completeTask}
          onRestoreTelemetry={handleRestoreTelemetry}
          onQuickClean={quickClean}
          onFocusMap={(facility) => {
            setSelectedFacility(facility);
            goToTab('map');
          }}
        />
      )}

      {/* ============================ TAB 3: WARD ANALYTICS ============================ */}
      {activeTab === 'analytics' && (
        <AdminAnalyticsPanel
          facilities={wardFacilities}
          complaints={wardComplaints}
          tasks={wardTasks}
          leads={user ? [user] : []}
          workers={workers}
          onExportCsv={handleExportWardCsv}
        />
      )}

      {/* ============================ TAB 4: WARD GIS MAP ============================ */}
      {activeTab === 'map' && (
        <AdminGisMapPanel
          facilities={wardFacilities}
          selectedFacility={selectedFacility}
          onSelectFacility={setSelectedFacility}
          onOpenReport={(code) => navigate(`/report/${code}`)}
          onOpenQR={(facility) => setQrModalFacility(facility)}
          onQuickClean={quickClean}
          onDispatchTask={handleDispatchTask}
        />
      )}

      {/* ============================ TAB 5: WARD IOT SENSORS ============================ */}
      {activeTab === 'iot' && (
        <IoTSimulatorView
          facilities={wardFacilities}
          onSimulateEvent={simulateEvent}
          onUpdateTelemetry={updateTelemetry}
        />
      )}

      {/* ============================ TAB 6: WARD COMPLEXES ============================ */}
      {activeTab === 'centers' && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm space-y-4 animate-in fade-in duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900">Allotted Ward Toilet Complexes</h2>
              <p className="text-xs text-slate-500">
                Assign workers, monitor water & odor sensors, verify sanitation resets, or print QR signage.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={centerSearch}
                onChange={(e) => setCenterSearch(e.target.value)}
                placeholder="Search complex code or name..."
                className="w-full ps-8 pe-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {filteredCenters.length === 0 ? (
            <div className="p-8 sm:p-12 bg-slate-50 border border-dashed border-slate-300 rounded-3xl text-center space-y-4 my-2">
              <img
                src="/illustrations/hero_smart_sanitation.jpg"
                alt="No facilities"
                className="h-36 sm:h-44 w-auto mx-auto rounded-2xl object-contain mix-blend-multiply"
              />
              <div className="max-w-md mx-auto">
                <h3 className="text-base sm:text-lg font-black text-slate-900">No Toilet Centers Found</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  The Municipal Commissioner allocates public restroom complexes to your ward jurisdiction, or switch scope above to view city-wide centers.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {filteredCenters.map((facility) => {
                const blocks =
                  facility.blocks && facility.blocks.length > 0
                    ? facility.blocks
                    : [
                        { blockName: 'Male Section', type: 'Male', stallsCount: 4 },
                        { blockName: 'Female Section', type: 'Female', stallsCount: 4 },
                      ];

                return (
                  <div
                    key={facility._id}
                    className="p-4 bg-slate-50/80 border border-slate-200 rounded-2xl flex flex-col justify-between hover:bg-white hover:border-blue-300 transition-all shadow-sm"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="notranslate font-mono text-xs font-black text-blue-800 bg-blue-100 px-2.5 py-1 rounded-lg border border-blue-200" translate="no">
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

                      <h3 className="font-bold text-slate-900 text-sm mt-2">{facility.name}</h3>
                      <p className="text-[11px] text-slate-500 font-medium">
                        {facility.zone} • {facility.buildingName || 'Public Restroom Complex'}
                      </p>
                      <p className="text-xs text-slate-600 mt-1 truncate">{facility.address}</p>

                      {/* Mini Telemetry Snapshot */}
                      <div className="grid grid-cols-3 gap-1.5 mt-3 p-2 bg-white rounded-xl border border-slate-200/70 text-[11px] text-center">
                        <div>
                          <Droplets className="w-3 h-3 text-sky-600 mx-auto" />
                          <span className="notranslate font-bold text-slate-800" translate="no">
                            {facility.telemetry?.waterLevel ?? 90}%
                          </span>
                        </div>
                        <div>
                          <Wind className="w-3 h-3 text-emerald-600 mx-auto" />
                          <span className="notranslate font-bold text-slate-800" translate="no">
                            {facility.telemetry?.odorLevelPpm ?? 12} ppm
                          </span>
                        </div>
                        <div>
                          <Sparkles className="w-3 h-3 text-amber-500 mx-auto" />
                          <span className="notranslate font-bold text-slate-800" translate="no">
                            {facility.telemetry?.soapLevel ?? 85}%
                          </span>
                        </div>
                      </div>

                      <div className="mt-2.5 p-2 bg-white rounded-xl border border-slate-200/60 text-[11px]">
                        <div className="font-bold text-slate-500 uppercase text-[10px] flex items-center gap-1 mb-1">
                          <Layers className="w-3 h-3 text-blue-600" /> Blocks ({blocks.length})
                        </div>
                        {blocks.slice(0, 3).map((b, i) => (
                          <div key={i} className="flex justify-between text-slate-700">
                            <span className="truncate">• {b.blockName}</span>
                            <span className="notranslate font-mono text-slate-500 shrink-0" translate="no">
                              {b.stallsCount || 0}s
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="mt-2.5 p-2.5 bg-blue-50/70 border border-blue-200/60 rounded-xl text-xs">
                        <span className="font-semibold text-blue-900">Assigned Worker: </span>
                        <span className="font-bold text-slate-900">
                          {facility.assignedWorker?.name || facility.assignedStaff?.name || 'Unassigned'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200 space-y-2">
                      <select
                        onChange={(e) => {
                          const worker = workers.find((w) => w._id === e.target.value);
                          if (worker) handleToggleWorkerFacility(worker, facility._id);
                        }}
                        className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                        defaultValue=""
                      >
                        <option value="" disabled>Allot / Toggle Worker...</option>
                        {workers.map((w) => (
                          <option key={w._id} value={w._id}>
                            {w.name} ({w.ward})
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => quickClean(facility)}
                          className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Clean Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFacility(facility);
                            goToTab('map');
                          }}
                          className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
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
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================ TAB 7: FIELD WORKFORCE ============================ */}
      {activeTab === 'workers' && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm space-y-4 animate-in fade-in duration-300">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900">
                Sanitation Field Workforce ({workers.length})
              </h2>
              <p className="text-xs text-slate-500">
                Register field specialists and toggle ward toilet complex assignments directly against MongoDB.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {loadingWorkers && <span className="text-xs text-slate-400">Syncing...</span>}
              <button
                type="button"
                onClick={() => goToTab('create-worker')}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
              >
                <PlusCircle className="w-4 h-4" /> Add Field Worker
              </button>
            </div>
          </div>

          {workers.length === 0 ? (
            <div className="p-8 sm:p-12 bg-slate-50 border border-dashed border-slate-300 rounded-3xl text-center space-y-4 my-2">
              <img
                src="/illustrations/portal_worker.jpg"
                alt="No workers"
                className="h-36 sm:h-44 w-auto mx-auto rounded-2xl object-contain mix-blend-multiply"
              />
              <div className="max-w-md mx-auto">
                <h3 className="text-base sm:text-lg font-black text-slate-900">No Field Workers Registered Yet</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Register field sanitation specialists to assign toilet centers, track duty stopwatches, and dispatch cleaning tasks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => goToTab('create-worker')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-lg cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" /> Register First Field Worker
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {workers.map((worker) => {
                const allottedIds = (worker.allottedFacilities || []).map((f) => f._id || f);
                const isEditing = editingAllotmentWorkerId === worker._id;

                return (
                  <div
                    key={worker._id}
                    className="p-5 bg-slate-50/80 border border-slate-200 rounded-2xl flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 text-[10px] font-black uppercase rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                          Field Ops • {worker.ward || 'Central Ward'}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="notranslate text-xs font-mono text-slate-400" translate="no">
                            ID: {worker._id.slice(-6).toUpperCase()}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveWorker(worker)}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Remove Worker"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h3 className="font-bold text-slate-900 text-base mt-2">{worker.name}</h3>
                      <p className="notranslate text-xs text-slate-500" translate="no">{worker.email}</p>
                      <p className="notranslate text-xs text-slate-500" translate="no">{worker.phone || 'Phone not set'}</p>

                      <div className="mt-3 p-3 bg-white border border-slate-200/80 rounded-xl space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                          <span>Assigned Complexes ({allottedIds.length})</span>
                          <button
                            type="button"
                            onClick={() => setEditingAllotmentWorkerId(isEditing ? null : worker._id)}
                            className="text-blue-700 hover:underline cursor-pointer"
                          >
                            {isEditing ? 'Done Editing' : 'Edit Allotment'}
                          </button>
                        </div>

                        {isEditing ? (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {wardFacilities.map((f) => {
                              const assigned = allottedIds.includes(f._id);
                              return (
                                <button
                                  key={f._id}
                                  type="button"
                                  onClick={() => handleToggleWorkerFacility(worker, f._id)}
                                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                                    assigned
                                      ? 'bg-blue-600 text-white border-blue-700'
                                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                  }`}
                                >
                                  {assigned ? '✓ ' : '+ '}
                                  {f.code}
                                </button>
                              );
                            })}
                          </div>
                        ) : allottedIds.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {worker.allottedFacilities.map((f) => (
                              <span
                                key={f._id || f}
                                className="notranslate px-2 py-0.5 bg-slate-100 text-slate-700 text-[11px] font-mono rounded-md border border-slate-200"
                                translate="no"
                              >
                                {f.code || f}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-amber-700 italic">No centers allotted yet.</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================ FORM: CREATE WORKER ============================ */}
      {activeTab === 'create-worker' && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-sm max-w-xl mx-auto space-y-5 animate-in fade-in duration-300">
          <div>
            <h2 className="text-lg font-black text-slate-900">Create Field Sanitation Worker Account</h2>
            <p className="text-xs text-slate-500">
              Workers log in at the Field Duty Portal to operate stopwatches, complete checklists, and restore complexes.
            </p>
          </div>

          <form onSubmit={handleCreateWorker} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Worker Name *</label>
              <input
                type="text"
                required
                value={workerForm.name}
                onChange={(e) => setWorkerForm({ ...workerForm, name: e.target.value })}
                placeholder="e.g. Rajesh Kumar"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Official Email / ID *</label>
              <input
                type="email"
                required
                value={workerForm.email}
                onChange={(e) => setWorkerForm({ ...workerForm, email: e.target.value })}
                placeholder="worker.name@swachh.gov.in"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Password *</label>
              <input
                type="password"
                required
                value={workerForm.password}
                onChange={(e) => setWorkerForm({ ...workerForm, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={workerForm.phone}
                  onChange={(e) => setWorkerForm({ ...workerForm, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Assigned Ward</label>
                <select
                  value={workerForm.ward}
                  onChange={(e) => setWorkerForm({ ...workerForm, ward: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:bg-white"
                >
                  <option value="Central Ward">Central Ward</option>
                  <option value="North Ward">North Ward</option>
                  <option value="South Ward">South Ward</option>
                  <option value="East Ward">East Ward</option>
                </select>
              </div>
            </div>

            <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => goToTab('workers')}
                className="px-4 py-2.5 text-slate-600 hover:text-slate-900 text-xs font-bold text-center cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-3 sm:py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg cursor-pointer transition-all"
              >
                Create Worker Login
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
