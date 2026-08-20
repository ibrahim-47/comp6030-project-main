import { useState, useEffect } from "react";
import sportGroups from "../data/sportGroups";
import "./Facilities.css";

const API = "http://localhost:3001";

const facilityImages = {
  "Weights Room": sportGroups.find(s => s.slug === "strength-conditioning")?.img,
  "Cardio Area": sportGroups.find(s => s.slug === "hiit")?.img,
  "Swimming Pool": "/classes/swimming-2.jpg",
  "Group Exercise Studio": sportGroups.find(s => s.slug === "yoga")?.img,
  "Spinning Studio": sportGroups.find(s => s.slug === "cycling")?.img,
  "Functional Training Zone": sportGroups.find(s => s.slug === "boxing-fitness")?.img,
  "Sauna & Steam Room": "/classes/sauna-steamroom.jpg",
  "Changing Rooms": "/classes/changingroom.jpg",
};

export default function Facilities() {
  const [facilities, setFacilities] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    fetch(`${API}/facilities`)
      .then(res => res.json())
      .then(data => setFacilities(data))
      .catch(err => console.error("Failed to load facilities:", err));
  }, []);

  return (
    <div className="facilities-page">

      <div className="facilities-header">
        <h1>Our Facilities</h1>
        <p>Everything you need to train, recover and perform at your best</p>
      </div>

      <div className="facilities-grid">
        {facilities.map((facility) => (
          <div
            className="facility-card"
            key={facility.facility_id}
            onClick={() => setSelected(facility)}
            style={{ cursor: "pointer" }}
          >
            <h2>{facility.name}</h2>
            <p>{facility.description}</p>
          </div>
        ))}
      </div>

      {selected && (
        <div
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)",
            display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 1000
          }}
          onClick={() => setSelected(null)}
        >
          <div
            style={{
              background: "#fff", borderRadius: "12px", maxWidth: "600px",
              width: "90%", overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,0.3)"
            }}
            onClick={e => e.stopPropagation()}
          >
            {facilityImages[selected.name] && (
              <img
                src={facilityImages[selected.name]}
                alt={selected.name}
                style={{ width: "100%", height: "300px", objectFit: "cover" }}
              />
            )}
            <div style={{ padding: "24px" }}>
              <h2 style={{ marginBottom: "8px" }}>{selected.name}</h2>
              <p style={{ color: "#555" }}>{selected.description}</p>
              <button
                onClick={() => setSelected(null)}
                style={{
                  marginTop: "20px", padding: "10px 24px", background: "#111",
                  color: "#fff", border: "none", borderRadius: "8px",
                  cursor: "pointer", fontSize: "14px"
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}