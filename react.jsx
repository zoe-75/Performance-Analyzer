// import { useState } from "react";
// import {
//   BarChart, Bar, XAxis, YAxis, CartesianGrid,
//   Tooltip, ResponsiveContainer, ReferenceLine, Cell
// } from "recharts";

// const BO_THRESHOLD = 92;
// const TA_THRESHOLD = 72;

// const shortName = (name) => {
//   const parts = name.trim().split(" ");
//   return parts[0].charAt(0).toUpperCase() + parts[0].slice(1).toLowerCase() +
//     (parts[1] ? " " + parts[1][0].toUpperCase() + "." : "");
// };

// const Tag = ({ green }) => (
//   <span style={{
//     fontSize: "11px", fontWeight: "600", padding: "2px 8px",
//     borderRadius: "20px", marginLeft: "8px",
//     background: green ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)",
//     color: green ? "#22c55e" : "#ef4444"
//   }}>{green ? "GREEN" : "RED"}</span>
// );

// const RankedTable = ({ title, note, data, rateKey, threshold }) => (
//   <div style={{
//     background: "#0d1525", borderRadius: "16px",
//     border: "1px solid #1a2744", marginBottom: "24px", overflow: "hidden"
//   }}>
//     <div style={{
//       padding: "16px 20px", borderBottom: "1px solid #1a2744",
//       display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px"
//     }}>
//       <span style={{ fontWeight: "700", fontSize: "15px", color: "#e2e8f0" }}>{title}</span>
//       <span style={{ fontSize: "11px", color: "#475569" }}>{note}</span>
//     </div>

//     {/* Column headers */}
//     <div style={{
//       display: "grid", gridTemplateColumns: "32px 1fr 80px 60px",
//       padding: "8px 20px", borderBottom: "1px solid #1a2744"
//     }}>
//       {["#", "BRM Name", "Rate", "Status"].map((h, i) => (
//         <span key={i} style={{ fontSize: "11px", color: "#475569", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.5px" }}>{h}</span>
//       ))}
//     </div>

//     {data.map((brm, i) => {
//       const val = brm[rateKey];
//       const isGreen = val >= threshold;
//       return (
//         <div key={i} style={{
//           display: "grid", gridTemplateColumns: "32px 1fr 80px 60px",
//           alignItems: "center", padding: "11px 20px",
//           borderBottom: i < data.length - 1 ? "1px solid #111d35" : "none",
//           background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)",
//           transition: "background 0.15s"
//         }}>
//           <span style={{ fontSize: "12px", color: "#334155", fontWeight: "600" }}>{i + 1}</span>
//           <span style={{ fontSize: "13px", fontWeight: "500", color: "#cbd5e1", paddingRight: "8px" }}>
//             {brm.name.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ")}
//           </span>
//           <span style={{
//             fontSize: "14px", fontWeight: "700",
//             color: isGreen ? "#22c55e" : "#ef4444"
//           }}>{val.toFixed(1)}%</span>
//           <Tag green={isGreen} />
//         </div>
//       );
//     })}
//   </div>
// );

// const PerfChart = ({ title, data, rateKey, threshold, color }) => (
//   <div style={{
//     background: "#0d1525", borderRadius: "16px",
//     border: "1px solid #1a2744", padding: "20px", marginBottom: "24px"
//   }}>
//     <div style={{ fontWeight: "700", fontSize: "15px", color: "#e2e8f0", marginBottom: "4px" }}>{title}</div>
//     <div style={{ fontSize: "11px", color: "#475569", marginBottom: "16px" }}>
//       Dashed line = {threshold}% threshold
//     </div>
//     <ResponsiveContainer width="100%" height={280}>
//       <BarChart data={data} margin={{ left: -20, right: 8, top: 4, bottom: 40 }}>
//         <CartesianGrid strokeDasharray="3 3" stroke="#1a2744" />
//         <XAxis
//           dataKey="name"
//           tick={{ fontSize: 8.5, fill: "#475569" }}
//           tickFormatter={shortName}
//           angle={-35}
//           textAnchor="end"
//           interval={0}
//         />
//         <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#475569" }} />
//         <Tooltip
//           contentStyle={{
//             background: "#111d35", border: "1px solid #1a2744",
//             borderRadius: "10px", fontSize: "12px", color: "#e2e8f0"
//           }}
//           formatter={(val) => [val.toFixed(1) + "%", title]}
//           labelFormatter={(label) =>
//             label.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ")
//           }
//         />
//         <ReferenceLine
//           y={threshold}
//           stroke="#facc15"
//           strokeDasharray="5 4"
//           label={{ value: `${threshold}%`, fill: "#facc15", fontSize: 10, position: "right" }}
//         />
//         <Bar dataKey={rateKey} radius={[4, 4, 0, 0]} maxBarSize={32}>
//           {data.map((entry, index) => (
//             <Cell key={index} fill={entry[rateKey] >= threshold ? "#22c55e" : "#ef4444"} />
//           ))}
//         </Bar>
//       </BarChart>
//     </ResponsiveContainer>
//   </div>
// );

// const SummaryCard = ({ label, value, sub }) => (
//   <div style={{
//     background: "#0d1525", border: "1px solid #1a2744",
//     borderRadius: "12px", padding: "16px 20px", flex: 1, minWidth: "140px"
//   }}>
//     <div style={{ fontSize: "11px", color: "#475569", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "6px" }}>{label}</div>
//     <div style={{ fontSize: "22px", fontWeight: "700", color: "#e2e8f0" }}>{value}</div>
//     {sub && <div style={{ fontSize: "11px", color: "#475569", marginTop: "4px" }}>{sub}</div>}
//   </div>
// );

// export default function MoniePointBRMAnalyzer() {
//   const [file, setFile] = useState(null);
//   const [loading, setLoading] = useState(false);
//   const [loadMsg, setLoadMsg] = useState("");
//   const [data, setData] = useState(null);
//   const [error, setError] = useState(null);
//   const [meta, setMeta] = useState({});
//   const [activeTab, setActiveTab] = useState("bo");

//   const handleDrop = (e) => {
//     e.preventDefault();
//     const f = e.dataTransfer?.files?.[0] || e.target.files?.[0];
//     if (f && f.type === "application/pdf") { setFile(f); setError(null); }
//   };

//   const analyze = async () => {
//     if (!file) return;
//     setLoading(true);
//     setError(null);

//     const messages = [
//       "Reading your PDF report...",
//       "Extracting BRM performance data...",
//       "Ranking and color-coding results...",
//       "Building charts..."
//     ];
//     let mi = 0;
//     setLoadMsg(messages[mi]);
//     const ticker = setInterval(() => {
//       mi = (mi + 1) % messages.length;
//       setLoadMsg(messages[mi]);
//     }, 1800);

//     try {
//       const base64Data = await new Promise((res, rej) => {
//         const r = new FileReader();
//         r.onload = () => res(r.result.split(",")[1]);
//         r.onerror = () => rej(new Error("Read failed"));
//         r.readAsDataURL(file);
//       });

//       const response = await fetch("https://api.anthropic.com/v1/messages", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           model: "claude-sonnet-4-20250514",
//           max_tokens: 1000,
//           messages: [{
//             role: "user",
//             content: [
//               {
//                 type: "document",
//                 source: { type: "base64", media_type: "application/pdf", data: base64Data }
//               },
//               {
//                 type: "text",
//                 text: `From the BRM Summary table in this PDF extract: the report date, cluster manager name, and for each BRM: name, Top BO Retention Rate (number only, e.g. 100.0), Terminal Activity Rate (number only). Return ONLY valid JSON, no markdown, no explanation:
// {"date":"...","clusterManager":"...","brms":[{"name":"...","boRetentionRate":0.0,"terminalActivityRate":0.0}]}`
//               }
//             ]
//           }]
//         })
//       });

//       const result = await response.json();
//       const text = result.content.filter(b => b.type === "text").map(b => b.text).join("");
//       const clean = text.replace(/```json|```/g, "").trim();
//       const parsed = JSON.parse(clean);

//       const sortedByBO = [...parsed.brms].sort((a, b) => b.boRetentionRate - a.boRetentionRate);
//       const sortedByTA = [...parsed.brms].sort((a, b) => b.terminalActivityRate - a.terminalActivityRate);

//       const boGreen = parsed.brms.filter(b => b.boRetentionRate >= BO_THRESHOLD).length;
//       const taGreen = parsed.brms.filter(b => b.terminalActivityRate >= TA_THRESHOLD).length;

//       setMeta({ date: parsed.date, manager: parsed.clusterManager, total: parsed.brms.length, boGreen, taGreen });
//       setData({ sortedByBO, sortedByTA });
//     } catch (err) {
//       setError("Could not read the PDF. Make sure it is a Moniepoint Cluster Manager Daily Report.");
//       console.error(err);
//     } finally {
//       clearInterval(ticker);
//       setLoading(false);
//     }
//   };

//   return (
//     <div style={{
//       fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
//       minHeight: "100vh",
//       background: "#060d1a",
//       color: "#e2e8f0",
//       padding: "20px 16px 48px"
//     }}>
//       <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

//       {/* Header */}
//       <div style={{ maxWidth: "700px", margin: "0 auto 28px" }}>
//         <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
//           <div style={{
//             background: "linear-gradient(135deg, #0052cc, #0096ff)",
//             borderRadius: "10px", width: "38px", height: "38px",
//             display: "flex", alignItems: "center", justifyContent: "center",
//             fontWeight: "800", fontSize: "20px", color: "#fff", flexShrink: 0
//           }}>M</div>
//           <div>
//             <div style={{ fontWeight: "700", fontSize: "18px", lineHeight: 1.2 }}>Moniepoint BRM Analyzer</div>
//             <div style={{ fontSize: "12px", color: "#475569" }}>Automated performance ranking tool</div>
//           </div>
//         </div>
//       </div>

//       <div style={{ maxWidth: "700px", margin: "0 auto" }}>

//         {/* Upload area */}
//         {!data && !loading && (
//           <div
//             onDrop={handleDrop}
//             onDragOver={e => e.preventDefault()}
//             style={{
//               border: "2px dashed #1e3a5f",
//               borderRadius: "20px",
//               padding: "48px 24px",
//               textAlign: "center",
//               marginBottom: "20px",
//               transition: "border-color 0.2s",
//               background: file ? "rgba(0,82,204,0.06)" : "transparent",
//               cursor: "pointer"
//             }}
//             onClick={() => document.getElementById("pdfInput").click()}
//           >
//             <input id="pdfInput" type="file" accept=".pdf" onChange={handleDrop} style={{ display: "none" }} />
//             <div style={{ fontSize: "48px", marginBottom: "14px" }}>📋</div>
//             {file ? (
//               <>
//                 <div style={{ fontWeight: "600", fontSize: "15px", color: "#93c5fd" }}>{file.name}</div>
//                 <div style={{ fontSize: "12px", color: "#475569", marginTop: "4px" }}>Ready to analyze</div>
//               </>
//             ) : (
//               <>
//                 <div style={{ fontWeight: "600", fontSize: "16px", marginBottom: "6px" }}>Tap to upload PDF report</div>
//                 <div style={{ fontSize: "13px", color: "#475569" }}>Cluster Manager Daily Report from Moniepoint HQ</div>
//               </>
//             )}
//           </div>
//         )}

//         {file && !data && !loading && (
//           <button onClick={analyze} style={{
//             width: "100%", padding: "15px",
//             background: "linear-gradient(135deg, #0052cc, #0096ff)",
//             border: "none", borderRadius: "14px", color: "#fff",
//             fontFamily: "inherit", fontSize: "15px", fontWeight: "700",
//             cursor: "pointer", marginBottom: "16px", letterSpacing: "0.2px"
//           }}>
//             ⚡ Analyze & Rank Performance
//           </button>
//         )}

//         {error && (
//           <div style={{
//             background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
//             borderRadius: "12px", padding: "14px 18px", color: "#fca5a5",
//             fontSize: "13px", marginBottom: "16px"
//           }}>{error}</div>
//         )}

//         {/* Loading state */}
//         {loading && (
//           <div style={{ textAlign: "center", padding: "60px 20px" }}>
//             <div style={{
//               width: "48px", height: "48px", borderRadius: "50%",
//               border: "3px solid #1e3a5f", borderTopColor: "#0096ff",
//               margin: "0 auto 20px", animation: "spin 0.8s linear infinite"
//             }} />
//             <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
//             <div style={{ fontWeight: "600", fontSize: "15px", marginBottom: "6px" }}>{loadMsg}</div>
//             <div style={{ fontSize: "12px", color: "#475569" }}>This takes about 15–20 seconds</div>
//           </div>
//         )}

//         {/* Results */}
//         {data && (
//           <>
//             {/* Meta bar */}
//             <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "20px" }}>
//               <SummaryCard label="Cluster Manager" value={meta.manager} sub={meta.date} />
//               <SummaryCard label="Total BRMs" value={meta.total} />
//               <SummaryCard
//                 label="BO Green (≥92%)"
//                 value={meta.boGreen}
//                 sub={`${meta.total - meta.boGreen} below threshold`}
//               />
//               <SummaryCard
//                 label="TAR Green (≥72%)"
//                 value={meta.taGreen}
//                 sub={`${meta.total - meta.taGreen} below threshold`}
//               />
//             </div>

//             {/* Tabs */}
//             <div style={{ display: "flex", gap: "8px", marginBottom: "20px" }}>
//               {[
//                 { key: "bo", label: "🏆 BO Retention" },
//                 { key: "ta", label: "📊 Terminal Activity" },
//                 { key: "charts", label: "📈 Charts" }
//               ].map(tab => (
//                 <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
//                   flex: 1, padding: "10px 8px", borderRadius: "10px", border: "none",
//                   fontFamily: "inherit", fontSize: "12px", fontWeight: "600", cursor: "pointer",
//                   background: activeTab === tab.key ? "linear-gradient(135deg, #0052cc, #0096ff)" : "#0d1525",
//                   color: activeTab === tab.key ? "#fff" : "#475569",
//                   transition: "all 0.2s"
//                 }}>{tab.label}</button>
//               ))}
//             </div>

//             {activeTab === "bo" && (
//               <RankedTable
//                 title="BO Retention Rate — Ranked"
//                 note="🟢 ≥92%   🔴 <92%"
//                 data={data.sortedByBO}
//                 rateKey="boRetentionRate"
//                 threshold={BO_THRESHOLD}
//               />
//             )}

//             {activeTab === "ta" && (
//               <RankedTable
//                 title="Terminal Activity Rate — Ranked"
//                 note="🟢 ≥72%   🔴 <72%"
//                 data={data.sortedByTA}
//                 rateKey="terminalActivityRate"
//                 threshold={TA_THRESHOLD}
//               />
//             )}

//             {activeTab === "charts" && (
//               <>
//                 <PerfChart
//                   title="BO Retention Rate"
//                   data={data.sortedByBO}
//                   rateKey="boRetentionRate"
//                   threshold={BO_THRESHOLD}
//                 />
//                 <PerfChart
//                   title="Terminal Activity Rate"
//                   data={data.sortedByTA}
//                   rateKey="terminalActivityRate"
//                   threshold={TA_THRESHOLD}
//                 />
//               </>
//             )}

//             <button onClick={() => { setData(null); setFile(null); setMeta({}); }} style={{
//               width: "100%", padding: "13px",
//               background: "#0d1525", border: "1px solid #1a2744",
//               borderRadius: "12px", color: "#475569",
//               fontFamily: "inherit", fontSize: "13px", cursor: "pointer"
//             }}>
//               Upload a New Report
//             </button>
//           </>
//         )}
//       </div>
//     </div>
//   );
// }