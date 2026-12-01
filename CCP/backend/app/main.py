"""
backend/app/main.py
FastAPI Application Entrypoint for the Cloud-Based IDS Analytics Platform.
"""

import re
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from backend.app.config import settings
from backend.app.routes import ingest, predict, alerts, drift, stats

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Intelligent Network Traffic Monitoring and Intrusion Detection System using Big Data Analytics, ML, SHAP, and Concept Drift Monitoring."
)

# Normalize duplicate slashes in incoming request paths (e.g., //stats -> /stats)
@app.middleware("http")
async def clean_path_middleware(request: Request, call_next):
    if "//" in request.scope.get("path", ""):
        request.scope["path"] = re.sub(r"/+", "/", request.scope["path"])
    response = await call_next(request)
    return response

# Enable CORS for Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register All Sub-Routers
app.include_router(ingest.router)
app.include_router(predict.router)
app.include_router(alerts.router)
app.include_router(drift.router)
app.include_router(stats.router)

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": settings.app_name,
        "version": settings.app_version,
        "database_mode": settings.database_mode,
        "active_model": settings.active_model
    }

@app.get("/", response_class=HTMLResponse)
def root():
    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{settings.app_name} — Backend API Console</title>
  <style>
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    body {{ font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; line-height: 1.5; }}
    .mono {{ font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }}
    header {{ background: #ffffff; border-bottom: 1px solid #e2e8f0; padding: 16px 28px; display: flex; align-items: center; justify-content: space-between; position: sticky; top: 0; z-index: 10; }}
    .brand {{ display: flex; align-items: center; gap: 12px; }}
    .logo {{ width: 38px; height: 38px; border-radius: 10px; background: linear-gradient(135deg, #2563eb, #4f46e5); color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 16px; }}
    .badge-online {{ display: inline-flex; align-items: center; gap: 8px; padding: 5px 12px; border-radius: 9999px; background: #ecfdf5; border: 1px solid #a7f3d0; color: #047857; font-size: 12px; font-weight: 700; }}
    .dot {{ width: 8px; height: 8px; border-radius: 50%; background: #10b981; animation: pulse 1.6s infinite; }}
    @keyframes pulse {{ 0%,100% {{ opacity: 1; }} 50% {{ opacity: 0.4; }} }}
    .container {{ max-width: 1120px; margin: 28px auto; padding: 0 20px; display: grid; gap: 20px; }}
    .grid-3 {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }}
    .card {{ background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 18px 20px; box-shadow: 0 1px 2px rgba(15,23,42,0.03); }}
    .label {{ font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 700; }}
    .val {{ font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 4px; }}
    .actions {{ display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }}
    .btn {{ display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 8px; font-size: 12px; font-weight: 600; text-decoration: none; cursor: pointer; border: 1px solid #e2e8f0; background: #f8fafc; color: #0f172a; transition: all 0.15s; }}
    .btn:hover {{ background: #f1f5f9; }}
    .btn-primary {{ background: #4f46e5; border-color: #4f46e5; color: #fff; }}
    .btn-primary:hover {{ background: #4338ca; }}
    table {{ width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 10px; }}
    th {{ text-align: left; padding: 10px 12px; background: #f8fafc; color: #475569; font-size: 11px; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; }}
    td {{ padding: 10px 12px; border-bottom: 1px solid #f1f5f9; }}
    .method {{ display: inline-block; padding: 2px 7px; border-radius: 5px; font-size: 10px; font-weight: 700; }}
    .GET {{ background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; }}
    .POST {{ background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }}
    .PUT {{ background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }}
    .mod-tag {{ display: inline-block; padding: 2px 7px; border-radius: 5px; font-size: 10px; font-weight: 700; background: #eef2ff; color: #4338ca; border: 1px solid #c7d2fe; }}
    pre {{ background: #0f172a; color: #e2e8f0; padding: 14px; border-radius: 10px; font-size: 12px; overflow-x: auto; max-height: 260px; margin-top: 10px; }}
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <div class="logo">S</div>
      <div>
        <div class="mono" style="font-weight: 800; font-size: 14px; letter-spacing: 0.04em;">SENTINEL IDS — BACKEND API</div>
        <div style="font-size: 12px; color: #64748b;">Cloud-Based Intelligent Network Traffic Monitoring &amp; Intrusion Detection</div>
      </div>
    </div>
    <span class="badge-online mono"><span class="dot"></span> ONLINE</span>
  </header>

  <div class="container">
    <div class="grid-3">
      <div class="card">
        <div class="label">Service Version</div>
        <div class="val mono">{settings.app_version}</div>
      </div>
      <div class="card">
        <div class="label">Active ML Model</div>
        <div class="val mono" style="color: #4f46e5;">{settings.active_model}</div>
      </div>
      <div class="card">
        <div class="label">Database Engine</div>
        <div class="val mono" style="color: #047857;">{settings.database_mode.upper()}</div>
      </div>
    </div>

    <div class="card">
      <div class="label">Quick Navigation &amp; Live API Explorer</div>
      <div class="actions">
        <a class="btn btn-primary" href="/docs">Interactive Swagger Docs (/docs)</a>
        <a class="btn" href="/redoc">ReDoc (/redoc)</a>
        <button class="btn" onclick="probe('/health')">Test /health</button>
        <button class="btn" onclick="probe('/stats')">Test /stats</button>
        <button class="btn" onclick="probe('/metrics')">Test /metrics</button>
        <button class="btn" onclick="probe('/actions')">Test /actions</button>
        <button class="btn" onclick="probe('/ingest/dataset?offset=0&limit=3')">Test /ingest/dataset</button>
      </div>
      <pre id="output" class="mono">Click any "Test ..." button above to inspect live JSON output from the backend.</pre>
    </div>

    <div class="card">
      <div class="label" style="margin-bottom: 6px;">Verified Backend API Routes (17 Endpoints)</div>
      <table class="mono">
        <thead>
          <tr>
            <th>Module</th>
            <th>Method</th>
            <th>Route</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><span class="mod-tag">SYS</span></td><td><span class="method GET">GET</span></td><td>/</td><td>Backend API Console UI</td></tr>
          <tr><td><span class="mod-tag">SYS</span></td><td><span class="method GET">GET</span></td><td>/health</td><td>Health check, active model &amp; DB mode</td></tr>
          <tr><td><span class="mod-tag">SYS</span></td><td><span class="method GET">GET</span></td><td>/stats</td><td>Aggregated flow counts, alert breakdown &amp; drift status</td></tr>
          <tr><td><span class="mod-tag">SYS</span></td><td><span class="method GET">GET</span></td><td>/cloud</td><td>Cloud runtime metadata, memory &amp; uptime</td></tr>
          <tr><td><span class="mod-tag">SYS</span></td><td><span class="method GET">GET</span></td><td>/actions</td><td>Simulated automated defense action logs (DB)</td></tr>
          <tr><td><span class="mod-tag">SYS</span></td><td><span class="method GET">GET</span></td><td>/policy</td><td>Retrieve response policy JSON</td></tr>
          <tr><td><span class="mod-tag">SYS</span></td><td><span class="method PUT">PUT</span></td><td>/policy</td><td>Update response policy JSON</td></tr>
          <tr><td><span class="mod-tag">M1</span></td><td><span class="method POST">POST</span></td><td>/ingest/upload</td><td>Upload CSV of network flows, clean &amp; scale</td></tr>
          <tr><td><span class="mod-tag">M1</span></td><td><span class="method POST">POST</span></td><td>/ingest/replay</td><td>Stream held-out flow batches from demo_flows.csv</td></tr>
          <tr><td><span class="mod-tag">M1</span></td><td><span class="method GET">GET</span></td><td>/ingest/dataset</td><td>Paginated trained dataset browser (300,055 flows)</td></tr>
          <tr><td><span class="mod-tag">M2</span></td><td><span class="method POST">POST</span></td><td>/predict</td><td>Dual-model prediction (RF + Isolation Forest) &amp; Zero-Day detection</td></tr>
          <tr><td><span class="mod-tag">M2</span></td><td><span class="method GET">GET</span></td><td>/metrics</td><td>Model benchmarks &amp; confusion matrices</td></tr>
          <tr><td><span class="mod-tag">M3</span></td><td><span class="method GET">GET</span></td><td>/alerts</td><td>List alerts with pagination &amp; risk_level filter</td></tr>
          <tr><td><span class="mod-tag">M3</span></td><td><span class="method GET">GET</span></td><td>/alerts/{{alert_id}}</td><td>Detailed SHAP explanation for a specific alert</td></tr>
          <tr><td><span class="mod-tag">M3</span></td><td><span class="method GET">GET</span></td><td>/explain/global</td><td>Global SHAP feature importance ranking</td></tr>
          <tr><td><span class="mod-tag">M4</span></td><td><span class="method POST">POST</span></td><td>/drift/check</td><td>Run KS-Test &amp; PSI concept drift audit</td></tr>
          <tr><td><span class="mod-tag">M4</span></td><td><span class="method POST">POST</span></td><td>/model/switch</td><td>Hot-swap active model (rf_v1 ↔ rf_v2)</td></tr>
          <tr><td><span class="mod-tag">M4</span></td><td><span class="method GET">GET</span></td><td>/drift/events</td><td>Historical drift audit logs</td></tr>
          <tr><td><span class="mod-tag">M4</span></td><td><span class="method GET">GET</span></td><td>/model/versions</td><td>Registered model versions &amp; active status</td></tr>
        </tbody>
      </table>
    </div>
  </div>

  <script>
    async function probe(path) {{
      const out = document.getElementById('output');
      out.textContent = 'Fetching ' + path + ' ...';
      try {{
        const res = await fetch(path);
        const data = await res.json();
        out.textContent = JSON.stringify(data, null, 2);
      }} catch (err) {{
        out.textContent = 'Error: ' + err.message;
      }}
    }}
  </script>
</body>
</html>"""
    return HTMLResponse(content=html)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)
