import React, { useState } from 'react';
import {
  Radar, ShieldAlert, ShieldCheck, Zap, Upload, Play,
  AlertTriangle, CheckCircle2, FileSpreadsheet, Sparkles
} from 'lucide-react';
import OrbitThreatLoop from '../components/OrbitThreatLoop';

const REQUIRED_FEATURES = [
  "Destination Port", "Flow Duration", "Total Fwd Packets", "Total Backward Packets",
  "Total Length of Fwd Packets", "Total Length of Bwd Packets", "Fwd Packet Length Max",
  "Fwd Packet Length Min", "Fwd Packet Length Mean", "Bwd Packet Length Max",
  "Bwd Packet Length Min", "Bwd Packet Length Mean", "Flow Bytes/s", "Flow Packets/s",
  "Flow IAT Mean", "Flow IAT Max", "Fwd IAT Mean", "Bwd IAT Mean",
  "FIN Flag Count", "SYN Flag Count", "RST Flag Count", "PSH Flag Count",
  "ACK Flag Count", "URG Flag Count", "Protocol"
];

const PRESETS = {
  zero_day_c2: {
    label: "Zero-Day C2 Beacon (Unseen Port 31337)",
    source_ip: "45.133.1.99",
    "Destination Port": 31337,
    "Flow Duration": 1250,
    "Total Fwd Packets": 180,
    "Total Backward Packets": 2,
    "Total Length of Fwd Packets": 262800,
    "Total Length of Bwd Packets": 120,
    "Fwd Packet Length Max": 1460,
    "Fwd Packet Length Min": 1460,
    "Fwd Packet Length Mean": 1460,
    "Bwd Packet Length Max": 60,
    "Bwd Packet Length Min": 60,
    "Bwd Packet Length Mean": 60,
    "Flow Bytes/s": 210336000,
    "Flow Packets/s": 145600,
    "Flow IAT Mean": 6.9,
    "Flow IAT Max": 45,
    "Fwd IAT Mean": 6.9,
    "Bwd IAT Mean": 0,
    "FIN Flag Count": 0,
    "SYN Flag Count": 18,
    "RST Flag Count": 2,
    "PSH Flag Count": 12,
    "ACK Flag Count": 0,
    "URG Flag Count": 4,
    "Protocol": 6
  },
  stealth_probe: {
    label: "Stealthy Slow-Rate Anomaly (Port 8088)",
    source_ip: "185.220.101.44",
    "Destination Port": 8088,
    "Flow Duration": 118000000,
    "Total Fwd Packets": 42,
    "Total Backward Packets": 0,
    "Total Length of Fwd Packets": 18900,
    "Total Length of Bwd Packets": 0,
    "Fwd Packet Length Max": 450,
    "Fwd Packet Length Min": 450,
    "Fwd Packet Length Mean": 450,
    "Bwd Packet Length Max": 0,
    "Bwd Packet Length Min": 0,
    "Bwd Packet Length Mean": 0,
    "Flow Bytes/s": 160.17,
    "Flow Packets/s": 0.35,
    "Flow IAT Mean": 2878048,
    "Flow IAT Max": 9900000,
    "Fwd IAT Mean": 2878048,
    "Bwd IAT Mean": 0,
    "FIN Flag Count": 0,
    "SYN Flag Count": 6,
    "RST Flag Count": 0,
    "PSH Flag Count": 15,
    "ACK Flag Count": 0,
    "URG Flag Count": 2,
    "Protocol": 6
  },
  benign_https: {
    label: "Normal HTTPS Session (Port 443)",
    source_ip: "192.168.1.42",
    "Destination Port": 443,
    "Flow Duration": 132759,
    "Total Fwd Packets": 15,
    "Total Backward Packets": 12,
    "Total Length of Fwd Packets": 865,
    "Total Length of Bwd Packets": 8654,
    "Fwd Packet Length Max": 210,
    "Fwd Packet Length Min": 0,
    "Fwd Packet Length Mean": 57.67,
    "Bwd Packet Length Max": 2753,
    "Bwd Packet Length Min": 0,
    "Bwd Packet Length Mean": 721.17,
    "Flow Bytes/s": 71701.35,
    "Flow Packets/s": 203.38,
    "Flow IAT Mean": 5106.12,
    "Flow IAT Max": 31286,
    "Fwd IAT Mean": 9482.79,
    "Bwd IAT Mean": 8777.91,
    "FIN Flag Count": 0,
    "SYN Flag Count": 0,
    "RST Flag Count": 0,
    "PSH Flag Count": 1,
    "ACK Flag Count": 0,
    "URG Flag Count": 0,
    "Protocol": 6
  }
};

export default function AttackFinder({ apiBase }) {
  const [flowForm, setFlowForm] = useState(PRESETS.zero_day_c2);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [scanError, setScanError] = useState(null);

  const [csvResults, setCsvResults] = useState([]);
  const [csvStats, setCsvStats] = useState(null);
  const [csvScanning, setCsvScanning] = useState(false);

  const apiUrl = (path) => `${(apiBase || '').replace(/\/+$/, '')}/${(path || '').replace(/^\/+/, '')}`;

  const handlePreset = (key) => {
    setFlowForm({ ...PRESETS[key] });
    setScanResult(null);
    setScanError(null);
  };

  const handleFieldChange = (field, val) => {
    setFlowForm((prev) => ({
      ...prev,
      [field]: field === 'source_ip' ? val : (Number(val) || 0)
    }));
  };

  const handleScanFlow = async () => {
    setScanning(true);
    setScanError(null);
    try {
      const features = {};
      REQUIRED_FEATURES.forEach((f) => {
        features[f] = Number(flowForm[f] || 0);
      });

      const payload = {
        flow_id: `scan-${Math.random().toString(16).slice(2, 8)}`,
        source_ip: flowForm.source_ip || "10.0.0.99",
        dest_port: Number(flowForm["Destination Port"] || 80),
        protocol: Number(flowForm["Protocol"]) === 17 ? "UDP" : "TCP",
        features
      };

      const res = await fetch(apiUrl('predict'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setScanResult({ ...data, source_ip: payload.source_ip, dest_port: payload.dest_port });
    } catch (err) {
      setScanError(`Scan failed: ${err.message}. Check backend connection.`);
    } finally {
      setScanning(false);
    }
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvScanning(true);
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

      // Scan up to 100 rows in real-time batch for fast UI responsiveness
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

      {/* Side-by-Side: Previous Traffic Collection (Left) & Upload CSV (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Previous Traffic Collection */}
        <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-indigo-600" />
              Previous Traffic Collection
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
              Preprocessed
            </span>
          </div>

          <p className="text-[11px] text-slate-500">
            Historical CIC-IDS2017 &amp; Zeek/CICFlowMeter network flow logs cleaned, feature-extracted, and normalized.
          </p>

          <div className="grid grid-cols-2 gap-3 font-mono text-xs">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] text-slate-500 uppercase block">Raw Collected</span>
              <span className="text-sm font-bold text-slate-900">2,830,743 Flows</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] text-slate-500 uppercase block">Cleaned Sample</span>
              <span className="text-sm font-bold text-indigo-600">300,055 Flows</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] text-slate-500 uppercase block">Extracted Features</span>
              <span className="text-sm font-bold text-slate-900">25 Numeric</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] text-slate-500 uppercase block">Scaling &amp; Pool</span>
              <span className="text-sm font-bold text-emerald-700">StandardScaler</span>
            </div>
          </div>
        </div>

        {/* Right: Upload CSV */}
        <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs space-y-4 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                Upload CSV
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Upload new CSV network flow logs (up to 100 rows per scan) for M1 preprocessing &amp; threat scanning.
              </p>
            </div>

            <label className="cursor-pointer flex items-center space-x-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-all shadow-sm">
              <Upload className="w-3.5 h-3.5" />
              <span>{csvScanning ? 'Scanning CSV...' : 'Upload & Scan CSV'}</span>
              <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" disabled={csvScanning} />
            </label>
          </div>

          {csvStats ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono">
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

      {/* Animated Rotating Dataset Orbit + Side Attack Injection */}
      <OrbitThreatLoop apiBase={apiBase} />

      {/* Interactive Custom / Zero-Day Flow Scanner */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-500" />
                Live Custom Flow Probe
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Test any unseen attack pattern not in the dataset or craft custom packet parameters.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => handlePreset('zero_day_c2')}
                className="px-2.5 py-1 rounded-md text-[10px] font-mono font-semibold bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition-colors"
              >
                Zero-Day C2 (31337)
              </button>
              <button
                onClick={() => handlePreset('stealth_probe')}
                className="px-2.5 py-1 rounded-md text-[10px] font-mono font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors"
              >
                Stealth Probe
              </button>
              <button
                onClick={() => handlePreset('benign_https')}
                className="px-2.5 py-1 rounded-md text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
              >
                Normal HTTPS
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
            <div>
              <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Source IP</label>
              <input
                type="text"
                value={flowForm.source_ip}
                onChange={(e) => handleFieldChange('source_ip', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Dest Port</label>
              <input
                type="number"
                value={flowForm["Destination Port"]}
                onChange={(e) => handleFieldChange('Destination Port', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Flow Packets/s</label>
              <input
                type="number"
                value={flowForm["Flow Packets/s"]}
                onChange={(e) => handleFieldChange('Flow Packets/s', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Flow Bytes/s</label>
              <input
                type="number"
                value={flowForm["Flow Bytes/s"]}
                onChange={(e) => handleFieldChange('Flow Bytes/s', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Flow Duration (μs)</label>
              <input
                type="number"
                value={flowForm["Flow Duration"]}
                onChange={(e) => handleFieldChange('Flow Duration', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">SYN Flag Count</label>
              <input
                type="number"
                value={flowForm["SYN Flag Count"]}
                onChange={(e) => handleFieldChange('SYN Flag Count', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Fwd Pkt Max</label>
              <input
                type="number"
                value={flowForm["Fwd Packet Length Max"]}
                onChange={(e) => handleFieldChange('Fwd Packet Length Max', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Protocol (6/17)</label>
              <input
                type="number"
                value={flowForm["Protocol"]}
                onChange={(e) => handleFieldChange('Protocol', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              onClick={handleScanFlow}
              disabled={scanning}
              className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-all shadow-sm"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{scanning ? 'Scanning Flow...' : 'Scan Flow Now'}</span>
            </button>
          </div>
        </div>

        {/* Instant Verdict Card */}
        <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              Detection Verdict
            </h3>
            {scanResult && (
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase ${
                scanResult.label === 'Zero-Day Anomaly'
                  ? 'bg-purple-50 text-purple-700 border border-purple-200'
                  : scanResult.prediction === 1
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}>
                {scanResult.label}
              </span>
            )}
          </div>

          {scanResult ? (
            <div className="space-y-3 font-mono text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] text-slate-500 block uppercase">Risk Level</span>
                  <span className={`text-sm font-bold ${
                    scanResult.risk_level === 'High' ? 'text-rose-600' :
                    scanResult.risk_level === 'Medium' ? 'text-amber-600' : 'text-emerald-600'
                  }`}>{scanResult.risk_level} ({scanResult.risk_score})</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] text-slate-500 block uppercase">Anomaly Score</span>
                  <span className="text-sm font-bold text-purple-600">
                    {scanResult.anomaly_score} {scanResult.is_anomaly ? '⚠️' : ''}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 flex justify-between items-center">
                <span className="text-[10px] text-slate-500 uppercase">Defense Action</span>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                  {scanResult.simulated_action}
                </span>
              </div>

              {scanResult.alert_text && (
                <div className="p-2.5 rounded-lg bg-indigo-50/70 border border-indigo-200 text-[11px] text-slate-700 leading-relaxed">
                  {scanResult.alert_text}
                </div>
              )}
            </div>
          ) : (
            <div className="my-auto text-center py-8 text-slate-400 font-mono text-xs">
              Select a preset or edit flow metrics and click <strong>Scan Flow Now</strong> to run live dual-model inference.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
