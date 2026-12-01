import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import EmblemOfIndia from '../../components/gov/EmblemOfIndia';
import SwachhBharatLogo from '../../components/gov/SwachhBharatLogo';
import {
  FaBuildingColumns,
  FaLock,
  FaEnvelope,
  FaArrowRight,
  FaShieldHalved,
  FaArrowLeft,
} from 'react-icons/fa6';

export default function LeadLoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await login(email, password);
      if (res.user.role !== 'MUNICIPAL_LEAD' && res.user.role !== 'ADMIN') {
        setError(`This portal is for Municipal Leads & Supervisors. You are signed in as ${res.user.role}.`);
        return;
      }
      navigate('/lead');
    } catch (err) {
      setError(err.message || 'Invalid Municipal Lead Credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-6 animate-in fade-in duration-300">
      <div className="mb-3">
        <Link
          to="/portal"
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 font-semibold transition-colors"
        >
          <FaArrowLeft className="w-3 h-3" /> Back to Portals
        </Link>
      </div>

      <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden relative">
        {/* 3px Tricolor Ribbon */}
        <div className="h-1 w-full flex">
          <div className="flex-1 bg-[#FF9933]" />
          <div className="flex-1 bg-[#FFFFFF]" />
          <div className="flex-1 bg-[#138808]" />
        </div>

        {/* Official Header */}
        <div className="p-6 sm:p-7 bg-gradient-to-b from-blue-50 via-white to-white border-b border-slate-100 text-center">
          <div className="flex items-center justify-center gap-3 mb-2">
            <EmblemOfIndia className="h-10 w-auto" variant="gold" />
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-600/20">
              <FaBuildingColumns className="w-6 h-6" />
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-blue-800 bg-blue-100 px-3 py-1 rounded-full inline-flex items-center gap-1.5 border border-blue-300">
            <FaShieldHalved className="w-3 h-3" /> Sanity Management • Municipal Ward Lead Portal
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
            Municipal Ward Lead Portal
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Ward toilet complexes oversight, worker deployment & grievance resolution
          </p>

          {/* Interactive Illustration + Animated Telemetry Badge */}
          <div className="mt-4 pt-3 border-t border-blue-100 flex items-center justify-center gap-4">
            <img
              src="/illustrations/portal_lead.jpg"
              alt="Municipal Lead Illustration"
              className="h-20 w-auto rounded-2xl object-contain mix-blend-multiply"
            />
            <img
              src="/illustrations/iot_radar_telemetry.gif"
              alt="Zonal Telemetry Radar"
              className="h-12 w-12 rounded-xl border border-blue-200 shadow-xs object-cover"
            />
          </div>
        </div>

        {/* Official Access Notice & Demo Fill */}
        <div className="p-4 bg-blue-50/70 border-b border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex items-start gap-2.5">
            <FaShieldHalved className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <div>
              <span className="block font-bold text-blue-950 text-xs">Municipal Officer Access:</span>
              <span className="notranslate text-blue-800 font-mono text-[11px] font-bold break-all" translate="no">saipavan@gmail.com / lead123</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setEmail('saipavan@gmail.com');
              setPassword('lead123');
            }}
            className="w-full sm:w-auto px-3 py-1.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            Auto Fill
          </button>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-7 space-y-4 sm:space-y-5">
          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-sm text-red-700 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-slate-800 uppercase tracking-wide mb-2">
              Municipal Officer Email ID
            </label>
            <div className="relative">
              <FaEnvelope className="w-4 h-4 text-slate-400 absolute start-4 top-4" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="lead.ward@swachh.gov.in"
                className="w-full ps-11 pe-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-800 uppercase tracking-wide mb-2">
              Officer Security Password
            </label>
            <div className="relative">
              <FaLock className="w-4 h-4 text-slate-400 absolute start-4 top-4" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full ps-11 pe-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-black text-base rounded-2xl shadow-xl shadow-blue-600/20 flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <span>Authenticating...</span>
            ) : (
              <>
                <span>Access Municipal Lead Console</span>
                <FaArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="p-4 bg-slate-50 border-t border-slate-100 text-center text-xs text-slate-500">
          Zonal Officer Duty Access • Municipal Corporation
        </div>
      </div>
    </div>
  );
}

