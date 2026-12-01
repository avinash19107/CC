import React, { useState, useEffect } from 'react';
import {
  Radar, Upload, AlertTriangle, CheckCircle2, FileSpreadsheet,
  ChevronLeft, ChevronRight, Database
} from 'lucide-react';

const REQUIRED_FEATURES = [
  "Destination Port", "Flow Duration", "Total Fwd Packets", "Total Backward Packets",
  "Total Length of Fwd Packets", "Total Length of Bwd Packets", "Fwd Packet Length Max",
  "Fwd Packet Length Min", "Fwd Packet Length Mean", "Bwd Packet Length Max",
  "Bwd Packet Length Min", "Bwd Packet Length Mean", "Flow Bytes/s", "Flow Packets/s",
  "Flow IAT Mean", "Flow IAT Max", "Fwd IAT Mean", "Bwd IAT Mean",
  "FIN Flag Count", "SYN Flag Count", "RST Flag Count", "PSH Flag Count",
  "ACK Flag Count", "URG Flag Count", "Protocol"
];

export default function AttackFinder({ apiBase, m1CsvFlows = [], m1CsvFileName = '', onCsvLoaded }) {
  const [scanError, setScanError] = useState(null);
  const [csvResults, setCsvResults] = useState([]);
  const [csvStats, setCsvStats] = useState(null);
  const [csvScanning, setCsvScanning] = useState(false);

  // Trained Dataset Browser state
  const [datasetRows, setDatasetRows] = useState([]);
  const [datasetCols, setDatasetCols] = useState([]);
  const [datasetTotal, setDatasetTotal] = useState(300055);
  const [filteredTotal, setFilteredTotal] = useState(300055);
  const [attackTypes, setAttackTypes] = useState([]);
  const [selectedAttackType, setSelectedAttackType] = useState('All');
  const [offset, setOffset] = useState(0);
  const [datasetLoading, setDatasetLoading] = useState(true);
  const limit = 25;

  const apiUrl = (path) => `${(apiBase || '').replace(/\/+$/, '')}/${(path || '').replace(/^\/+/, '')}`;

  const fetchDatasetPage = async (pageOffset, atkType) => {
    setDatasetLoading(true);
    try {
      const url = apiUrl(`ingest/dataset?offset=${pageOffset}&limit=${limit}&attack_type=${encodeURIComponent(atkType)}`);
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setDatasetRows(data.rows || []);
        setDatasetCols(data.columns || []);
        setDatasetTotal(data.total_rows || 300055);
        setFilteredTotal(data.filtered_rows || 0);
        if (data.attack_types?.length) setAttackTypes(data.attack_types);
      }
    } catch (err) {
      console.warn("Dataset fetch error:", err);
    } finally {
      setDatasetLoading(false);
    }
  };

  useEffect(() => {
    fetchDatasetPage(offset, selectedAttackType);
  }, [apiBase, offset, selectedAttackType]);

  const handleAttackTypeChange = (val) => {
    setSelectedAttackType(val);
    setOffset(0);
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvScanning(true);
    setScanError(null);
    setCsvResults([]);
    setCsvStats(null);

    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        setScanError("CSV file must have a header row and at least one data row.");
        setCsvScanning(false);
        return;
      }

      const headers = lines[0].split(',').map((h) => h.trim());
      const flowsToScan = [];

      const maxRows = Math.min(lines.length, 101);
      for (let i = 1; i < maxRows; i++) {
        const cols = lines[i].split(',');
        const rowObj = {};
        headers.forEach((h, idx) => {
          rowObj[h] = cols[idx]?.trim();
        });

        const features = {};
        REQUIRED_FEATURES.forEach((f) => {
          const val = parseFloat(rowObj[f]);
          features[f] = Number.isFinite(val) ? val : 0;
        });

        flowsToScan.push({
          flow_id: `csv-${i}-${Math.random().toString(16).slice(2, 6)}`,
          source_ip: rowObj["Source IP"] || rowObj["source_ip"] || `172.16.0.${(i % 200) + 10}`,
          dest_port: parseInt(rowObj["Destination Port"] || features["Destination Port"] || 80, 10),
          protocol: Number(features["Protocol"]) === 17 ? "UDP" : "TCP",
          features
        });
      }

      if (onCsvLoaded) {
        onCsvLoaded(flowsToScan, file.name);
      }

      const res = await fetch(apiUrl('predict'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flows: flowsToScan })
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const predictions = await res.json();
      const list = Array.isArray(predictions) ? predictions : [predictions];

      const enriched = list.map((p, idx) => ({
        ...p,
        source_ip: flowsToScan[idx]?.source_ip,
        dest_port: flowsToScan[idx]?.dest_port
      }));

      const threats = enriched.filter((r) => r.prediction === 1 || r.is_anomaly || r.risk_level !== 'Low');
      const zeroDays = enriched.filter((r) => r.label === 'Zero-Day Anomaly' || (r.is_anomaly && r.malicious_probability < 0.4));

      setCsvStats({
        total: enriched.length,
        threats: threats.length,
        zeroDays: zeroDays.length,
        benign: enriched.length - threats.length
      });
      setCsvResults(threats.length > 0 ? threats : enriched.slice(0, 10));
    } catch (err) {
      setScanError(`CSV scan error: ${err.message}`);
    } finally {
      setCsvScanning(false);
    }
  };

  // Order columns so Attack_Type, Label, Day appear first for immediate clarity, followed by all 25 features
  const orderedCols = [
    ...['Attack_Type', 'Label', 'Day'].filter((c) => datasetCols.includes(c)),
    ...datasetCols.filter((c) => !['Attack_Type', 'Label', 'Day'].includes(c))
  ];

  const currentPage = Math.floor(offset / limit) + 1;
  const totalPages = Math.max(1, Math.ceil(filteredTotal / limit));

  return (
    <div className="space-y-5">
      {/* M1 Operations Title Only */}
      <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs flex items-center space-x-2.5">
        <Radar className="w-4 h-4 text-indigo-600" />
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider font-mono">
          M1 Operations
        </h2>
      </div>

      {scanError && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {scanError}
        </div>
      )}

      {/* Side-by-Side: Previous Traffic Collection (Left, Full Trained Data Visible) & Upload CSV (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Previous Traffic Collection with Complete Trained Dataset Table */}
        <div className="lg:col-span-8 p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-indigo-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono">
                Previous Traffic Collection
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                {datasetTotal.toLocaleString()} Trained Flows
              </span>
            </div>

            {/* Filter by Attack_Type */}
            <div className="flex items-center gap-2 font-mono text-[11px]">
              <span className="text-slate-500">Filter:</span>
              <select
                value={selectedAttackType}
                onChange={(e) => handleAttackTypeChange(e.target.value)}
                className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-[11px] font-semibold focus:outline-none focus:border-indigo-500"
              >
                <option value="All">All Traffic ({datasetTotal.toLocaleString()})</option>
                {attackTypes.map((atk) => (
                  <option key={atk} value={atk}>{atk}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs">
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] text-slate-500 uppercase block">Raw Collected</span>
              <span className="font-bold text-slate-900">2,830,743</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] text-slate-500 uppercase block">Trained Dataset</span>
              <span className="font-bold text-indigo-600">{datasetTotal.toLocaleString()}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] text-slate-500 uppercase block">Features</span>
              <span className="font-bold text-slate-900">25 Numeric</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] text-slate-500 uppercase block">Scaling</span>
              <span className="font-bold text-emerald-700">StandardScaler</span>
            </div>
          </div>

          {/* Scrollable Complete Dataset Table */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-left text-[11px] font-mono whitespace-nowrap">
                <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider font-semibold border-b border-slate-200 sticky top-0 z-10">
                  <tr>
                    <th className="py-2 px-2.5 bg-slate-50">#</th>
                    {orderedCols.map((col) => (
                      <th key={col} className="py-2 px-2.5 bg-slate-50">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {datasetLoading ? (
                    <tr>
                      <td colSpan={orderedCols.length + 1} className="py-8 text-center text-slate-400">
                        Loading trained dataset rows...
                      </td>
                    </tr>
                  ) : datasetRows.length > 0 ? (
                    datasetRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-1.5 px-2.5 text-slate-400">{offset + idx + 1}</td>
                        {orderedCols.map((col) => {
                          const val = row[col];
                          if (col === 'Attack_Type') {
                            const isBenign = String(val).toUpperCase() === 'BENIGN';
                            return (
                              <td key={col} className="py-1.5 px-2.5">
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  isBenign
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                                }`}>
                                  {val}
                                </span>
                              </td>
                            );
                          }
                          if (col === 'Label') {
                            return (
                              <td key={col} className={`py-1.5 px-2.5 font-bold ${Number(val) === 1 ? 'text-rose-600' : 'text-emerald-600'}`}>
                                {val} ({Number(val) === 1 ? 'Attack' : 'Benign'})
                              </td>
                            );
                          }
                          return (
                            <td key={col} className="py-1.5 px-2.5 text-slate-700">
                              {typeof val === 'number' && !Number.isInteger(val) ? val.toFixed(2) : String(val)}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={orderedCols.length + 1} className="py-8 text-center text-slate-400">
                        No dataset rows available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="bg-slate-50 px-3 py-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <span className="text-slate-600">
                Showing <strong>{filteredTotal > 0 ? offset + 1 : 0}–{Math.min(offset + limit, filteredTotal)}</strong> of{' '}
                <strong>{filteredTotal.toLocaleString()}</strong> rows (All 28 columns)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setOffset(Math.max(0, offset - limit))}
                  disabled={offset === 0 || datasetLoading}
                  className="px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 flex items-center gap-1 font-semibold text-slate-700"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <span className="px-2 text-slate-600 font-semibold">
                  Page {currentPage.toLocaleString()} / {totalPages.toLocaleString()}
                </span>
                <button
                  onClick={() => setOffset(offset + limit)}
                  disabled={offset + limit >= filteredTotal || datasetLoading}
                  className="px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 flex items-center gap-1 font-semibold text-slate-700"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Upload CSV */}
        <div className="lg:col-span-4 p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                Upload CSV
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Upload new CSV network flow logs.
              </p>
            </div>

            <label className="w-full cursor-pointer flex items-center justify-center space-x-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-all shadow-sm">
              <Upload className="w-3.5 h-3.5" />
              <span>{csvScanning ? 'Scanning CSV...' : 'Upload & Scan CSV'}</span>
              <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" disabled={csvScanning} />
            </label>
          </div>

          {m1CsvFileName && (
            <div className="px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-[11px] font-mono text-indigo-700 font-semibold">
              Linked to M2: {m1CsvFileName} ({m1CsvFlows.length} flows) — Use <strong>Check M1 CSV</strong> in M2!
            </div>
          )}

          {csvStats ? (
            <div className="grid grid-cols-2 gap-2.5 font-mono">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-center">
                <span className="text-[10px] text-slate-500 uppercase block">Scanned</span>
                <span className="text-sm font-bold text-slate-900">{csvStats.total}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-center">
                <span className="text-[10px] text-rose-700 uppercase block">Threats</span>
                <span className="text-sm font-bold text-rose-700">{csvStats.threats}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-purple-50 border border-purple-200 text-center">
                <span className="text-[10px] text-purple-700 uppercase block">Zero-Day</span>
                <span className="text-sm font-bold text-purple-700">{csvStats.zeroDays}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-center">
                <span className="text-[10px] text-emerald-700 uppercase block">Benign</span>
                <span className="text-sm font-bold text-emerald-700">{csvStats.benign}</span>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 text-center text-[11px] font-mono text-slate-500">
              Select a <code>.csv</code> file to sanitize NaN/Inf values, extract 25 features, and scan for attacks.
            </div>
          )}
        </div>
      </div>

      {csvResults.length > 0 && (
        <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px] font-mono">
              <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Flow ID</th>
                  <th className="py-2.5 px-3">Source IP</th>
                  <th className="py-2.5 px-3">Port</th>
                  <th className="py-2.5 px-3">Verdict</th>
                  <th className="py-2.5 px-3">Risk</th>
                  <th className="py-2.5 px-3">Anomaly</th>
                  <th className="py-2.5 px-3">Defense</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {csvResults.slice(0, 15).map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2 px-3 text-indigo-600 font-bold">{r.flow_id}</td>
                    <td className="py-2 px-3 text-slate-800">{r.source_ip}</td>
                    <td className="py-2 px-3 text-slate-500">{r.dest_port}</td>
                    <td className="py-2 px-3 font-semibold">
                      <span className={r.label === 'Zero-Day Anomaly' ? 'text-purple-700' : r.prediction === 1 ? 'text-rose-700' : 'text-emerald-700'}>
                        {r.label}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        r.risk_level === 'High' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                        r.risk_level === 'Medium' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                        'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}>
                        {r.risk_level}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-purple-600">{r.anomaly_score}</td>
                    <td className="py-2 px-3 font-semibold text-slate-800">{r.simulated_action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
