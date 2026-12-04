
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import anime from "animejs";
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowUpRight,
  Bell, ChevronDown, CircleHelp, Clock3, Download,
  Globe2, LayoutDashboard, LockKeyhole, Menu, Network,
  Search, Shield, ShieldAlert, ShieldCheck, SlidersHorizontal,
  Sparkles, Terminal, Upload, Users, X, Zap
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "";

const demoEvents = [
  {
    id: "DEMO-1048",
    user: "alex.morgan",
    ip: "185.220.101.14",
    location: "Frankfurt, DE",
    device: "Unknown Linux",
    time: "09:42:18",
    severity: "Critical",
    reason: "Repeated failed logins followed by success",
    risk: 96
  },
  {
    id: "DEMO-1047",
    user: "sarah.chen",
    ip: "103.84.12.90",
    location: "Mumbai, IN",
    device: "Chrome · Windows",
    time: "09:38:04",
    severity: "High",
    reason: "Unfamiliar source IP",
    risk: 78
  },
  {
    id: "DEMO-1046",
    user: "james.wilson",
    ip: "45.129.56.21",
    location: "Amsterdam, NL",
    device: "Firefox · Linux",
    time: "09:31:52",
    severity: "High",
    reason: "Multiple authentication failures",
    risk: 74
  },
  {
    id: "DEMO-1045",
    user: "emma.davis",
    ip: "49.36.88.120",
    location: "Indore, IN",
    device: "Safari · iOS",
    time: "09:24:11",
    severity: "Medium",
    reason: "New device fingerprint",
    risk: 52
  },
  {
    id: "DEMO-1044",
    user: "noah.brown",
    ip: "117.211.44.8",
    location: "Bhopal, IN",
    device: "Edge · Windows",
    time: "09:17:39",
    severity: "Low",
    reason: "Normal authentication pattern",
    risk: 12
  }
];

const chartValues = [
  28, 42, 35, 64, 48, 76, 58, 88,
  67, 53, 79, 61, 94, 72, 84, 59,
  68, 91, 74, 82, 66, 96, 71, 86
];

function MetricCard({ icon: Icon, label, value, index }) {
  return (
    <motion.article
      className="metric-card"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07, duration: 0.45 }}
    >
      <div className="metric-top">
        <span className="metric-icon"><Icon size={17} /></span>
        <span className="metric-change">DEMO</span>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-label">{label}</div>
      <div className="metric-foot">
        <span className="pulse-dot" />
        <span>Illustrative sample data</span>
      </div>
    </motion.article>
  );
}

function Severity({ level }) {
  return (
    <span className={`severity ${String(level).toLowerCase()}`}>
      <i />
      {level}
    </span>
  );
}

function NetworkVisual() {
  const nodes = Array.from({ length: 15 }, (_, i) => ({
    x: 8 + ((i * 37) % 84),
    y: 12 + ((i * 53) % 76),
    danger: [2, 7, 11].includes(i)
  }));

  return (
    <div className="network-visual">
      <div className="network-grid" />

      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="network-lines"
      >
        {nodes.map((node, i) =>
          nodes.slice(i + 1).filter((_, j) => (i + j) % 4 === 0)
            .map((other, j) => (
              <line
                key={`${i}-${j}`}
                x1={node.x}
                y1={node.y}
                x2={other.x}
                y2={other.y}
              />
            ))
        )}
      </svg>

      {nodes.map((node, i) => (
        <span
          key={i}
          className={`network-node ${node.danger ? "danger-node" : ""}`}
          style={{
            left: `${node.x}%`,
            top: `${node.y}%`,
            animationDelay: `${i * 0.17}s`
          }}
        />
      ))}

      <div className="network-center">
        <Shield size={25} />
        <span>TRUST<br />CORE</span>
      </div>

      <div className="network-label label-a">
        <span className="pulse-dot" />
        Sample network
      </div>

      <div className="network-label label-b">15 sample nodes</div>
    </div>
  );
}

function MoreDots() {
  return <button className="more-button" aria-label="More options">•••</button>;
}

export default function Home() {
  const [events, setEvents] = useState(demoEvents);
  const [selected, setSelected] = useState(demoEvents[0]);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(
    "Demo environment · Upload a CSV to analyze authentication logs."
  );
  const [apiStatus, setApiStatus] = useState("Checking");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [analysisSummary, setAnalysisSummary] = useState(null);

  const fileRef = useRef(null);

  useEffect(() => {
    const title = document.querySelector(".hero-title");

    if (title) {
      anime({
        targets: title,
        opacity: [0, 1],
        translateY: [18, 0],
        duration: 850,
        easing: "easeOutExpo"
      });
    }

    if (!API) {
      setApiStatus("Offline");
      return;
    }

    fetch(`${API}/health`)
      .then(response => {
        if (!response.ok) throw new Error("API unavailable");
        return response.json();
      })
      .then(() => setApiStatus("Online"))
      .catch(() => setApiStatus("Offline"));
  }, []);

  const filtered = useMemo(() => {
    return events.filter(event => {
      const matchesFilter =
        filter === "All" || event.severity === filter;

      const searchable = [
        event.user,
        event.ip,
        event.location,
        event.reason
      ].join(" ").toLowerCase();

      return matchesFilter &&
        searchable.includes(query.toLowerCase());
    });
  }, [events, filter, query]);

  const criticalCount = events.filter(
    event => event.severity === "Critical"
  ).length;

  const highCount = events.filter(
    event => event.severity === "High"
  ).length;

  const totalEvents = analysisSummary?.total_events ?? events.length;

  async function analyzeFile(file) {
    if (!file) return;

    if (!API) {
      setNotice(
        "Python API is not configured. Deploy your FastAPI backend and set NEXT_PUBLIC_API_URL."
      );
      return;
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setNotice("Please select a CSV file.");
      return;
    }

    setBusy(true);
    setNotice(`Analyzing ${file.name}...`);

    try {
      const form = new FormData();
      form.append("file", file);

      const response = await fetch(`${API}/analyze`, {
        method: "POST",
        body: form
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Analysis failed");
      }

      const normalized = (data.events || []).map((event, index) => ({
        id: event.event_id || `ANL-${1000 + index}`,
        user: event.username || "Unknown",
        ip: event.source_ip || "Unknown",
        location: event.country || "Unknown",
        device: event.device_id || event.user_agent || "Unknown device",
        time: event.timestamp
          ? new Date(event.timestamp).toLocaleTimeString()
          : "Unknown",
        severity: event.severity || "Low",
        reason: (event.reasons || []).join(", ") || "No notable indicators",
        risk: event.risk_score ?? 0
      }));

      setEvents(normalized);
      setSelected(normalized[0] || null);
      setAnalysisSummary(data.summary || null);

      setNotice(
        `Analysis completed · ${data.summary?.total_events ?? normalized.length} events processed`
      );
    } catch (error) {
      setNotice(`Analysis failed: ${error.message}`);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function downloadReport() {
    const report = {
      generated_at: new Date().toISOString(),
      product: "TrustNext",
      data_type: analysisSummary ? "Analyzed CSV" : "Demo data",
      summary: analysisSummary,
      events
    };

    const blob = new Blob(
      [JSON.stringify(report, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = "trustnext-security-report.json";
    anchor.click();

    URL.revokeObjectURL(url);
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <Shield size={21} />
            <span />
          </div>

          <div>
            <b>trust<span>next</span></b>
            <small>THREAT INTELLIGENCE</small>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="workspace">
          <div className="workspace-avatar">TN</div>
          <div>
            <b>Security workspace</b>
            <small>Personal environment</small>
          </div>
          <ChevronDown size={15} />
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          <a className="nav-item active">
            <LayoutDashboard size={17} />
            Overview
            <span className="nav-active" />
          </a>

          <a className="nav-item">
            <Activity size={17} />
            Threat activity
            <span className="nav-count">{events.length}</span>
          </a>

          <a className="nav-item">
            <Network size={17} />
            Network map
          </a>

          <a className="nav-item">
            <Users size={17} />
            Identities
          </a>
        </nav>

        <div className="nav-label second">MANAGEMENT</div>

        <nav>
          <a className="nav-item"><Terminal size={17} />Log explorer</a>
          <a className="nav-item"><SlidersHorizontal size={17} />Detection rules</a>
          <a className="nav-item"><LockKeyhole size={17} />Access control</a>
        </nav>

        <div className="sidebar-bottom">
          <div className="engine-card">
            <div className="engine-head">
              <span className="pulse-dot" />
              <b>Detection engine</b>
              <span className={`engine-status ${apiStatus.toLowerCase()}`}>
                {apiStatus}
              </span>
            </div>

            <p>
              {apiStatus === "Online"
                ? "Python analysis API connected."
                : "Backend unavailable. Demo interface remains accessible."}
            </p>

            <div className="engine-bar">
              <i style={{ width: apiStatus === "Online" ? "100%" : "28%" }} />
            </div>
          </div>

          <div className="profile">
            <div className="profile-avatar">MJ</div>
            <div>
              <b>Security Analyst</b>
              <small>Administrator</small>
            </div>
            <MoreDots />
          </div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="top-left">
            <button
              className="mobile-menu"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu />
            </button>

            <div className="breadcrumb">
              Workspace <span>/</span> <b>Overview</b>
            </div>
          </div>

          <div className="top-actions">
            <div className="system-pill">
              <span className="pulse-dot" />
              {apiStatus === "Online" ? "API connected" : "Demo environment"}
            </div>

            <button className="icon-button" aria-label="Search">
              <Search size={17} />
            </button>

            <button className="icon-button notification" aria-label="Notifications">
              <Bell size={17} />
              <i />
            </button>

            <div className="top-avatar">MJ</div>
          </div>
        </header>

        <div className="content">
          <div className="hero-row">
            <div>
              <div className="eyebrow">
                <span />
                SECURITY OVERVIEW
                <span className="eyebrow-line" />
              </div>

              <h1 className="hero-title">
                See threats <em>before</em>
                <br />
                they become breaches.
              </h1>

              <p className="hero-subtitle">
                A unified view of authentication signals, suspicious
                behavior, and emerging risks across your environment.
              </p>
            </div>

            <div className="hero-actions">
              <button className="button-secondary" onClick={downloadReport}>
                <Download size={16} />
                Export report
              </button>

              <button
                className="button-primary"
                onClick={() => fileRef.current?.click()}
                disabled={busy}
              >
                {busy ? <span className="spinner" /> : <Upload size={16} />}
                Analyze log file
              </button>

              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                hidden
                onChange={event => analyzeFile(event.target.files?.[0])}
              />
            </div>
          </div>

          <div className="notice">
            <Sparkles size={15} />
            <span>{notice}</span>
            <button
              onClick={() =>
                setNotice(
                  "CSV columns required: timestamp, username, source_ip, success. Optional: country, device_id, user_agent."
                )
              }
              aria-label="CSV format information"
            >
              <CircleHelp size={15} />
            </button>
          </div>

          <div className="section-heading">
            <div>
              <h2>Security posture</h2>
              <p>
                {analysisSummary
                  ? "Uploaded CSV analysis"
                  : "Illustrative sample events"}
              </p>
            </div>

            <div className="period-select">
              <Clock3 size={14} />
              {analysisSummary ? "Uploaded dataset" : "Demo dataset"}
              <ChevronDown size={14} />
            </div>
          </div>

          <div className="metrics-grid">
            <MetricCard
              icon={Activity}
              label="Events analyzed"
              value={totalEvents.toLocaleString()}
              index={0}
            />

            <MetricCard
              icon={ShieldAlert}
              label="Critical threats"
              value={String(criticalCount).padStart(2, "0")}
              index={1}
            />

            <MetricCard
              icon={AlertTriangle}
              label="High-risk events"
              value={String(highCount).padStart(2, "0")}
              index={2}
            />

            <MetricCard
              icon={ShieldCheck}
              label="Protected identities"
              value={analysisSummary
                ? String(analysisSummary.unique_identities ?? 0)
                : "DEMO"}
              index={3}
            />
          </div>

          <div className="overview-grid">
            <section className="panel activity-panel">
              <div className="panel-heading">
                <div>
                  <h3>Authentication activity</h3>
                  <p>Illustrative visualization, not live telemetry</p>
                </div>
                <span className="live-tag">SAMPLE DATA</span>
              </div>

              <div className="chart-summary">
                <div>
                  <strong>{analysisSummary
                    ? analysisSummary.total_events
                    : "2,846"}</strong>
                  <span>sample sign-in attempts</span>
                </div>

                <div className="chart-legend">
                  <span><i className="legend-normal" />Normal</span>
                  <span><i className="legend-risk" />Flagged</span>
                </div>
              </div>

              <div className="chart-area">
                <div className="chart-y">
                  <span>100</span>
                  <span>75</span>
                  <span>50</span>
                  <span>25</span>
                  <span>0</span>
                </div>

                <div className="chart-main">
                  <div className="chart-guides">
                    <i /><i /><i /><i /><i />
                  </div>

                  <div className="bars">
                    {chartValues.map((value, index) => (
                      <div className="bar-group" key={index}>
                        <i
                          className="bar-normal"
                          style={{ height: `${value}%` }}
                        />
                        <i
                          className="bar-flagged"
                          style={{ height: `${Math.max(3, (index * 7) % 23)}%` }}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="chart-x">
                    <span>00:00</span>
                    <span>04:00</span>
                    <span>08:00</span>
                    <span>12:00</span>
                    <span>16:00</span>
                    <span>20:00</span>
                    <span>Sample</span>
                  </div>
                </div>
              </div>
            </section>

            <section className="panel network-panel">
              <div className="panel-heading">
                <div>
                  <h3>Network intelligence</h3>
                  <p>Illustrative connection topology</p>
                </div>
                <MoreDots />
              </div>

              <NetworkVisual />

              <div className="network-stats">
                <div>
                  <span className="stat-dot cyan-dot" />
                  Trusted nodes <b>12</b>
                </div>
                <div>
                  <span className="stat-dot red-dot" />
                  Flagged nodes <b>03</b>
                </div>
              </div>
            </section>
          </div>

          <section className="panel events-panel">
            <div className="panel-heading events-heading">
              <div>
                <h3>Security events</h3>
                <p>
                  {analysisSummary
                    ? "Events generated from your uploaded CSV"
                    : "Example events for interface demonstration"}
                </p>
              </div>

              <button
                className="button-ghost"
                onClick={() => setFilter("All")}
              >
                View all events <ArrowUpRight size={15} />
              </button>
            </div>

            <div className="table-tools">
              <div className="table-search">
                <Search size={15} />
                <input
                  placeholder="Search user, IP, location..."
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                />
              </div>

              <div className="filter-group">
                {["All", "Critical", "High", "Medium", "Low"].map(level => (
                  <button
                    key={level}
                    className={filter === level ? "selected" : ""}
                    onClick={() => setFilter(level)}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>EVENT / IDENTITY</th>
                    <th>SOURCE IP</th>
                    <th>LOCATION</th>
                    <th>RISK LEVEL</th>
                    <th>RISK SCORE</th>
                    <th>TIME</th>
                  </tr>
                </thead>

                <tbody>
                  {filtered.map((event, index) => (
                    <tr
                      key={event.id}
                      onClick={() => setSelected(event)}
                      className={selected?.id === event.id ? "row-selected" : ""}
                    >
                      <td>
                        <div className="event-user">
                          <span className={`event-avatar avatar-${index % 4}`}>
                            {event.user.slice(0, 1).toUpperCase()}
                          </span>

                          <span>
                            <b>{event.user}</b>
                            <small>{event.id}</small>
                          </span>
                        </div>
                      </td>

                      <td className="mono">{event.ip}</td>

                      <td>
                        <span className="location-cell">
                          <Globe2 size={13} />
                          {event.location}
                        </span>
                      </td>

                      <td><Severity level={event.severity} /></td>

                      <td>
                        <div className="risk-cell">
                          <div className="risk-track">
                            <i style={{ width: `${event.risk}%` }} />
                          </div>
                          <b>{event.risk}</b>
                        </div>
                      </td>

                      <td className="time-cell">{event.time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filtered.length === 0 && (
                <div className="empty-state">
                  No events match the current filters.
                </div>
              )}
            </div>

            <div className="table-footer">
              <span>
                Showing <b>{filtered.length}</b> of <b>{events.length}</b> events
              </span>
              <span>Click an event to inspect details</span>
            </div>
          </section>

          <footer className="footer">
            <span>© 2026 TRUSTNEXT SECURITY SYSTEMS</span>
            <span>
              <i className="pulse-dot" />
              Detection interface <b>v1.1.0</b>
            </span>
          </footer>
        </div>
      </section>

      <AnimatePresence>
        {selected && (
          <motion.aside
            className="detail-drawer"
            initial={{ x: 420 }}
            animate={{ x: 0 }}
            exit={{ x: 420 }}
            transition={{ type: "spring", damping: 28, stiffness: 250 }}
          >
            <div className="drawer-head">
              <div>
                <span className="eyebrow">EVENT INVESTIGATION</span>
                <h3>Event details</h3>
              </div>

              <button
                className="icon-button"
                onClick={() => setSelected(null)}
                aria-label="Close event details"
              >
                <X size={18} />
              </button>
            </div>

            <div className="drawer-risk">
              <div className="risk-orb">
                <span>{selected.risk}</span>
                <small>RISK</small>
              </div>

              <div>
                <Severity level={selected.severity} />
                <h2>{selected.severity} risk detected</h2>
                <p>{selected.reason}</p>
              </div>
            </div>

            <div className="detail-section">
              <h4>IDENTITY & SOURCE</h4>

              {[
                ["Username", selected.user],
                ["Source IP", selected.ip],
                ["Location", selected.location],
                ["Device", selected.device],
                ["Timestamp", selected.time],
                ["Event ID", selected.id]
              ].map(([key, value]) => (
                <div className="detail-row" key={key}>
                  <span>{key}</span>
                  <b>{value}</b>
                </div>
              ))}
            </div>

            <div className="drawer-recommendation">
              <div><Zap size={16} /> Recommended action</div>

              <p>
                {selected.severity === "Critical"
                  ? "Review the account immediately, verify the user, and consider temporarily blocking the source."
                  : selected.severity === "High"
                    ? "Verify the login with the account owner and review related authentication events."
                    : "Monitor for repeated anomalies and compare with the user's baseline."}
              </p>
            </div>

            <button
              className="button-primary full-button"
              onClick={() => setSelected(null)}
            >
              Mark reviewed <ShieldCheck size={16} />
            </button>
          </motion.aside>
        )}
      </AnimatePresence>

      {mobileOpen && (
        <div
          className="mobile-scrim"
          onClick={() => setMobileOpen(false)}
        />
      )}
    </main>
  );
}
