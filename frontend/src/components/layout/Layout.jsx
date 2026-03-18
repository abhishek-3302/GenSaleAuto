import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Logo from '../Logo';
import Footer from '../Footer';
import { 
  LayoutDashboard, 
  Users, 
  Zap, 
  Settings, 
  Menu, 
  X,
  LogOut,
  ChevronDown,
  Kanban,
  Plus,
  Search,
  MessageSquare,
  FileText
} from 'lucide-react';

const NavItem = ({ to, icon: Icon, label }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
        isActive
          ? 'bg-blue-500/10 text-blue-400 border-l-4 border-blue-400'
          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
      }`
    }
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </NavLink>
);

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-md"
      >
        {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-primary z-40 transform transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <div className="p-6 border-b border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full"></div>
              <Logo size="sm" className="relative" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">LeadGen</h1>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest">Engine</p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-700/50">
            <p className="text-xs text-slate-500">Genware Technologies</p>
          </div>
        </div>

        <nav className="p-4 space-y-1">
          <NavItem to="/dashboard" icon={LayoutDashboard} label="Dashboard" />
          <NavItem to="/pipeline" icon={Kanban} label="Pipeline" />
          <NavItem to="/leads" icon={Users} label="Leads" />
          <NavItem to="/add-lead" icon={Plus} label="Add Lead" />
          <NavItem to="/scraper" icon={Search} label="Scraper" />
          <NavItem to="/messages" icon={MessageSquare} label="Messages" />
          <NavItem to="/ai-actions" icon={Zap} label="AI Actions" />
          <NavItem to="/quotation-ai" icon={FileText} label="Quotation AI" />
          <NavItem to="/automation" icon={Zap} label="Automation" />
          <NavItem to="/settings" icon={Settings} label="Settings" />
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-800">
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 text-left">
                <p className="text-white text-sm font-medium">{user?.name}</p>
                <p className="text-slate-400 text-xs">{user?.email}</p>
              </div>
              <ChevronDown size={16} className="text-slate-400" />
            </button>

            {userMenuOpen && (
              <div className="absolute bottom-full left-0 right-0 mb-2 bg-slate-800 rounded-lg shadow-lg overflow-hidden">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 p-3 text-red-400 hover:bg-slate-700 transition-colors"
                >
                  <LogOut size={18} />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="lg:ml-64 min-h-screen flex flex-col">
        <div className="p-6 pt-16 lg:pt-6 flex-1">
          <Outlet />
        </div>
        <Footer />
      </main>
    </div>
  );
};

export default Layout;
