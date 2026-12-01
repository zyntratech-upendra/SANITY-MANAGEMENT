import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSanitation } from '../context/SanitationContext';
import { useAuth } from '../context/AuthContext';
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
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  Layers,
  QrCode,
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  Sparkles,
  Droplets,
  Wind,
  LocateFixed,
  Database,
  Lock,
  ArrowRight,
  UserPlus,
} from 'lucide-react';

const DEFAULT_BLOCKS = [
  { blockName: 'Male Section (Stalls & Urinals)', type: 'Male', stallsCount: 4, urinalsCount: 4 },
  { blockName: 'Female Section (Private Cabins)', type: 'Female', stallsCount: 5, urinalsCount: 0 },
  { blockName: 'Divyang / Accessible & Baby Care', type: 'Accessible', stallsCount: 2, urinalsCount: 0 },
];

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const { user, isAdmin, login, quickLoginAs } = useAuth();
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
    deleteFacility,
    quickClean,
    resolveComplaint,
    startTask,
    completeTask,
    simulateEvent,
    updateTelemetry,
  } = useSanitation();

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'alerts' | 'analytics' | 'map' | 'iot' | 'centers' | 'leads' | 'createCenter' | 'createLead' | 'createWorker'
  const [leads, setLeads] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [loadingDirectory, setLoadingDirectory] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Embedded Admin Access Gate state (if visited directly before login)
  const [gateEmail, setGateEmail] = useState('admin@swachh.gov.in');
  const [gatePassword, setGatePassword] = useState('admin123');
  const [gateLoading, setGateLoading] = useState(false);
  const [gateError, setGateError] = useState('');

  // Centers filters & editing state
  const [centerSearch, setCenterSearch] = useState('');
  const [centerZoneFilter, setCenterZoneFilter] = useState('ALL');
  const [editingCenterId, setEditingCenterId] = useState(null);

  // Form: Create or Edit Complex
  const [centerForm, setCenterForm] = useState({
    code: '',
    name: '',
    buildingName: '',
    zone: 'Central Ward',
    address: '',
    lat: '16.9942',
    lng: '81.7766',
    blocks: DEFAULT_BLOCKS.map((b) => ({ ...b })),
  });

  // Form: Create Municipal Lead
  const [leadForm, setLeadForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    ward: 'Central Ward',
  });

  // Form: Create Field Worker
  const [workerForm, setWorkerForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    ward: 'Central Ward',
  });

  // Expanded allotment editor per user
  const [editingAllotmentUserId, setEditingAllotmentUserId] = useState(null);

  const fetchDirectory = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingDirectory(true);
    try {
      const [leadRes, workerRes] = await Promise.all([
        api.getUsers({ role: 'MUNICIPAL_LEAD' }),
        api.getUsers({ role: 'WORKER' }),
      ]);
      if (leadRes?.success) setLeads(leadRes.data || []);
      if (workerRes?.success) setWorkers(workerRes.data || []);
    } catch (err) {
      console.error('Error fetching municipal directory:', err);
    } finally {
      setLoadingDirectory(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      fetchDirectory();
    }
  }, [isAdmin, fetchDirectory]);

  // Live computed alert counts
  const iotAlertCount = facilities.filter(
    (f) =>
      f.status?.availability === 'MAINTENANCE_REQUIRED' ||
      f.status?.cleanliness === 'CRITICAL_UNHYGIENIC' ||
      (f.telemetry?.waterLevel ?? 100) <= 20 ||
      (f.telemetry?.odorLevelPpm ?? 0) >= 45 ||
      (f.telemetry?.soapLevel ?? 100) <= 15
  ).length;
  const openComplaintCount = complaints.filter((c) => c.status !== 'RESOLVED').length;
  const totalAlertCount = iotAlertCount + openComplaintCount;

  // Embedded Admin Login Handler
  const handleGateLogin = async (e) => {
    e.preventDefault();
    setGateError('');
    setGateLoading(true);
    try {
      const res = await login(gateEmail, gatePassword);
      if (res.user?.role !== 'ADMIN') {
        setGateError(`Signed in as ${res.user?.role}. Chief Commissioner ADMIN privileges are required.`);
      }
    } catch (err) {
      setGateError(err.message || 'Authentication failed');
    } finally {
      setGateLoading(false);
    }
  };

  // Refresh everything from MongoDB
  const handleRefreshAll = async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadData(), fetchDirectory()]);
      setStatusMessage({ type: 'success', text: 'Synchronized latest live metrics, telemetry, and directory from MongoDB.' });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Refresh failed' });
    } finally {
      setRefreshing(false);
    }
  };

  // Seed realistic 6-hub smart network into MongoDB
  const handleSeedNetwork = async () => {
    setSeedingDemo(true);
    try {
      const res = await api.seedSmartNetwork();
      await Promise.all([loadData(), fetchDirectory()]);
      setStatusMessage({ type: 'success', text: res.message || 'Smart Sanitation Hubs synchronized into MongoDB.' });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to deploy smart hubs' });
    } finally {
      setSeedingDemo(false);
    }
  };

  // Dispatch manual task directly to MongoDB
  const handleDispatchTask = async (payload) => {
    try {
      const res = await api.createTask(payload);
      await loadData();
      const msg = res?.duplicatePrevented
        ? `Crew already dispatched (${res?.data?.taskId}) for ${payload.facilityCode}.`
        : `Maintenance task ${res?.data?.taskId || ''} dispatched to duty crew.`;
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

  // Restore facility IoT telemetry to nominal
  const handleRestoreTelemetry = async (facilityId) => {
    try {
      await simulateEvent(facilityId, 'RESTORE_ALL_GOOD');
      setStatusMessage({ type: 'success', text: 'IoT sensors restored to nominal baseline (Water 95%, Odor 12 PPM, Soap 90%).' });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Sensor reset failed' });
    }
  };

  // CSV Export Audit Report
  const handleExportCsv = () => {
    const header = ['Code', 'Name', 'Ward', 'Availability', 'Cleanliness', 'Water%', 'OdorPPM', 'Soap%', 'Rating', 'OpenComplaints'];
    const rows = facilities.map((f) => {
      const openComp = complaints.filter((c) => c.facilityCode === f.code && c.status !== 'RESOLVED').length;
      return [
        f.code,
        `"${(f.name || '').replace(/"/g, '""')}"`,
        `"${(f.zone || '').replace(/"/g, '""')}"`,
        f.status?.availability || '',
        f.status?.cleanliness || '',
        f.telemetry?.waterLevel ?? '',
        f.telemetry?.odorLevelPpm ?? '',
        f.telemetry?.soapLevel ?? '',
        f.ratings?.average ?? '',
        openComp,
      ].join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Sanity_Management_Audit_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusMessage({ type: 'success', text: 'Downloaded live sanitation telemetry CSV audit report.' });
  };

  // Block builder helpers
  const handleAddBlock = () => {
    setCenterForm((prev) => ({
      ...prev,
      blocks: [
        ...prev.blocks,
        { blockName: `Section ${prev.blocks.length + 1}`, type: 'All-Gender', stallsCount: 2, urinalsCount: 0 },
      ],
    }));
  };

  const handleRemoveBlock = (index) => {
    setCenterForm((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((_, i) => i !== index),
    }));
  };

  const handleBlockChange = (index, field, value) => {
    setCenterForm((prev) => {
      const updated = prev.blocks.map((b, i) => (i === index ? { ...b, [field]: value } : b));
      return { ...prev, blocks: updated };
    });
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      setStatusMessage({ type: 'error', text: 'Geolocation not supported by this browser.' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCenterForm((prev) => ({
          ...prev,
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
        }));
        setStatusMessage({ type: 'success', text: 'Captured live device GPS coordinates into Complex form.' });
      },
      (err) => setStatusMessage({ type: 'error', text: `GPS error: ${err.message}` })
    );
  };

  const openCreateCenterForm = () => {
    setEditingCenterId(null);
    setCenterForm({
      code: '',
      name: '',
      buildingName: '',
      zone: 'Central Ward',
      address: '',
      lat: '16.9942',
      lng: '81.7766',
      blocks: DEFAULT_BLOCKS.map((b) => ({ ...b })),
    });
    setActiveTab('createCenter');
  };

  const openEditCenterForm = (facility) => {
    setEditingCenterId(facility._id);
    setCenterForm({
      code: facility.code || '',
      name: facility.name || '',
      buildingName: facility.buildingName || '',
      zone: facility.zone || 'Central Ward',
      address: facility.address || '',
      lat: String(facility.location?.lat ?? '16.9942'),
      lng: String(facility.location?.lng ?? '81.7766'),
      blocks:
        facility.blocks && facility.blocks.length > 0
          ? facility.blocks.map((b) => ({
              blockName: b.blockName,
              type: b.type || 'All-Gender',
              stallsCount: b.stallsCount ?? 2,
              urinalsCount: b.urinalsCount ?? 0,
            }))
          : DEFAULT_BLOCKS.map((b) => ({ ...b })),
    });
    setActiveTab('createCenter');
  };

  // Submit Complex Create OR Update
  const handleSaveCenter = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        code: centerForm.code || undefined,
        name: centerForm.name,
        buildingName: centerForm.buildingName || 'Main Complex',
        zone: centerForm.zone,
        address: centerForm.address,
        location: {
          lat: parseFloat(centerForm.lat) || 16.9942,
          lng: parseFloat(centerForm.lng) || 81.7766,
        },
        blocks: centerForm.blocks,
      };

      if (editingCenterId) {
        await api.updateFacility(editingCenterId, payload);
        setStatusMessage({ type: 'success', text: `Updated Toilet Complex "${centerForm.name}" in MongoDB.` });
      } else {
        await api.createFacility(payload);
        setStatusMessage({ type: 'success', text: `Toilet Complex "${centerForm.name}" registered with QR placard.` });
      }
      setEditingCenterId(null);
      await loadData();
      setActiveTab('centers');
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to save center' });
    }
  };

  // Submit Lead Creation
  const handleCreateLead = async (e) => {
    e.preventDefault();
    try {
      await api.createLead(leadForm);
      setStatusMessage({ type: 'success', text: `Municipal Lead "${leadForm.name}" created in MongoDB.` });
      setLeadForm({ name: '', email: '', password: '', phone: '', ward: 'Central Ward' });
      await fetchDirectory();
      setActiveTab('leads');
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to create municipal lead' });
    }
  };

  // Submit Worker Creation
  const handleCreateWorker = async (e) => {
    e.preventDefault();
    try {
      await api.createWorker(workerForm);
      setStatusMessage({ type: 'success', text: `Field Sanitation Worker "${workerForm.name}" registered in MongoDB.` });
      setWorkerForm({ name: '', email: '', password: '', phone: '', ward: 'Central Ward' });
      await Promise.all([fetchDirectory(), loadData()]);
      setActiveTab('leads');
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to create field worker' });
    }
  };

  // Toggle single facility allotment for a Lead or Worker
  const handleToggleFacilityAllotment = async (targetUser, facilityId) => {
    try {
      const currentIds = (targetUser.allottedFacilities || []).map((f) => f._id || f);
      const updated = currentIds.includes(facilityId)
        ? currentIds.filter((id) => id !== facilityId)
        : [...currentIds, facilityId];

      await api.allotFacilities({ targetUserId: targetUser._id, facilityIds: updated });
      await Promise.all([fetchDirectory(), loadData()]);
      setStatusMessage({ type: 'success', text: `Updated complex allotment for ${targetUser.name}.` });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Allotment update failed' });
    }
  };

  // Delete Lead or Worker
  const handleDeleteUserAccount = async (targetUser) => {
    if (!window.confirm(`Remove ${targetUser.name} (${targetUser.role}) from database?`)) return;
    try {
      await api.deleteUser(targetUser._id);
      await Promise.all([fetchDirectory(), loadData()]);
      setStatusMessage({ type: 'success', text: `Removed ${targetUser.name} cleanly.` });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Delete failed' });
    }
  };

  // Auth Guard Gate when opening /admin without an ADMIN session
  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto py-8 sm:py-12 px-2 animate-in fade-in duration-300">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
          <div className="bg-gradient-to-br from-slate-900 via-emerald-950 to-teal-950 p-6 sm:p-8 text-white relative">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
                <Lock className="w-6 h-6 text-emerald-300" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
                  Restricted Civic Directorate
                </span>
                <h1 className="text-xl font-black leading-tight mt-0.5">
                  Chief Commissioner Console
                </h1>
              </div>
            </div>
            <p className="text-xs text-slate-300 mt-3 leading-relaxed">
              Sign in with Chief Commissioner Admin credentials to manage complexes, analytics, live IoT alerts, and ward leads.
            </p>
          </div>

          <div className="p-6 sm:p-7 space-y-5">
            {gateError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-bold">
                {gateError}
              </div>
            )}

            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div>
                <span className="font-black text-emerald-900 block">Instant Demo Access</span>
                <span className="notranslate text-[11px] font-mono text-emerald-700" translate="no">
                  admin@swachh.gov.in / admin123
                </span>
              </div>
              <button
                type="button"
                disabled={gateLoading}
                onClick={async () => {
                  setGateLoading(true);
                  setGateError('');
                  try {
                    await quickLoginAs('ADMIN');
                  } catch (err) {
                    setGateError(err.message || 'Sign in failed');
                  } finally {
                    setGateLoading(false);
                  }
                }}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-sm cursor-pointer transition-colors flex items-center justify-center gap-1.5 shrink-0"
              >
                <span>Enter Admin Console</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <form onSubmit={handleGateLogin} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Admin Email</label>
                <input
                  type="email"
                  required
                  value={gateEmail}
                  onChange={(e) => setGateEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={gatePassword}
                  onChange={(e) => setGatePassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={gateLoading}
                className="w-full py-3 bg-slate-900 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md transition-colors cursor-pointer"
              >
                {gateLoading ? 'Verifying Authorization...' : 'Sign In to Directorate'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Filter facilities for Centers Registry tab
  const availableZones = [
    'ALL',
    ...Array.from(
      new Set([
        'Central Ward',
        'North Ward',
        'South Ward',
        'East Ward',
        ...facilities.map((f) => f.zone).filter(Boolean),
      ])
    ),
  ];

  const filteredCenters = facilities.filter((f) => {
    if (centerZoneFilter !== 'ALL' && f.zone !== centerZoneFilter) return false;
    if (
      centerSearch &&
      !f.name?.toLowerCase().includes(centerSearch.toLowerCase()) &&
      !f.code?.toLowerCase().includes(centerSearch.toLowerCase()) &&
      !f.address?.toLowerCase().includes(centerSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const navTabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'alerts', label: 'Alerts & Grievances', icon: BellRing, badge: totalAlertCount, badgeHot: totalAlertCount > 0 },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'map', label: 'GIS Map', icon: MapPin, badge: facilities.length },
    { id: 'iot', label: 'IoT Telemetry', icon: Radio, badge: iotAlertCount, badgeHot: iotAlertCount > 0 },
    { id: 'centers', label: 'Complexes', icon: Building2, badge: facilities.length },
    { id: 'leads', label: 'Leads & Crew', icon: Users, badge: leads.length + workers.length },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-300">
      {/* SIMPLE CLEAN ADMIN HEADER */}
      <div className="bg-white rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                Chief Commissioner Directorate
              </span>
              <span className="hidden xs:inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
            </div>
            <h1 className="text-base sm:text-lg lg:text-xl font-black text-slate-900 mt-0.5 truncate">
              {user?.name || 'Municipal Commissioner (Admin)'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {facilities.length < 4 && (
            <button
              type="button"
              disabled={seedingDemo}
              onClick={handleSeedNetwork}
              className="px-3 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{seedingDemo ? 'Deploying...' : 'Deploy 6 Hubs'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={openCreateCenterForm}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Add Complex</span>
          </button>

          <button
            type="button"
            disabled={refreshing}
            onClick={handleRefreshAll}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl cursor-pointer transition-colors"
            title="Refresh Live Database"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Global Status Banner */}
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

      {/* RESPONSIVE COMMAND NAVIGATION TABS */}
      <div className="bg-white rounded-2xl p-1.5 sm:p-2 border border-slate-200/90 shadow-xs overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-max sm:min-w-0 sm:flex-wrap">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-[13px] font-bold transition-all cursor-pointer flex items-center gap-1.5 sm:gap-2 whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-md shadow-slate-900/15'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : ''}`} />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && (
                  <span
                    className={`notranslate px-1.5 py-0.5 text-[10px] font-black rounded-full ${
                      tab.badgeHot
                        ? 'bg-rose-500 text-white animate-pulse'
                        : isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                    translate="no"
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ============================ TAB 1: OVERVIEW ============================ */}
      {activeTab === 'overview' && (
        <div className="space-y-5 animate-in fade-in duration-300">
          {/* Interactive KPI Cards */}
          <StatsOverview
            facilities={facilities}
            complaints={complaints}
            tasks={tasks}
            staffList={staffList}
            onCardClick={(_, idx) => {
              if (idx === 0 || idx === 1) setActiveTab('centers');
              else if (idx === 2 || idx === 3 || idx === 4) setActiveTab('alerts');
              else if (idx === 5) setActiveTab('iot');
            }}
          />

          {/* Interactive Split Command Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            {/* Live Alerts & Open Grievances Preview */}
            <div className="lg:col-span-6 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${totalAlertCount > 0 ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'}`} />
                    <span>Priority Alerts & Open Grievances</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('alerts')}
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    Manage All ({totalAlertCount}) →
                  </button>
                </div>

                {totalAlertCount === 0 ? (
                  <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900 font-semibold flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>Zero critical alerts or unresolved complaints. All complexes operating optimally.</span>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {facilities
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
                            Restore Sensor
                          </button>
                        </div>
                      ))}

                    {complaints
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
                              ★{c.rating}/5 • {c.issues?.slice(0, 2).join(', ').replace(/_/g, ' ') || 'Sanitation issue'}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => resolveComplaint(c._id, 'Verified & resolved via Admin Console')}
                            className="px-2.5 py-1.5 bg-slate-900 hover:bg-emerald-700 text-white rounded-xl font-bold text-[11px] shrink-0 cursor-pointer"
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
                  onClick={() => setActiveTab('map')}
                  className="py-2 px-3 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5" /> Open GIS Map
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('iot')}
                  className="py-2 px-3 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-800 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Radio className="w-3.5 h-3.5" /> Open IoT Control
                </button>
              </div>
            </div>

            {/* Live Tasks & Quick City Telemetry Card */}
            <div className="lg:col-span-6 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                    <span>Live Sanitation Tasks & Workforce</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('leads')}
                    className="text-xs font-bold text-indigo-700 hover:text-indigo-800 cursor-pointer"
                  >
                    Leads & Crew ({leads.length + workers.length}) →
                  </button>
                </div>

                {tasks.length === 0 ? (
                  <div className="p-5 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500 text-center">
                    No active cleaning tasks logged yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {tasks.slice(0, 3).map((t) => (
                      <div
                        key={t._id}
                        className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col xs:flex-row xs:items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="notranslate font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px]" translate="no">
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
                            className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-[11px] shrink-0 cursor-pointer"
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
                  onClick={() => setActiveTab('analytics')}
                  className="py-2 px-3 bg-slate-900 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <BarChart3 className="w-3.5 h-3.5" /> Executive Analytics
                </button>
                <button
                  type="button"
                  onClick={openCreateCenterForm}
                  className="py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <PlusCircle className="w-3.5 h-3.5" /> Add Complex
                </button>
              </div>
            </div>
          </div>

          {/* Embedded GIS & Analytics Snapshot */}
          <AdminAnalyticsPanel
            facilities={facilities}
            complaints={complaints}
            tasks={tasks}
            leads={leads}
            workers={workers}
            onExportCsv={handleExportCsv}
          />
        </div>
      )}

      {/* ============================ TAB 2: ALERTS & GRIEVANCES ============================ */}
      {activeTab === 'alerts' && (
        <AdminAlertsPanel
          facilities={facilities}
          complaints={complaints}
          tasks={tasks}
          onResolveComplaint={resolveComplaint}
          onDispatchTask={handleDispatchTask}
          onStartTask={startTask}
          onCompleteTask={completeTask}
          onRestoreTelemetry={handleRestoreTelemetry}
          onQuickClean={quickClean}
          onFocusMap={(facility) => {
            setSelectedFacility(facility);
            setActiveTab('map');
          }}
        />
      )}

      {/* ============================ TAB 3: ANALYTICS ============================ */}
      {activeTab === 'analytics' && (
        <AdminAnalyticsPanel
          facilities={facilities}
          complaints={complaints}
          tasks={tasks}
          leads={leads}
          workers={workers}
          onExportCsv={handleExportCsv}
        />
      )}

      {/* ============================ TAB 4: GIS MAP ============================ */}
      {activeTab === 'map' && (
        <AdminGisMapPanel
          facilities={facilities}
          selectedFacility={selectedFacility}
          onSelectFacility={setSelectedFacility}
          onOpenReport={(code) => navigate(`/report/${code}`)}
          onOpenQR={(facility) => setQrModalFacility(facility)}
          onQuickClean={quickClean}
          onDispatchTask={handleDispatchTask}
        />
      )}

      {/* ============================ TAB 5: IOT TELEMETRY HUB ============================ */}
      {activeTab === 'iot' && (
        <IoTSimulatorView
          facilities={facilities}
          onSimulateEvent={simulateEvent}
          onUpdateTelemetry={updateTelemetry}
        />
      )}

      {/* ============================ TAB 6: COMPLEXES REGISTRY ============================ */}
      {activeTab === 'centers' && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm space-y-4 animate-in fade-in duration-300">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900">Registered Public Toilet Complexes</h2>
              <p className="text-xs text-slate-500">
                Full CRUD complex directory backed by MongoDB Atlas with live IoT gauges, QR signage & GIS mapping.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-initial min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={centerSearch}
                  onChange={(e) => setCenterSearch(e.target.value)}
                  placeholder="Search code, name, address..."
                  className="w-full sm:w-56 ps-8 pe-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
              <select
                value={centerZoneFilter}
                onChange={(e) => setCenterZoneFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {availableZones.map((z) => (
                  <option key={z} value={z}>
                    {z === 'ALL' ? 'All Wards' : z}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={openCreateCenterForm}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
              >
                <PlusCircle className="w-4 h-4" /> Add Complex
              </button>
            </div>
          </div>

          {filteredCenters.length === 0 ? (
            <div className="p-8 sm:p-12 bg-slate-50 border border-dashed border-slate-300 rounded-3xl text-center space-y-4 my-2">
              <img
                src="/illustrations/hero_smart_sanitation.jpg"
                alt="No facilities"
                className="h-40 sm:h-48 w-auto mx-auto rounded-2xl object-contain mix-blend-multiply"
              />
              <div className="max-w-md mx-auto">
                <h3 className="text-lg font-black text-slate-900">
                  {facilities.length === 0 ? 'No Toilet Centers Registered Yet' : 'No Matching Complexes Found'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
                  {facilities.length === 0
                    ? 'Register your first complex manually or deploy our 6 smart multi-ward hubs to activate live telemetry and GIS maps.'
                    : 'Clear filters to display all registered complexes.'}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={openCreateCenterForm}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-lg cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Register Toilet Complex</span>
                </button>
                {facilities.length === 0 && (
                  <button
                    type="button"
                    onClick={handleSeedNetwork}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm rounded-2xl shadow-lg cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Deploy 6 Smart Hubs</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {filteredCenters.map((facility) => {
                const blocks =
                  facility.blocks && facility.blocks.length > 0
                    ? facility.blocks
                    : [
                        { blockName: 'Male Section', type: 'Male', stallsCount: 2 },
                        { blockName: 'Female Section', type: 'Female', stallsCount: 2 },
                        { blockName: 'Accessible Unit', type: 'Accessible', stallsCount: 1 },
                      ];

                return (
                  <div
                    key={facility._id}
                    className="p-4 bg-slate-50/80 border border-slate-200 rounded-2xl flex flex-col justify-between hover:border-emerald-300 hover:bg-white transition-all shadow-sm group"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="notranslate font-mono text-xs font-black text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-200" translate="no">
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
                          {facility.status?.cleanliness || 'SATISFACTORY'}
                        </span>
                      </div>

                      <h3 className="font-bold text-slate-900 text-sm mt-2.5 leading-snug group-hover:text-emerald-700 transition-colors">
                        {facility.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                        {facility.zone} • {facility.buildingName || 'Municipal Facility Complex'}
                      </p>
                      <p className="text-xs text-slate-600 mt-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{facility.address}</span>
                      </p>

                      {/* Mini Telemetry Ribbon */}
                      <div className="mt-3 grid grid-cols-3 gap-1.5 bg-white p-2 rounded-xl border border-slate-200/70 text-[11px]">
                        <div className="flex items-center gap-1 font-bold text-sky-700">
                          <Droplets className="w-3 h-3 shrink-0" />
                          <span className="notranslate" translate="no">{facility.telemetry?.waterLevel ?? 85}%</span>
                        </div>
                        <div className="flex items-center gap-1 font-bold text-emerald-700">
                          <Wind className="w-3 h-3 shrink-0" />
                          <span className="notranslate" translate="no">{facility.telemetry?.odorLevelPpm ?? 12} ppm</span>
                        </div>
                        <div className="flex items-center gap-1 font-bold text-amber-700">
                          <Sparkles className="w-3 h-3 shrink-0" />
                          <span className="notranslate" translate="no">{facility.telemetry?.soapLevel ?? 90}%</span>
                        </div>
                      </div>

                      {/* Block Breakout */}
                      <div className="mt-2.5 bg-white p-2.5 rounded-xl border border-slate-200/70">
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                          <Layers className="w-3 h-3 text-emerald-600" />
                          <span>Sections ({blocks.length} Blocks)</span>
                        </div>
                        <div className="space-y-0.5">
                          {blocks.map((b, i) => (
                            <div key={i} className="flex items-center justify-between text-[11px] text-slate-700">
                              <span className="truncate">• {b.blockName}</span>
                              <span className="notranslate text-[10px] text-slate-500 font-mono shrink-0" translate="no">
                                {b.stallsCount || 0}s {b.urinalsCount ? `| ${b.urinalsCount}u` : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-2.5 text-[11px] text-slate-500 space-y-0.5">
                        <div>
                          <span className="font-semibold text-slate-700">Lead: </span>
                          <span>{facility.assignedLead?.name || 'Unassigned'}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-700">Worker: </span>
                          <span>{facility.assignedWorker?.name || facility.assignedStaff?.name || 'Unassigned'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setQrModalFacility(facility)}
                          className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" /> QR
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFacility(facility);
                            setActiveTab('map');
                          }}
                          className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <MapPin className="w-3 h-3" /> Map
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditCenterForm(facility)}
                          className="p-1.5 bg-white hover:bg-blue-50 text-slate-600 hover:text-blue-700 border border-slate-200 rounded-lg cursor-pointer"
                          title="Edit Complex"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteFacility(facility._id)}
                          className="p-1.5 bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700 border border-slate-200 rounded-lg cursor-pointer"
                          title="Delete Complex"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* ============================ TAB 7: LEADS & WORKFORCE ============================ */}
      {activeTab === 'leads' && (
        <div className="space-y-5 animate-in fade-in duration-300">
          {/* Header & Action Buttons */}
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900">Municipal Ward Leads & Field Workforce</h2>
              <p className="text-xs text-slate-500">
                Create officer & worker logins, toggle facility allotments directly against MongoDB, or manage ward teams.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('createLead')}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
              >
                <PlusCircle className="w-4 h-4" /> Create Lead
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('createWorker')}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
              >
                <UserPlus className="w-4 h-4" /> Create Worker
              </button>
            </div>
          </div>

          {/* Ward Leads Grid */}
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                Municipal Ward Leads ({leads.length})
              </h3>
              {loadingDirectory && <span className="text-xs text-slate-400 font-semibold">Syncing...</span>}
            </div>

            {leads.length === 0 ? (
              <div className="p-8 bg-slate-50 border border-dashed border-slate-300 rounded-3xl text-center space-y-3">
                <img
                  src="/illustrations/portal_lead.jpg"
                  alt="No leads"
                  className="h-36 sm:h-44 w-auto mx-auto rounded-2xl object-contain mix-blend-multiply"
                />
                <h4 className="text-base font-black text-slate-900">No Municipal Ward Leads Created Yet</h4>
                <button
                  type="button"
                  onClick={() => setActiveTab('createLead')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" /> Create First Municipal Ward Lead
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {leads.map((lead) => {
                  const allottedIds = (lead.allottedFacilities || []).map((f) => f._id || f);
                  const isEditing = editingAllotmentUserId === lead._id;

                  return (
                    <div
                      key={lead._id}
                      className="p-4 sm:p-5 bg-slate-50/80 border border-slate-200 rounded-2xl flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2.5 py-0.5 text-[10px] font-black uppercase rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                            {lead.ward || 'Central Ward'}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="notranslate text-[11px] font-mono text-slate-400" translate="no">
                              ID: {lead._id.slice(-6).toUpperCase()}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteUserAccount(lead)}
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Remove Lead"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <h4 className="font-bold text-slate-900 text-base mt-2">{lead.name}</h4>
                        <p className="notranslate text-xs text-slate-500" translate="no">{lead.email}</p>
                        <p className="notranslate text-xs text-slate-500" translate="no">{lead.phone || 'Phone not set'}</p>

                        <div className="mt-3 p-3 bg-white border border-slate-200/80 rounded-xl space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                            <span>Allotted Complexes ({allottedIds.length})</span>
                            <button
                              type="button"
                              onClick={() => setEditingAllotmentUserId(isEditing ? null : lead._id)}
                              className="text-indigo-700 hover:underline cursor-pointer"
                            >
                              {isEditing ? 'Done Editing' : 'Edit Allotment'}
                            </button>
                          </div>

                          {isEditing ? (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {facilities.map((f) => {
                                const assigned = allottedIds.includes(f._id);
                                return (
                                  <button
                                    key={f._id}
                                    type="button"
                                    onClick={() => handleToggleFacilityAllotment(lead, f._id)}
                                    className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                                      assigned
                                        ? 'bg-emerald-600 text-white border-emerald-700'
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
                              {lead.allottedFacilities.map((f) => (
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

          {/* Registered Sanitation Field Workers Grid */}
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm space-y-4">
            <h3 className="text-sm sm:text-base font-black text-slate-900">
              Field Sanitation Specialists ({workers.length})
            </h3>

            {workers.length === 0 ? (
              <div className="p-8 bg-slate-50 border border-dashed border-slate-300 rounded-3xl text-center space-y-3">
                <img
                  src="/illustrations/portal_worker.jpg"
                  alt="No workers"
                  className="h-36 w-auto mx-auto rounded-2xl object-contain mix-blend-multiply"
                />
                <h4 className="text-base font-black text-slate-900">No Field Workers Registered Yet</h4>
                <button
                  type="button"
                  onClick={() => setActiveTab('createWorker')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" /> Register First Worker
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {workers.map((w) => {
                  const allottedIds = (w.allottedFacilities || []).map((f) => f._id || f);
                  const isEditing = editingAllotmentUserId === w._id;

                  return (
                    <div
                      key={w._id}
                      className="p-4 bg-slate-50/80 border border-slate-200 rounded-2xl flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="px-2.5 py-0.5 text-[10px] font-black uppercase rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                            {w.ward || 'Field Unit'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteUserAccount(w)}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Remove Worker"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm mt-2">{w.name}</h4>
                        <p className="notranslate text-xs text-slate-500 truncate" translate="no">{w.email}</p>
                        <p className="notranslate text-[11px] text-slate-500 mt-0.5" translate="no">
                          Tasks: {w.workerStats?.tasksCompletedCount || 0} • Avg: {w.workerStats?.avgCleaningDurationMins || 18}m
                        </p>
                      </div>

                      <div className="p-2.5 bg-white border border-slate-200 rounded-xl space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                          <span>Assigned ({allottedIds.length})</span>
                          <button
                            type="button"
                            onClick={() => setEditingAllotmentUserId(isEditing ? null : w._id)}
                            className="text-amber-700 hover:underline cursor-pointer"
                          >
                            {isEditing ? 'Done' : 'Toggle Units'}
                          </button>
                        </div>

                        {isEditing ? (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {facilities.map((f) => {
                              const assigned = allottedIds.includes(f._id);
                              return (
                                <button
                                  key={f._id}
                                  type="button"
                                  onClick={() => handleToggleFacilityAllotment(w, f._id)}
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                                    assigned
                                      ? 'bg-emerald-600 text-white border-emerald-700'
                                      : 'bg-slate-50 text-slate-600 border-slate-200'
                                  }`}
                                >
                                  {assigned ? '✓ ' : '+ '}
                                  {f.code}
                                </button>
                              );
                            })}
                          </div>
                        ) : allottedIds.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {w.allottedFacilities.map((f) => (
                              <span
                                key={f._id || f}
                                className="notranslate px-1.5 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-mono rounded border border-slate-200"
                                translate="no"
                              >
                                {f.code || f}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-400 italic">No units assigned yet.</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================ FORM: CREATE / EDIT COMPLEX ============================ */}
      {activeTab === 'createCenter' && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-sm max-w-3xl mx-auto space-y-5 animate-in fade-in duration-300">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-black text-slate-900">
                {editingCenterId ? 'Edit Public Toilet Complex' : 'Register Public Toilet Complex'}
              </h2>
              <p className="text-xs text-slate-500">
                Configure multi-block sections, GIS coordinates, and generate an official Swachh QR placard.
              </p>
            </div>
            <button
              type="button"
              onClick={handleUseCurrentGps}
              className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <LocateFixed className="w-3.5 h-3.5" /> Capture My GPS
            </button>
          </div>

          <form onSubmit={handleSaveCenter} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Center Name *</label>
                <input
                  type="text"
                  required
                  value={centerForm.name}
                  onChange={(e) => setCenterForm({ ...centerForm, name: e.target.value })}
                  placeholder="e.g. Pushkar Ghat Main Sanitation Hub"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Building / Landmark</label>
                <input
                  type="text"
                  value={centerForm.buildingName}
                  onChange={(e) => setCenterForm({ ...centerForm, buildingName: e.target.value })}
                  placeholder="e.g. Riverfront Concourse Pavilion"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Ward Zone *</label>
                <select
                  value={centerForm.zone}
                  onChange={(e) => setCenterForm({ ...centerForm, zone: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                >
                  <option value="Central Ward">Central Ward</option>
                  <option value="North Ward">North Ward</option>
                  <option value="South Ward">South Ward</option>
                  <option value="East Ward">East Ward</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Custom Code (Optional)</label>
                <input
                  type="text"
                  disabled={Boolean(editingCenterId)}
                  value={centerForm.code}
                  onChange={(e) => setCenterForm({ ...centerForm, code: e.target.value.toUpperCase() })}
                  placeholder="Leave empty for auto-code (TOILET-xxx)"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:bg-white uppercase disabled:opacity-60"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Street Address *</label>
                <input
                  type="text"
                  required
                  value={centerForm.address}
                  onChange={(e) => setCenterForm({ ...centerForm, address: e.target.value })}
                  placeholder="e.g. Godavari Bund Road, Sector 4"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">GIS Latitude *</label>
                <input
                  type="text"
                  required
                  value={centerForm.lat}
                  onChange={(e) => setCenterForm({ ...centerForm, lat: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">GIS Longitude *</label>
                <input
                  type="text"
                  required
                  value={centerForm.lng}
                  onChange={(e) => setCenterForm({ ...centerForm, lng: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            {/* Block Architecture Builder */}
            <div className="pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-emerald-700" /> Complex Blocks & Sub-Sections
                  </h3>
                  <p className="text-xs text-slate-500">Define internal stalls & urinals of this complex.</p>
                </div>
                <button
                  type="button"
                  onClick={handleAddBlock}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg cursor-pointer"
                >
                  + Add Section
                </button>
              </div>

              <div className="space-y-2.5">
                {centerForm.blocks.map((b, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-12 items-center gap-2.5 text-xs"
                  >
                    <input
                      type="text"
                      value={b.blockName}
                      onChange={(e) => handleBlockChange(idx, 'blockName', e.target.value)}
                      placeholder="Section Name"
                      className="sm:col-span-4 w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-slate-800 font-medium"
                    />
                    <select
                      value={b.type}
                      onChange={(e) => handleBlockChange(idx, 'type', e.target.value)}
                      className="sm:col-span-3 w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-slate-800"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Accessible">Accessible</option>
                      <option value="All-Gender">All-Gender</option>
                      <option value="Urinal-Only">Urinal-Only</option>
                    </select>
                    <div className="sm:col-span-4 grid grid-cols-2 gap-2">
                      <div className="flex items-center justify-between gap-1 bg-white px-2 py-1 rounded-lg border border-slate-200">
                        <span className="text-slate-500 text-[11px]">Stalls:</span>
                        <input
                          type="number"
                          min="0"
                          value={b.stallsCount}
                          onChange={(e) => handleBlockChange(idx, 'stallsCount', parseInt(e.target.value, 10) || 0)}
                          className="w-12 px-1 py-0.5 text-center font-mono focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-1 bg-white px-2 py-1 rounded-lg border border-slate-200">
                        <span className="text-slate-500 text-[11px]">Urinals:</span>
                        <input
                          type="number"
                          min="0"
                          value={b.urinalsCount}
                          onChange={(e) => handleBlockChange(idx, 'urinalsCount', parseInt(e.target.value, 10) || 0)}
                          className="w-12 px-1 py-0.5 text-center font-mono focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveBlock(idx)}
                        disabled={centerForm.blocks.length <= 1}
                        className="p-1.5 text-rose-500 hover:text-rose-700 disabled:opacity-30 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  setEditingCenterId(null);
                  setActiveTab('centers');
                }}
                className="px-4 py-2.5 text-slate-600 hover:text-slate-900 text-xs font-bold text-center cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-3 sm:py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-emerald-600/20 cursor-pointer transition-all"
              >
                {editingCenterId ? 'Save Complex Updates' : 'Register Complex & Generate QR'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================ FORM: CREATE LEAD ============================ */}
      {activeTab === 'createLead' && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-sm max-w-xl mx-auto space-y-5 animate-in fade-in duration-300">
          <div>
            <h2 className="text-lg font-black text-slate-900">Create Municipal Ward Lead</h2>
            <p className="text-xs text-slate-500">
              Municipal Leads supervise designated wards and manage field cleaning deployments.
            </p>
          </div>

          <form onSubmit={handleCreateLead} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Lead Name *</label>
              <input
                type="text"
                required
                value={leadForm.name}
                onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                placeholder="e.g. Er. Meenakshi Sundaram"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Official Email *</label>
              <input
                type="email"
                required
                value={leadForm.email}
                onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                placeholder="lead.ward@swachh.gov.in"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Password *</label>
              <input
                type="password"
                required
                value={leadForm.password}
                onChange={(e) => setLeadForm({ ...leadForm, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={leadForm.phone}
                  onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                  placeholder="+91 98111 22233"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Designated Ward *</label>
                <select
                  value={leadForm.ward}
                  onChange={(e) => setLeadForm({ ...leadForm, ward: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white"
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
                onClick={() => setActiveTab('leads')}
                className="px-4 py-2.5 text-slate-600 hover:text-slate-900 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg cursor-pointer"
              >
                Create Municipal Lead
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================ FORM: CREATE WORKER ============================ */}
      {activeTab === 'createWorker' && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-sm max-w-xl mx-auto space-y-5 animate-in fade-in duration-300">
          <div>
            <h2 className="text-lg font-black text-slate-900">Register Field Sanitation Worker</h2>
            <p className="text-xs text-slate-500">
              Create login credentials for a field sanitation specialist to operate duty stopwatches & checklists.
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
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Login Email *</label>
              <input
                type="email"
                required
                value={workerForm.email}
                onChange={(e) => setWorkerForm({ ...workerForm, email: e.target.value })}
                placeholder="worker@swachh.gov.in"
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
                  placeholder="+91 98111 33344"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Assigned Ward *</label>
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
                onClick={() => setActiveTab('leads')}
                className="px-4 py-2.5 text-slate-600 hover:text-slate-900 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg cursor-pointer"
              >
                Register Field Worker
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
