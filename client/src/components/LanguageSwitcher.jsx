import React, { useState, useMemo } from 'react';
import { useLanguage, INDIAN_LANGUAGES } from '../context/LanguageContext';
import { FaLanguage, FaMagnifyingGlass, FaXmark, FaCheck, FaGlobe, FaRotateLeft } from 'react-icons/fa6';

export default function LanguageSwitcher({ variant = 'navbar' }) {
  const { activeLanguage, currentLang, changeLanguage, isModalOpen, setIsModalOpen } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLanguages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return INDIAN_LANGUAGES;
    return INDIAN_LANGUAGES.filter(
      (lang) =>
        lang.name.toLowerCase().includes(q) ||
        lang.native.toLowerCase().includes(q) ||
        lang.region.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const groups = ['Primary', 'Popular', 'Regional', 'Scheduled & Heritage', 'North-East Regional'];

  return (
    <>
      {/* Trigger Button (notranslate keeps selector clean across translations) */}
      {variant === 'drawer' ? (
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="notranslate w-full py-2.5 px-3 bg-white border border-slate-200 hover:border-emerald-400 rounded-xl flex items-center justify-between text-xs text-slate-700 hover:text-emerald-800 transition-colors shadow-2xs cursor-pointer"
          translate="no"
        >
          <span className="flex items-center gap-2 font-bold">
            <FaLanguage className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>Language / भाषा:</span>
          </span>
          <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-extrabold text-[11px]">
            {activeLanguage.native}
          </span>
        </button>
      ) : variant === 'footer' ? (
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="notranslate w-full py-2.5 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 flex items-center justify-between transition-colors cursor-pointer"
          translate="no"
        >
          <span className="flex items-center gap-2">
            <FaGlobe className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-semibold">All-India Website Translator:</span>
          </span>
          <span className="font-bold text-emerald-300 flex items-center gap-1.5">
            <span>{activeLanguage.native}</span>
            <span className="text-[10px] text-slate-400">({activeLanguage.name})</span>
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="notranslate flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-emerald-50/90 hover:bg-emerald-100 border border-emerald-200/90 rounded-xl text-xs font-bold text-emerald-900 cursor-pointer transition-all active:scale-95 shrink-0 shadow-2xs"
          title="Translate Website (All 22 Indian Languages + English)"
          aria-label="Select Website Language"
          translate="no"
        >
          <FaLanguage className="w-4 h-4 text-emerald-700 shrink-0" />
          <span className="hidden sm:inline max-w-[82px] truncate font-extrabold">
            {activeLanguage.native}
          </span>
          <span className="sm:hidden font-extrabold uppercase text-[10px]">
            {activeLanguage.code.split('-')[0]}
          </span>
        </button>
      )}

      {/* Full-Screen / Centered All-India Languages Picker Modal */}
      {isModalOpen && (
        <div
          className="notranslate fixed inset-0 z-[1250] flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200"
          translate="no"
        >
          <div
            className="absolute inset-0"
            onClick={() => setIsModalOpen(false)}
          />

          <div className="relative bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh] sm:max-h-[85vh] animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">
            {/* Tricolor Top Strip */}
            <div className="h-1 w-full flex shrink-0">
              <div className="flex-1 bg-[#FF9933]" />
              <div className="flex-1 bg-[#FFFFFF]" />
              <div className="flex-1 bg-[#138808]" />
            </div>

            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-md shrink-0">
                  <FaLanguage className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                    All-India Language Translator
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate">
                    All {INDIAN_LANGUAGES.length - 1} Indian Languages + English
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {currentLang !== 'en' && (
                  <button
                    type="button"
                    onClick={() => changeLanguage('en')}
                    className="px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-[11px] font-bold text-slate-700 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <FaRotateLeft className="w-3 h-3" />
                    <span className="hidden sm:inline">Reset English</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-200 transition-colors cursor-pointer"
                  aria-label="Close language selector"
                >
                  <FaXmark className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Search Input */}
            <div className="p-3 sm:p-4 bg-white border-b border-slate-100 shrink-0">
              <div className="relative">
                <FaMagnifyingGlass className="w-3.5 h-3.5 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search language or state (e.g., Telugu, हिन्दी, Tamil, Bhojpuri, Urdu...)"
                  className="w-full ps-9 pe-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white font-medium"
                  autoFocus
                />
              </div>
            </div>

            {/* Scrollable Language Grid */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 bg-slate-50/40">
              {filteredLanguages.length === 0 ? (
                <div className="text-center py-10 text-xs sm:text-sm text-slate-500">
                  No matching Indian language found for "{searchQuery}".
                </div>
              ) : (
                groups.map((groupName) => {
                  const groupItems = filteredLanguages.filter((l) => l.group === groupName);
                  if (groupItems.length === 0) return null;

                  return (
                    <div key={groupName} className="space-y-2.5">
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1">
                        {groupName} ({groupItems.length})
                      </div>
                      <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {groupItems.map((lang) => {
                          const isSelected = currentLang === lang.code;
                          return (
                            <button
                              key={lang.code}
                              type="button"
                              onClick={() => changeLanguage(lang.code)}
                              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                                isSelected
                                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-md shadow-emerald-700/20'
                                  : 'bg-white hover:bg-emerald-50/70 text-slate-800 border-slate-200 hover:border-emerald-400 shadow-2xs'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className={`text-sm font-black truncate ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                                  {lang.native}
                                </div>
                                <div className={`text-[11px] font-bold truncate ${isSelected ? 'text-emerald-100' : 'text-slate-600'}`}>
                                  {lang.name}
                                </div>
                                <div className={`text-[10px] truncate mt-0.5 ${isSelected ? 'text-emerald-200' : 'text-slate-400'}`}>
                                  {lang.region}
                                </div>
                              </div>
                              {isSelected && (
                                <FaCheck className="w-4 h-4 text-white shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="p-3 sm:p-4 bg-white border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
              <span>Digital India • Multilingual Civic Accessibility</span>
              <span className="font-mono font-bold text-emerald-700">{INDIAN_LANGUAGES.length} Languages</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
