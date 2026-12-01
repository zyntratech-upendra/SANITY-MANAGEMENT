import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLocationCoords } from '../context/LocationContext';
import { useLanguage } from '../context/LanguageContext';
import SanitationHeroIllustration from '../components/gov/SanitationHeroIllustration';
import SwachhBharatLogo from '../components/gov/SwachhBharatLogo';
import DigitalIndiaLogo from '../components/gov/DigitalIndiaLogo';
import EmblemOfIndia from '../components/gov/EmblemOfIndia';
import {
  FaUserShield,
  FaBuildingColumns,
  FaBroom,
  FaQrcode,
  FaArrowRight,
  FaLocationCrosshairs,
  FaShieldHalved,
  FaMapLocationDot,
  FaTowerBroadcast,
  FaStar,
  FaCircleCheck,
  FaLanguage,
} from 'react-icons/fa6';

export default function PortalGatewayPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const { coords, hasLiveGps, requestLocation } = useLocationCoords();
  const { setIsModalOpen, activeLanguage } = useLanguage();

  const portals = [
    {
      id: 'admin',
      role: 'ADMIN',
      title: 'Chief Commissioner Admin Portal',
      subtitle: 'RMC & RTIH Executive Command',
      description: 'Register city public toilet complexes, allocate zones, configure smart sensors, supervise municipal leads, and ensure urban sanitation compliance.',
      icon: FaUserShield,
      color: 'emerald',
      loginRoute: '/login/admin',
      badge: 'RMC Directorate',
      accessBadge: 'admin@swachh.gov.in / admin123',
      illustration: '/illustrations/portal_admin.jpg',
      gif: '/illustrations/iot_radar_telemetry.gif',
    },
    {
      id: 'lead',
      role: 'MUNICIPAL_LEAD',
      title: 'Municipal Ward Lead Portal',
      subtitle: 'Municipal Zonal Ward Supervision',
      description: 'Supervise allotted ward sanitation blocks, dispatch rapid cleaning teams, and oversee citizen grievance resolutions in real time.',
      icon: FaBuildingColumns,
      color: 'blue',
      loginRoute: '/login/lead',
      badge: 'Zonal Lead Officer',
      accessBadge: 'saipavan@gmail.com / lead123',
      illustration: '/illustrations/portal_lead.jpg',
      gif: '/illustrations/iot_radar_telemetry.gif',
    },
    {
      id: 'worker',
      role: 'WORKER',
      title: 'Sanitation Worker Duty App',
      subtitle: 'Field Operations & Rapid Cleaning',
      description: 'Run live cleaning stopwatches, complete 5-point toilet inspection checklists, replenish consumables, and keep facilities pristine.',
      icon: FaBroom,
      color: 'amber',
      loginRoute: '/login/worker',
      badge: 'Field Duty Crew',
      accessBadge: 'worker@gmail.com / worker123',
      illustration: '/illustrations/portal_worker.jpg',
      gif: '/illustrations/worker_dispatch.gif',
    },
    {
      id: 'citizen',
      role: 'CITIZEN',
      title: 'Citizen & Public Hygiene Portal',
      subtitle: 'Public Restroom QR Grievances & Navigation',
      description: 'Scan public toilet placards, find nearest clean restrooms via GPS, submit cleanliness ratings, and view city hygiene facilities.',
      icon: FaQrcode,
      color: 'purple',
      loginRoute: '/login/citizen',
      badge: 'Public Citizen Access',
      accessBadge: 'Open Citizen Registration',
      illustration: '/illustrations/portal_citizen.jpg',
      gif: '/illustrations/scanner_laser.gif',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto py-1 sm:py-2 space-y-5 sm:space-y-6 animate-in fade-in duration-300">
      {/* Official Government Hero Section with unDraw Vector Illustration */}
      <div className="bg-gradient-to-br from-white via-slate-50 to-emerald-50/40 rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 border border-slate-200/90 shadow-sm relative overflow-hidden">
        {/* Tricolor Accent Top Line */}
        <div className="absolute top-0 left-0 right-0 h-1 flex">
          <div className="flex-1 bg-[#FF9933]" />
          <div className="flex-1 bg-[#FFFFFF]" />
          <div className="flex-1 bg-[#138808]" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-center pt-1">
          {/* Left Hero Column */}
          <div className="lg:col-span-7 space-y-3.5 sm:space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-emerald-900 bg-emerald-100 px-2.5 sm:px-3 py-1 rounded-full border border-emerald-300 inline-flex items-center gap-1.5 shadow-xs">
                <FaShieldHalved className="w-3.5 h-3.5 text-emerald-700 shrink-0" /> Swachh Bharat Mission (Urban 2.0)
              </span>
              <span className="text-[10px] sm:text-xs text-amber-900 font-bold bg-amber-100/80 px-2.5 py-0.5 rounded-full border border-amber-300">
                Municipal Smart Sanitation Initiative
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-slate-900 leading-tight tracking-tight">
              <span className="text-emerald-700 block text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight">
                Smart Public Sanitation & Restroom Monitoring Platform
              </span>
              <span className="block text-base sm:text-2xl lg:text-3xl text-slate-700 font-extrabold mt-1.5">
                Civic Hygiene Intelligence, IoT Odor Telemetry & Rapid Worker Dispatch
              </span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium max-w-xl">
              An AI- and IoT-enabled civic intelligence infrastructure connecting citizens, municipal ward supervisors, and rapid-response sanitation specialists through QR grievances, IoT odor telemetry, and automated task dispatch across urban transit hubs and civic wards.
            </p>

            {/* Quick Action Pills, Language Switcher & GPS Status */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
              <div className="bg-white border border-slate-200 px-3.5 py-2 rounded-2xl flex items-center justify-between sm:justify-start gap-2.5 shadow-xs text-xs">
                <div className="flex items-center gap-2">
                  <FaLocationCrosshairs className={`w-4 h-4 shrink-0 ${hasLiveGps ? 'text-emerald-600' : 'text-amber-500'}`} />
                  <div>
                    <span className="block text-[10px] font-extrabold uppercase text-slate-400">
                      {hasLiveGps ? 'Live GPS Active' : 'Municipal Civic Center'}
                    </span>
                    <span className="notranslate font-mono font-bold text-slate-900 text-xs" translate="no">
                      {coords.lat.toFixed(4)}° N, {coords.lng.toFixed(4)}° E
                    </span>
                  </div>
                </div>
                {!hasLiveGps && (
                  <button
                    onClick={requestLocation}
                    className="ml-1 px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors shrink-0"
                  >
                    Sync GPS
                  </button>
                )}
              </div>

              <Link
                to="/map"
                className="px-4 py-2.5 sm:py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold rounded-2xl flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors"
              >
                <FaMapLocationDot className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Explore City Restrooms Map</span>
              </Link>

              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="notranslate px-4 py-2.5 sm:py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs sm:text-sm font-bold rounded-2xl flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors"
                translate="no"
              >
                <FaLanguage className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Translate ({activeLanguage.native})</span>
              </button>
            </div>
          </div>

          {/* Right Hero Column: unDraw Vector Illustration */}
          <div className="lg:col-span-5 flex justify-center">
            <SanitationHeroIllustration className="w-full max-w-[280px] sm:max-w-sm lg:max-w-md h-auto" />
          </div>
        </div>
      </div>

      {/* 4 Separate Portal Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {portals.map((portal) => {
          const Icon = portal.icon;
          const isCurrentUserRole = user?.role === portal.role;

          return (
            <div
              key={portal.id}
              onClick={() => navigate(portal.loginRoute)}
              className="card-interactive group bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-7 border border-slate-200/90 hover:border-emerald-500 shadow-xs hover:shadow-xl cursor-pointer flex flex-col justify-between relative overflow-hidden transition-all duration-300"
            >
              <div className="flex items-start justify-between gap-3 sm:gap-4">
                <div
                  className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-white shadow-md transition-all duration-300 group-hover:scale-105 shrink-0 ${
                    portal.color === 'emerald'
                      ? 'bg-gradient-to-br from-emerald-600 to-teal-700 shadow-emerald-600/25'
                      : portal.color === 'blue'
                      ? 'bg-gradient-to-br from-blue-600 to-indigo-700 shadow-blue-600/25'
                      : portal.color === 'amber'
                      ? 'bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-600/25'
                      : 'bg-gradient-to-br from-purple-600 to-violet-700 shadow-purple-600/25'
                  }`}
                >
                  <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>

                <div className="flex flex-col items-end min-w-0">
                  <span
                    className={`text-[10px] sm:text-[11px] font-black uppercase tracking-wider px-2.5 sm:px-3 py-1 rounded-full text-right ${
                      portal.color === 'emerald'
                        ? 'bg-emerald-100 text-emerald-800'
                        : portal.color === 'blue'
                        ? 'bg-blue-100 text-blue-800'
                        : portal.color === 'amber'
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-purple-100 text-purple-800'
                    }`}
                  >
                    {portal.badge}
                  </span>
                  {isCurrentUserRole && (
                    <span className="text-[10px] sm:text-[11px] text-emerald-700 font-extrabold mt-1.5 flex items-center gap-1 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      <FaCircleCheck className="w-3 h-3" /> Active Session
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <span className="text-[10px] sm:text-[11px] font-extrabold text-slate-400 uppercase tracking-widest block">
                  {portal.subtitle}
                </span>
                <h3 className="text-lg sm:text-xl lg:text-2xl font-black text-slate-900 mt-1 group-hover:text-emerald-700 transition-colors leading-tight">
                  {portal.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed font-medium">
                  {portal.description}
                </p>
              </div>

              {/* Custom Sanitation Illustration & Animated Telemetry GIF Preview */}
              <div className="mt-4 p-2.5 sm:p-3 bg-gradient-to-r from-slate-50/90 via-white to-slate-50/70 rounded-2xl border border-slate-200/80 flex items-center justify-between gap-3 group-hover:border-emerald-200 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={portal.illustration}
                    alt={portal.title}
                    className="h-16 sm:h-20 w-auto max-w-[130px] sm:max-w-[155px] rounded-xl object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105 shrink-0"
                    loading="lazy"
                  />
                  <div className="min-w-0 hidden xs:block">
                    <span className="block text-[11px] font-extrabold text-slate-700 truncate">
                      Live Civic Module
                    </span>
                    <span className="block text-[10px] font-medium text-slate-500 truncate">
                      Real-Time Sync
                    </span>
                  </div>
                </div>
                <img
                  src={portal.gif}
                  alt={`${portal.title} Live Animation`}
                  className="h-12 w-12 sm:h-14 sm:w-14 rounded-xl border border-slate-200 shadow-xs object-cover shrink-0"
                  loading="lazy"
                />
              </div>

              <div className="mt-4 sm:mt-5 pt-3.5 border-t border-slate-100 flex flex-col xs:flex-row xs:items-center justify-between gap-2 text-xs sm:text-sm font-bold text-slate-700">
                <span className="text-slate-500 text-xs font-medium flex items-center gap-1.5 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                  <span className="notranslate text-slate-700 font-semibold truncate" translate="no">{portal.accessBadge}</span>
                </span>
                <span
                  className={`flex items-center gap-1.5 text-xs sm:text-sm font-black transition-all group-hover:translate-x-1 shrink-0 ${
                    portal.color === 'emerald'
                      ? 'text-emerald-700'
                      : portal.color === 'blue'
                      ? 'text-blue-700'
                      : portal.color === 'amber'
                      ? 'text-amber-700'
                      : 'text-purple-700'
                  }`}
                >
                  <span>Enter Portal</span>
                  <FaArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

