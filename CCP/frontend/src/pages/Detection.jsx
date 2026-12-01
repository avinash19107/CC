import React from 'react';
import { Crosshair } from 'lucide-react';
import OrbitThreatLoop from '../components/OrbitThreatLoop';

export default function Detection({ apiBase, m1CsvFlows = [], m1CsvFileName = '', onInspectInM3 }) {
  return (
    <div className="space-y-5">
      {/* M2 Header */}
      <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs flex items-center space-x-2.5">
        <Crosshair className="w-4 h-4 text-indigo-600" />
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider font-mono">
          M2: Intrusion Detection &amp; Live Attack Interceptor
        </h2>
      </div>

      {/* Animated Circle Dataset Orbit + Check M1 CSV + Side Random-IP Severity Injection */}
      <OrbitThreatLoop
        apiBase={apiBase}
        m1CsvFlows={m1CsvFlows}
        m1CsvFileName={m1CsvFileName}
        onInspectInM3={onInspectInM3}
      />
    </div>
  );
}
