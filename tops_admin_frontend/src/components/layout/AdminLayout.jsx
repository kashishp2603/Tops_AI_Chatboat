import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const getPageTitle = (pathname) => {
    switch (pathname) {
      case '/':
        return 'Overview & Dashboard';
      case '/students':
        return 'Student Directory';
      case '/courses':
        return 'Course Management';
      case '/modules':
        return 'Course Modules';
      case '/registrations':
        return 'Registration Records';
      case '/payments':
        return 'Stripe Payment Transactions';
      case '/reports':
        return 'Financial Reports & Analytics';
      default:
        return 'Admin Portal';
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-100 flex">
      {/* Sidebar navigation */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main content body */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen bg-[#0b0f17]">
        <Navbar
          onOpenSidebar={() => setSidebarOpen(true)}
          pageTitle={getPageTitle(location.pathname)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
