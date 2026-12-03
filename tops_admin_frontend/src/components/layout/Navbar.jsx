import React from 'react';
import { Menu, Shield, ExternalLink, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Navbar({ onOpenSidebar, pageTitle = 'Dashboard' }) {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="h-16 bg-[#0d131f] border-b border-slate-800/80 sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 shadow-sm">
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-base sm:text-lg font-bold text-white tracking-tight leading-tight">
            {pageTitle}
          </h1>
          <p className="text-[11px] text-slate-400 font-medium hidden sm:block">TOPS Technologies Management System</p>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        {/* API status badge */}
        <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>FastAPI Live</span>
        </div>

        {/* Admin profile pill */}
        <div className="flex items-center gap-2.5 pl-3 border-l border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-400 font-bold text-xs flex items-center justify-center uppercase">
            {admin?.full_name ? admin.full_name.charAt(0) : 'A'}
          </div>
          <div className="hidden md:block text-left">
            <span className="block text-xs font-bold text-slate-200 leading-tight">
              {admin?.full_name || 'Admin'}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400">
              <Shield className="w-2.5 h-2.5 text-blue-400" />
              Verified Administrator
            </span>
          </div>

          <button
            onClick={handleLogout}
            title="Log out"
            aria-label="Log out of admin session"
            className="p-1.5 ml-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800/80 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
