import { useEffect, useState } from "react";
import netlifyIdentity from "netlify-identity-widget";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList,
  Cell
} from "recharts";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBolt,
  faChartBar,
  faCircleCheck,
  faFilePdf,
  faFlask,
  faLock,
  faRightFromBracket,
  faRotateRight,
  faUpload,
  faUserTie,
  faUsers
} from "@fortawesome/free-solid-svg-icons";
import { sampleReport } from "./sampleData";

const BO_THRESHOLD = 92;
const TA_THRESHOLD = 72;

const titleCase = (name) =>
  String(name || "")
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");

const sheetName = (name) => titleCase(name).toUpperCase();

const chartName = (name, maxLength = 23) => {
  // Split name into parts and keep only first and last name
  const parts = sheetName(name).split(/\s+/);
  const displayName = parts.length > 2 
    ? `${parts[0]} ${parts[parts.length - 1]}` 
    : parts.join(" ");
  
  // Apply horizontal truncation if still too long
  return displayName.length > maxLength ? `${displayName.slice(0, maxLength - 2)}...` : displayName;
};

const formatRate = (value) => `${Number(value).toFixed(2)}%`;

const IconLabel = ({ icon, children, color = "currentColor" }) => (
  <span className="icon-label">
    <FontAwesomeIcon icon={icon} style={{ color }} />
    <span>{children}</span>
  </span>
);

const useIsMobileChart = () => {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 700px)").matches : false
  );

  useEffect(() => {
    const query = window.matchMedia("(max-width: 700px)");
    const update = () => setIsMobile(query.matches);

    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return isMobile;
};

const SummaryItem = ({ icon, label, value, sub }) => (
  <div className="summary-item">
    <div className="summary-icon">
      <FontAwesomeIcon icon={icon} />
    </div>
    <div>
      <div className="summary-label">{label}</div>
      <div className="summary-value">{value}</div>
      {sub && <div className="summary-sub">{sub}</div>}
    </div>
  </div>
);

const SheetTable = ({ title, data, rateKey, threshold }) => (
  <section className="sheet-card">
    <table className="sheet-table">
      <colgroup>
        <col className="sheet-name-col" />
        <col className="sheet-rate-col" />
      </colgroup>
      <thead>
        <tr>
          <th>BRMS</th>
          <th>{title}</th>
        </tr>
      </thead>
      <tbody>
        {data.map((brm, index) => {
          const rate = brm[rateKey];
          const good = rate >= threshold;

          return (
            <tr className={good ? "row-good" : "row-bad"} key={`${rateKey}-${brm.name}-${index}`}>
              <td>{sheetName(brm.name)}</td>
              <td>{formatRate(rate)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </section>
);

const SheetChart = ({ title, xLabel, data, rateKey }) => {
  const isMobile = useIsMobileChart();
  const rowPitch = isMobile ? 24 : 22;
  const verticalChrome = isMobile ? 98 : 108;
  const minChartHeight = isMobile ? 380 : 430;
  const height = Math.max(minChartHeight, data.length * rowPitch + verticalChrome);
  const axisWidth = isMobile ? 113 : 172;
  const leftMargin = isMobile ? 0 : 7;
  const rightMargin = isMobile ? 48 : 70;
  const tickFont = isMobile ? 9.5 : 11;
  const barSize = isMobile ? 11 : 10;

  return (
    <section className="chart-card">
      <div className="chart-title">{title}</div>
      <div className="chart-wrap" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ left: leftMargin, right: rightMargin, top: 10, bottom: 36 }}
            barCategoryGap={isMobile ? "10%" : "11%"}
            className="metric-chart"
          >
            <CartesianGrid stroke="#d8d8d8" horizontal={false} />
            <XAxis
              type="number"
              domain={[0, 100]}
              ticks={[0, 50, 100]}
              tickFormatter={formatRate}
              tick={{ fontSize: isMobile ? 9.5 : 11, fill: "#111" }}
              axisLine={{ stroke: "#bfbfbf" }}
              tickLine={{ stroke: "#bfbfbf" }}
              label={{
                value: xLabel,
                position: "insideBottomRight",
                offset: -24,
                fill: "#111",
                fontSize: isMobile ? 9.5 : 11
              }}
            />
            <YAxis
              type="category"
              dataKey="name"
              interval={0}
              tickFormatter={(name) => chartName(name, isMobile ? 16 : 23)}
              tick={{
                fontSize: tickFont,
                fill: "#111",
                fontWeight: 600,
                dominantBaseline: "middle"
              }}
              axisLine={{ stroke: "#bfbfbf" }}
              tickLine={false}
              label={
                isMobile
                  ? undefined
                  : {
                      value: "BRMs",
                      angle: -90,
                      position: "insideLeft",
                      fill: "#111",
                      fontSize: 11,
                      fontWeight: 700,
                      offset: -10
                    }
              }
              width={axisWidth}
            />
            <Tooltip
              formatter={(value) => [formatRate(value), xLabel]}
              labelFormatter={sheetName}
              contentStyle={{
                background: "#fff",
                border: "1px solid #c8c8c8",
                borderRadius: 0,
                color: "#111",
                fontSize: 12
              }}
            />
            <Bar dataKey={rateKey} fill="#4285f4" radius={[0, 2, 2, 0]} barSize={barSize}>
              <LabelList
                dataKey={rateKey}
                position="right"
                formatter={formatRate}
                style={{ fill: "#111", fontSize: isMobile ? 9.5 : 11, fontWeight: 600 }}
              />
              {data.map((entry, index) => (
                <Cell key={`${entry.name}-${index}`} fill="#4285f4" />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};

export default function App() {
  const [user, setUser] = useState(() => netlifyIdentity.currentUser());
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadMsg, setLoadMsg] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [meta, setMeta] = useState({});

  const hasResults = Boolean(data);
  const isAuthenticated = Boolean(user);

  useEffect(() => {
    const onLogin = (loggedInUser) => {
      setUser(loggedInUser);
      setError(null);
    };
    const onLogout = () => {
      setUser(null);
      setFile(null);
      setData(null);
      setMeta({});
    };

    netlifyIdentity.on("login", onLogin);
    netlifyIdentity.on("logout", onLogout);
    return () => {
      netlifyIdentity.off("login", onLogin);
      netlifyIdentity.off("logout", onLogout);
    };
  }, []);

  const handleFile = (selectedFile) => {
    if (!isAuthenticated) {
      setError("Please log in to upload and analyze reports.");
      return;
    }

    if (!selectedFile) return;

    if (selectedFile.type !== "application/pdf") {
      setError("Please upload a PDF report.");
      return;
    }

    setFile(selectedFile);
    setError(null);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    handleFile(event.dataTransfer?.files?.[0] || event.target.files?.[0]);
  };

  const showReport = (parsed) => {
    const sortedByBO = [...parsed.brms].sort((a, b) => b.boRetentionRate - a.boRetentionRate);
    const sortedByTA = [...parsed.brms].sort((a, b) => b.terminalActivityRate - a.terminalActivityRate);

    const boGreen = parsed.brms.filter((brm) => brm.boRetentionRate >= BO_THRESHOLD).length;
    const taGreen = parsed.brms.filter((brm) => brm.terminalActivityRate >= TA_THRESHOLD).length;

    setMeta({
      date: parsed.date,
      manager: parsed.clusterManager,
      total: parsed.brms.length,
      boGreen,
      taGreen
    });
    setData({ sortedByBO, sortedByTA });
  };

  const resetReport = () => {
    setData(null);
    setFile(null);
    setMeta({});
    setError(null);
  };

  const loadDemo = () => {
    if (!isAuthenticated) {
      setError("Please log in to use the analyzer.");
      return;
    }

    setError(null);
    setFile(null);
    showReport(sampleReport);
  };

  const analyze = async () => {
    if (!file) return;
    if (!isAuthenticated) {
      setError("Please log in to analyze reports.");
      return;
    }

    const token = user?.token?.access_token;
    if (!token) {
      setError("Your session expired. Please log in again.");
      return;
    }

    setLoading(true);
    setError(null);

    const messages = [
      "Reading your PDF report...",
      "Extracting BRM performance data...",
      "Ranking and color-coding results...",
      "Building charts..."
    ];
    let messageIndex = 0;
    setLoadMsg(messages[messageIndex]);

    const ticker = setInterval(() => {
      messageIndex = (messageIndex + 1) % messages.length;
      setLoadMsg(messages[messageIndex]);
    }, 1800);

    try {
      const pdfBase64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(",")[1]);
        reader.onerror = () => reject(new Error("Read failed"));
        reader.readAsDataURL(file);
      });

      const response = await fetch("/.netlify/functions/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ pdfBase64 })
      });

      const responseText = await response.text();
      let parsed;

      try {
        parsed = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error(
          "Analysis endpoint did not return JSON. If you are running locally, open the app with npm run dev and use the Netlify Dev URL, usually http://localhost:8888."
        );
      }

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          setError("Access not authorized");
          return;
        }
        throw new Error(parsed.error || "Analysis failed");
      }

      showReport(parsed);
    } catch (err) {
      setError(err.message || "Could not read the PDF. Make sure it is a Moniepoint Cluster Manager Daily Report.");
    } finally {
      clearInterval(ticker);
      setLoading(false);
    }
  };

  return (
    <div className={`app-shell${hasResults ? " report-mode" : ""}`}>
      <link
        href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700;800&display=swap"
        rel="stylesheet"
      />

      <div className={`app-frame${hasResults ? " report-frame" : ""}`}>
        <header className="app-header">
          <div className="brand-lockup">
            <div className="brand-mark">
              <div>M</div>
            </div>
            <div>
              <div className="app-title">Moniepoint BRM Performance Analyzer</div>
              <div className="app-subtitle">Automated performance ranking tool</div>
            </div>
          </div>

          {hasResults && (
            <button className="reset-button" onClick={resetReport}>
              <IconLabel icon={faRotateRight}>New Report</IconLabel>
            </button>
          )}
        </header>

        <button
          className={isAuthenticated ? "reset-button" : "primary-button"}
          onClick={() => (isAuthenticated ? netlifyIdentity.logout() : netlifyIdentity.open())}
        >
          <IconLabel icon={isAuthenticated ? faRightFromBracket : faLock}>
            {isAuthenticated ? `Logout (${user?.email || "user"})` : "Login with Netlify Identity"}
          </IconLabel>
        </button>

        {!isAuthenticated && (
          <div className="error-box">Please log in before uploading or analyzing any report.</div>
        )}

        {isAuthenticated && !hasResults && !loading && (
          <div className="upload-card" onDrop={handleDrop} onDragOver={(event) => event.preventDefault()} onClick={() => document.getElementById("pdfInput").click()}>
            <input id="pdfInput" type="file" accept=".pdf" onChange={handleDrop} style={{ display: "none" }} />
            <div className="upload-icon">
              <FontAwesomeIcon icon={file ? faFilePdf : faUpload} />
            </div>
            {file ? (
              <>
                <div className="upload-title selected-file">{file.name}</div>
                <div className="upload-subtitle">Ready to analyze</div>
              </>
            ) : (
              <>
                <div className="upload-title">Tap to upload PDF report</div>
                <div className="upload-subtitle">Cluster Manager Daily Report from Moniepoint HQ</div>
              </>
            )}
          </div>
        )}

        {isAuthenticated && file && !hasResults && !loading && (
          <button className="primary-button" onClick={analyze}>
            <IconLabel icon={faBolt}>Analyze & Rank Performance</IconLabel>
          </button>
        )}

        {isAuthenticated && !hasResults && !loading && (
          <button className="demo-button" onClick={loadDemo}>
            <IconLabel icon={faFlask}>Try Demo Data</IconLabel>
          </button>
        )}

        {error && <div className="error-box">{error}</div>}

        {loading && (
          <div className="loading-state">
            <div className="spinner" />
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
            <div className="loading-message">{loadMsg}</div>
            <div className="loading-subtitle">This takes about 15-20 seconds</div>
          </div>
        )}

        {data && (
          <main className="report-view">
            <section className="summary-strip">
              <SummaryItem icon={faUserTie} label="Cluster Manager" value={meta.manager || "Unknown"} sub={meta.date} />
              <SummaryItem icon={faUsers} label="Total BRMs" value={meta.total} />
              <SummaryItem
                icon={faCircleCheck}
                label="BO Green"
                value={`${meta.boGreen}/${meta.total}`}
                sub={`${meta.total - meta.boGreen} below 92%`}
              />
              <SummaryItem
                icon={faCircleCheck}
                label="TAR Green"
                value={`${meta.taGreen}/${meta.total}`}
                sub={`${meta.total - meta.taGreen} below 72%`}
              />
            </section>

            <section className="sheet-pair">
              <SheetTable
                title="BO RETENTION RATE"
                data={data.sortedByBO}
                rateKey="boRetentionRate"
                threshold={BO_THRESHOLD}
              />
              <SheetTable
                title="TERMINAL ACTIVITY RATE"
                data={data.sortedByTA}
                rateKey="terminalActivityRate"
                threshold={TA_THRESHOLD}
              />
            </section>

            <section className="chart-grid">
              <SheetChart
                title="BO RETENTION RATE vs. BRMS"
                xLabel="BO RETENTION RATE"
                data={data.sortedByBO}
                rateKey="boRetentionRate"
              />
              <SheetChart
                title="TERMINAL ACTIVITY RATE vs. BRMS"
                xLabel="TERMINAL ACTIVITY RATE"
                data={data.sortedByTA}
                rateKey="terminalActivityRate"
              />
            </section>
          </main>
        )}
      </div>
    </div>
  );
}
