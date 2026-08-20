import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";
import "./Explore.css";

const API = "http://localhost:3001";

const CLASS_IMAGES = {
  "Yoga": "/classes/yoga.jpg",
  "HIIT": "/classes/hiit.jpg",
  "Cycling": "/classes/cycling.jpg",
  "Boxing Fitness": "/classes/boxing.jpg",
  "Pilates": "/classes/pilates.jpg",
  "Strength & Conditioning": "/classes/strength.jpg",
};

function formatTime(isoString) {
  return new Date(isoString).toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "short"
  }) + " · " + isoString.slice(11, 16);
}

function ClassCard({ cls }) {
  const image = CLASS_IMAGES[cls.class_name] || "/classes/hiit.jpg";
  return (
    <div className="explore-card">
      <div className="explore-card-image" style={{ backgroundImage: `url(${image})` }}>
        <span className="explore-card-type">{cls.class_name}</span>
      </div>
      <div className="explore-card-body">
        <p className="explore-card-instructor">with {cls.first_name} {cls.surname}</p>
        <p className="explore-card-time">{formatTime(cls.start_time)}</p>
        <p className="explore-card-duration">{cls.duration_minutes} min</p>
      </div>
      <div className="explore-card-footer">
        <Link to="/timetable" className="explore-book-btn">View in Timetable</Link>
      </div>
    </div>
  );
}

export default function Explore() {
  const { user } = useAuth();
  const [recommended, setRecommended] = useState([]);
  const [random, setRandom] = useState([]);
  const [loadingRec, setLoadingRec] = useState(true);
  const [loadingRandom, setLoadingRandom] = useState(true);

  useEffect(() => {
    async function loadRecommended() {
      try {
        const res = await fetch(`${API}/recommendations`, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        setRecommended(data);
      } catch {
        setRecommended([]);
      }
      setLoadingRec(false);
    }

    async function loadRandom() {
      try {
        const res = await fetch(`${API}/classes`);
        const data = await res.json();
        const today = new Date().toISOString().split("T")[0];
        const upcoming = data.filter(c => c.start_time.slice(0, 10) >= today);
        const shuffled = upcoming.sort(() => Math.random() - 0.5);
        setRandom(shuffled.slice(0, 6));
      } catch (err) {
        console.error("Failed to load classes:", err);
      }
      setLoadingRandom(false);
    }

    loadRecommended();
    loadRandom();
  }, [user]);

  return (
    <div className="explore-page">

      <div className="explore-section">
        <div className="explore-section-header">
          <div>
            <h2>Recommended for you</h2>
            <p>Classes picked based on your preferences and booking history</p>
          </div>
        </div>

        {loadingRec ? (
          <p className="explore-loading">Loading...</p>
        ) : recommended.length === 0 ? (
          <div className="explore-empty">
            <p>No recommendations yet.</p>
            <span>Rate your past classes and we'll suggest ones you'll love.</span>
          </div>
        ) : (
          <div className="explore-row">
            {recommended.map(cls => <ClassCard key={cls.class_id} cls={cls} />)}
          </div>
        )}
      </div>

      <div className="explore-section">
        <div className="explore-section-header">
          <div>
            <h2>Try something different</h2>
            <p>Step outside your routine — upcoming classes you haven't tried yet</p>
          </div>
        </div>

        {loadingRandom ? (
          <p className="explore-loading">Loading...</p>
        ) : random.length === 0 ? (
          <div className="explore-empty">
            <p>No upcoming classes available right now.</p>
          </div>
        ) : (
          <div className="explore-row">
            {random.map(cls => <ClassCard key={cls.class_id} cls={cls} />)}
          </div>
        )}
      </div>

    </div>
  );
}
