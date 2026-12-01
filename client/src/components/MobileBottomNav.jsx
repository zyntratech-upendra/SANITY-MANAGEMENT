import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSanitation } from '../context/SanitationContext';
import {
  FaBuildingColumns,
  FaMapLocationDot,
  FaQrcode,
  FaClipboardList,
  FaUserShield,
  FaChartLine,
  FaRadio,
  FaBroom,
  FaClock,
  FaUsers,
  FaGaugeHigh,
  FaLocationCrosshairs,
} from 'react-icons/fa6';

export default function MobileBottomNav() {
  const { user, role, isAuthenticated } = useAuth();
  const { complaints, tasks } = useSanitation();
  const { pathname } = useLocation();

  const openComplaintsCount = complaints.filter((c) => c.status !== 'RESOLVED').length;
  const pendingTasksCount = tasks.filter((t) => t.status !== 'COMPLETED').length;

  const getConfig = () => {
    if (isAuthenticated && user) {
      switch (role) {
        case 'ADMIN':
          return {
            accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
            dot: 'bg-emerald-600',
            items: [
              { path: '/admin', label: 'Console', icon: FaUserShield, end: true },
              { path: '/complaints', label: 'Alerts', icon: FaClipboardList, badge: openComplaintsCount },
              { path: '/command', label: 'Analytics', icon: FaChartLine },
              { path: '/map', label: 'GIS Map', icon: FaMapLocationDot },
              { path: '/iot', label: 'IoT', icon: FaRadio },
            ],
          };
        case 'MUNICIPAL_LEAD':
          return {
            accent: 'text-blue-700 bg-blue-50 border-blue-200',
            dot: 'bg-blue-600',
            items: [
              { path: '/lead', label: 'Overview', icon: FaGaugeHigh, end: true },
              { path: '/lead/alerts', label: 'Alerts', icon: FaClipboardList, badge: openComplaintsCount },
              { path: '/lead/analytics', label: 'Stats', icon: FaChartLine },
              { path: '/lead/map', label: 'GIS Map', icon: FaMapLocationDot },
              { path: '/lead/workers', label: 'Crew', icon: FaUsers },
            ],
          };
        case 'WORKER':
          return {
            accent: 'text-amber-800 bg-amber-50 border-amber-200',
            dot: 'bg-amber-600',
            items: [
              { path: '/worker', label: 'Tasks', icon: FaBroom, end: true, badge: pendingTasksCount },
              { path: '/worker/centers', label: 'Centers', icon: FaBuildingColumns },
              { path: '/worker/map', label: 'Route', icon: FaMapLocationDot },
              { path: '/worker/history', label: 'History', icon: FaClock },
            ],
          };
        case 'CITIZEN':
          return {
            accent: 'text-purple-700 bg-purple-50 border-purple-200',
            dot: 'bg-purple-600',
            items: [
              { path: '/citizen', label: 'Report', icon: FaQrcode, end: true },
              { path: '/citizen/nearby', label: 'Nearby', icon: FaLocationCrosshairs },
              { path: '/citizen/map', label: 'GIS Map', icon: FaMapLocationDot },
              { path: '/citizen/tickets', label: 'My Reports', icon: FaClipboardList },
              { path: '/kiosk', label: 'Kiosk', icon: FaQrcode },
            ],
          };
        default:
          break;
      }
    }

    // If guest is browsing /citizen routes, show citizen mobile tabs + Portals
    if (pathname.startsWith('/citizen')) {
      return {
        accent: 'text-purple-700 bg-purple-50 border-purple-200',
        dot: 'bg-purple-600',
        items: [
          { path: '/citizen', label: 'Report', icon: FaQrcode, end: true },
          { path: '/citizen/nearby', label: 'Nearby', icon: FaLocationCrosshairs },
          { path: '/citizen/map', label: 'GIS Map', icon: FaMapLocationDot },
          { path: '/citizen/tickets', label: 'My Reports', icon: FaClipboardList },
          { path: '/portal', label: 'Portals', icon: FaBuildingColumns },
        ],
      };
    }

    // Default Public / Gateway / Map / Login Mobile Bottom Nav
    return {
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      dot: 'bg-emerald-600',
      items: [
        { path: '/portal', label: 'Portals', icon: FaBuildingColumns },
        { path: '/map', label: 'GIS Map', icon: FaMapLocationDot },
        { path: '/kiosk', label: 'Scan QR', icon: FaQrcode },
        { path: '/citizen', label: 'Citizen', icon: FaClipboardList },
      ],
    };
  };

  const config = getConfig();

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-[1100] bg-white/95 backdrop-blur-lg border-t border-slate-200/90 shadow-[0_-6px_24px_rgba(15,23,42,0.08)] pb-[env(safe-area-inset-bottom)]"
    >
      <div
        className="grid items-center px-1.5 py-1.5 gap-1"
        style={{ gridTemplateColumns: `repeat(${config.items.length}, minmax(0, 1fr))` }}
      >
        {config.items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all border ${
                  isActive
                    ? `${config.accent} font-black shadow-2xs`
                    : 'border-transparent text-slate-500 hover:text-slate-900 font-semibold'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="relative flex items-center justify-center">
                    <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />
                    {item.badge > 0 && (
                      <span
                        className="notranslate -top-1.5 -end-2.5 absolute min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center shadow-xs"
                        translate="no"
                      >
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full">
                    {item.label}
                  </span>
                  {isActive && (
                    <span className={`w-4 h-0.5 rounded-full mt-0.5 ${config.dot}`} />
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
