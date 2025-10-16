// // // import React, { useEffect, useState } from 'react';
// // // import { useLocation, useNavigate } from 'react-router-dom';
// // // import jsPDF from "jspdf";

// // // const API = "http://127.0.0.1:8000";




// // // const DUMMY_IMAGE = "https://via.placeholder.com/300x300.png?text=No+Image";

// // // const ReportPage = () => {
// // //   const location = useLocation();
// // //   const navigate = useNavigate();
// // //   const { patientId, diagnosis, studyInstanceUID, seriesInstanceUID, aiShortDesc } = location.state || {};

// // //   const [findings, setFindings] = useState(
// // //     diagnosis?.map((item, index) => ({
// // //       id: index,
// // //       condition: typeof item === 'string' ? item : item.condition,
// // //     })) || []
// // //   );

// // //   const [aiReport, setAiReport] = useState("");
// // //   const [gradcamUrl, setGradcamUrl] = useState("");
// // //   const [boxesImgUrl, setBoxesImgUrl] = useState("");
// // //   const [originalUrl, setOriginalUrl] = useState("");
// // //   const [boxes, setBoxes] = useState([]);
// // //   const [shortDesc, setShortDesc] = useState(aiShortDesc || "");
// // //   const [activeImage, setActiveImage] = useState("original"); // "original", "gradcam", "boxes"

// // //   // const getBase64FromUrl = (url) => {
// // //   //   return new Promise((resolve) => {
// // //   //     if (!url) return resolve(null);
// // //   //     const img = new Image();
// // //   //     img.crossOrigin = "Anonymous";
// // //   //     img.onload = () => {
// // //   //       const canvas = document.createElement("canvas");
// // //   //       canvas.width = img.width;
// // //   //       canvas.height = img.height;
// // //   //       const ctx = canvas.getContext("2d");
// // //   //       ctx.drawImage(img, 0, 0);
// // //   //       resolve(canvas.toDataURL("image/jpeg"));
// // //   //     };
// // //   //     img.onerror = () => resolve(null);
// // //   //     img.src = url;
// // //   //   });
// // //   // };



// // //   const username =
// // //   (location.state && location.state.username) ||
// // //   localStorage.getItem("username") ||
// // //   "";

// // //   const getBase64FromUrl = async (url) => {
// // //     if (!url) return null;
// // //     try {
// // //       const res = await fetch(url);
// // //       const blob = await res.blob();
// // //       return new Promise((resolve, reject) => {
// // //         const reader = new FileReader();
// // //         reader.onloadend = () => resolve(reader.result);
// // //         reader.onerror = reject;
// // //         reader.readAsDataURL(blob);
// // //       });
// // //     } catch (e) {
// // //       console.error("Image fetch failed", e);
// // //       return null;
// // //     }
// // //   };



// // //   // Fetch AI results
// // //   const fetchAIResults = async () => {
// // //     try {
// // //       const res = await fetch(`${API}/generate-report`);
// // //       if (!res.ok) throw new Error("Failed to fetch AI results");
// // //       const data = await res.json();
// // //       const r = data?.report || {};
// // //       const normalize = (u) => (!u ? "" : (u.startsWith("http") ? u : `${API}${u}`));

// // //       const withBust = (u) => (u ? `${u}${u.includes("?") ? "&" : "?"}v=${Date.now()}` : "");


// // //       setAiReport(r.impression || "");
// // //       // setOriginalUrl(normalize(r.original_url));
// // //       // setGradcamUrl(normalize(r.gradcam_url));
// // //       // setBoxesImgUrl(normalize(r.boxes_url));

// // //       setOriginalUrl(withBust(normalize(r.original_url)));
// // //       setGradcamUrl(withBust(normalize(r.gradcam_url)));
// // //       setBoxesImgUrl(withBust(normalize(r.boxes_url)));

// // //       setBoxes(Array.isArray(r.boxes) ? r.boxes : []);
// // //       setShortDesc(prev => prev || (r.impression || ""));
// // //     } catch (err) {
// // //       console.error("AI fetch error:", err);
// // //       alert("Could not fetch AI results from backend.");
// // //     }
// // //   };

// // //   useEffect(() => {
// // //     fetchAIResults();
// // //   }, []);

// // //   const handleEditChange = (index, value) => {
// // //     const updated = [...findings];
// // //     updated[index].condition = value;
// // //     setFindings(updated);
// // //   };

// // //   const handleAddFinding = () => setFindings([...findings, { id: findings.length, condition: "" }]);
// // //   const handleDeleteFinding = (index) => setFindings(findings.filter((_, i) => i !== index));
  
// // //   const [saving, setSaving] = useState(false);

// // //   const handleSave = async () => {
// // //     setSaving(true);
// // //     const reportData = {
// // //       patientId: patientId,              // match backend field
// // //       findings: findings,                // okay
// // //       impression: shortDesc || aiReport, // backend expects "impression"
// // //       study_instance_uid: studyInstanceUID || null,
// // //       series_instance_uid: seriesInstanceUID || null
// // //     };

// // //     try {
// // //       const response = await fetch(`${API}/save-report`, {
// // //         method: "POST",
// // //         headers: { "Content-Type": "application/json" },
// // //         body: JSON.stringify(reportData),
// // //       });

// // //       if (response.ok) {
// // //         alert("Report saved!");
// // //         navigate("/dashboard");
// // //       } else {
// // //         const errorText = await response.text();
// // //         alert(`Failed to save report: ${errorText}`);
// // //       }
// // //     } catch (error) {
// // //       console.error("Save error:", error);
// // //       alert("Error while saving report.");
// // //     }
// // //   };


// // //   // Which image to show
// // //   const getActiveImage = () => {
// // //     if (activeImage === "gradcam") return gradcamUrl;
// // //     if (activeImage === "boxes") return boxesImgUrl;
// // //     if (activeImage === "original" && originalUrl) return originalUrl;

// // //     return DUMMY_IMAGE;
// // //   };

  
// // //   const exportPDF = async () => {
// // //     const doc = new jsPDF("p", "mm", "a4");
// // //     const pageW = doc.internal.pageSize.getWidth();
// // //     let y = 16;

// // //     // ===== Header =====
// // //     doc.setDrawColor(40);
// // //     doc.setLineWidth(0.5);
// // //     doc.setFillColor(245, 245, 245);
// // //     doc.rect(12, 10, pageW - 24, 18, "F");

// // //     doc.setFontSize(18);
// // //     doc.text("AI Radiology Report", pageW / 2, y + 3, { align: "center" });
// // //     doc.setFontSize(10);
// // //     doc.text("Generated by AI Orchestrator", pageW / 2, y + 9, { align: "center" });

// // //     y += 22;

// // //     // ===== Patient & meta =====
// // //     doc.setFontSize(11);
// // //     doc.text(`Patient ID: ${patientId || "N/A"}`, 14, y); y += 6;
// // //     doc.text(`Study UID: ${studyInstanceUID || "N/A"}`, 14, y); y += 6;
// // //     doc.text(`Series UID: ${seriesInstanceUID || "N/A"}`, 14, y); y += 6;
// // //     doc.text(`Date: ${new Date().toLocaleString()}`, 14, y);
// // //     y += 10;

// // //     // Separator
// // //     doc.setDrawColor(200);
// // //     doc.line(12, y, pageW - 12, y);
// // //     y += 6;

// // //     // ===== Images row =====
// // //     doc.setFontSize(13);
// // //     doc.text("Images", 14, y);
// // //     y += 4;

// // //     const imgBoxW = 58;          // fixed sizes, consistent look
// // //     const imgBoxH = 58;
// // //     const gap = 8;
// // //     let x = 14;

// // //     const originalB64 = await getBase64FromUrl(originalUrl || "https://via.placeholder.com/600x600.png?text=No+Image");
// // //     const gradcamB64  = await getBase64FromUrl(gradcamUrl  || "https://via.placeholder.com/600x600.png?text=No+Image");
// // //     const boxesB64    = await getBase64FromUrl(boxesImgUrl || "https://via.placeholder.com/600x600.png?text=No+Image");

// // //     const addOneImg = (b64, label, xPos, yPos) => {
// // //       if (b64) {
// // //         // detect format if you want: const isPng = b64.startsWith("data:image/png");
// // //         doc.addImage(b64, "PNG", xPos, yPos, imgBoxW, imgBoxH, undefined, "FAST");
// // //       }
// // //       doc.setFontSize(10);
// // //       doc.text(label, xPos + imgBoxW / 2, yPos + imgBoxH + 5, { align: "center" });
// // //     };

// // //     addOneImg(originalB64, "Original", x, y);
// // //     x += imgBoxW + gap;
// // //     addOneImg(gradcamB64, "Grad-CAM", x, y);
// // //     x += imgBoxW + gap;
// // //     addOneImg(boxesB64, "Detections", x, y);

// // //     y += imgBoxH + 14;

// // //     // ===== Findings =====
// // //     doc.setFontSize(13);
// // //     doc.text("Findings", 14, y);
// // //     y += 6;

// // //     // Table container
// // //     const tableLeft = 14;
// // //     const tableRight = pageW - 14;
// // //     const rowH = 7;

// // //     // Header row
// // //     doc.setFillColor(240, 240, 240);
// // //     doc.rect(tableLeft, y, tableRight - tableLeft, rowH, "F");
// // //     doc.setFontSize(11);
// // //     doc.text("No.", tableLeft + 4, y + 5);
// // //     doc.text("Condition", tableLeft + 18, y + 5);
// // //     y += rowH;

// // //     // Rows
// // //     doc.setFontSize(10);
// // //     const rows = (findings && findings.length ? findings : [{ condition: "No findings" }]);
// // //     rows.forEach((f, i) => {
// // //       doc.rect(tableLeft, y, tableRight - tableLeft, rowH);
// // //       doc.text(String(i + 1), tableLeft + 4, y + 5);
// // //       const text = f?.condition ? String(f.condition) : "N/A";
// // //       const wrapped = doc.splitTextToSize(text, tableRight - (tableLeft + 22));
// // //       doc.text(wrapped, tableLeft + 18, y + 5);
// // //       y += Math.max(rowH, wrapped.length * 5 + 2);

// // //       // if page end, add page
// // //       if (y > 260) { doc.addPage(); y = 16; }
// // //     });

// // //     y += 8;

// // //     // ===== Impression / Short Description =====
// // //     doc.setFontSize(13);
// // //     doc.text("Impression", 14, y);
// // //     y += 6;
// // //     doc.setFontSize(11);
// // //     const impressionTxt = (shortDesc || aiReport || "No impression");
// // //     const wrappedImp = doc.splitTextToSize(impressionTxt, pageW - 28);
// // //     doc.text(wrappedImp, 14, y);
// // //     y += wrappedImp.length * 6 + 6;

// // //     // ===== Signature/Footer =====
// // //     if (y < 260) y = 260;
// // //     doc.setDrawColor(200);
// // //     doc.line(12, y, pageW - 12, y);
// // //     y += 8;
// // //     doc.setFontSize(10);
// // //     doc.text(`Radiologist Signature: ${username}`, 14, y);
// // //     y += 6;
// // //     doc.text("This report was generated with AI assistance and reviewed by a clinician.", 14, y);

// // //     doc.save(`Report_${patientId || "unknown"}.pdf`);
// // //   };


// // //   return (

// // //      <div style={{ display: "flex", padding: "2rem", gap: "2rem" }}>

// // //       {/* LEFT SIDE: Image and buttons */}
// // //       <div style={{ flex: 1, textAlign: "center" }}>
    
// // //         <h2>Image Viewer</h2>
// // //         {getActiveImage() && (
// // //           <img
// // //             src={getActiveImage()}
// // //             alt={activeImage}
// // //             style={{
// // //               width: "500px",       // fixed width
// // //               height: "500px",      // fixed height
// // //               objectFit: "contain", // keep aspect ratio (no distortion)
// // //               border: "1px solid #000000ff",
// // //               borderRadius: 8,
// // //               backgroundColor: "#000000ff" // optional: adds a neutral background
// // //             }}
// // //           />
// // //         )}

// // //         {/* Image toggle buttons */}
// // //         <div style={{ marginTop: "1rem" }}>
// // //           <button onClick={() => setActiveImage("original")} style={{ margin: "0 5px", padding: "8px 12px" }}>
// // //             Original
// // //           </button>
// // //           <button onClick={() => setActiveImage("gradcam")} style={{ margin: "0 5px", padding: "8px 12px" }}>
// // //             Grad-CAM
// // //           </button>
// // //           <button onClick={() => setActiveImage("boxes")} style={{ margin: "0 5px", padding: "8px 12px" }}>
// // //             Detections
// // //           </button>
// // //         </div>
// // //       </div>

// // //       {/* RIGHT SIDE: Report content */}
// // //       <div style={{ flex: 1 }}>
// // //         <h2>Report for Patient: {patientId}</h2>
// // //         <h3>Findings:</h3>
// // //         {findings.map((finding, index) => (
// // //           <div key={index} style={{ marginBottom: "1rem" }}>
// // //             <input
// // //               type="text"
// // //               value={finding.condition}
// // //               onChange={(e) => handleEditChange(index, e.target.value)}
// // //               placeholder="Condition"
// // //               style={{ padding: "8px", marginRight: "8px", width: "250px" }}
// // //             />
// // //             <button
// // //               onClick={() => handleDeleteFinding(index)}
// // //               style={{ padding: "6px 12px", background: "#ff4d4d", color: "white", border: "none", borderRadius: "4px" }}
// // //             >
// // //               Delete
// // //             </button>
// // //           </div>
// // //         ))}
// // //         <button onClick={handleAddFinding} style={{ marginBottom: "1rem" }}>
// // //           Add Finding
// // //         </button>

// // //         <h3>Short Description (AI):</h3>
// // //         <textarea
// // //           value={shortDesc || aiReport}
// // //           onChange={(e) => setShortDesc(e.target.value)}
// // //           rows={3}
// // //           style={{ width: "100%", padding: "10px", fontSize: "16px" }}
// // //         />

// // //         <div style={{ marginTop: "2rem" }}>
// // //           <button onClick={handleSave} disabled={saving} style={{ marginRight: "1rem", padding: "10px 20px" }}>
// // //             {saving ? "⏳ Saving..." : "Approve"}    
// // //           </button>
// // //           <button onClick={() => navigate("/dashboard")} style={{ marginRight: "1rem", padding: "10px 20px" }}>
// // //             Back
// // //           </button>
// // //           <button onClick={exportPDF} style={{ padding: "10px 20px" }}>
// // //             Export PDF
// // //           </button>
// // //         </div>
// // //       </div>
// // //     </div>
// // //   );
// // // };

// // // export default ReportPage;


// // import React, { useEffect, useState } from 'react';
// // import { useLocation, useNavigate } from 'react-router-dom';
// // import jsPDF from "jspdf";

// // const API = "http://127.0.0.1:8000";
// // const DUMMY_IMAGE = "https://via.placeholder.com/300x300.png?text=No+Image";

// // const ReportPage = () => {
// //   const location = useLocation();
// //   const navigate = useNavigate();
// //   const { patientId, diagnosis, studyInstanceUID, seriesInstanceUID, aiShortDesc, urgent } = location.state || {};

// //   const [findings, setFindings] = useState(
// //     diagnosis?.map((item, index) => {
// //       const confRaw = item.confidence !== undefined ? item.confidence : "";
// //       return {
// //         id: index,
// //         condition: typeof item === 'string' ? item : item.condition,
// //         confidence: confRaw !== "" ? Math.round(confRaw * 100) : "",
// //       };
// //     }) || []
// //   );

// //   const [aiReport, setAiReport] = useState("");
// //   const [gradcamUrl, setGradcamUrl] = useState("");
// //   const [boxesImgUrl, setBoxesImgUrl] = useState("");
// //   const [originalUrl, setOriginalUrl] = useState("");
// //   const [boxes, setBoxes] = useState([]);
// //   const [shortDesc, setShortDesc] = useState(aiShortDesc || "");
// //   const [activeImage, setActiveImage] = useState("original"); // "original", "gradcam", "boxes"
// //   const [saving, setSaving] = useState(false);

// //   const username =
// //     (location.state && location.state.username) ||
// //     localStorage.getItem("username") ||
// //     "";

// //   const getBase64FromUrl = async (url) => {
// //     if (!url) return null;
// //     try {
// //       const res = await fetch(url);
// //       const blob = await res.blob();
// //       return new Promise((resolve, reject) => {
// //         const reader = new FileReader();
// //         reader.onloadend = () => resolve(reader.result);
// //         reader.onerror = reject;
// //         reader.readAsDataURL(blob);
// //       });
// //     } catch (e) {
// //       console.error("Image fetch failed", e);
// //       return null;
// //     }
// //   };

// //   const fetchAIResults = async () => {
// //     try {
// //       const res = await fetch(`${API}/generate-report`);
// //       if (!res.ok) throw new Error("Failed to fetch AI results");
// //       const data = await res.json();
// //       const r = data?.report || {};
// //       const normalize = (u) => (!u ? "" : (u.startsWith("http") ? u : `${API}${u}`));
// //       const withBust = (u) => (u ? `${u}${u.includes("?") ? "&" : "?"}v=${Date.now()}` : "");

// //       setAiReport(r.impression || "");
// //       setOriginalUrl(withBust(normalize(r.original_url)));
// //       setGradcamUrl(withBust(normalize(r.gradcam_url)));
// //       setBoxesImgUrl(withBust(normalize(r.boxes_url)));
// //       setBoxes(Array.isArray(r.boxes) ? r.boxes : []);
// //       setShortDesc(prev => prev || (r.impression || ""));
// //     } catch (err) {
// //       console.error("AI fetch error:", err);
// //       alert("Could not fetch AI results from backend.");
// //     }
// //   };

// //   useEffect(() => {
// //     fetchAIResults();
// //   }, []);

// //   const handleEditChange = (index, field, value) => {
// //     const updated = [...findings];
// //     if (field === "confidence") {
// //       updated[index][field] = value === "" ? "" : Math.max(0, Math.min(100, Number(value)));
// //     } else {
// //       updated[index][field] = value;
// //     }
// //     setFindings(updated);
// //   };

// //   const handleAddFinding = () =>
// //     setFindings([...findings, { id: findings.length, condition: "", confidence: "" }]);

// //   const handleDeleteFinding = (index) => setFindings(findings.filter((_, i) => i !== index));

// //  const handleSave = async () => {
// //   setSaving(true);
// //   const reportData = {
// //     patientId: patientId,               // required
// //     findings: findings.map(f => f.condition),  // send array of strings
// //     impression: shortDesc || aiReport,  // backend expects "impression"
// //   };

// //   try {
// //     const response = await fetch(`${API}/save-report`, {
// //       method: "POST",
// //       headers: { "Content-Type": "application/json" },
// //       body: JSON.stringify(reportData),
// //     });

// //     if (response.ok) {
// //       alert("Report saved!");
// //       navigate("/dashboard");
// //     } else {
// //       const errorText = await response.text();
// //       alert(`Failed to save report: ${errorText}`);
// //     }
// //   } catch (error) {
// //     console.error("Save error:", error);
// //     alert("Error while saving report.");
// //   } finally {
// //     setSaving(false);
// //   }
// // };


// //   const getActiveImage = () => {
// //     if (activeImage === "gradcam") return gradcamUrl;
// //     if (activeImage === "boxes") return boxesImgUrl;
// //     if (activeImage === "original" && originalUrl) return originalUrl;
// //     return DUMMY_IMAGE;
// //   };

// //   const exportPDF = async () => {
// //     const doc = new jsPDF("p", "mm", "a4");
// //     const pageW = doc.internal.pageSize.getWidth();
// //     let y = 16;

// //     // Header
// //     doc.setFontSize(18);
// //     doc.text("AI Radiology Report", pageW / 2, y, { align: "center" });
// //     y += 10;

// //     if (urgent) {
// //       doc.setTextColor(255, 0, 0);
// //       doc.setFontSize(14);
// //       doc.text("⚠️ URGENT CASE - PRIORITIZE REVIEW", 14, y);
// //       doc.setTextColor(0, 0, 0);
// //       y += 10;
// //     }

// //     doc.setFontSize(11);
// //     doc.text(`Patient ID: ${patientId || "N/A"}`, 14, y); y += 6;
// //     doc.text(`Study UID: ${studyInstanceUID || "N/A"}`, 14, y); y += 6;
// //     doc.text(`Series UID: ${seriesInstanceUID || "N/A"}`, 14, y); y += 6;
// //     doc.text(`Date: ${new Date().toLocaleString()}`, 14, y); y += 10;

// //     // Images
// //     const imgW = 58, imgH = 58, gap = 8;
// //     let x = 14;
// //     const originalB64 = await getBase64FromUrl(originalUrl || DUMMY_IMAGE);
// //     const gradcamB64 = await getBase64FromUrl(gradcamUrl || DUMMY_IMAGE);
// //     const boxesB64 = await getBase64FromUrl(boxesImgUrl || DUMMY_IMAGE);

// //     const addImage = (b64, label, xPos, yPos) => {
// //       if (b64) {
// //         doc.addImage(b64, "PNG", xPos, yPos, imgW, imgH);
// //         doc.text(label, xPos + imgW / 2, yPos + imgH + 5, { align: "center" });
// //       }
// //     };

// //     addImage(originalB64, "Original", x, y); x += imgW + gap;
// //     addImage(gradcamB64, "Grad-CAM", x, y); x += imgW + gap;
// //     addImage(boxesB64, "Detections", x, y); y += imgH + 15;

// //     // Findings
// //     doc.setFontSize(13);
// //     doc.text("Findings:", 14, y); y += 8;
// //     findings.forEach((f, i) => {
// //       const txt = `${i + 1}. ${f.condition || "N/A"} — ${f.confidence !== "" ? f.confidence + "%" : "N/A"}`;
// //       doc.text(txt, 20, y);
// //       y += 7;
// //     });

// //     // Impression
// //     y += 10;
// //     doc.setFontSize(13);
// //     doc.text("Impression:", 14, y); y += 8;
// //     doc.setFontSize(11);
// //     const impTxt = shortDesc || aiReport || "No impression";
// //     const wrapped = doc.splitTextToSize(impTxt, pageW - 28);
// //     doc.text(wrapped, 14, y);

// //     doc.save(`Report_${patientId || "unknown"}.pdf`);
// //   };

// //   return (
// //     <div style={{ display: "flex", padding: "2rem", gap: "2rem" }}>

// //       {/* LEFT: Images */}
// //       <div style={{ flex: 1, textAlign: "center" }}>
// //         <h2>Image Viewer</h2>

// //         {urgent && (
// //           <div
// //             style={{
// //               backgroundColor: "#ffcccc",
// //               color: "red",
// //               fontWeight: "bold",
// //               padding: "10px",
// //               marginBottom: "20px",
// //               border: "2px solid red",
// //               borderRadius: "6px",
// //             }}
// //           >
// //             ⚠️ Urgent Case - Prioritize Review
// //           </div>
// //         )}

// //         <img
// //           src={getActiveImage()}
// //           alt={activeImage}
// //           style={{
// //             width: "500px",
// //             height: "500px",
// //             objectFit: "contain",
// //             border: "1px solid #000",
// //             borderRadius: 8,
// //             backgroundColor: "#000",
// //           }}
// //         />

// //         <div style={{ marginTop: "1rem" }}>
// //           <button onClick={() => setActiveImage("original")} style={{ margin: "0 5px", padding: "8px 12px" }}>Original</button>
// //           <button onClick={() => setActiveImage("gradcam")} style={{ margin: "0 5px", padding: "8px 12px" }}>Grad-CAM</button>
// //           <button onClick={() => setActiveImage("boxes")} style={{ margin: "0 5px", padding: "8px 12px" }}>Detections</button>
// //         </div>
// //       </div>

// //       {/* RIGHT: Report */}
// //       <div style={{ flex: 1 }}>
// //         <h2>Report for Patient: {patientId}</h2>

// //         <h3>Findings:</h3>
// //         {findings.map((f, index) => (
// //           <div key={index} style={{ marginBottom: "1rem" }}>
// //             <input
// //               type="text"
// //               value={f.condition}
// //               onChange={(e) => handleEditChange(index, "condition", e.target.value)}
// //               placeholder="Condition"
// //               style={{ padding: "8px", marginRight: "8px", width: "250px" }}
// //             />
// //             <input
// //               type="number"
// //               value={f.confidence ?? ""}
// //               onChange={(e) => handleEditChange(index, "confidence", parseFloat(e.target.value))}
// //               placeholder="Confidence (%)"
// //               min="0"
// //               max="100"
// //               step="1"
// //               style={{ padding: "8px", width: "120px", marginRight: "8px" }}
// //             />
// //             <button
// //               onClick={() => handleDeleteFinding(index)}
// //               style={{ padding: "6px 12px", background: "#ff4d4d", color: "white", border: "none", borderRadius: "4px" }}
// //             >
// //               Delete
// //             </button>
// //           </div>
// //         ))}
// //         <button onClick={handleAddFinding} style={{ marginBottom: "1rem" }}>Add Finding</button>

// //         <h3>Short Description (AI):</h3>
// //         <textarea
// //           value={shortDesc || aiReport}
// //           onChange={(e) => setShortDesc(e.target.value)}
// //           rows={3}
// //           style={{ width: "100%", padding: "10px", fontSize: "16px" }}
// //         />

// //         <div style={{ marginTop: "2rem" }}>
// //           <button onClick={handleSave} disabled={saving} style={{ marginRight: "1rem", padding: "10px 20px" }}>
// //             {saving ? "⏳ Saving..." : "Approve"}
// //           </button>
// //           <button onClick={() => navigate("/dashboard")} style={{ marginRight: "1rem", padding: "10px 20px" }}>
// //             Back
// //           </button>
// //           <button onClick={exportPDF} style={{ padding: "10px 20px" }}>
// //             Export PDF
// //           </button>
// //         </div>
// //       </div>
// //     </div>
// //   );
// // };

// // export default ReportPage;
// // import React, { useEffect, useState } from 'react';
// // import { useLocation, useNavigate } from 'react-router-dom';
// // import jsPDF from "jspdf";

// // const API = "http://127.0.0.1:8000";
// // const DUMMY_IMAGE = "https://via.placeholder.com/300x300.png?text=No+Image";

// // const ReportPage = () => {
// //   const location = useLocation();
// //   const navigate = useNavigate();
// //   const { patientId, diagnosis, studyInstanceUID, seriesInstanceUID, aiShortDesc, urgent } = location.state || {};

// //   // Keep confidence as STRING to avoid NaN issues with <input type="number">
// //   const normalizeFinding = (item, index) => {
// //     if (typeof item === "string") {
// //       return { id: index, condition: item, confidence: "" };
// //     }
// //     // item is likely { condition, confidence?: 0..1 | 0..100 | undefined }
// //     let c = "";
// //     if (item && item.confidence !== undefined && item.confidence !== null) {
// //       // Accept either 0..1 or 0..100; convert to 0..100 string
// //       const raw = Number(item.confidence);
// //       const pct = raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
// //       if (Number.isFinite(pct)) c = String(Math.min(100, Math.max(0, pct)));
// //     }
// //     return { id: index, condition: item?.condition ?? "", confidence: c };
// //   };

// //   const [findings, setFindings] = useState(
// //     Array.isArray(diagnosis) ? diagnosis.map(normalizeFinding) : []
// //   );

// //   const [aiReport, setAiReport] = useState("");
// //   const [gradcamUrl, setGradcamUrl] = useState("");
// //   const [boxesImgUrl, setBoxesImgUrl] = useState("");
// //   const [originalUrl, setOriginalUrl] = useState("");
// //   const [boxes, setBoxes] = useState([]);
// //   const [shortDesc, setShortDesc] = useState(aiShortDesc || "");
// //   const [activeImage, setActiveImage] = useState("original"); // "original", "gradcam", "boxes"
// //   const [saving, setSaving] = useState(false);

// //   const username =
// //     (location.state && location.state.username) ||
// //     localStorage.getItem("username") ||
// //     "";

// //   const getBase64FromUrl = async (url) => {
// //     if (!url) return null;
// //     try {
// //       const res = await fetch(url);
// //       const blob = await res.blob();
// //       return new Promise((resolve, reject) => {
// //         const reader = new FileReader();
// //         reader.onloadend = () => resolve(reader.result);
// //         reader.onerror = reject;
// //         reader.readAsDataURL(blob);
// //       });
// //     } catch (e) {
// //       console.error("Image fetch failed", e);
// //       return null;
// //     }
// //   };

// //   const fetchAIResults = async () => {
// //     try {
// //       const res = await fetch(`${API}/generate-report`);
// //       if (!res.ok) throw new Error("Failed to fetch AI results");
// //       const data = await res.json();
// //       const r = data?.report || {};
// //       const normalize = (u) => (!u ? "" : (u.startsWith("http") ? u : `${API}${u}`));
// //       const withBust = (u) => (u ? `${u}${u.includes("?") ? "&" : "?"}v=${Date.now()}` : "");

// //       setAiReport(r.impression || "");
// //       setOriginalUrl(withBust(normalize(r.original_url)));
// //       setGradcamUrl(withBust(normalize(r.gradcam_url)));
// //       setBoxesImgUrl(withBust(normalize(r.boxes_url)));
// //       setBoxes(Array.isArray(r.boxes) ? r.boxes : []);
// //       setShortDesc(prev => prev || (r.impression || ""));
// //     } catch (err) {
// //       console.error("AI fetch error:", err);
// //       alert("Could not fetch AI results from backend.");
// //     }
// //   };

// //   useEffect(() => {
// //     fetchAIResults();
// //     // eslint-disable-next-line react-hooks/exhaustive-deps
// //   }, []);

// //   // Single handler; keep confidence as string; clamp on the fly
// //   const handleEditChange = (index, field, value) => {
// //     setFindings(prev => {
// //       const updated = [...prev];
// //       if (field === "confidence") {
// //         // allow empty, else keep digits only and clamp 0..100
// //         let v = String(value ?? "");
// //         if (v === "") {
// //           updated[index].confidence = "";
// //         } else {
// //           // strip non-digits (e.g., accidental '.', '-', 'e')
// //           v = v.replace(/[^\d]/g, "");
// //           const n = Math.max(0, Math.min(100, Number(v || 0)));
// //           updated[index].confidence = String(n);
// //         }
// //       } else {
// //         updated[index][field] = value;
// //       }
// //       return updated;
// //     });
// //   };

// //   const handleAddFinding = () =>
// //     setFindings(prev => [...prev, { id: prev.length, condition: "", confidence: "" }]);

// //   const handleDeleteFinding = (index) =>
// //     setFindings(prev => prev.filter((_, i) => i !== index));

// //   // ⬇️ Restore the original payload shape your backend previously accepted
// //   const handleSave = async () => {
// //     try {
// //       setSaving(true);

// //       const reportData = {
// //         patientId: patientId,                              // required
// //         findings: findings.map(f => ({                     // send objects (condition, optional confidence)
// //           condition: f.condition,
// //           // if confidence is provided, send as 0..1 float; else omit
// //           ...(f.confidence !== "" ? { confidence: Number(f.confidence) / 100 } : {})
// //         })),
// //         impression: shortDesc || aiReport,                 // backend expects "impression"
// //         study_instance_uid: studyInstanceUID || null,
// //         series_instance_uid: seriesInstanceUID || null
// //       };

// //       const response = await fetch(`${API}/save-report`, {
// //         method: "POST",
// //         headers: { "Content-Type": "application/json" },
// //         body: JSON.stringify(reportData),
// //       });

// //       if (response.ok) {
// //         alert("Report saved!");
// //         navigate("/dashboard");
// //       } else {
// //         const errorText = await response.text();
// //         alert(`Failed to save report: ${errorText}`);
// //       }
// //     } catch (error) {
// //       console.error("Save error:", error);
// //       alert("Error while saving report.");
// //     } finally {
// //       setSaving(false);
// //     }
// //   };

// //   const getActiveImage = () => {
// //     if (activeImage === "gradcam") return gradcamUrl || DUMMY_IMAGE;
// //     if (activeImage === "boxes") return boxesImgUrl || DUMMY_IMAGE;
// //     if (activeImage === "original" && originalUrl) return originalUrl;
// //     return DUMMY_IMAGE;
// //   };

// //   const exportPDF = async () => {
// //     const doc = new jsPDF("p", "mm", "a4");
// //     const pageW = doc.internal.pageSize.getWidth();
// //     let y = 16;

// //     // Header
// //     doc.setFontSize(18);
// //     doc.text("AI Radiology Report", pageW / 2, y, { align: "center" });
// //     y += 10;

// //     if (urgent) {
// //       doc.setTextColor(255, 0, 0);
// //       doc.setFontSize(14);
// //       doc.text("⚠️ URGENT CASE - PRIORITIZE REVIEW", 14, y);
// //       doc.setTextColor(0, 0, 0);
// //       y += 10;
// //     }

// //     doc.setFontSize(11);
// //     doc.text(`Patient ID: ${patientId || "N/A"}`, 14, y); y += 6;
// //     doc.text(`Study UID: ${studyInstanceUID || "N/A"}`, 14, y); y += 6;
// //     doc.text(`Series UID: ${seriesInstanceUID || "N/A"}`, 14, y); y += 6;
// //     doc.text(`Date: ${new Date().toLocaleString()}`, 14, y); y += 10;

// //     // Images
// //     const imgW = 58, imgH = 58, gap = 8;
// //     let x = 14;
// //     const originalB64 = await getBase64FromUrl(originalUrl || DUMMY_IMAGE);
// //     const gradcamB64 = await getBase64FromUrl(gradcamUrl || DUMMY_IMAGE);
// //     const boxesB64 = await getBase64FromUrl(boxesImgUrl || DUMMY_IMAGE);

// //     const addImage = (b64, label, xPos, yPos) => {
// //       if (b64) {
// //         doc.addImage(b64, "PNG", xPos, yPos, imgW, imgH);
// //         doc.text(label, xPos + imgW / 2, yPos + imgH + 5, { align: "center" });
// //       }
// //     };

// //     addImage(originalB64, "Original", x, y); x += imgW + gap;
// //     addImage(gradcamB64, "Grad-CAM", x, y); x += imgW + gap;
// //     addImage(boxesB64, "Detections", x, y); y += imgH + 15;

// //     // Findings
// //     doc.setFontSize(13);
// //     doc.text("Findings:", 14, y); y += 8;
// //     findings.forEach((f, i) => {
// //       const confidenceText = f.confidence !== "" ? `${f.confidence}%` : "N/A";
// //       const txt = `${i + 1}. ${f.condition || "N/A"} — ${confidenceText}`;
// //       doc.text(txt, 20, y);
// //       y += 7;
// //     });

// //     // Impression
// //     y += 10;
// //     doc.setFontSize(13);
// //     doc.text("Impression:", 14, y); y += 8;
// //     doc.setFontSize(11);
// //     const impTxt = shortDesc || aiReport || "No impression";
// //     const wrapped = doc.splitTextToSize(impTxt, pageW - 28);
// //     doc.text(wrapped, 14, y);

// //     doc.save(`Report_${patientId || "unknown"}.pdf`);
// //   };


// import React, { useEffect, useState } from 'react';
// import { useLocation, useNavigate } from 'react-router-dom';
// import jsPDF from "jspdf";

// const API = "http://127.0.0.1:8000";
// const DUMMY_IMAGE = "https://via.placeholder.com/300x300.png?text=No+Image";

// const ReportPage = () => {
//   const location = useLocation();
//   const navigate = useNavigate();
//   const { patientId, diagnosis, studyInstanceUID, seriesInstanceUID, aiShortDesc } = location.state || {};

//   // --- States ---
//   const [findings, setFindings] = useState(
//     Array.isArray(diagnosis) ? diagnosis.map((item, index) => {
//       if (typeof item === "string") return { id: index, condition: item, confidence: "" };
//       let c = "";
//       if (item && item.confidence !== undefined && item.confidence !== null) {
//         const raw = Number(item.confidence);
//         const pct = raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
//         if (Number.isFinite(pct)) c = String(Math.min(100, Math.max(0, pct)));
//       }
//       return { id: index, condition: item?.condition ?? "", confidence: c };
//     }) : []
//   );

//   const [aiReport, setAiReport] = useState("");
//   const [gradcamUrl, setGradcamUrl] = useState("");
//   const [boxesImgUrl, setBoxesImgUrl] = useState("");
//   const [originalUrl, setOriginalUrl] = useState("");
//   const [boxes, setBoxes] = useState([]);
//   const [shortDesc, setShortDesc] = useState(aiShortDesc || "");
//   const [activeImage, setActiveImage] = useState("original");
//   const [saving, setSaving] = useState(false);

//   const [urgentFlag, setUrgentFlag] = useState(false); // ← NEW urgent state

//   // --- Helpers ---
//   const getBase64FromUrl = async (url) => {
//     if (!url) return null;
//     try {
//       const res = await fetch(url);
//       const blob = await res.blob();
//       return new Promise((resolve, reject) => {
//         const reader = new FileReader();
//         reader.onloadend = () => resolve(reader.result);
//         reader.onerror = reject;
//         reader.readAsDataURL(blob);
//       });
//     } catch (e) {
//       console.error("Image fetch failed", e);
//       return null;
//     }
//   };

//   const fetchAIResults = async () => {
//     try {
//       const res = await fetch(`${API}/generate-report`);
//       if (!res.ok) throw new Error("Failed to fetch AI results");
//       const data = await res.json();
//       const r = data?.report || {};
//       const normalize = (u) => (!u ? "" : (u.startsWith("http") ? u : `${API}${u}`));
//       const withBust = (u) => (u ? `${u}${u.includes("?") ? "&" : "?"}v=${Date.now()}` : "");

//       setAiReport(r.impression || "");
//       setOriginalUrl(withBust(normalize(r.original_url)));
//       setGradcamUrl(withBust(normalize(r.gradcam_url)));
//       setBoxesImgUrl(withBust(normalize(r.boxes_url)));
//       setBoxes(Array.isArray(r.boxes) ? r.boxes : []);
//       setShortDesc(prev => prev || (r.impression || ""));

//       setUrgentFlag(r.urgent || false); // ← use backend urgent
//     } catch (err) {
//       console.error("AI fetch error:", err);
//       alert("Could not fetch AI results from backend.");
//     }
//   };

//   useEffect(() => { fetchAIResults(); }, []);

//   const handleEditChange = (index, field, value) => {
//     setFindings(prev => {
//       const updated = [...prev];
//       if (field === "confidence") {
//         let v = String(value ?? "");
//         if (v === "") updated[index].confidence = "";
//         else {
//           v = v.replace(/[^\d]/g, "");
//           const n = Math.max(0, Math.min(100, Number(v || 0)));
//           updated[index].confidence = String(n);
//         }
//       } else {
//         updated[index][field] = value;
//       }
//       return updated;
//     });
//   };

//   const handleAddFinding = () => setFindings(prev => [...prev, { id: prev.length, condition: "", confidence: "" }]);
//   const handleDeleteFinding = (index) => setFindings(prev => prev.filter((_, i) => i !== index));

//   const handleSave = async () => {
//     try {
//       setSaving(true);
//       const reportData = {
//         patientId,
//         findings: findings.map(f => ({
//           condition: f.condition,
//           ...(f.confidence !== "" ? { confidence: Number(f.confidence) / 100 } : {})
//         })),
//         impression: shortDesc || aiReport,
//         study_instance_uid: studyInstanceUID || null,
//         series_instance_uid: seriesInstanceUID || null
//       };

//       const response = await fetch(`${API}/save-report`, {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify(reportData),
//       });

//       if (response.ok) {
//         alert("Report saved!");
//         navigate("/dashboard");
//       } else {
//         const errorText = await response.text();
//         alert(`Failed to save report: ${errorText}`);
//       }
//     } catch (error) {
//       console.error("Save error:", error);
//       alert("Error while saving report.");
//     } finally { setSaving(false); }
//   };

//   const getActiveImage = () => {
//     if (activeImage === "gradcam") return gradcamUrl || DUMMY_IMAGE;
//     if (activeImage === "boxes") return boxesImgUrl || DUMMY_IMAGE;
//     if (activeImage === "original" && originalUrl) return originalUrl;
//     return DUMMY_IMAGE;
//   };

//   const exportPDF = async () => {
//     const doc = new jsPDF("p", "mm", "a4");
//     const pageW = doc.internal.pageSize.getWidth();
//     let y = 16;

//     // Header
//     doc.setFontSize(18);
//     doc.text("AI Radiology Report", pageW / 2, y, { align: "center" });
//     y += 10;

//     if (urgentFlag) { // ← use urgentFlag here
//       doc.setTextColor(255, 0, 0);
//       doc.setFontSize(14);
//       doc.text("URGENT CASE - PRIORITIZE REVIEW", 14, y);
//       doc.setTextColor(0, 0, 0);
//       y += 10;
//     }

//     doc.setFontSize(11);
//     doc.text(`Patient ID: ${patientId || "N/A"}`, 14, y); y += 6;
//     doc.text(`Study UID: ${studyInstanceUID || "N/A"}`, 14, y); y += 6;
//     doc.text(`Series UID: ${seriesInstanceUID || "N/A"}`, 14, y); y += 6;
//     doc.text(`Date: ${new Date().toLocaleString()}`, 14, y); y += 10;

//     const imgW = 58, imgH = 58, gap = 8;
//     let x = 14;
//     const originalB64 = await getBase64FromUrl(originalUrl || DUMMY_IMAGE);
//     const gradcamB64 = await getBase64FromUrl(gradcamUrl || DUMMY_IMAGE);
//     const boxesB64 = await getBase64FromUrl(boxesImgUrl || DUMMY_IMAGE);

//     const addImage = (b64, label, xPos, yPos) => {
//       if (b64) {
//         doc.addImage(b64, "PNG", xPos, yPos, imgW, imgH);
//         doc.text(label, xPos + imgW / 2, yPos + imgH + 5, { align: "center" });
//       }
//     };
//     addImage(originalB64, "Original", x, y); x += imgW + gap;
//     addImage(gradcamB64, "Grad-CAM", x, y); x += imgW + gap;
//     addImage(boxesB64, "Detections", x, y); y += imgH + 15;

//     doc.setFontSize(13);
//     doc.text("Findings:", 14, y); y += 8;
//     findings.forEach((f, i) => {
//       const confidenceText = f.confidence !== "" ? `${f.confidence}%` : "N/A";
//       doc.text(`${i + 1}. ${f.condition || "N/A"} — ${confidenceText}`, 20, y);
//       y += 7;
//     });

//     y += 10;
//     doc.setFontSize(13);
//     doc.text("Impression:", 14, y); y += 8;
//     doc.setFontSize(11);
//     const impTxt = shortDesc || aiReport || "No impression";
//     const wrapped = doc.splitTextToSize(impTxt, pageW - 28);
//     doc.text(wrapped, 14, y);

//     doc.save(`Report_${patientId || "unknown"}.pdf`);
//   };
//   return (
//     <div style={{ display: "flex", padding: "2rem", gap: "2rem" }}>
//       {/* LEFT: Images */}
//       <div style={{ flex: 1, textAlign: "center" }}>
//         <h2>Image Viewer</h2>

//         {urgentFlag  && (
//           <div
//             style={{
//               backgroundColor: "#ffcccc",
//               color: "red",
//               fontWeight: "bold",
//               padding: "10px",
//               marginBottom: "20px",
//               border: "2px solid red",
//               borderRadius: "6px",
//             }}
//           >
//              Urgent Case - Prioritize Review
//           </div>
//         )}

//         <img
//           src={getActiveImage()}
//           alt={activeImage}
//           style={{
//             width: "500px",
//             height: "500px",
//             objectFit: "contain",
//             border: "1px solid #000",
//             borderRadius: 8,
//             backgroundColor: "#000",
//           }}
//         />

//         <div style={{ marginTop: "1rem" }}>
//           <button onClick={() => setActiveImage("original")} style={{ margin: "0 5px", padding: "8px 12px" }}>Original</button>
//           <button onClick={() => setActiveImage("gradcam")} style={{ margin: "0 5px", padding: "8px 12px" }}>Grad-CAM</button>
//           <button onClick={() => setActiveImage("boxes")} style={{ margin: "0 5px", padding: "8px 12px" }}>Detections</button>
//         </div>
//       </div>

//       {/* RIGHT: Report */}
//       <div style={{ flex: 1 }}>
//         <h2>Report for Patient: {patientId}</h2>

//         <h3>Findings:</h3>
//         {findings.map((f, index) => (
//           <div key={index} style={{ marginBottom: "1rem" }}>
//             <input
//               type="text"
//               value={f.condition}
//               onChange={(e) => handleEditChange(index, "condition", e.target.value)}
//               placeholder="Condition"
//               style={{ padding: "8px", marginRight: "8px", width: "250px" }}
//             />
//             <input
//               type="number"
//               // keep value a string; React will coerce safely
//               value={f.confidence}
//               onChange={(e) => handleEditChange(index, "confidence", e.target.value)}
//               placeholder="Confidence (%)"
//               min="0"
//               max="100"
//               step="1"
//               style={{ padding: "8px", width: "140px", marginRight: "8px" }}
//             />
//             <button
//               onClick={() => handleDeleteFinding(index)}
//               style={{ padding: "6px 12px", background: "#ff4d4d", color: "white", border: "none", borderRadius: "4px" }}
//             >
//               Delete
//             </button>
//           </div>
//         ))}
//         <button onClick={handleAddFinding} style={{ marginBottom: "1rem" }}>Add Finding</button>

//         <h3>Short Description (AI):</h3>
//         <textarea
//           value={shortDesc || aiReport}
//           onChange={(e) => setShortDesc(e.target.value)}
//           rows={3}
//           style={{ width: "100%", padding: "10px", fontSize: "16px" }}
//         />

//         <div style={{ marginTop: "2rem" }}>
//           <button onClick={handleSave} disabled={saving} style={{ marginRight: "1rem", padding: "10px 20px" }}>
//             {saving ? "⏳ Saving..." : "Approve"}
//           </button>
//           <button onClick={() => navigate("/dashboard")} style={{ marginRight: "1rem", padding: "10px 20px" }}>
//             Back
//           </button>
//           <button onClick={exportPDF} style={{ padding: "10px 20px" }}>
//             Export PDF
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default ReportPage;



import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import jsPDF from "jspdf";

const API = "http://127.0.0.1:8000";
const DUMMY_IMAGE = "https://via.placeholder.com/300x300.png?text=No+Image";

const ReportPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    patientId,
    diagnosis,
    studyInstanceUID,
    seriesInstanceUID,
    aiShortDesc,
    urgent
  } = location.state || {};

  const username =
    (location.state && location.state.username) ||
    localStorage.getItem("username") ||
    "";

  const normalizeFinding = (item, index) => {
    if (typeof item === "string") {
      return { id: index, condition: item, confidence: "" };
    }
    let c = "";
    if (item && item.confidence !== undefined && item.confidence !== null) {
      const raw = Number(item.confidence);
      const pct = raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
      if (Number.isFinite(pct)) c = String(Math.min(100, Math.max(0, pct)));
    }
    return { id: index, condition: item?.condition ?? "", confidence: c };
  };

  const [findings, setFindings] = useState(
    Array.isArray(diagnosis) ? diagnosis.map(normalizeFinding) : []
  );

  const [aiReport, setAiReport] = useState("");
  const [gradcamUrl, setGradcamUrl] = useState("");
  const [boxesImgUrl, setBoxesImgUrl] = useState("");
  const [originalUrl, setOriginalUrl] = useState("");
  const [boxes, setBoxes] = useState([]);
  const [shortDesc, setShortDesc] = useState(aiShortDesc || "");
  const [activeImage, setActiveImage] = useState("original");
  const [saving, setSaving] = useState(false);
  const [urgentFlag, setUrgentFlag] = useState(Boolean(urgent));

  const normalizeUrl = (u) => {
    if (!u) return "";
    if (u.startsWith("http://") || u.startsWith("https://")) return u;
    if (u.startsWith("/")) return `${API}${u}`;
    return `${API}/${u}`;
  };

  const withBust = (u) => (u ? `${u}${u.includes("?") ? "&" : "?"}v=${Date.now()}` : "");

  const getBase64FromUrl = async (url) => {
    if (!url) return null;
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        console.error("image request failed", url, res.status);
        return null;
      }
      const blob = await res.blob();
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (e) {
      console.error("image fetch error", url, e);
      return null;
    }
  };

  const fetchAIResults = async () => {
    try {
      const res = await fetch(`${API}/generate-report`);
      if (!res.ok) throw new Error("Failed to fetch AI results");
      const data = await res.json();
      const r = data?.report || {};

      const orig = withBust(normalizeUrl(r.original_url || r.original));
      const grad = withBust(normalizeUrl(r.gradcam_url || r.gradcam));
      const box = withBust(normalizeUrl(r.boxes_url || r.boxes));

      setAiReport(r.impression || "");
      setOriginalUrl(orig || DUMMY_IMAGE);
      setGradcamUrl(grad || DUMMY_IMAGE);
      setBoxesImgUrl(box || DUMMY_IMAGE);
      setBoxes(Array.isArray(r.boxes) ? r.boxes : []);
      setShortDesc((prev) => prev || r.impression || "");
      if (typeof r.urgent !== "undefined") setUrgentFlag(!!r.urgent);
    } catch (err) {
      console.error("AI fetch error:", err);
      alert("Could not fetch AI results from backend.");
    }
  };

  useEffect(() => {
    fetchAIResults();
  }, []);

  const handleEditChange = (index, field, value) => {
    setFindings((prev) => {
      const updated = [...prev];
      if (field === "confidence") {
        let v = String(value ?? "");
        if (v === "") {
          updated[index].confidence = "";
        } else {
          v = v.replace(/[^\d]/g, "");
          const n = Math.max(0, Math.min(100, Number(v || 0)));
          updated[index].confidence = String(n);
        }
      } else {
        updated[index][field] = value;
      }
      return updated;
    });
  };

  const handleAddFinding = () =>
    setFindings((prev) => [
      ...prev,
      { id: prev.length, condition: "", confidence: "" }
    ]);

  const handleDeleteFinding = (index) =>
    setFindings((prev) => prev.filter((_, i) => i !== index));

  const handleSave = async () => {
    try {
      setSaving(true);
      const reportData = {
        patientId,
        findings: findings.map((f) => ({
          condition: f.condition,
          ...(f.confidence !== "" ? { confidence: Number(f.confidence) / 100 } : {})
        })),
        impression: shortDesc || aiReport,
        study_instance_uid: studyInstanceUID || null,
        series_instance_uid: seriesInstanceUID || null
      };

      const response = await fetch(`${API}/save-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reportData)
      });

      if (response.ok) {
        alert("Report saved");
        navigate("/dashboard");
      } else {
        const errorText = await response.text();
        alert(`Failed to save report: ${errorText}`);
      }
    } catch (error) {
      console.error("Save error:", error);
      alert("Error while saving report.");
    } finally {
      setSaving(false);
    }
  };

  const getActiveImage = () => {
    if (activeImage === "gradcam") return gradcamUrl || DUMMY_IMAGE;
    if (activeImage === "boxes") return boxesImgUrl || DUMMY_IMAGE;
    if (activeImage === "original" && originalUrl) return originalUrl;
    return DUMMY_IMAGE;
  };

  const exportPDF = async () => {
    const doc = new jsPDF("p", "mm", "a4");
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();

    const marginL = 12;
    const marginR = 12;
    const marginT = 18;
    const marginB = 18;

    const headerH = 16;
    const footerH = 12;

    const contentTop = marginT + headerH;
    const contentBottom = pageH - marginB - footerH;

    const drawHeader = () => {
      doc.setFontSize(14);
      doc.text("AI Radiology Report", pageW / 2, marginT + 5, { align: "center" });
      doc.setFontSize(9);
      
      doc.line(marginL, marginT + headerH, pageW - marginR, marginT + headerH);
    };

    const drawFooter = (pageNum, totalPages) => {
      doc.setDrawColor(180);
      doc.line(marginL, pageH - marginB - footerH, pageW - marginR, pageH - marginB - footerH);
      doc.setFontSize(9);
      doc.text(`Page ${pageNum} of ${totalPages}`, pageW - marginR, pageH - marginB - 4, { align: "right" });
    };

    const ensureSpace = (needed, afterNewPage) => {
      if (y + needed <= contentBottom) return;
      doc.addPage();
      drawHeader();
      y = afterNewPage !== undefined ? afterNewPage : contentTop;
    };

    const drawKeyValue = (label, value) => {
      doc.setFontSize(10);
      doc.text(`${label}: ${value}`, marginL, y);
      y += 6;
    };

    let y = contentTop;

    drawHeader();

    doc.setFontSize(11);
    const pid = patientId || "N A";
      doc.text(`Patient ID: ${pid}`, marginL, marginT + 12);
      if (urgentFlag) {
        doc.setFontSize(9);
        doc.text("Urgent Case - Prioritize Review", pageW - marginR, marginT + 12, { align: "right" });
      }
      doc.setDrawColor(180);
    drawKeyValue("Study UID", studyInstanceUID || "N A");
    drawKeyValue("Series UID", seriesInstanceUID || "N A");
    drawKeyValue("Date", new Date().toLocaleString());

    ensureSpace(70);
    const imgW = 58;
    const imgH = 58;
    const gap = 8;
    let x = marginL;

    const originalB64 = await getBase64FromUrl(originalUrl || DUMMY_IMAGE);
    const gradcamB64 = await getBase64FromUrl(gradcamUrl || DUMMY_IMAGE);
    const boxesB64 = await getBase64FromUrl(boxesImgUrl || DUMMY_IMAGE);

    const addImage = (b64, label, xPos, yPos) => {
      if (!b64) return;
      const fmt =
        b64.startsWith("data:image/png") ? "PNG" :
        b64.startsWith("data:image/jpeg") ? "JPEG" :
        "PNG";
      doc.addImage(b64, fmt, xPos, yPos, imgW, imgH);
      doc.setFontSize(9);
      doc.text(label, xPos + imgW / 2, yPos + imgH + 5, { align: "center" });
    };

    addImage(originalB64, "Original", x, y);
    x += imgW + gap;
    addImage(gradcamB64, "Grad CAM", x, y);
    x += imgW + gap;
    addImage(boxesB64, "Detections", x, y);

    y += imgH + 16;

    const drawFindingsTableHeader = () => {
      const tableLeft = marginL;
      const tableRight = pageW - marginR;
      const noW = 12;
      const confW = 28;
      const condW = tableRight - tableLeft - noW - confW;
      const rowH = 8;

      doc.setFontSize(11);
      doc.setDrawColor(0);
      doc.setFillColor(240, 240, 240);
      doc.rect(tableLeft, y, tableRight - tableLeft, rowH, "F");

      doc.text("No", tableLeft + 3, y + 5);
      doc.text("Condition", tableLeft + noW + 3, y + 5);
      doc.text("Confidence", tableRight - confW + 3, y + 5);

      y += rowH;

      return { tableLeft, tableRight, noW, condW, confW, rowH };
    };

    const drawFindingsRows = () => {
      const dims = drawFindingsTableHeader();
      const rows = findings.length ? findings : [{ condition: "No Finding", confidence: "" }];

      doc.setFontSize(10);

      for (let i = 0; i < rows.length; i++) {
        const f = rows[i];
        const idx = i + 1;
        const confText = f.confidence !== "" ? `${f.confidence}%` : "N A";

        const condWrap = doc.splitTextToSize(f.condition || "N A", dims.condW - 6);
        const neededH = Math.max(dims.rowH, condWrap.length * 5 + 3);

        if (y + neededH > contentBottom) {
          doc.addPage();
          drawHeader();
          y = contentTop;
          Object.assign(dims, drawFindingsTableHeader());
        }

        doc.rect(dims.tableLeft, y, dims.tableRight - dims.tableLeft, neededH);

        doc.text(String(idx), dims.tableLeft + 3, y + 5);
        doc.text(condWrap, dims.tableLeft + dims.noW + 3, y + 5);
        doc.text(confText, dims.tableRight - dims.confW + 3, y + 5);

        y += neededH;
      }
      y += 8;
    };

    doc.setFontSize(13);
    doc.text("Findings", marginL, y);
    y += 6;
    drawFindingsRows();

    const drawImpression = () => {
      const titleH = 6;
      const body = shortDesc || aiReport || "No impression";
      const wrapped = doc.splitTextToSize(body, pageW - marginL - marginR);
      const needed = titleH + wrapped.length * 6 + 2;

      ensureSpace(needed);

      doc.setFontSize(13);
      doc.text("Impression", marginL, y);
      y += titleH;

      doc.setFontSize(11);
      doc.text(wrapped, marginL, y);
      y += wrapped.length * 6;
    };

    drawImpression();

    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      drawFooter(i, pageCount);
    }

    doc.setPage(pageCount);
    let sigY = Math.max(y + 10, contentBottom - 18);
    if (sigY + 18 > contentBottom) {
      doc.addPage();
      drawHeader();
      sigY = contentTop;
      const newCount = doc.getNumberOfPages();
      drawFooter(newCount, newCount);
      doc.setPage(newCount);
    }
    doc.setFontSize(10);
    doc.text(`Radiologist Signature: ${username || "N A"}`, marginL, sigY);
    sigY += 6;
    doc.text("This report was generated with AI assistance and reviewed by a clinician.", marginL, sigY);

    const finalPages = doc.getNumberOfPages();
    for (let i = 1; i <= finalPages; i++) {
      doc.setPage(i);
      drawFooter(i, finalPages);
    }

    doc.save(`Report_${patientId || "unknown"}.pdf`);
  };

  return (
    <div style={{ display: "flex", padding: "2rem", gap: "2rem" }}>
      <div style={{ flex: 1, textAlign: "center" }}>
        <h2>Image Viewer</h2>

        {urgentFlag && (
          <div
            style={{
              backgroundColor: "#ffcccc",
              color: "red",
              fontWeight: "bold",
              padding: "10px",
              marginBottom: "20px",
              border: "2px solid red",
              borderRadius: "6px"
            }}
          >
            Urgent Case - Prioritize Review
          </div>
        )}

        <img
          src={getActiveImage()}
          alt={activeImage}
          onError={(e) => {
            e.currentTarget.src = DUMMY_IMAGE;
          }}
          style={{
            width: "500px",
            height: "500px",
            objectFit: "contain",
            border: "1px solid #000",
            borderRadius: 8,
            backgroundColor: "#000"
          }}
        />

        <div style={{ marginTop: "0.5rem", fontSize: 12 }}>
          <div style={{ opacity: 0.7 }}>current image url</div>
          <div style={{ wordBreak: "break-all" }}>
            {activeImage === "original"
              ? originalUrl
              : activeImage === "gradcam"
              ? gradcamUrl
              : boxesImgUrl}
          </div>
          <button
            onClick={() => {
              const url =
                activeImage === "original"
                  ? originalUrl
                  : activeImage === "gradcam"
                  ? gradcamUrl
                  : boxesImgUrl;
              if (url) window.open(url, "_blank");
            }}
            style={{ marginTop: 6, padding: "6px 10px" }}
          >
            open image in new tab
          </button>
        </div>

        <div style={{ marginTop: "1rem" }}>
          <button onClick={() => setActiveImage("original")} style={{ margin: "0 5px", padding: "8px 12px" }}>
            Original
          </button>
          <button onClick={() => setActiveImage("gradcam")} style={{ margin: "0 5px", padding: "8px 12px" }}>
            Grad CAM
          </button>
          <button onClick={() => setActiveImage("boxes")} style={{ margin: "0 5px", padding: "8px 12px" }}>
            Detections
          </button>
        </div>
      </div>

      <div style={{ flex: 1 }}>
        <h2>Report for Patient: {patientId}</h2>

        <h3>Findings</h3>
        {findings.map((f, index) => (
          <div key={index} style={{ marginBottom: "1rem" }}>
            <input
              type="text"
              value={f.condition}
              onChange={(e) => handleEditChange(index, "condition", e.target.value)}
              placeholder="Condition"
              style={{ padding: "8px", marginRight: "8px", width: "250px" }}
            />
            <input
              type="number"
              value={f.confidence}
              onChange={(e) => handleEditChange(index, "confidence", e.target.value)}
              placeholder="Confidence in percent"
              min="0"
              max="100"
              step="1"
              style={{ padding: "8px", width: "140px", marginRight: "8px" }}
            />
            <button
              onClick={() => handleDeleteFinding(index)}
              style={{
                padding: "6px 12px",
                background: "#ff4d4d",
                color: "white",
                border: "none",
                borderRadius: "4px"
              }}
            >
              Delete
            </button>
          </div>
        ))}
        <button onClick={handleAddFinding} style={{ marginBottom: "1rem" }}>
          Add Finding
        </button>

        <h3>Short Description AI</h3>
        <textarea
          value={shortDesc || aiReport}
          onChange={(e) => setShortDesc(e.target.value)}
          rows={3}
          style={{ width: "100%", padding: "10px", fontSize: "16px" }}
        />

        <div style={{ marginTop: "2rem" }}>
          <button onClick={handleSave} disabled={saving} style={{ marginRight: "1rem", padding: "10px 20px" }}>
            {saving ? "Saving..." : "Approve"}
          </button>
          <button onClick={() => navigate("/dashboard")} style={{ marginRight: "1rem", padding: "10px 20px" }}>
            Back
          </button>
          <button onClick={exportPDF} style={{ padding: "10px 20px" }}>
            Export PDF
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReportPage;










// import React, { useEffect, useState } from "react";
// import { useLocation, useNavigate } from "react-router-dom";
// import jsPDF from "jspdf";

// const API = "http://127.0.0.1:8000";
// const DUMMY_IMAGE = "https://via.placeholder.com/300x300.png?text=No+Image";

// const ReportPage = () => {
//   const location = useLocation();
//   const navigate = useNavigate();
//   const {
//     patientId,
//     diagnosis,
//     studyInstanceUID,
//     seriesInstanceUID,
//     aiShortDesc,
//     urgent
//   } = location.state || {};

//   const username =
//     (location.state && location.state.username) ||
//     localStorage.getItem("username") ||
//     "";

//   const normalizeFinding = (item, index) => {
//     if (typeof item === "string") {
//       return { id: index, condition: item, confidence: "" };
//     }
//     let c = "";
//     if (item && item.confidence !== undefined && item.confidence !== null) {
//       const raw = Number(item.confidence);
//       const pct = raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
//       if (Number.isFinite(pct)) c = String(Math.min(100, Math.max(0, pct)));
//     }
//     return { id: index, condition: item?.condition ?? "", confidence: c };
//   };

//   const [findings, setFindings] = useState(
//     Array.isArray(diagnosis) ? diagnosis.map(normalizeFinding) : []
//   );

//   const [aiReport, setAiReport] = useState("");
//   const [gradcamUrl, setGradcamUrl] = useState("");
//   const [boxesImgUrl, setBoxesImgUrl] = useState("");
//   const [originalUrl, setOriginalUrl] = useState("");
//   const [boxes, setBoxes] = useState([]);
//   const [shortDesc, setShortDesc] = useState(aiShortDesc || "");
//   const [activeImage, setActiveImage] = useState("original");
//   const [saving, setSaving] = useState(false);
//   const [urgentFlag, setUrgentFlag] = useState(Boolean(urgent));

//   const getBase64FromUrl = async (url) => {
//     if (!url) return null;
//     try {
//       const res = await fetch(url);
//       const blob = await res.blob();
//       return new Promise((resolve, reject) => {
//         const reader = new FileReader();
//         reader.onloadend = () => resolve(reader.result);
//         reader.onerror = reject;
//         reader.readAsDataURL(blob);
//       });
//     } catch (e) {
//       console.error("Image fetch failed", e);
//       return null;
//     }
//   };

//   const fetchAIResults = async () => {
//     try {
//       const res = await fetch(`${API}/generate-report`);
//       if (!res.ok) throw new Error("Failed to fetch AI results");
//       const data = await res.json();
//       const r = data?.report || {};
//       const normalize = (u) =>
//         !u ? "" : u.startsWith("http") ? u : `${API}${u}`;
//       const withBust = (u) =>
//         u ? `${u}${u.includes("?") ? "&" : "?"}v=${Date.now()}` : "";

//       setAiReport(r.impression || "");
//       setOriginalUrl(withBust(normalize(r.original_url)));
//       setGradcamUrl(withBust(normalize(r.gradcam_url)));
//       setBoxesImgUrl(withBust(normalize(r.boxes_url)));
//       setBoxes(Array.isArray(r.boxes) ? r.boxes : []);
//       setShortDesc((prev) => prev || r.impression || "");
//       if (r.urgent !== undefined) setUrgentFlag(Boolean(r.urgent));
//     } catch (err) {
//       console.error("AI fetch error:", err);
//       alert("Could not fetch AI results from backend.");
//     }
//   };

//   useEffect(() => {
//     fetchAIResults();
//   }, []);

//   const handleEditChange = (index, field, value) => {
//     setFindings((prev) => {
//       const updated = [...prev];
//       if (field === "confidence") {
//         let v = String(value ?? "");
//         if (v === "") {
//           updated[index].confidence = "";
//         } else {
//           v = v.replace(/[^\d]/g, "");
//           const n = Math.max(0, Math.min(100, Number(v || 0)));
//           updated[index].confidence = String(n);
//         }
//       } else {
//         updated[index][field] = value;
//       }
//       return updated;
//     });
//   };

//   const handleAddFinding = () =>
//     setFindings((prev) => [
//       ...prev,
//       { id: prev.length, condition: "", confidence: "" },
//     ]);

//   const handleDeleteFinding = (index) =>
//     setFindings((prev) => prev.filter((_, i) => i !== index));

//   const handleSave = async () => {
//     try {
//       setSaving(true);
//       const reportData = {
//         patientId,
//         findings: findings.map((f) => ({
//           condition: f.condition,
//           ...(f.confidence !== ""
//             ? { confidence: Number(f.confidence) / 100 }
//             : {}),
//         })),
//         impression: shortDesc || aiReport,
//         study_instance_uid: studyInstanceUID || null,
//         series_instance_uid: seriesInstanceUID || null,
//       };

//       const response = await fetch(`${API}/save-report`, {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify(reportData),
//       });

//       if (response.ok) {
//         alert("Report saved");
//         navigate("/dashboard");
//       } else {
//         const errorText = await response.text();
//         alert(`Failed to save report: ${errorText}`);
//       }
//     } catch (error) {
//       console.error("Save error:", error);
//       alert("Error while saving report.");
//     } finally {
//       setSaving(false);
//     }
//   };

//   const getActiveImage = () => {
//     if (activeImage === "gradcam") return gradcamUrl || DUMMY_IMAGE;
//     if (activeImage === "boxes") return boxesImgUrl || DUMMY_IMAGE;
//     if (activeImage === "original" && originalUrl) return originalUrl;
//     return DUMMY_IMAGE;
//   };

//   const exportPDF = async () => {
//     const doc = new jsPDF("p", "mm", "a4");
//     const pageW = doc.internal.pageSize.getWidth();
//     const pageH = doc.internal.pageSize.getHeight();

//     const marginL = 12;
//     const marginR = 12;
//     const marginT = 18;
//     const marginB = 18;

//     const headerH = 16;
//     const footerH = 12;

//     const contentTop = marginT + headerH;
//     const contentBottom = pageH - marginB - footerH;

//     const drawHeader = () => {
//       doc.setFontSize(14);
//       doc.text("AI Radiology Report", pageW / 2, marginT + 5, { align: "center" });
//       doc.setFontSize(9);
//       const pid = patientId || "N A";
//       doc.text(`Patient ID: ${pid}`, marginL, marginT + 12);
//       if (urgentFlag) {
//         doc.setFontSize(9);
//         doc.text("Urgent Case - Prioritize Review", pageW - marginR, marginT + 12, {
//           align: "right",
//         });
//       }
//       doc.setDrawColor(180);
//       doc.line(marginL, marginT + headerH, pageW - marginR, marginT + headerH);
//     };

//     const drawFooter = (pageNum, totalPages) => {
//       doc.setDrawColor(180);
//       doc.line(marginL, pageH - marginB - footerH, pageW - marginR, pageH - marginB - footerH);
//       doc.setFontSize(9);
//       doc.text(
//         `Page ${pageNum} of ${totalPages}`,
//         pageW - marginR,
//         pageH - marginB - 4,
//         { align: "right" }
//       );
//     };

//     const ensureSpace = (needed, afterNewPage) => {
//       if (y + needed <= contentBottom) return;
//       doc.addPage();
//       drawHeader();
//       y = afterNewPage !== undefined ? afterNewPage : contentTop;
//       // when a table spans pages, reprint the table header from the caller
//     };

//     const drawKeyValue = (label, value) => {
//       doc.setFontSize(10);
//       doc.text(`${label}: ${value}`, marginL, y);
//       y += 6;
//     };

//     let y = contentTop;

//     drawHeader();

//     doc.setFontSize(11);
    
//     drawKeyValue("Study UID", studyInstanceUID || "N A");
//     drawKeyValue("Series UID", seriesInstanceUID || "N A");
//     drawKeyValue("Date", new Date().toLocaleString());

//     ensureSpace(70);
//     const imgW = 58;
//     const imgH = 58;
//     const gap = 8;
//     let x = marginL;

//     const originalB64 = await getBase64FromUrl(originalUrl || DUMMY_IMAGE);
//     const gradcamB64 = await getBase64FromUrl(gradcamUrl || DUMMY_IMAGE);
//     const boxesB64 = await getBase64FromUrl(boxesImgUrl || DUMMY_IMAGE);

//     const addImage = (b64, label, xPos, yPos) => {
//       if (!b64) return;
//       doc.addImage(b64, "PNG", xPos, yPos, imgW, imgH);
//       doc.setFontSize(9);
//       doc.text(label, xPos + imgW / 2, yPos + imgH + 5, { align: "center" });
//     };

//     addImage(originalB64, "Original", x, y);
//     x += imgW + gap;
//     addImage(gradcamB64, "Grad CAM", x, y);
//     x += imgW + gap;
//     addImage(boxesB64, "Detections", x, y);

//     y += imgH + 16;

//     const drawFindingsTableHeader = () => {
//       const tableLeft = marginL;
//       const tableRight = pageW - marginR;
//       const noW = 12;
//       const confW = 28;
//       const condW = tableRight - tableLeft - noW - confW;

//       const rowH = 8;
//       doc.setFontSize(11);
//       doc.setDrawColor(0);
//       doc.setFillColor(240, 240, 240);
//       doc.rect(tableLeft, y, tableRight - tableLeft, rowH, "F");

//       doc.text("No", tableLeft + 3, y + 5);
//       doc.text("Condition", tableLeft + noW + 3, y + 5);
//       doc.text("Confidence", tableRight - confW + 3, y + 5);
//       y += rowH;

//       return { tableLeft, tableRight, noW, condW, confW, rowH };
//     };

//     const drawFindingsRows = () => {
//       const dims = drawFindingsTableHeader();
//       const rows = findings.length
//         ? findings
//         : [{ condition: "No Finding", confidence: "" }];

//       doc.setFontSize(10);

//       for (let i = 0; i < rows.length; i++) {
//         const f = rows[i];
//         const idx = i + 1;
//         const confText = f.confidence !== "" ? `${f.confidence}%` : "N A";

//         const condWrap = doc.splitTextToSize(
//           f.condition || "N A",
//           dims.condW - 6
//         );
//         const neededH = Math.max(dims.rowH, condWrap.length * 5 + 3);

//         if (y + neededH > contentBottom) {
//           doc.addPage();
//           drawHeader();
//           y = contentTop;
//           // reprint table header on new page
//           Object.assign(dims, drawFindingsTableHeader());
//         }

//         doc.rect(dims.tableLeft, y, dims.tableRight - dims.tableLeft, neededH);

//         doc.text(String(idx), dims.tableLeft + 3, y + 5);
//         doc.text(condWrap, dims.tableLeft + dims.noW + 3, y + 5);
//         doc.text(confText, dims.tableRight - dims.confW + 3, y + 5);

//         y += neededH;
//       }
//       y += 8;
//     };

//     doc.setFontSize(13);
//     doc.text("Findings", marginL, y);
//     y += 6;
//     drawFindingsRows();

//     const drawImpression = () => {
//       const titleH = 6;
//       const body = shortDesc || aiReport || "No impression";
//       const wrapped = doc.splitTextToSize(body, pageW - marginL - marginR);
//       const needed = titleH + wrapped.length * 6 + 2;

//       ensureSpace(needed);

//       doc.setFontSize(13);
//       doc.text("Impression", marginL, y);
//       y += titleH;

//       doc.setFontSize(11);
//       doc.text(wrapped, marginL, y);
//       y += wrapped.length * 6;
//     };

//     drawImpression();

//     const pageCount = doc.getNumberOfPages();
//     for (let i = 1; i <= pageCount; i++) {
//       doc.setPage(i);
//       drawFooter(i, pageCount);
//     }

//     doc.setPage(pageCount);
//     let sigY = Math.max(y + 10, contentBottom - 18);
//     if (sigY + 18 > contentBottom) {
//       doc.addPage();
//       drawHeader();
//       sigY = contentTop;
//     }
//     doc.setFontSize(10);
//     doc.text(`Radiologist Signature: ${username || ""}`, marginL, sigY);
//     sigY += 6;
//     doc.text(
//       "This report was generated with AI assistance and reviewed by a clinician.",
//       marginL,
//       sigY
//     );

//     doc.save(`Report_${patientId || "unknown"}.pdf`);
//   };

//   return (
//     <div style={{ display: "flex", padding: "2rem", gap: "2rem" }}>
//       <div style={{ flex: 1, textAlign: "center" }}>
//         <h2>Image Viewer</h2>

//         {urgentFlag && (
//           <div
//             style={{
//               backgroundColor: "#ffcccc",
//               color: "red",
//               fontWeight: "bold",
//               padding: "10px",
//               marginBottom: "20px",
//               border: "2px solid red",
//               borderRadius: "6px",
//             }}
//           >
//             Urgent Case - Prioritize Review
//           </div>
//         )}

//         <img
//           src={getActiveImage()}
//           alt={activeImage}
//           style={{
//             width: "500px",
//             height: "500px",
//             objectFit: "contain",
//             border: "1px solid #000",
//             borderRadius: 8,
//             backgroundColor: "#000",
//           }}
//         />

//         <div style={{ marginTop: "1rem" }}>
//           <button
//             onClick={() => setActiveImage("original")}
//             style={{ margin: "0 5px", padding: "8px 12px" }}
//           >
//             Original
//           </button>
//           <button
//             onClick={() => setActiveImage("gradcam")}
//             style={{ margin: "0 5px", padding: "8px 12px" }}
//           >
//             Grad-CAM
//           </button>
//           <button
//             onClick={() => setActiveImage("boxes")}
//             style={{ margin: "0 5px", padding: "8px 12px" }}
//           >
//             Detections
//           </button>
//         </div>
//       </div>

//       <div style={{ flex: 1 }}>
//         <h2>Report for Patient: {patientId}</h2>

//         <h3>Findings</h3>
//         {findings.map((f, index) => (
//           <div key={index} style={{ marginBottom: "1rem" }}>
//             <input
//               type="text"
//               value={f.condition}
//               onChange={(e) =>
//                 handleEditChange(index, "condition", e.target.value)
//               }
//               placeholder="Condition"
//               style={{ padding: "8px", marginRight: "8px", width: "250px" }}
//             />
//             <input
//               type="number"
//               value={f.confidence}
//               onChange={(e) =>
//                 handleEditChange(index, "confidence", e.target.value)
//               }
//               placeholder="Confidence (%)"
//               min="0"
//               max="100"
//               step="1"
//               style={{ padding: "8px", width: "140px", marginRight: "8px" }}
//             />
//             <button
//               onClick={() => handleDeleteFinding(index)}
//               style={{
//                 padding: "6px 12px",
//                 background: "#ff4d4d",
//                 color: "white",
//                 border: "none",
//                 borderRadius: "4px",
//               }}
//             >
//               Delete
//             </button>
//           </div>
//         ))}
//         <button onClick={handleAddFinding} style={{ marginBottom: "1rem" }}>
//           Add Finding
//         </button>

//         <h3>Short Description (AI)</h3>
//         <textarea
//           value={shortDesc || aiReport}
//           onChange={(e) => setShortDesc(e.target.value)}
//           rows={3}
//           style={{ width: "100%", padding: "10px", fontSize: "16px" }}
//         />

//         <div style={{ marginTop: "2rem" }}>
//           <button
//             onClick={handleSave}
//             disabled={saving}
//             style={{ marginRight: "1rem", padding: "10px 20px" }}
//           >
//             {saving ? "Saving..." : "Approve"}
//           </button>
//           <button
//             onClick={() => navigate("/dashboard")}
//             style={{ marginRight: "1rem", padding: "10px 20px" }}
//           >
//             Back
//           </button>
//           <button onClick={exportPDF} style={{ padding: "10px 20px" }}>
//             Export PDF
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default ReportPage;
