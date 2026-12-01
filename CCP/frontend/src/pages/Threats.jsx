import React, { useState, useEffect } from 'react';
import {
  ShieldAlert, Sparkles, ChevronRight,
  BarChart2, FileText
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  Tooltip, Cell
} from 'recharts';

export default function Threats({ apiBase, selectedFlowId = null }) {
  const [alerts, setAlerts] = useState([]);
  const [globalImportance, setGlobalImportance] = useState([]);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [filter, setFilter] = useState('All');

  const apiUrl = (path) => `${(apiBase || '').replace(/\/+$/, '')}/${(path || '').replace(/^\/+/, '')}`;

  const fetchAlerts = () => {
    fetch(apiUrl(`alerts?limit=25&risk_level=${filter}`))
      .then(r => r.ok ? r.text() : null)
      .then(text => {
        if (text) {
          try {
            const data = JSON.parse(text);
            if (data && data.alerts) {
              setAlerts(data.alerts);
              if (selectedFlowId) {
                const match = data.alerts.find((a) => a.flow_id === selectedFlowId);
                if (match) {
                  setSelectedAlert(match);
                } else {
                  fetch(apiUrl(`alerts/${encodeURIComponent(selectedFlowId)}`))
                    .then((r) => (r.ok ? r.json() : null))
                    .then((al) => {
                      if (al && al.flow_id) setSelectedAlert(al);
                    })
                    .catch(() => {});
                }
              } else if (data.alerts.length > 0 && !selectedAlert) {
                setSelectedAlert(data.alerts[0]);
              }
            }
          } catch (e) {
            console.warn("Alerts parse error:", e);
          }
        }
      })
      .catch(e => {
        console.warn("Alerts fetch error:", e);
      });
  };

  useEffect(() => {
    fetchAlerts();
    fetch(apiUrl('explain/global'))
      .then(r => r.ok ? r.text() : null)
      .then(text => {
        if (text) {
          try {
            const data = JSON.parse(text);
            if (data && data.ranking) setGlobalImportance(data.ranking);
          } catch {}
        }
      })
      .catch(console.warn);
  }, [apiBase, filter, selectedFlowId]);

  const shapChartData = selectedAlert?.top_features ? selectedAlert.top_features.map(f => ({
    name: f.feature,
    impact: f.shap_value,
    direction: f.direction,
    raw: f.raw_value
  })) : [];

  return (
    <div className="space-y-5">
      {/* Clean M3 Header */}
      <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <Sparkles className="w-4 h-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider font-mono">
            M3: Explainable AI &amp; Threat Analysis
          </h2>
        </div>
        <span className="text-[10px] font-mono px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
          SHAP TreeExplainer
        </span>
      </div>

      {/* Selected Alert Explainability Card */}
      {selectedAlert ? (
        <div className="p-5 rounded-xl bg-white border border-indigo-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                selectedAlert.risk_level === 'High' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                selectedAlert.risk_level === 'Medium' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}>
                {selectedAlert.risk_level} Risk
              </span>
              <span className="font-mono text-xs font-bold text-indigo-600">
                {selectedAlert.flow_id}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-slate-600">
                Risk: <strong className="text-rose-600">{selectedAlert.risk_score}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-slate-600">
                Anomaly: <strong className="text-purple-600">{selectedAlert.anomaly_score}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold">
                {selectedAlert.simulated_action}
              </span>
            </div>
          </div>

          {/* Readable Full Natural Language Explanation */}
          <div className="p-3.5 rounded-lg bg-indigo-50/70 border border-indigo-200/70 flex items-start gap-2.5">
            <FileText className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <p className="text-xs font-mono text-slate-800 leading-relaxed font-medium">
              {selectedAlert.alert_text || `Flow ${selectedAlert.flow_id}: ${selectedAlert.risk_level} risk (${selectedAlert.risk_score}).`}
            </p>
          </div>

          {/* Local SHAP Waterfall Bar Chart with Non-Clipping YAxis */}
          <div className="pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <BarChart2 className="w-3.5 h-3.5 text-indigo-600" />
                Local SHAP Feature Contributions
              </h4>
              <span className="text-[10px] font-mono text-slate-500">
                Red = Increases Risk &nbsp;|&nbsp; Green = Reduces Risk
              </span>
            </div>

            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={shapChartData} layout="vertical" margin={{ left: 10, right: 25, top: 5, bottom: 5 }}>
                  <XAxis type="number" stroke="#94a3b8" fontSize={10} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={185} stroke="#475569" fontSize={10} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', color: '#0f172a', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '11px', fontFamily: 'monospace' }}
                    formatter={(val, name, props) => [
                      `SHAP: ${val} (Raw: ${props.payload.raw}, ${props.payload.direction})`,
                      'Impact'
                    ]}
                  />
                  <Bar dataKey="impact" radius={[0, 4, 4, 0]}>
                    {shapChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.impact >= 0 ? '#e11d48' : '#059669'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-8 rounded-xl bg-white border border-slate-200/90 text-center text-slate-500 font-mono text-xs shadow-xs">
          No alert selected yet. Inject an attack or click <strong>Check M1 CSV</strong> in <strong>M2</strong>, then click <strong>Explain</strong>.
        </div>
      )}

      {/* Full-Width Threat Alert Ledger */}
      <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center space-x-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono">
              Threat Alert Ledger
            </h3>
          </div>

          <div className="flex items-center gap-1 text-[10px] font-mono">
            {['All', 'High', 'Medium'].map(lvl => (
              <button
                key={lvl}
                onClick={() => setFilter(lvl)}
                className={`px-2.5 py-1 rounded transition-colors ${
                  filter === lvl
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 font-medium'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px] font-mono">
            <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Flow ID</th>
                <th className="py-2.5 px-3">Severity</th>
                <th className="py-2.5 px-3">Risk Score</th>
                <th className="py-2.5 px-3">Anomaly</th>
                <th className="py-2.5 px-3">Defense Action</th>
                <th className="py-2.5 px-3">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {alerts.length > 0 ? (
                alerts.slice(0, 8).map((al, idx) => (
                  <tr
                    key={idx}
                    onClick={() => setSelectedAlert(al)}
                    className={`cursor-pointer transition-colors ${
                      selectedAlert?.flow_id === al.flow_id
                        ? 'bg-indigo-50/80 border-l-2 border-indigo-600'
                        : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="py-2.5 px-3 text-indigo-600 font-bold">{al.flow_id}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        al.risk_level === 'High' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                        al.risk_level === 'Medium' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                        'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}>
                        {al.risk_level}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 font-semibold">{al.risk_score}</td>
                    <td className="py-2.5 px-3 text-purple-600 font-semibold">{al.anomaly_score}</td>
                    <td className="py-2.5 px-3 text-emerald-700 font-semibold">{al.simulated_action}</td>
                    <td className="py-2.5 px-3 text-indigo-600 flex items-center gap-1 font-semibold">
                      View SHAP <ChevronRight className="w-3 h-3" />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400 font-mono">
                    No threat alerts found for filter: {filter}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Global SHAP Feature Importance (Clean 2-Column Grid) */}
      <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono flex items-center gap-1.5">
            <BarChart2 className="w-3.5 h-3.5 text-purple-600" />
            Global Feature Importance
          </h3>
          <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">Mean |SHAP|</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 font-mono">
          {globalImportance.slice(0, 8).map((feat, i) => (
            <div key={i} className="text-[11px]">
              <div className="flex justify-between text-slate-500 mb-1">
                <span className="text-slate-700 font-medium">{feat.feature}</span>
                <span className="text-indigo-600 font-bold">{feat.importance.toFixed(4)}</span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-indigo-600 h-full rounded-full"
                  style={{ width: `${Math.min(100, feat.importance * 350)}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
