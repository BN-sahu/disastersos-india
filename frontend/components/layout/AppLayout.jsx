'use client';
import Sidebar from './Sidebar';
import TopNav from './TopNav';

export default function AppLayout({ children }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      {/* lg:ml-60 matches the desktop sidebar width; on mobile the sidebar is a slide-over so no margin */}
      <div className="flex-1 lg:ml-60 flex flex-col transition-all duration-300">
        <TopNav />
        <main className="flex-1 p-4 lg:p-6 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
