import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import classesData from "../data/classes";
import sportGroups from "../data/sportGroups";
import "./SessionDetail.css";

const API = "http://localhost:3001";

function Stars({ rating }) {
  return (
    <div className="sp-review-stars">
      {[1, 2, 3, 4, 5].map(n => (
        <span key={n} className={n <= rating ? "sp-star sp-star--filled" : "sp-star"}>★</span>
      ))}
    </div>
  );
}

function intensityClass(intensity) {
  if (!intensity) return "badge-medium";
  if (intensity === "Low") return "badge-low";
  if (intensity.startsWith("High")) return "badge-high";
  return "badge-medium";
}

function getClassInfo(name) {
  if (!name) return { cls: null, sport: null };
  const lower = name.toLowerCase();
  const cls = classesData.find(c => c.name.toLowerCase() === lower)
    || classesData.find(c => lower.includes(c.name.toLowerCase()) || c.name.toLowerCase().includes(lower));
  const sport = cls ? sportGroups.find(s => s.slug === cls.sportSlug) : null;
  return { cls, sport };
}

export default function SessionDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingStatus, setBookingStatus] = useState(null);
  const [bookingId, setBookingId] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${API}/classes/${id}`);
        if (!res.ok) { setLoading(false); return; }
        const data = await res.json();
        setSession(data);
      } catch {
        setLoading(false);
        return;
      }

      if (user) {
        try {
          const res = await fetch(`${API}/my-bookings`, {
            headers: { Authorization: `Bearer ${user.token}` }
          });
          if (res.ok) {
            const bookings = await res.json();
            const match = bookings.find(
              b =>
                b.class_id === Number(id) &&
                (b.status === "CONFIRMED" || b.status === "WAITLIST")
            );
            if (match) {
              setBookingStatus(match.status);
              setBookingId(match.booking_id);
            }
          }
        } catch {}
      }

      setLoading(false);
    }
    load();
  }, [id, user]);

  async function handleBook() {
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`${API}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.token}` },
        body: JSON.stringify({ class_id: Number(id) })
      });
      const data = await res.json();

    if (!res.ok) {
      setError(data.message || "Booking failed.");
      setSubmitting(false);
      return;
    }

    setBookingStatus(data.status);
    setSuccess(data.message);

    // get the booking id again after booking/rebooking
    const bookingsRes = await fetch(`${API}/my-bookings`, {
      headers: { Authorization: `Bearer ${user.token}` }
    });

    if (bookingsRes.ok) {
      const bookings = await bookingsRes.json();

      const match = bookings.find(
        b =>
          b.class_id === Number(id) &&
          (b.status === "CONFIRMED" || b.status === "WAITLIST")
      );

      if (match) {
        setBookingId(match.booking_id);
      }
    }

    setSession(s =>
      s
        ? {
            ...s,
            remaining_spots:
              data.status === "CONFIRMED"
                ? s.remaining_spots - 1
                : s.remaining_spots,
          }
        : s
    );
    } catch {
      setError("Could not connect to the server.");
    } 
    setSubmitting(false);
    setConfirming(false);
  }

  async function handleCancel() {
    if (!bookingId) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${API}/bookings/${bookingId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${user.token}` }
      });
      if (res.ok) {
        setBookingStatus(null);
        setBookingId(null);
        setSuccess("Booking cancelled.");
        setSession(s => s ? { ...s, remaining_spots: s.remaining_spots + 1 } : s);
      }
    } catch {
      setError("Could not connect to the server.");
    }
    setSubmitting(false);
  }

  async function handleLeaveWaitlist() {
    setSubmitting(true);
    try {
      const res = await fetch(`${API}/waitlist/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${user.token}` }
      });
      if (res.ok) { setBookingStatus(null); setSuccess("Removed from waitlist."); }
    } catch {
      setError("Could not connect to the server.");
    }
    setSubmitting(false);
  }

  if (loading) return <div className="session-detail-page"><p className="session-detail-loading">Loading...</p></div>;
  if (!session) return (
    <div className="session-detail-page">
      <p className="session-detail-loading">Class not found.</p>
      <button className="session-detail-back" onClick={() => navigate(-1)}>← Back</button>
    </div>
  );

  const { cls, sport } = getClassInfo(session.class_name);
  const description = session.description || cls?.description || "No description available for this class.";
  const startDate = new Date(session.start_time);
  const dateStr = startDate.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const timeStr = startDate.toTimeString().slice(0, 5);
  const [sh, sm] = timeStr.split(":").map(Number);
  const totalMins = sh * 60 + sm + Number(session.duration_minutes);
  const endTimeStr = `${String(Math.floor(totalMins / 60) % 24).padStart(2, "0")}:${String(totalMins % 60).padStart(2, "0")}`;
  const spotsLeft = session.remaining_spots;

  return (
    <div className="session-detail-page">

      <button className="session-detail-back" onClick={() => navigate(-1)}>← Back to timetable</button>

      <h1 className="session-detail-title">{session.class_name}</h1>

      <div className="session-detail-content">

        <div className="session-detail-main">
          <div className="sd-section">
            <h2>About this class</h2>
            <p>{description}</p>
          </div>

          {sport && (
            <>
              <div className="sd-section">
                <div className="sd-two-col">
                  <div className="sport-benefits-card">
                    <h3>Key benefits</h3>
                    {sport.benefits.map(b => (
                      <div key={b} className="benefit-item">
                        <span className="benefit-check">✓</span>
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>
                  <div className="sport-expect-card">
                    <h3>What to expect</h3>
                    <p>{sport.whatToExpect}</p>
                  </div>
                </div>
              </div>

              <div className="sd-section">
                <h2>What members say</h2>
                <div className="sd-reviews">
                  {sport.reviews.map(r => (
                    <div key={r.id} className="sport-review-card">
                      <Stars rating={r.rating} />
                      <p className="sp-review-text">"{r.text}"</p>
                      <div className="sp-review-author">
                        <span className="sp-review-name">{r.name}</span>
                        <span className="sp-review-membership">{r.membership}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="session-detail-sidebar">
            <div className="class-detail-card">
              <h3>Session details</h3>
              <div className="class-detail-meta">
                <div className="class-detail-meta-item">
                  <span className="meta-label">Date</span>
                  <span className="meta-value">{dateStr}</span>
                </div>
                <div className="class-detail-meta-item">
                  <span className="meta-label">Time</span>
                  <span className="meta-value">{timeStr}</span>
                </div>
                <div className="class-detail-meta-item">
                  <span className="meta-label">Duration</span>
                  <span className="meta-value">{session.duration_minutes} min</span>
                </div>
                <div className="class-detail-meta-item">
                  <span className="meta-label">Instructor</span>
                  <span className="meta-value">{session.first_name} {session.surname}</span>
                </div>
                {cls?.intensity && (
                  <div className="class-detail-meta-item">
                    <span className="meta-label">Intensity</span>
                    <span className={`badge ${intensityClass(cls.intensity)}`}>{cls.intensity}</span>
                  </div>
                )}
                {cls?.suitable && (
                  <div className="class-detail-meta-item">
                    <span className="meta-label">Suitable for</span>
                    <span className="meta-value">{cls.suitable}</span>
                  </div>
                )}
                <div className="class-detail-meta-item">
                  <span className="meta-label">Spots left</span>
                  <span className="meta-value" style={{ color: spotsLeft <= 3 ? "#e53e3e" : "#111" }}>
                    {spotsLeft > 0 ? spotsLeft : "Full"}
                  </span>
                </div>
              </div>

              {error && <p className="session-detail-error">{error}</p>}
              {success && <p className="session-detail-success">{success}</p>}

              {!user ? (
                <button className="class-detail-cta" onClick={() => navigate("/login")}>Log in to book</button>
              ) : bookingStatus === "CONFIRMED" ? (
                <button className="class-detail-cta class-detail-cta--cancel" onClick={handleCancel} disabled={submitting}>
                  {submitting ? "Cancelling..." : "Cancel Booking"}
                </button>
              ) : bookingStatus === "WAITLIST" ? (
                <button className="class-detail-cta class-detail-cta--cancel" onClick={handleLeaveWaitlist} disabled={submitting}>
                  {submitting ? "Leaving..." : "Leave Waitlist"}
                </button>
              ) : (
                <button className="class-detail-cta" onClick={() => setConfirming(true)}>Book Now</button>
              )}
          </div>
        </div>

      </div>

      {confirming && (
        <div className="session-modal-overlay" onClick={() => setConfirming(false)}>
          <div className="session-modal confirm-modal" onClick={e => e.stopPropagation()}>
            <h2>Confirm Booking</h2>
            <p className="confirm-modal-subtitle">You're about to book the following class:</p>
            <div className="confirm-modal-details">
              <div className="session-modal-detail">
                <span className="detail-label">Class</span>
                <span className="detail-value">{session.class_name}</span>
              </div>
              <div className="session-modal-detail">
                <span className="detail-label">Date</span>
                <span className="detail-value">{dateStr}</span>
              </div>
              <div className="session-modal-detail">
                <span className="detail-label">Time</span>
                <span className="detail-value">{timeStr} – {endTimeStr}</span>
              </div>
              <div className="session-modal-detail">
                <span className="detail-label">Instructor</span>
                <span className="detail-value">{session.first_name} {session.surname}</span>
              </div>
            </div>
            <div className="confirm-modal-actions">
              <button className="session-modal-btn" onClick={handleBook} disabled={submitting}>
                {submitting ? "Booking..." : "Confirm Booking"}
              </button>
              <button className="confirm-modal-cancel" onClick={() => setConfirming(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
