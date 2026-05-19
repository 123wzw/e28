import { BrowserRouter as Router, Routes, Route, Link, useLocation } from "react-router-dom";
import { Dashboard } from "@/pages/Dashboard";
import { TraceDetail } from "@/pages/TraceDetail";
import { FunctionList } from "@/pages/FunctionList";
import { PredictionDashboard } from "@/pages/PredictionDashboard";
import { Home, List, Activity, Brain } from "lucide-react";

function NavBar() {
  const location = useLocation();
  
  const navItems = [
    { path: '/', icon: Home, label: 'Dashboard' },
    { path: '/functions', icon: List, label: 'Functions' },
    { path: '/prediction', icon: Brain, label: 'AI Prediction' }
  ];

  return (
    <nav className="bg-slate-900/80 backdrop-blur border-b border-slate-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center h-16 gap-8">
          <div className="flex items-center gap-2">
            <Activity size={24} className="text-cyan-400" />
            <span className="font-bold text-lg">Serverless Monitor</span>
          </div>
          <div className="flex gap-1">
            {navItems.map(item => (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  location.pathname === item.path
                    ? 'bg-cyan-500/20 text-cyan-400'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <item.icon size={18} />
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default function App() {
  return (
    <Router>
      <NavBar />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/trace/:traceId" element={<TraceDetail />} />
        <Route path="/functions" element={<FunctionList />} />
        <Route path="/prediction" element={<PredictionDashboard />} />
      </Routes>
    </Router>
  );
}
