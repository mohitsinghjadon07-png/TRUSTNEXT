
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import anime from "animejs";
import {
  Activity, AlertTriangle, ArrowUpRight, Bell, Check,
  ChevronDown, CircleHelp, Clock3, Download, Globe2,
  LayoutDashboard, LockKeyhole, Menu, Network, Search,
  Shield, ShieldAlert, ShieldCheck, SlidersHorizontal,
  Sparkles, Terminal, Upload, Users, X, Zap
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "";

const demoEvents = [
  { id: "DEMO-1048", user: "alex.morgan", ip: "185.220.101.14", location: "Frankfurt, DE", device: "Unknown Linux", time: "09:42:18", severity: "Critical", reason: "Repeated failed logins followed by success", risk: 96 },
  { id: "DEMO-1047", user: "sarah.chen", ip: "103.84.12.90", location: "Mumbai, IN", device: "Chrome · Windows", time: "09:38:04", severity: "High", reason: "Unfamiliar source IP", risk: 78 },
  { id: "DEMO-1046", user: "james.wilson", ip: "45.129.56.21", location: "Amsterdam, NL", device: "Firefox · Linux", time: "09:31:52", severity: "High", reason: "Multiple authentication failures", risk: 74 },
  { id: "DEMO-1045", user: "emma.davis", ip: "49.36.88.120", location: "Indore, IN", device: "Safari · iOS", time: "09:24:11", severity: "Medium", reason: "New device fingerprint", risk: 52 },
  { id: "DEMO-1044", user: "noah.brown", ip: "117.211.44.8", location: "Bhopal, IN", device: "Edge · Windows", time: "09:17:39", severity: "Low", reason: "Normal authentication pattern", risk: 12 }
];

const chartValues = [28,42,35,64,48,76,58,88,67,53,79,61,94,72,84,59,68,91,74,82,66,96,71,86];

function Severity({ level }) {
  return (
    <span className={`severity ${String(level).toLowerCase()}`}>
      <i />{level}
    </span>
  );
}

function MetricCard({ icon: Icon, label, value, index, tone }) {
  return (
    <motion.article
      className={`metric-card wave-frame ${tone}`}
      initial={{ opacity: 0, y: 35, rotateX: -16, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
      whileHover={{ y: -7, rotateY: -3, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{
        delay: index * 0.1,
        duration: 0.65,
        type: "spring",
        stiffness: 110,
        damping: 15
      }}
    >
      <svg className="card-waves" viewBox="0 0 320 120" preserveAspectRatio="none" aria-hidden="true">
        <path className="card-wave-path wave-one" d="M-20 72 C35 30 70 110 125 70 S220 30 340 72" />
        <path className="card-wave-path wave-two" d="M-20 88 C40 48 80 118 145 83 S250 48 340 88" />
        <path className="card-wave-path wave-three" d="M-20 100 C40 72 80 128 150 100 S250 72 340 100" />
      </svg>

      <div className="metric-top">
        <span className="metric-icon"><Icon size={17} /></span>
        <span className="metric-change">LIVE VIEW</span>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-label">{label}</div>
      <div className="metric-foot">
        <span className="pulse-dot" />
        <span>Dashboard indicator</span>
      </div>
    </motion.article>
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
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="network-lines">
        {nodes.map((node, i) =>
          nodes.slice(i + 1).filter((_, j) => (i + j) % 4 === 0).map((other, j) => (
            <line key={`${i}-${j}`} x1={node.x} y1={node.y} x2={other.x} y2={other.y} />
          ))
        )}
      </svg>

      {nodes.map((node, i) => (
        <span
          key={i}
          className={`network-node ${node.danger ? "danger-node" : ""}`}
          style={{ left: `${node.x}%`, top: `${node.y}%` }}
        />
      ))}

      <div className="network-center">
        <Shield size={25} />
        <span>TRUST<br />CORE</span>
      </div>
      <div className="network-label label-a"><span className="pulse-dot" />Sample network</div>
      <div className="network-label label-b">15 sample nodes</div>
    </div>
  );
}

export default function Home() {
  const [events, setEvents] = useState(demoEvents);
  const [selected, setSelected] = useState(demoEvents[0]);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("Demo environment · Upload a CSV to analyze authentication logs.");
  const [apiStatus, setApiStatus] = useState("Checking");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [analysisSummary, setAnalysisSummary] = useState(null);
  const [reviewedIds, setReviewedIds] = useState([]);

  const fileRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const title = document.querySelector(".hero-title");

    if (title) {
      anime({
        targets: title,
        opacity: [0, 1],
        translateY: [28, 0],
        duration: 1100,
        easing: "easeOutExpo"
      });
    }

    anime({
      targets: ".card-wave-path",
      strokeDashoffset: [anime.setDashoffset, 0],
      opacity: [0.2, 0.8],
      duration: 3000,
      delay: anime.stagger(250),
      direction: "alternate",
      loop: true,
      easing: "easeInOutSine"
    });

    anime({
      targets: ".network-node",
      scale: [0.7, 1.5],
      opacity: [0.4, 1],
      duration: 1300,
      delay: anime.stagger(80),
      direction: "alternate",
      loop: true,
      easing: "easeInOutSine"
    });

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
      const matchesFilter = filter === "All" || event.severity === filter;
      const searchable = [
        event.user, event.ip, event.location, event.reason, event.id
      ].join(" ").toLowerCase();

      return matchesFilter && searchable.includes(query.toLowerCase());
    });
  }, [events, filter, query]);

  const criticalCount = events.filter(e => e.severity === "Critical").length;
  const highCount = events.filter(e => e.severity === "High").length;
  const totalEvents = analysisSummary?.total_events ?? events.length;

  function jumpTo(id) {
    setMobileOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function analyzeFile(file) {
    if (!file) return;

    if (!API) {
      setNotice("Python API is not configured. Deploy your FastAPI backend and set NEXT_PUBLIC_API_URL.");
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
        time: event.timestamp ? new Date(event.timestamp).toLocaleTimeString() : "Unknown",
        severity: event.severity || "Low",
        reason: (event.reasons || []).join(", ") || "No notable indicators",
        risk: event.risk_score ?? 0
      }));

      setEvents(normalized);
      setSelected(normalized[0] || null);
      setAnalysisSummary(data.summary || null);
      setReviewedIds([]);
      setNotice(`Analysis completed · ${data.summary?.total_events ?? normalized.length} events processed.`);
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
      events,
      reviewed_event_ids: reviewedIds
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = "trustnext-security-report.json";
    anchor.click();

    URL.revokeObjectURL(url);
    setNotice("Security report exported.");
  }

  function markReviewed() {
    if (!selected) return;

    setReviewedIds(current =>
      current.includes(selected.id) ? current : [...current, selected.id]
    );

    setNotice(`${selected.id} marked as reviewed in this session.`);
    setSelected(null);
  }

  return (
    <motion.main
      className="app-shell page-fold"
      initial={{ opacity: 0, rotateX: -9, y: 25, scale: 0.985 }}
      animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
      transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
      style={{ perspective: 1400, transformOrigin: "top center" }}
    >
      <aside className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Shield size={21} /><span /></div>
          <div>
            <b>trust<span>next</span></b>
            <small>THREAT INTELLIGENCE</small>
          </div>
          <button className="mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <button className="workspace" onClick={() => setNotice("Workspace: Personal environment · TrustNext security dashboard.")}>
          <div className="workspace-avatar">TN</div>
          <div>
            <b>Security workspace</b>
            <small>Personal environment</small>
          </div>
          <ChevronDown size={15} />
        </button>

        <div className="nav-label">WORKSPACE</div>
        <nav>
          <button className="nav-item active" onClick={() => jumpTo("overview")}>
            <LayoutDashboard size={17} />Overview<span className="nav-active" />
          </button>
          <button className="nav-item" onClick={() => jumpTo("threat-activity")}>
            <Activity size={17} />Threat activity<span className="nav-count">{events.length}</span>
          </button>
          <button className="nav-item" onClick={() => jumpTo("network-map")}>
            <Network size={17} />Network map
          </button>
          <button className="nav-item" onClick={() => jumpTo("identities")}>
            <Users size={17} />Identities
          </button>
        </nav>

        <div className="nav-label second">MANAGEMENT</div>
        <nav>
          <button className="nav-item" onClick={() => { jumpTo("threat-activity"); searchRef.current?.focus(); }}>
            <Terminal size={17} />Log explorer
          </button>
          <button className="nav-item" onClick={() => setNotice("Detection rules currently use configured backend heuristics. Rule editing is not implemented.")}>
            <SlidersHorizontal size={17} />Detection rules
          </button>
          <button className="nav-item" onClick={() => setNotice("Access control is not implemented in this dashboard. No permissions were changed.")}>
            <LockKeyhole size={17} />Access control
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="engine-card">
            <div className="engine-head">
              <span className="pulse-dot" />
              <b>Detection engine</b>
              <span className={`engine-status ${apiStatus.toLowerCase()}`}>{apiStatus}</span>
            </div>
            <p>{apiStatus === "Online" ? "Python analysis API connected." : "Backend unavailable. Demo interface remains accessible."}</p>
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
            <button className="more-button" onClick={() => setNotice("Security Analyst · Personal dashboard profile. Profile editing is not enabled.")} aria-label="Profile information">•••</button>
          </div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="top-left">
            <button className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu />
            </button>
            <div className="breadcrumb">Workspace <span>/</span> <b>Overview</b></div>
          </div>

          <div className="top-actions">
            <div className="system-pill">
              <span className="pulse-dot" />
              {apiStatus === "Online" ? "API connected" : "Demo environment"}
            </div>

            <button className="icon-button" aria-label="Search events" onClick={() => { jumpTo("threat-activity"); searchRef.current?.focus(); }}>
              <Search size={17} />
            </button>

            <button className="icon-button notification" aria-label="Notifications" onClick={() => setNotice(`${criticalCount} critical and ${highCount} high-risk events are currently listed.`)}>
              <Bell size={17} /><i />
            </button>
            <div className="top-avatar">MJ</div>
          </div>
        </header>

        <div className="content" id="overview">
          <div className="hero-row">
            <div>
              <div className="eyebrow"><span />SECURITY OVERVIEW<span className="eyebrow-line" /></div>
              <h1 className="hero-title">See threats <em>before</em><br />they become breaches.</h1>
              <p className="hero-subtitle">
                A unified view of authentication signals, suspicious behavior, and emerging risks across your environment.
              </p>
            </div>

            <div className="hero-actions">
              <button className="button-secondary" onClick={downloadReport}>
                <Download size={16} />Export report
              </button>
              <button className="button-primary" onClick={() => fileRef.current?.click()} disabled={busy}>
                {busy ? <span className="spinner" /> : <Upload size={16} />}
                {busy ? "Analyzing..." : "Analyze log file"}
              </button>
              <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={e => analyzeFile(e.target.files?.[0])} />
            </div>
          </div>

          <div className="notice">
            <Sparkles size={15} />
            <span>{notice}</span>
            <button onClick={() => setNotice("Required CSV columns: timestamp, username, source_ip, success. Optional: country, device_id, user_agent.")} aria-label="CSV format help">
              <CircleHelp size={15} />
            </button>
          </div>

          <div className="section-heading">
            <div>
              <h2>Security posture</h2>
              <p>{analysisSummary ? "Uploaded CSV analysis" : "Illustrative sample events"}</p>
            </div>
            <button className="period-select" onClick={() => setNotice(analysisSummary ? "Current view: most recently uploaded CSV dataset." : "Current view: illustrative demo dataset.")}>
              <Clock3 size={14} />{analysisSummary ? "Uploaded dataset" : "Demo dataset"}<ChevronDown size={14} />
            </button>
          </div>

          <div className="metrics-grid">
            <MetricCard icon={Activity} label="Events analyzed" value={totalEvents.toLocaleString()} index={0} tone="cyan" />
            <MetricCard icon={ShieldAlert} label="Critical threats" value={String(criticalCount).padStart(2, "0")} index={1} tone="red" />
            <MetricCard icon={AlertTriangle} label="High-risk events" value={String(highCount).padStart(2, "0")} index={2} tone="amber" />
            <MetricCard icon={ShieldCheck} label="Protected identities" value={analysisSummary ? String(analysisSummary.unique_identities ?? 0) : "DEMO"} index={3} tone="violet" />
          </div>

          <div className="overview-grid">
            <motion.section className="panel activity-panel" id="threat-activity" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
              <div className="panel-heading">
                <div>
                  <h3>Authentication activity</h3>
                  <p>Illustrative visualization, not live telemetry</p>
                </div>
                <span className="live-tag">SAMPLE DATA</span>
              </div>

              <div className="chart-summary">
                <div>
                  <strong>{analysisSummary ? analysisSummary.total_events : "2,846"}</strong>
                  <span>sample sign-in attempts</span>
                </div>
                <div className="chart-legend">
                  <span><i className="legend-normal" />Normal</span>
                  <span><i className="legend-risk" />Flagged</span>
                </div>
              </div>

              <div className="chart-area">
                <div className="chart-y"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div>
                <div className="chart-main">
                  <div className="chart-guides"><i /><i /><i /><i /><i /></div>
                  <div className="bars">
                    {chartValues.map((value, index) => (
                      <div className="bar-group" key={index}>
                        <i className="bar-normal" style={{ height: `${value}%` }} />
                        <i className="bar-flagged" style={{ height: `${Math.max(3, (index * 7) % 23)}%` }} />
                      </div>
                    ))}
                  </div>
                  <div className="chart-x">
                    <span>00:00</span><span>04:00</span><span>08:00</span><span>12:00</span><span>16:00</span><span>20:00</span><span>Sample</span>
                  </div>
                </div>
              </div>
            </motion.section>

            <motion.section className="panel network-panel" id="network-map" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.48 }}>
              <div className="panel-heading">
                <div>
                  <h3>Network intelligence</h3>
                  <p>Illustrative connection topology</p>
                </div>
                <button className="more-button" onClick={() => setNotice("This network map is a generated sample topology, not a live network scan.")} aria-label="Network information">•••</button>
              </div>
              <NetworkVisual />
              <div className="network-stats">
                <div><span className="stat-dot cyan-dot" />Trusted nodes <b>12</b></div>
                <div><span className="stat-dot red-dot" />Flagged nodes <b>03</b></div>
              </div>
            </motion.section>
          </div>

          <motion.section className="panel events-panel" id="identities" initial={{ opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.58 }}>
            <div className="panel-heading events-heading">
              <div>
                <h3>Security events</h3>
                <p>{analysisSummary ? "Events generated from your uploaded CSV" : "Example events for interface demonstration"}</p>
              </div>
              <button className="button-ghost" onClick={() => { setFilter("All"); setQuery(""); }}>
                Reset filters <ArrowUpRight size={15} />
              </button>
            </div>

            <div className="table-tools">
              <div className="table-search">
                <Search size={15} />
                <input
                  ref={searchRef}
                  placeholder="Search user, IP, location..."
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                />
                {query && <button className="clear-search" onClick={() => setQuery("")} aria-label="Clear search"><X size={13} /></button>}
              </div>

              <div className="filter-group">
                {["All", "Critical", "High", "Medium", "Low"].map(level => (
                  <button key={level} className={filter === level ? "selected" : ""} onClick={() => setFilter(level)}>
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>IDENTITY</th><th>SOURCE IP</th><th>LOCATION</th><th>SEVERITY</th><th>RISK</th><th>TIME</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((event, index) => (
                    <motion.tr
                      key={event.id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.035 }}
                      className={`${selected?.id === event.id ? "row-selected" : ""} ${reviewedIds.includes(event.id) ? "row-reviewed" : ""}`}
                      onClick={() => setSelected(event)}
                    >
                      <td>
                        <div className="event-user">
                          <span className={`event-avatar avatar-${index % 4}`}>{event.user.slice(0, 1).toUpperCase()}</span>
                          <div>
                            <b>{event.user}</b>
                            <small>{event.id}{reviewedIds.includes(event.id) ? " · REVIEWED" : ""}</small>
                          </div>
                        </div>
                      </td>
                      <td className="mono">{event.ip}</td>
                      <td><span className="location-cell"><Globe2 size={12} />{event.location}</span></td>
                      <td><Severity level={event.severity} /></td>
                      <td>
                        <div className="risk-cell">
                          <span className="risk-track"><i style={{ width: `${event.risk}%` }} /></span>
                          <b>{event.risk}</b>
                        </div>
                      </td>
                      <td className="time-cell">{event.time}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>

              {filtered.length === 0 && <div className="empty-state">No events match your search or filter.</div>}
            </div>

            <div className="table-footer">
              <span>Showing <b>{filtered.length}</b> of <b>{events.length}</b> events</span>
              <span>Session review status is not saved to a database.</span>
            </div>
          </motion.section>

          <footer className="footer">
            <span>TRUSTNEXT SECURITY INTELLIGENCE</span>
            <span>BUILT FOR <b>VISIBILITY · ANALYSIS · RESPONSE</b></span>
          </footer>
        </div>
      </section>

      <AnimatePresence>
        {selected && (
          <>
            <motion.div className="drawer-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelected(null)} />
            <motion.aside
              className="detail-drawer"
              initial={{ x: "100%", rotateY: -12, opacity: 0 }}
              animate={{ x: 0, rotateY: 0, opacity: 1 }}
              exit={{ x: "100%", rotateY: -12, opacity: 0 }}
              transition={{ type: "spring", stiffness: 100, damping: 18 }}
            >
              <div className="drawer-head">
                <div>
                  <span className="eyebrow">EVENT INSPECTION</span>
                  <h3>Event details</h3>
                </div>
                <button className="icon-button" onClick={() => setSelected(null)} aria-label="Close event details"><X size={18} /></button>
              </div>

              <div className="drawer-risk">
                <div className="risk-orb"><span>{selected.risk}</span><small>RISK SCORE</small></div>
                <div>
                  <Severity level={selected.severity} />
                  <h2>{selected.reason}</h2>
                  <p>Review the identity and source details before taking action.</p>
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
                    <span>{key}</span><b>{value}</b>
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

              <button className="button-primary full-button" onClick={markReviewed}>
                <Check size={16} />Mark reviewed
              </button>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {mobileOpen && <div className="mobile-scrim" onClick={() => setMobileOpen(false)} />}
    </motion.main>
  );
}
