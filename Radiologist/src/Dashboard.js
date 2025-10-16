import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import "./dashboard.css";
import { useNavigate } from "react-router-dom";

import Navbar from "./Navbar";

const ORTHANC_USERNAME = "admin";
const ORTHANC_PASSWORD = "admin123";

// 🔸 Accept setAuth from parent so Navbar can log out and show the theme toggle
const Dashboard = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [patientReports, setPatientReports] = useState({}); // Map patientId -> diagnosis array
  const [visibleReports, setVisibleReports] = useState({}); // Track which reports are visible

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [search, setSearch] = useState("");
  const [resolvedInstancePatientId, setResolvedInstancePatientId] = useState(null); // null = not resolving; "__NO_MATCH__" = failed

  const normalize = (s) => (s || "").toString().toLowerCase().trim();
  const looksLikeInstanceId = (s) => /^[a-f0-9]{24,64}$/i.test((s || "").trim());

  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const patientIdsResponse = await axios.get("/patients", {
          auth: { username: ORTHANC_USERNAME, password: ORTHANC_PASSWORD },
        });

        const patientDetailsPromises = patientIdsResponse.data.map((id) =>
          axios.get(`/patients/${id}`, {
            auth: { username: ORTHANC_USERNAME, password: ORTHANC_PASSWORD },
          })
        );

        const patientDetailsResponses = await Promise.all(patientDetailsPromises);
        const patients = patientDetailsResponses.map((response) => response.data);
        setData({ Patients: patients });
      } catch (err) {
        setError("Failed to fetch patient data. Check Orthanc API.");
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    let cancelled = false;

    const tryResolveInstance = async () => {
      const q = search.trim();
      if (!looksLikeInstanceId(q)) {
        setResolvedInstancePatientId(null);
        return;
      }
      try {
        const res = await axios.get(`/instances/${q}`, {
          auth: { username: ORTHANC_USERNAME, password: ORTHANC_PASSWORD },
        });
        if (cancelled) return;
        const pid = res.data?.ParentPatient || res.data?.MainDicomTags?.PatientID || null;
        setResolvedInstancePatientId(pid || "__NO_MATCH__");
      } catch {
        if (!cancelled) setResolvedInstancePatientId("__NO_MATCH__");
      }
    };

    const t = setTimeout(tryResolveInstance, 350); // debounce
    return () => { cancelled = true; clearTimeout(t); };
  }, [search]);

  const filteredPatients = useMemo(() => {
    if (!data?.Patients) return [];

    const q = normalize(search);

    if (looksLikeInstanceId(search)) {
      if (resolvedInstancePatientId === null) return [];           // still resolving
      if (resolvedInstancePatientId === "__NO_MATCH__") return []; // no hit
      return data.Patients.filter(
        (p) => normalize(p.MainDicomTags?.PatientID) === normalize(resolvedInstancePatientId)
      );
    }

    if (!q) return data.Patients;

    return data.Patients.filter((p) => {
      const name = normalize(p.MainDicomTags?.PatientName);
      const pid  = normalize(p.MainDicomTags?.PatientID);
      const sex  = normalize(p.MainDicomTags?.PatientSex);
      const dob  = normalize(p.MainDicomTags?.PatientBirthDate);
      return (
        name.includes(q) ||
        pid.includes(q)  ||
        sex.includes(q)  ||
        dob.includes(q)
      );
    });
  }, [data, search, resolvedInstancePatientId]);

  const handleFileChange = (event) => {
    setSelectedFile(event.target.files[0]);
  };

  const handleUploadAndGenerateReport = async () => {
    if (!selectedFile) {
      alert("Please select a DICOM file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      setUploading(true);
      const response = await axios.post("http://localhost:8000/generate-report-upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (response.data && response.data.report) {
        navigate('/report', {
          state: {
            patientId: "Uploaded Image",
            diagnosis: response.data.report.diagnosis,
          }
        });
      } else {
        alert("AI did not return a report.");
      }
    } catch (error) {
      console.error("Upload failed:", error.response?.data || error);
      alert("Failed to generate report from uploaded image.");
    } finally {
      setUploading(false);
      setSelectedFile(null);
    }
  };

  const handleViewPatient = async (patientId) => {
    try {
      const studiesResponse = await axios.get(`/patients/${patientId}/studies`, {
        auth: { username: ORTHANC_USERNAME, password: ORTHANC_PASSWORD },
      });

      if (studiesResponse.data.length === 0) {
        alert("No studies found for this patient.");
        return;
      }

      const studyId = studiesResponse.data[0].ID;
      const viewerUrl = `http://localhost:8042/osimis-viewer/app/index.html?study=${studyId}`;
      window.open(viewerUrl, "_blank");
    } catch (error) {
      console.error("Failed to fetch data for Orthanc Viewer:", error);
      alert("Failed to open Orthanc Viewer. Please check the Orthanc server.");
    }
  };

  const [generatingFor, setGeneratingFor] = useState(null);

  const handleGenerateReport = async (patientId) => {
    try {
      setGeneratingFor(patientId);

      const studiesResponse = await axios.get(`/patients/${patientId}/studies`, {
        auth: { username: ORTHANC_USERNAME, password: ORTHANC_PASSWORD },
      });

      if (studiesResponse.data.length === 0) {
        alert("No studies found for this patient.");
        return;
      }

      const studyId = studiesResponse.data[0].ID;
      const seriesResponse = await axios.get(`/studies/${studyId}/series`, {
        auth: { username: ORTHANC_USERNAME, password: ORTHANC_PASSWORD },
      });

      if (seriesResponse.data.length === 0) {
        alert("No series found for this study.");
        return;
      }

      const seriesId = seriesResponse.data[0].ID;
      const instancesResponse = await axios.get(`/series/${seriesId}/instances`, {
        auth: { username: ORTHANC_USERNAME, password: ORTHANC_PASSWORD },
      });

      if (instancesResponse.data.length === 0) {
        alert("No instances found for this series.");
        return;
      }

      const instanceId = instancesResponse.data[0].ID;
      const imageUrl = `http://localhost:8042/instances/${instanceId}/rendered`;

      const response = await axios.get(`http://localhost:8000/generate-report`, {
        params: { instance_id: instanceId },
      });

      if (response.data && response.data.report) {
        navigate('/report', {
          state: {
            patientId,
            studyInstanceUID: studyId,
            seriesInstanceUID: seriesId,
            diagnosis: response.data.report.diagnosis,
            imageUrl,
            aiImageUrl: response.data.report.ai_image,
          }
        });
      } else {
        alert("AI did not return a report.");
      }
    } catch (error) {
      console.error("Failed to generate report:", error);
      alert("Failed to generate report. Please check Orthanc or AI backend.");
    } finally {
      setGeneratingFor(null);
    }
  };

  return (
    <div className="app-container">
      
      <div className="dashboard">
        {/* <h1>Orthanc Client Dashboard</h1> */}

        {/* Search */}
        <div style={{ display: "flex", gap: 8, alignItems: "center", margin: "12px 0 20px" }}>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Name, Patient ID, Sex, Birth Date, or paste Instance ID"
            style={{
              flex: 1,
              padding: "10px 12px",
              borderRadius: 8,
              border: "1px solid #ccc",
              fontSize: 14
            }}
          />
          {search && (
            <button onClick={() => setSearch("")} style={{ padding: "10px 12px" }}>
              Clear
            </button>
          )}
        </div>

        {looksLikeInstanceId(search) && resolvedInstancePatientId === null && (
          <div style={{ fontSize: 12, opacity: 0.75, marginBottom: 8 }}>
            Looking up instance…
          </div>
        )}
        {looksLikeInstanceId(search) && resolvedInstancePatientId === "__NO_MATCH__" && (
          <div style={{ fontSize: 12, color: "#b00", marginBottom: 8 }}>
            No patient found for that Instance ID.
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", marginBottom: "1rem" }}>
          <input
            type="file"
            accept=".dcm,.jpg,.jpeg,.png"
            onChange={handleFileChange}
            style={{ display: "none" }}
            id="upload-dicom"
          />
          <label htmlFor="upload-dicom" style={{ marginRight: "12px", cursor: "pointer" }}>
            <span style={{
              display: "inline-block",
              padding: "8px 14px",
              backgroundColor: "#007bff",
              color: "#fff",
              borderRadius: "4px",
              textAlign: "center"
            }}>
              Select DICOM File
            </span>
          </label>
          <button
            onClick={handleUploadAndGenerateReport}
            disabled={uploading || !selectedFile}
            style={{ padding: "8px 14px" }}
          >
            {uploading ? "Uploading..." : "Upload & Generate Report"}
          </button>
        </div>

        {error && <p className="error">{error}</p>}

        {data ? (
          <div className="card-grid">
            {filteredPatients.length === 0 ? (
              <div style={{ padding: 16, opacity: 0.7 }}>No matching patients.</div>
            ) : (
              filteredPatients.map((patient) => (
                <div key={patient.ID} className="patient-card">
                  <p><strong>Name:</strong> {patient.MainDicomTags.PatientName || "N/A"}</p>
                  <p><strong>ID:</strong> {patient.MainDicomTags.PatientID || "N/A"}</p>
                  <p><strong>Birth Date:</strong> {patient.MainDicomTags.PatientBirthDate || "N/A"}</p>
                  <p><strong>Sex:</strong> {patient.MainDicomTags.PatientSex || "N/A"}</p>
                  <div className="card-actions">
                    <button onClick={() => handleViewPatient(patient.ID)}>View</button>
                    <button
                      onClick={() => handleGenerateReport(patient.ID)}
                      disabled={generatingFor === patient.ID}
                    >
                      {generatingFor === patient.ID ? "⏳ Generating…" : "Generate Report"}
                    </button>
                  </div>

                  {patientReports[patient.ID] && visibleReports[patient.ID] && (
                    <div
                      className="fade-in-card"
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'center',
                        gap: '12px',
                        marginTop: '20px',
                        transition: 'opacity 1s ease',
                        opacity: visibleReports[patient.ID] ? 1 : 0,
                      }}
                    >
                      {patientReports[patient.ID].map((label, index) => (
                        <div
                          key={index}
                          style={{
                            backgroundColor: '#fff',
                            color: '#111',
                            padding: '14px 22px',
                            borderRadius: '12px',
                            border: '1px solid #ccc',
                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                            fontWeight: '600',
                            fontSize: '15px',
                            minWidth: '180px',
                            textAlign: 'center',
                            transition: 'transform 0.3s ease, box-shadow 0.3s ease',
                            cursor: 'default'
                          }}
                        >
                          {label}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        ) : (
          <p>Loading...</p>
        )}
      </div>

      {generatingFor && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)",
          display: "flex", alignItems: "center", justifyContent: "center",
          zIndex: 9999
        }}>
          <div style={{
            width: 56, height: 56, borderRadius: "50%",
            border: "6px solid #fff", borderTopColor: "transparent",
            animation: "spin 0.8s linear infinite"
          }} />
        </div>
      )}
    </div>
  );
};

export default Dashboard;
