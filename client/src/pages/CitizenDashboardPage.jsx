import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSanitation } from '../context/SanitationContext';
import { useLocationCoords } from '../context/LocationContext';
import { api } from '../services/api';
import QrScannerModal from '../components/QrScannerModal';
import ToiletMap from '../components/ToiletMap';
import {
  FaQrcode,
  FaCamera,
  FaStar,
  FaLocationCrosshairs,
  FaPaperPlane,
  FaMapLocationDot,
  FaClipboardList,
} from 'react-icons/fa6';
import {
  AlertTriangle,
  Layers,
  MapPin,
  CheckCircle2,
  Droplets,
  Wind,
  Sparkles,
  RefreshCw,
  QrCode,
  Search,
  UserCheck,
} from 'lucide-react';

const COMMON_ISSUES = [
  { id: 'NO_WATER', label: 'No Running Water' },
  { id: 'FOUL_ODOR', label: 'Unbearable Odor' },
  { id: 'DIRTY_FLOOR_STALLS', label: 'Dirty Floors & Stalls' },
  { id: 'NO_SOAP_SANITIZER', label: 'Soap Dispenser Empty' },
  { id: 'CLOGGED_FLUSH', label: 'Clogged Flush / Toilet' },
  { id: 'BROKEN_LIGHTING_OR_DOOR', label: 'Broken Door / Lock' },
  { id: 'OVERFLOWING_BIN', label: 'Overflowing Trash Bin' },
];

const VALID_TABS = new Set(['report', 'nearby', 'map', 'tickets']);

export default function CitizenDashboardPage() {
  const navigate = useNavigate();
  const { tab } = useParams();
  const { user, isAuthenticated } = useAuth();
  const {
    facilities,
    complaints: allComplaints,
    loadData,
    setQrModalFacility,
  } = useSanitation();
  const { hasLiveGps, requestLocation, getDistanceToFacility } = useLocationCoords();

  const activeTab = VALID_TABS.has(tab) ? tab : 'report';
  const goToTab = (nextTab) => {
    if (nextTab === 'report') navigate('/citizen');
    else navigate(`/citizen/${nextTab}`);
  };

  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [selectedFacility, setSelectedFacility] = useState(null);
  const [targetBlock, setTargetBlock] = useState('Entire Complex');
  const [rating, setRating] = useState(2);
  const [selectedIssues, setSelectedIssues] = useState(['DIRTY_FLOOR_STALLS']);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const [myComplaints, setMyComplaints] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Nearby filter states
  const [nearbySearch, setNearbySearch] = useState('');
  const [nearbyFilter, setNearbyFilter] = useState('ALL'); // 'ALL' | 'AVAILABLE' | 'ACCESSIBLE'

  useEffect(() => {
    if (facilities.length > 0 && !selectedFacility) {
      setSelectedFacility(facilities[0]);
    }
  }, [facilities, selectedFacility]);

  const fetchMyComplaints = useCallback(async () => {
    try {
      const res = await api.getComplaints(user?._id ? { citizenId: user._id } : {});
      if (res?.success) {
        setMyComplaints(res.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch citizen complaints:', err);
    }
  }, [user?._id]);

  useEffect(() => {
    fetchMyComplaints();
  }, [fetchMyComplaints, allComplaints.length]);

  const handleRefreshAll = async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadData(), fetchMyComplaints()]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleQrDetected = (code) => {
    const matched = facilities.find((f) => f.code?.toUpperCase() === code.toUpperCase());
    if (matched) {
      setSelectedFacility(matched);
      setTargetBlock('Entire Complex');
      setSubmittedTicket(null);
      goToTab('report');
      setTimeout(() => {
        document.getElementById('report-form-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    }
  };

  const toggleIssue = (issueId) => {
    setSelectedIssues((prev) =>
      prev.includes(issueId) ? prev.filter((i) => i !== issueId) : [...prev, issueId]
    );
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!selectedFacility) {
      alert('No public restroom complex has been registered yet. Please check back later.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createComplaint({
        facilityCode: selectedFacility.code,
        targetBlock,
        rating,
        issues: selectedIssues,
        description,
        citizenId: user?._id,
        reporterName: user?.name || 'Citizen User',
        reporterPhone: user?.phone || '',
        reporterEmail: user?.email || '',
      });

      setSubmittedTicket({
        ticketId: res.ticketId,
        facilityName: selectedFacility.name,
        targetBlock,
        task: res.task,
      });

      setDescription('');
      setSelectedIssues([]);
      await Promise.all([fetchMyComplaints(), loadData()]);
    } catch (err) {
      alert(err.message || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  // Nearby facilities sorted by distance
  const sortedNearbyFacilities = useMemo(() => {
    return facilities
      .filter((f) => {
        if (nearbyFilter === 'AVAILABLE' && f.status?.availability !== 'AVAILABLE') return false;
        if (nearbyFilter === 'ACCESSIBLE' && !f.features?.accessible) return false;
        if (nearbySearch) {
          const q = nearbySearch.toLowerCase();
          return (
            f.name?.toLowerCase().includes(q) ||
            f.code?.toLowerCase().includes(q) ||
            f.zone?.toLowerCase().includes(q) ||
            f.address?.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .map((f) => ({
        ...f,
        _dist: getDistanceToFacility(f),
      }))
      .sort((a, b) => (a._dist ?? 9999) - (b._dist ?? 9999));
  }, [facilities, nearbyFilter, nearbySearch, getDistanceToFacility]);

  const blocks =
    selectedFacility?.blocks && selectedFacility.blocks.length > 0
      ? selectedFacility.blocks
      : [
          { blockName: 'Male Section (Stalls & Urinals)' },
          { blockName: 'Female Section' },
          { blockName: 'Divyang / Accessible Stall' },
        ];

  const openTicketCount = myComplaints.filter((c) => c.status !== 'RESOLVED').length;

  const navTabs = [
    { id: 'report', label: 'Scan & Report', icon: FaQrcode },
    { id: 'nearby', label: 'Nearby Toilets', icon: FaLocationCrosshairs, badge: facilities.length },
    { id: 'map', label: 'Live GIS Map', icon: FaMapLocationDot },
    { id: 'tickets', label: 'My Reports', icon: FaClipboardList, badge: openTicketCount, badgeHot: openTicketCount > 0 },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-300">
      {/* SIMPLE CLEAN CITIZEN HEADER */}
      <div className="bg-white rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <FaQrcode className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-purple-800 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                Citizen Portal
              </span>
              <button
                type="button"
                onClick={requestLocation}
                className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200 cursor-pointer transition-colors"
              >
                <FaLocationCrosshairs className="w-2.5 h-2.5" />
                <span>{hasLiveGps ? 'GPS Active' : 'Detect GPS'}</span>
              </button>
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={() => navigate('/login/citizen')}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 px-2 py-0.5 rounded-full border border-purple-200 cursor-pointer transition-colors"
                >
                  <UserCheck className="w-3 h-3" /> Sign In
                </button>
              )}
            </div>

            <h1 className="text-base sm:text-lg lg:text-xl font-black text-slate-900 mt-0.5 truncate">
              <span>Namaste,</span>{' '}
              <span className="notranslate" translate="no">{user?.name || 'Citizen'}</span>!
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsScannerOpen(true)}
            className="flex-1 sm:flex-initial px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <FaCamera className="w-3.5 h-3.5 shrink-0" />
            <span>Scan Toilet QR</span>
          </button>

          <button
            type="button"
            disabled={refreshing}
            onClick={handleRefreshAll}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl cursor-pointer transition-colors"
            title="Refresh Facilities & Grievances"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* QR SCANNER MODAL */}
      <QrScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={handleQrDetected}
      />

      {/* ROUTE-SYNCED CITIZEN NAVIGATION TABS */}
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
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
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

      {/* SUCCESS TICKET RECEIPT CARD */}
      {submittedTicket && (
        <div className="p-5 sm:p-6 bg-emerald-50 border-2 border-emerald-300 rounded-2xl sm:rounded-3xl animate-in zoom-in-95 duration-200">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-200 px-2.5 py-0.5 rounded-full">
                Report Dispatched Successfully
              </span>
              <h2 className="text-lg font-black text-slate-900 mt-1">
                Ticket <span className="notranslate" translate="no">#{submittedTicket.ticketId}</span> Created
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Facility: <span className="font-bold">{submittedTicket.facilityName}</span> • Section:{' '}
                <span className="font-bold">{submittedTicket.targetBlock}</span>
              </p>
              <p className="text-xs text-emerald-800 font-semibold mt-2">
                ✓ A sanitation maintenance task has been automatically dispatched to the on-duty specialist.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSubmittedTicket(null)}
              className="text-slate-400 hover:text-slate-700 font-bold text-xs cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* ============================ TAB 1: SCAN & REPORT ============================ */}
      {activeTab === 'report' && (
        <div id="report-form-section" className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 animate-in fade-in duration-300">
          {/* LEFT 2 COLS: GRIEVANCE FORM */}
          <div className="lg:col-span-2 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-7 border border-slate-200/90 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
                  <span>Report Cleanliness or Issue</span>
                </h2>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Instant feedback dispatches automated maintenance to the complex's duty worker.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsScannerOpen(true)}
                className="px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 text-xs font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <FaQrcode className="w-3.5 h-3.5" /> Scan Placard
              </button>
            </div>

            <form onSubmit={handleSubmitReport} className="space-y-5">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-1.5">
                  1. Select Public Toilet Complex *
                </label>
                <select
                  value={selectedFacility?.code || ''}
                  onChange={(e) => {
                    const f = facilities.find((item) => item.code === e.target.value);
                    setSelectedFacility(f);
                  }}
                  disabled={facilities.length === 0}
                  className="w-full px-3.5 py-3 bg-slate-50 border border-slate-300 rounded-xl sm:rounded-2xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-purple-500 focus:bg-white disabled:opacity-60"
                >
                  {facilities.length === 0 ? (
                    <option value="">No toilet complexes registered yet</option>
                  ) : (
                    facilities.map((f) => {
                      const dist = getDistanceToFacility(f);
                      return (
                        <option key={f._id} value={f.code}>
                          {f.code} — {f.name} {dist ? `(${dist} km)` : `(${f.zone})`}
                        </option>
                      );
                    })
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-purple-600" />
                  <span>2. Target Section / Block</span>
                </label>
                <select
                  value={targetBlock}
                  onChange={(e) => setTargetBlock(e.target.value)}
                  className="w-full px-3.5 py-3 bg-slate-50 border border-slate-300 rounded-xl sm:rounded-2xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-purple-500 focus:bg-white"
                >
                  <option value="Entire Complex">Entire Sanitation Complex (All Sections)</option>
                  {blocks.map((b, i) => (
                    <option key={i} value={b.blockName}>
                      {b.blockName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-1.5">
                  3. Hygiene Rating *
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-0.5 cursor-pointer transition-transform hover:scale-125"
                      >
                        <FaStar
                          className={`w-7 h-7 sm:w-8 sm:h-8 ${
                            star <= rating ? 'text-amber-400 drop-shadow-sm' : 'text-slate-200'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="text-xs sm:text-sm font-extrabold text-slate-800">
                    {rating === 1
                      ? '1/5 — Critical / Unusable'
                      : rating === 2
                      ? '2/5 — Needs Cleaning'
                      : rating === 3
                      ? '3/5 — Average'
                      : rating === 4
                      ? '4/5 — Good'
                      : '5/5 — Pristine'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-2">
                  4. Specific Cleanliness Issues
                </label>
                <div className="grid grid-cols-1 xs:grid-cols-2 sm:flex sm:flex-wrap gap-2">
                  {COMMON_ISSUES.map((issue) => {
                    const isSelected = selectedIssues.includes(issue.id);
                    return (
                      <button
                        key={issue.id}
                        type="button"
                        onClick={() => toggleIssue(issue.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer text-left sm:text-center ${
                          isSelected
                            ? 'bg-rose-50 text-rose-800 border-rose-300 shadow-xs font-extrabold'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {isSelected ? '✓ ' : '+ '}
                        {issue.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-1.5">
                  5. Observations (Optional)
                </label>
                <textarea
                  rows="3"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Wash basin tap leaking, floor wet, soap dispenser empty."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm text-slate-900 focus:ring-2 focus:ring-purple-500 focus:bg-white resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !selectedFacility}
                className="w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 text-white font-black text-sm sm:text-base rounded-2xl shadow-lg shadow-purple-700/20 flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-50"
              >
                <FaPaperPlane className="w-4 h-4" />
                <span>{submitting ? 'Dispatching Grievance...' : 'Submit Report & Dispatch Cleaning'}</span>
              </button>
            </form>
          </div>

          {/* RIGHT COL: SELECTED COMPLEX SNAPSHOT */}
          <div className="space-y-4">
            {selectedFacility ? (
              <div className="bg-white rounded-2xl sm:rounded-3xl p-5 border border-slate-200/90 shadow-sm space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="notranslate font-mono text-xs font-black text-purple-900 bg-purple-100 border border-purple-200 px-2.5 py-1 rounded-lg" translate="no">
                    {selectedFacility.code}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">{selectedFacility.zone}</span>
                </div>

                <div>
                  <h3 className="font-black text-slate-900 text-base leading-snug">{selectedFacility.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{selectedFacility.address}</span>
                  </p>
                </div>

                {/* Live Hygiene Telemetry Gauges */}
                <div className="grid grid-cols-3 gap-2 p-2.5 bg-slate-50 rounded-2xl border border-slate-200/80 text-center text-xs">
                  <div>
                    <Droplets className="w-3.5 h-3.5 text-sky-600 mx-auto" />
                    <span className="notranslate font-black text-slate-900 block mt-0.5" translate="no">
                      {selectedFacility.telemetry?.waterLevel ?? 90}%
                    </span>
                    <span className="text-[10px] text-slate-500">Water</span>
                  </div>
                  <div>
                    <Wind className="w-3.5 h-3.5 text-emerald-600 mx-auto" />
                    <span className="notranslate font-black text-slate-900 block mt-0.5" translate="no">
                      {selectedFacility.telemetry?.odorLevelPpm ?? 12} ppm
                    </span>
                    <span className="text-[10px] text-slate-500">Air</span>
                  </div>
                  <div>
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 mx-auto" />
                    <span className="notranslate font-black text-slate-900 block mt-0.5" translate="no">
                      {selectedFacility.telemetry?.soapLevel ?? 85}%
                    </span>
                    <span className="text-[10px] text-slate-500">Soap</span>
                  </div>
                </div>

                {getDistanceToFacility(selectedFacility) !== null && (
                  <div className="p-2.5 bg-purple-50 rounded-xl border border-purple-200 flex items-center justify-between text-xs">
                    <span className="text-purple-800 font-semibold flex items-center gap-1.5">
                      <FaLocationCrosshairs className="w-3.5 h-3.5 text-purple-600" /> Distance
                    </span>
                    <span className="notranslate font-mono font-bold text-purple-950" translate="no">
                      {getDistanceToFacility(selectedFacility)} km away
                    </span>
                  </div>
                )}

                {selectedFacility.qrCodeData && (
                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-center">
                    <img
                      src={selectedFacility.qrCodeData}
                      alt={selectedFacility.code}
                      className="w-28 h-28 mx-auto rounded-lg"
                    />
                    <p className="text-[10px] text-slate-400 mt-1 font-mono">Official Entrance Placard</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm text-center space-y-3">
                <img
                  src="/illustrations/gis_map_showcase.jpg"
                  alt="No facility mapped"
                  className="h-32 sm:h-40 w-auto mx-auto rounded-2xl object-contain mix-blend-multiply"
                />
                <h3 className="text-base font-bold text-slate-800">No Restroom Selected</h3>
                <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                  Scan a QR placard or browse Nearby Toilets to select a complex.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================ TAB 2: NEARBY RESTROOMS FINDER ============================ */}
      {activeTab === 'nearby' && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm space-y-4 animate-in fade-in duration-300">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900">
                Nearby Sanitized Public Restrooms ({sortedNearbyFacilities.length})
              </h2>
              <p className="text-xs text-slate-500">
                Sorted automatically by closest GPS distance with real-time clean &amp; water readiness telemetry.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-initial min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={nearbySearch}
                  onChange={(e) => setNearbySearch(e.target.value)}
                  placeholder="Search ghat, ward, street..."
                  className="w-full sm:w-52 ps-8 pe-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'AVAILABLE', label: 'Open Clean' },
                  { id: 'ACCESSIBLE', label: 'Divyang Access' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNearbyFilter(opt.id)}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                      nearbyFilter === opt.id ? 'bg-purple-600 text-white' : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
            {sortedNearbyFacilities.map((f) => (
              <div
                key={f._id}
                className="p-4 bg-slate-50/80 border border-slate-200 rounded-2xl flex flex-col justify-between hover:bg-white hover:border-purple-300 transition-all shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="notranslate font-mono text-xs font-black px-2 py-0.5 rounded-lg bg-purple-100 text-purple-900 border border-purple-200" translate="no">
                      {f.code}
                    </span>
                    {f._dist !== null && (
                      <span className="notranslate text-[11px] font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full" translate="no">
                        {f._dist} km away
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 mt-2">{f.name}</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">{f.zone} • {f.address}</p>

                  <div className="mt-3 grid grid-cols-3 gap-1.5 bg-white p-2 rounded-xl border border-slate-200/70 text-center text-[11px]">
                    <div className="font-bold text-emerald-700">★ {f.ratings?.average || 4.6}</div>
                    <div className="notranslate font-bold text-sky-700" translate="no">💧 {f.telemetry?.waterLevel ?? 90}%</div>
                    <div className="notranslate font-bold text-emerald-700" translate="no">💨 {f.telemetry?.odorLevelPpm ?? 12} ppm</div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFacility(f);
                      goToTab('report');
                    }}
                    className="flex-1 py-2 px-3 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors"
                  >
                    Report Feedback
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrModalFacility(f)}
                    className="p-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl cursor-pointer"
                    title="Show Placard QR"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================ TAB 3: LIVE GIS MAP ============================ */}
      {activeTab === 'map' && (
        <div className="animate-in fade-in duration-300">
          <ToiletMap
            facilities={facilities}
            selectedFacility={selectedFacility}
            onSelectFacility={setSelectedFacility}
            onOpenReport={(code) => handleQrDetected(code)}
            onOpenQR={(facility) => setQrModalFacility(facility)}
          />
        </div>
      )}

      {/* ============================ TAB 4: MY REPORTS & TRACKING ============================ */}
      {activeTab === 'tickets' && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm space-y-4 animate-in fade-in duration-300">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900">
                My Submitted Reports &amp; Dispatch Status ({myComplaints.length})
              </h2>
              <p className="text-xs text-slate-500">
                Real-time ticket status synchronized with field sanitation workers via MongoDB &amp; WebSockets.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            {myComplaints.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <p className="text-sm font-black text-slate-800">No Active Reports</p>
                <p className="text-xs text-slate-500">Submitted cleanliness reports will be tracked in real time here.</p>
              </div>
            ) : (
              myComplaints.map((c) => (
                <div
                  key={c._id}
                  className="p-4 bg-slate-50/80 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="notranslate font-mono text-xs font-bold text-slate-900 bg-white border border-slate-200 px-2.5 py-1 rounded-lg shrink-0" translate="no">
                      {c.ticketId}
                    </span>
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-slate-900 truncate">{c.facilityName}</h4>
                      <p className="text-xs text-slate-600 mt-0.5">
                        <span className="font-semibold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 mr-2 inline-block mb-1 sm:mb-0">
                          Section: {c.targetBlock || 'Entire Center'}
                        </span>
                        <span>{c.issues?.join(', ').replace(/_/g, ' ') || 'Cleanliness Grievance'}</span>
                      </p>
                      {c.resolutionNotes && (
                        <p className="text-[11px] text-emerald-800 font-semibold mt-1">
                          ✓ Resolution: {c.resolutionNotes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/70">
                    <div className="sm:text-right text-xs">
                      <span className="block text-slate-400 text-[10px]">Duty Sanitizer</span>
                      <span className="font-semibold text-slate-800">{c.assignedWorkerName || 'Dispatched'}</span>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        c.status === 'RESOLVED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
