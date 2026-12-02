import React, { useState, Component } from 'react';
import { 
  Shield, Activity, Crosshair, Sparkles, GitBranch, 
  Terminal, AlertTriangle, RefreshCw, Radio, Layers, Radar
} from 'lucide-react';
import Overview from './pages/Overview';
import Detection from './pages/Detection';
import Threats from './pages/Threats';
import Drift from './pages/Drift';
import AttackFinder from './pages/AttackFinder';

// React Error Boundary to prevent any white screen
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Dashboard caught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-6">
          <div className="max-w-md w-full p-6 rounded-2xl bg-white border border-red-200 shadow-xl text-center space-y-4">
            <div className="p-3 bg-red-50 text-red-600 rounded-full w-fit mx-auto border border-red-200">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Console Rendering Issue</h2>
            <p className="text-xs text-slate-500 font-mono">
              {this.state.error?.message || "An unexpected error occurred while rendering this view."}
            </p>
            <button
              onClick={() => { this.setState({ hasError: false }); window.location.reload(); }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 mx-auto transition-colors shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Reload Interface
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function MainApp() {
  const [activeTab, setActiveTab] = useState('finder');
  const [m1CsvFlows, setM1CsvFlows] = useState([]);
  const [m1CsvFileName, setM1CsvFileName] = useState('');
  const [selectedM3FlowId, setSelectedM3FlowId] = useState(null);

  // Smart API Base URL:
  // Automatically strips any trailing slashes to avoid 404 errors (e.g. //stats)
  const getApiBase = () => {
    let base = import.meta.env.VITE_API_BASE;
    if (!base && typeof window !== 'undefined') {
      const host = window.location.hostname;
      if (host === 'localhost' || host === '127.0.0.1') {
        base = 'http://127.0.0.1:8000';
      } else {
        base = 'https://cloud-ids-backend.onrender.com';
      }
    }
    return (base || 'https://cloud-ids-backend.onrender.com').trim().replace(/\/+$/, '');
  };
  const apiBase = getApiBase();

  const navItems = [
    { id: 'finder', label: 'Traffic Collection & Preprocessing', icon: Radar, tag: 'M1' },
    { id: 'detection', label: 'ML Intrusion Detection', icon: Crosshair, tag: 'M2' },
    { id: 'threats', label: 'Explainable AI & Threats', icon: Sparkles, tag: 'M3' },
    { id: 'drift', label: 'Concept Drift & Adaptation', icon: GitBranch, tag: 'M4' },
    { id: 'overview', label: 'Dataset & Trained Models', icon: Activity, tag: 'M5' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-50 to-indigo-50/40 text-slate-800 antialiased font-sans selection:bg-indigo-500/20 selection:text-indigo-700">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md px-6 py-3.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center space-x-3.5">
          <div className="p-2 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900 uppercase font-mono">
              Sentinel IDS
            </h1>
          </div>
        </div>

        {/* Global Controls */}
        <div className="flex items-center space-x-2.5">
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono text-xs font-semibold shadow-xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>ONLINE</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex flex-col md:flex-row max-w-7xl mx-auto px-4 sm:px-6 py-6 gap-6">
        {/* Navigation Sidebar */}
        <aside className="w-full md:w-72 shrink-0 space-y-1">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 px-3 py-1 font-bold">
            Security Modules
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25 font-bold'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900 border border-transparent hover:border-slate-200 hover:shadow-xs'
                }`}
              >
                <div className="flex items-center space-x-2.5 text-left">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                  <span className="leading-tight">{item.label}</span>
                </div>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                  isActive ? 'bg-white/20 text-white font-medium' : 'bg-slate-100 text-slate-500 border border-slate-200/80 font-medium'
                }`}>
                  {item.tag}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Tab Content Area */}
        <main className="flex-1 min-w-0">
          {activeTab === 'overview' && <Overview apiBase={apiBase} />}
          {activeTab === 'finder' && (
            <AttackFinder
              apiBase={apiBase}
              m1CsvFlows={m1CsvFlows}
              m1CsvFileName={m1CsvFileName}
              onCsvLoaded={(flows, name) => {
                setM1CsvFlows(flows);
                setM1CsvFileName(name);
              }}
            />
          )}
          {activeTab === 'detection' && (
            <Detection
              apiBase={apiBase}
              m1CsvFlows={m1CsvFlows}
              m1CsvFileName={m1CsvFileName}
              onInspectInM3={(flowId) => {
                setSelectedM3FlowId(flowId || null);
                setActiveTab('threats');
              }}
            />
          )}
          {activeTab === 'threats' && (
            <Threats apiBase={apiBase} selectedFlowId={selectedM3FlowId} />
          )}
          {activeTab === 'drift' && <Drift apiBase={apiBase} />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
