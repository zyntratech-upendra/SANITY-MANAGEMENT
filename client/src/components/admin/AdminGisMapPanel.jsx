import React from 'react';
import ToiletMap from '../ToiletMap';
import {
  MapPin,
  Droplets,
  Wind,
  Sparkles,
  QrCode,
  CheckCircle2,
  Send,
  Users,
} from 'lucide-react';

export default function AdminGisMapPanel({
  facilities = [],
  selectedFacility,
  onSelectFacility,
  onOpenReport,
  onOpenQR,
  onQuickClean,
  onDispatchTask,
}) {
  const active = selectedFacility || facilities[0] || null;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 animate-in fade-in duration-300">
      {/* Main Interactive GIS Canvas */}
      <div className="xl:col-span-8">
        <ToiletMap
          facilities={facilities}
          selectedFacility={active}
          onSelectFacility={onSelectFacility}
          onOpenReport={onOpenReport}
          onOpenQR={onOpenQR}
        />
      </div>

      {/* Facility Command Inspector Sidebar */}
      <div className="xl:col-span-4 space-y-4">
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <span>GIS Node Inspector</span>
            </h3>
            {active && (
              <span className="notranslate font-mono text-[11px] font-black px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200" translate="no">
                {active.code}
              </span>
            )}
          </div>

          {!active ? (
            <div className="p-6 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
              <img
                src="/illustrations/gis_map_showcase.jpg"
                alt="No facility selected"
                className="h-32 w-auto mx-auto rounded-xl object-contain mix-blend-multiply"
              />
              <p className="text-xs font-bold text-slate-700">No Facilities Plotted Yet</p>
              <p className="text-[11px] text-slate-500">Register a complex or load the smart network to inspect nodes on the GIS map.</p>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div>
                <h4 className="font-black text-slate-900 text-base leading-snug">{active.name}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{active.address}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    {active.zone}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                      active.status?.availability === 'AVAILABLE'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : active.status?.availability === 'MAINTENANCE_REQUIRED'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {active.status?.availability}
                  </span>
                </div>
              </div>

              {/* Telemetry Snapshot */}
              <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 p-2.5 rounded-2xl border border-slate-200/80">
                <div>
                  <Droplets className="w-3.5 h-3.5 text-sky-600 mx-auto mb-0.5" />
                  <div className="notranslate text-xs font-black text-slate-900" translate="no">
                    {active.telemetry?.waterLevel ?? 85}%
                  </div>
                  <div className="text-[10px] text-slate-500">Water</div>
                </div>
                <div>
                  <Wind className="w-3.5 h-3.5 text-emerald-600 mx-auto mb-0.5" />
                  <div className="notranslate text-xs font-black text-slate-900" translate="no">
                    {active.telemetry?.odorLevelPpm ?? 12} PPM
                  </div>
                  <div className="text-[10px] text-slate-500">Odor</div>
                </div>
                <div>
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 mx-auto mb-0.5" />
                  <div className="notranslate text-xs font-black text-slate-900" translate="no">
                    {active.telemetry?.soapLevel ?? 90}%
                  </div>
                  <div className="text-[10px] text-slate-500">Soap</div>
                </div>
              </div>

              {/* Assignments */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/70 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-blue-600" /> Ward Lead:
                  </span>
                  <span className="font-bold text-slate-800">{active.assignedLead?.name || 'Unassigned'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Field Crew:</span>
                  <span className="font-bold text-slate-800">
                    {active.assignedWorker?.name || active.assignedStaff?.name || 'Unassigned'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">GPS Coordinates:</span>
                  <span className="notranslate font-mono text-[11px] text-slate-700" translate="no">
                    {active.location?.lat?.toFixed(4)}, {active.location?.lng?.toFixed(4)}
                  </span>
                </div>
              </div>

              {/* Quick Command Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onQuickClean(active)}
                  className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verify Clean
                </button>
                <button
                  type="button"
                  onClick={() => onOpenQR(active)}
                  className="py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <QrCode className="w-3.5 h-3.5" /> Placard QR
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onDispatchTask({
                      facilityCode: active.code,
                      title: `[GIS Dispatch] Inspection & Sanitation — ${active.name}`,
                      type: 'CLEANING',
                      priority: 'HIGH',
                      notes: 'Dispatched from Admin GIS Map Inspector.',
                    })
                  }
                  className="col-span-2 py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Send className="w-3.5 h-3.5" /> Dispatch Sanitation Inspection Task
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Quick Node Selector List */}
        {facilities.length > 0 && (
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 border border-slate-200/90 shadow-sm space-y-2 max-h-[280px] overflow-y-auto">
            <div className="text-[11px] font-black uppercase tracking-wider text-slate-400 px-1">
              Jump To Complex ({facilities.length})
            </div>
            {facilities.map((f) => (
              <button
                key={f._id}
                type="button"
                onClick={() => onSelectFacility(f)}
                className={`w-full text-left p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 cursor-pointer transition-all ${
                  active?._id === f._id
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold'
                    : 'bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate font-bold">{f.name}</div>
                  <div className="text-[10px] text-slate-500">{f.zone}</div>
                </div>
                <span className="notranslate font-mono text-[10px] font-black px-2 py-0.5 rounded bg-white border border-slate-200 shrink-0" translate="no">
                  {f.code}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
