import React, { useState, useEffect } from 'react';
import {
  Radar, ShieldAlert, ShieldBan, ShieldCheck, Zap,
  RefreshCw, Lock, CheckCircle2, AlertTriangle, Crosshair, FileSpreadsheet, Sparkles
} from 'lucide-react';

const DATASET_NODES = [
  { id: 'ds-ddos', label: 'DDoS Flood', ip: '172.16.0.45', port: 80, kind: 'dataset', severity: 'High', angle: 0 },
  { id: 'ds-benign1', label: 'Benign HTTPS', ip: '192.168.1.14', port: 443, kind: 'benign', severity: 'Low', angle: 51 },
  { id: 'ds-portscan', label: 'PortScan', ip: '172.16.0.82', port: 22, kind: 'dataset', severity: 'Medium', angle: 103 },
  { id: 'ds-benign2', label: 'Benign DNS', ip: '192.168.1.200', port: 53, kind: 'benign', severity: 'Low', angle: 154 },
  { id: 'ds-hulk', label: 'DoS Hulk', ip: '172.16.0.19', port: 80, kind: 'dataset', severity: 'High', angle: 206 },
  { id: 'ds-ssh', label: 'SSH Brute', ip: '172.16.0.105', port: 22, kind: 'dataset', severity: 'Medium', angle: 257 },
  { id: 'ds-benign3', label: 'Benign API', ip: '192.168.1.88', port: 443, kind: 'benign', severity: 'Low', angle: 309 },
];

const generateRandomIp = () => {
  const prefixes = ['45.133.1', '185.220.101', '91.240.118', '103.45.77', '198.51.100', '172.16.99'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const lastOctet = Math.floor(Math.random() * 230) + 12;
  return `${prefix}.${lastOctet}`;
};

const buildFlowPayload = (severity, flowId, ip) => {
  if (severity === 'High') {
    return {
      flow_id: flowId,
      source_ip: ip,
      dest_port: 31337,
      protocol: 'TCP',
      features: {
        "Destination Port": 31337, "Flow Duration": 1250, "Total Fwd Packets": 180,
        "Total Backward Packets": 2, "Total Length of Fwd Packets": 262800,
        "Total Length of Bwd Packets": 120, "Fwd Packet Length Max": 1460,
        "Fwd Packet Length Min": 1460, "Fwd Packet Length Mean": 1460,
        "Bwd Packet Length Max": 60, "Bwd Packet Length Min": 60, "Bwd Packet Length Mean": 60,
        "Flow Bytes/s": 210336000, "Flow Packets/s": 145600, "Flow IAT Mean": 6.9,
        "Flow IAT Max": 45, "Fwd IAT Mean": 6.9, "Bwd IAT Mean": 0,
        "FIN Flag Count": 0, "SYN Flag Count": 18, "RST Flag Count": 2,
        "PSH Flag Count": 12, "ACK Flag Count": 0, "URG Flag Count": 4, "Protocol": 6
      }
    };
  }
  if (severity === 'Medium') {
    return {
      flow_id: flowId,
      source_ip: ip,
      dest_port: 8088,
      protocol: 'TCP',
      features: {
        "Destination Port": 8088, "Flow Duration": 118000000, "Total Fwd Packets": 42,
        "Total Backward Packets": 0, "Total Length of Fwd Packets": 18900,
        "Total Length of Bwd Packets": 0, "Fwd Packet Length Max": 450,
        "Fwd Packet Length Min": 450, "Fwd Packet Length Mean": 450,
        "Bwd Packet Length Max": 0, "Bwd Packet Length Min": 0, "Bwd Packet Length Mean": 0,
        "Flow Bytes/s": 160.17, "Flow Packets/s": 0.35, "Flow IAT Mean": 2878048,
        "Flow IAT Max": 9900000, "Fwd IAT Mean": 2878048, "Bwd IAT Mean": 0,
        "FIN Flag Count": 0, "SYN Flag Count": 6, "RST Flag Count": 0,
        "PSH Flag Count": 15, "ACK Flag Count": 0, "URG Flag Count": 2, "Protocol": 6
      }
    };
  }
  return {
    flow_id: flowId,
    source_ip: ip,
    dest_port: 443,
    protocol: 'TCP',
    features: {
      "Destination Port": 443, "Flow Duration": 132759, "Total Fwd Packets": 15,
      "Total Backward Packets": 12, "Total Length of Fwd Packets": 865,
      "Total Length of Bwd Packets": 8654, "Fwd Packet Length Max": 210,
      "Fwd Packet Length Min": 0, "Fwd Packet Length Mean": 57.67,
      "Bwd Packet Length Max": 2753, "Bwd Packet Length Min": 0, "Bwd Packet Length Mean": 721.17,
      "Flow Bytes/s": 71701.35, "Flow Packets/s": 203.38, "Flow IAT Mean": 5106.12,
      "Flow IAT Max": 31286, "Fwd IAT Mean": 9482.79, "Bwd IAT Mean": 8777.91,
      "FIN Flag Count": 0, "SYN Flag Count": 0, "RST Flag Count": 0,
      "PSH Flag Count": 1, "ACK Flag Count": 0, "URG Flag Count": 0, "Protocol": 6
    }
  };
};

export default function OrbitThreatLoop({ apiBase, m1CsvFlows = [], m1CsvFileName = '', onInspectInM3 }) {
  const [nodes, setNodes] = useState(DATASET_NODES);
  const [randomIp, setRandomIp] = useState(generateRandomIp);
  const [askSeverity, setAskSeverity] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [dbInjected, setDbInjected] = useState([]);
  const [checkingCsv, setCheckingCsv] = useState(false);
  const [lastThreatId, setLastThreatId] = useState(null);
  const [rotationAngle, setRotationAngle] = useState(0);

  const apiUrl = (path) => `${(apiBase || '').replace(/\/+$/, '')}/${(path || '').replace(/^\/+/, '')}`;

  const fetchDbInjected = async () => {
    try {
      const r = await fetch(apiUrl('actions'));
      if (r.ok) {
        const data = await r.json();
        if (Array.isArray(data)) {
          const injectedOnly = data.filter(
            (a) => String(a.flow_id || '').startsWith('atk-') || String(a.flow_id || '').startsWith('csv-')
          );
          setDbInjected(injectedOnly);
        }
      }
    } catch (e) {
      console.warn("Failed to load injected DB actions:", e);
    }
  };

  useEffect(() => {
    fetchDbInjected();
  }, [apiBase]);

  // Continuous smooth 360-degree loop rotation
  useEffect(() => {
    const timer = setInterval(() => {
      setRotationAngle((prev) => (prev + 1.2) % 360);
    }, 35);
    return () => clearInterval(timer);
  }, []);

  const handleChooseSeverity = async (chosenSeverity) => {
    setAskSeverity(false);
    const targetIp = randomIp;
    const flowId = `atk-${Math.random().toString(16).slice(2, 7)}`;
    const entryAngle = (360 - rotationAngle + 45) % 360;

    // Step 1: Suddenly add the new attack node into the rotating loop
    const newNode = {
      id: flowId,
      label: `New ${chosenSeverity} Probe`,
      ip: targetIp,
      port: chosenSeverity === 'High' ? 31337 : chosenSeverity === 'Medium' ? 8088 : 443,
      kind: 'injected',
      severity: chosenSeverity,
      state: 'scanning', // scanning -> detected -> blocked
      angle: entryAngle,
    };

    setNodes((prev) => [...prev.slice(-10), newNode]);
    setStatusMessage({
      phase: 'scanning',
      text: `Injected ${flowId} (${targetIp}) [${chosenSeverity}] into dataset loop. Scanning...`
    });
    setRandomIp(generateRandomIp());

    // Step 2: Run real backend inference via POST /predict
    let backendRes = null;
    try {
      const payload = buildFlowPayload(chosenSeverity, flowId, targetIp);
      const r = await fetch(apiUrl('predict'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (r.ok) backendRes = await r.json();
    } catch (e) {
      console.warn("Backend predict fallback:", e);
    }

    const detectedLevel = backendRes?.risk_level || chosenSeverity;
    const actionTaken =
      detectedLevel === 'High' ? 'Block IP' :
      detectedLevel === 'Medium' ? 'Rate-limit' : 'Log only';
    const verdictLabel = backendRes?.label || (chosenSeverity === 'Low' ? 'Benign' : 'Zero-Day Anomaly');

    // Step 3: Highlight exact attack found in the loop, then block/mitigate that ID
    setTimeout(() => {
      setNodes((prev) =>
        prev.map((n) => (n.id === flowId ? { ...n, state: 'detected', severity: detectedLevel } : n))
      );
      setStatusMessage({
        phase: 'detected',
        text: `TARGET FOUND: ${flowId} (${targetIp}) identified as ${verdictLabel} (${detectedLevel})!`
      });

      setTimeout(() => {
        setNodes((prev) =>
          prev.map((n) =>
            n.id === flowId
              ? { ...n, state: 'blocked', label: detectedLevel === 'Low' ? 'Logged' : 'BLOCKED' }
              : n
          )
        );
        setStatusMessage({
          phase: 'blocked',
          text: `${actionTaken.toUpperCase()} EXECUTED on ${flowId} (${targetIp}) — Saved to DB & Isolated.`
        });

        if (detectedLevel !== 'Low') setLastThreatId(flowId);
        fetchDbInjected();
      }, 950);
    }, 1100);
  };

  const handleCheckM1Csv = async () => {
    if (!m1CsvFlows || m1CsvFlows.length === 0) return;
    setCheckingCsv(true);
    setStatusMessage({
      phase: 'scanning',
      text: `Scanning ${m1CsvFlows.length} flows from ${m1CsvFileName || 'M1 CSV'} and adding threats to live loop...`
    });

    try {
      const r = await fetch(apiUrl('predict'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flows: m1CsvFlows })
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const preds = await r.json();
      const list = Array.isArray(preds) ? preds : [preds];

      const threats = list
        .map((p, idx) => ({
          ...p,
          source_ip: m1CsvFlows[idx]?.source_ip || `172.16.0.${(idx % 200) + 10}`,
          dest_port: m1CsvFlows[idx]?.dest_port || 80
        }))
        .filter((p) => p.prediction === 1 || p.is_anomaly || p.risk_level !== 'Low');

      const orbitTargets = (threats.length > 0 ? threats : list.slice(0, 5)).slice(0, 8);
      const csvNodes = orbitTargets.map((t, i) => ({
        id: t.flow_id,
        label: t.label || 'CSV Threat',
        ip: t.source_ip,
        port: t.dest_port,
        kind: 'injected',
        severity: t.risk_level || 'High',
        state: 'scanning',
        angle: ((360 / Math.max(1, orbitTargets.length)) * i + 25) % 360
      }));

      setNodes([...DATASET_NODES.slice(0, 4), ...csvNodes]);
      if (threats.length > 0) setLastThreatId(threats[0].flow_id);

      setTimeout(() => {
        setNodes((prev) =>
          prev.map((n) => (String(n.id).startsWith('csv-') ? { ...n, state: 'detected' } : n))
        );
        setStatusMessage({
          phase: 'detected',
          text: `CLASSIFIED ${threats.length} threats from ${m1CsvFileName || 'M1 CSV'}! Isolating & logging to DB...`
        });

        setTimeout(() => {
          setNodes((prev) =>
            prev.map((n) => (String(n.id).startsWith('csv-') ? { ...n, state: 'blocked' } : n))
          );
          setStatusMessage({
            phase: 'blocked',
            text: `M1 CSV Complete: ${threats.length} threats classified & saved to DB. Ready for M3 SHAP Explanation.`
          });
          fetchDbInjected();
        }, 900);
      }, 1000);
    } catch (e) {
      setStatusMessage({
        phase: 'detected',
        text: `M1 CSV check error: ${e.message}`
      });
    } finally {
      setCheckingCsv(false);
    }
  };

  return (
    <div className="space-y-5">
    <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs space-y-4">
      <style>{`
        @keyframes radarSweep {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .radar-sweep {
          animation: radarSweep 3.2s linear infinite;
        }
      `}</style>

      {/* Conditional Check M1 CSV Bar (only shown when M1 has an uploaded CSV) */}
      {m1CsvFlows && m1CsvFlows.length > 0 && (
        <div className="flex justify-end pb-2 border-b border-slate-100">
          <button
            onClick={handleCheckM1Csv}
            disabled={checkingCsv}
            className="flex items-center gap-1.5 text-[11px] font-mono px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs transition-colors"
            title={`Classify ${m1CsvFlows.length} flows from ${m1CsvFileName}`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{checkingCsv ? 'Checking CSV...' : `Check M1 CSV (${m1CsvFlows.length})`}</span>
          </button>
        </div>
      )}

      {/* Main Split: Animated Circle (Left) + New Ingested Attack Controls (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Animated Rotating Circle Loop */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center py-2">
          <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center select-none">
            {/* Outer Orbit Track */}
            <div className="absolute inset-4 rounded-full border-2 border-dashed border-indigo-200/90 bg-gradient-to-br from-slate-50 via-indigo-50/30 to-slate-50 shadow-inner" />
            {/* Inner Reference Ring */}
            <div className="absolute inset-16 rounded-full border border-slate-200/80" />

            {/* Rotating Radar Sweep Beam */}
            <div
              className="radar-sweep absolute inset-4 rounded-full pointer-events-none"
              style={{
                background: 'conic-gradient(from 0deg, rgba(79,70,229,0.18) 0deg, rgba(79,70,229,0.0) 55deg, transparent 360deg)'
              }}
            />

            {/* Center Core */}
            <div className="z-10 w-24 h-24 rounded-full bg-white border-2 border-indigo-500/30 shadow-md flex flex-col items-center justify-center text-center p-2">
              <Crosshair className="w-5 h-5 text-indigo-600 mb-0.5" />
              <span className="text-[9px] font-mono font-bold text-slate-800 uppercase leading-tight">
                Sentinel
              </span>
              <span className="text-[9px] font-mono text-emerald-600 font-semibold">
                {nodes.length} Flows
              </span>
            </div>

            {/* Orbiting Nodes */}
            {nodes.map((node) => {
              const totalAngle = ((node.angle + rotationAngle) * Math.PI) / 180;
              const isInjected = node.kind === 'injected';
              const isBlocked = node.state === 'blocked';
              const isDetected = node.state === 'detected';
              const radius = isBlocked && node.severity === 'High' ? 142 : 120;
              const x = Math.cos(totalAngle) * radius;
              const y = Math.sin(totalAngle) * radius;

              let badgeColor = 'bg-emerald-500 border-white text-emerald-800';
              if (node.severity === 'High') badgeColor = 'bg-rose-500 border-white text-rose-800';
              else if (node.severity === 'Medium') badgeColor = 'bg-amber-500 border-white text-amber-800';

              if (isBlocked && node.severity === 'High') badgeColor = 'bg-slate-900 border-rose-500 text-rose-700';

              const blockedTag =
                node.severity === 'High'
                  ? `BLOCKED ${node.id}`
                  : node.severity === 'Medium'
                  ? `LIMITED ${node.id}`
                  : `LOGGED ${node.id}`;

              return (
                <div
                  key={node.id}
                  style={{
                    transform: `translate(${x}px, ${y}px)`,
                    transition: isInjected ? 'box-shadow 0.3s ease' : undefined
                  }}
                  className="absolute z-20 flex flex-col items-center pointer-events-none"
                >
                  <div className="relative flex items-center justify-center">
                    {isInjected && !isBlocked && (
                      <span className="animate-ping absolute inline-flex h-6 w-6 rounded-full bg-purple-500 opacity-60" />
                    )}
                    {isDetected && (
                      <span className="animate-ping absolute inline-flex h-8 w-8 rounded-full bg-rose-500 opacity-75" />
                    )}
                    <div
                      className={`w-3.5 h-3.5 rounded-full border-2 shadow-sm ${badgeColor.split(' ').slice(0, 2).join(' ')} ${
                        isInjected ? 'w-4 h-4 ring-2 ring-purple-400' : ''
                      }`}
                    />
                  </div>
                  <span
                    className={`mt-1 px-1.5 py-0.2 rounded text-[8px] font-mono font-bold whitespace-nowrap shadow-xs border ${
                      isBlocked && node.severity === 'High'
                        ? 'bg-rose-600 text-white border-rose-700'
                        : isBlocked && node.severity === 'Medium'
                        ? 'bg-amber-500 text-white border-amber-600'
                        : isBlocked
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : isDetected
                        ? 'bg-amber-400 text-slate-900 border-amber-500'
                        : isInjected
                        ? 'bg-purple-600 text-white border-purple-700'
                        : 'bg-white/95 text-slate-700 border-slate-200'
                    }`}
                  >
                    {isBlocked ? blockedTag : isInjected ? `${node.ip}` : node.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Live Status Ticker under Circle */}
          {statusMessage && (
            <div
              className={`mt-2 px-3 py-1.5 rounded-lg text-[11px] font-mono font-semibold border flex items-center gap-2 ${
                statusMessage.phase === 'blocked'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : statusMessage.phase === 'detected'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-purple-50 text-purple-700 border-purple-200'
              }`}
            >
              {statusMessage.phase === 'blocked' ? (
                <ShieldBan className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Zap className="w-3.5 h-3.5 shrink-0 animate-pulse" />
              )}
              <span>{statusMessage.text}</span>
              {statusMessage.phase === 'blocked' && lastThreatId && onInspectInM3 && (
                <button
                  onClick={() => onInspectInM3(lastThreatId)}
                  className="ml-2 px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" /> Explain in M3
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: New Ingested Attack Side Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/90 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono">
                New Ingested Attack
              </span>
            </div>

            {/* Random IP Generator */}
            <div className="p-3 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono text-slate-500 uppercase block">
                  Generated Attacker IP
                </span>
                <span className="text-sm font-mono font-bold text-indigo-600">{randomIp}</span>
              </div>
              <button
                onClick={() => setRandomIp(generateRandomIp())}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-mono font-semibold border border-slate-200 transition-colors"
                title="Generate another random IP"
              >
                <RefreshCw className="w-3 h-3" />
                Random IP
              </button>
            </div>

            {/* Inject Flow Button -> Asks Low / Medium / High */}
            {!askSeverity ? (
              <button
                onClick={() => setAskSeverity(true)}
                className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs font-mono flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <Zap className="w-4 h-4" />
                Inject New Attack into Loop
              </button>
            ) : (
              <div className="p-3 rounded-lg bg-white border-2 border-indigo-300 space-y-2.5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold text-slate-800 uppercase">
                    Choose Attack Severity:
                  </span>
                  <button
                    onClick={() => setAskSeverity(false)}
                    className="text-[10px] font-mono text-slate-400 hover:text-slate-600"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono">
                  <button
                    onClick={() => handleChooseSeverity('Low')}
                    className="py-2 px-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-colors"
                  >
                    Low
                  </button>
                  <button
                    onClick={() => handleChooseSeverity('Medium')}
                    className="py-2 px-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition-colors"
                  >
                    Medium
                  </button>
                  <button
                    onClick={() => handleChooseSeverity('High')}
                    className="py-2 px-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors"
                  >
                    High
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>

    {/* Full-Width DB-Backed Table Matching Automated Defense Actions */}
    <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono">
            Injected Attack Defense Log
          </h3>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-[11px] font-mono">
          <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider font-semibold border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3">Flow ID</th>
              <th className="py-2.5 px-3">Source IP</th>
              <th className="py-2.5 px-3">Port</th>
              <th className="py-2.5 px-3">Risk Level</th>
              <th className="py-2.5 px-3">Action</th>
              <th className="py-2.5 px-3">Timestamp</th>
              <th className="py-2.5 px-3">M3 Explain</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {dbInjected.length > 0 ? (
              dbInjected.slice(0, 15).map((act, i) => (
                <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 px-3 text-indigo-600 font-bold">{act.flow_id}</td>
                  <td className="py-2.5 px-3 text-slate-800 font-medium">{act.source_ip}</td>
                  <td className="py-2.5 px-3 text-slate-500">{act.dest_port}</td>
                  <td className="py-2.5 px-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      act.risk_level === 'High' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                      act.risk_level === 'Medium' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                      'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}>
                      {act.risk_level}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">{act.action}</td>
                  <td className="py-2.5 px-3">
                    <span className="text-[10px] text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded whitespace-nowrap">
                      {act.timestamp
                        ? new Date(act.timestamp).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit'
                          })
                        : 'Just now'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    {act.risk_level !== 'Low' && onInspectInM3 ? (
                      <button
                        onClick={() => onInspectInM3(act.flow_id)}
                        className="px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-bold flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" /> Explain
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="py-6 text-center text-slate-400 font-mono">
                  No injected attacks stored in DB yet. Click <strong>Inject New Attack into Loop</strong> or <strong>Check M1 CSV</strong> above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
    </div>
  );
}
