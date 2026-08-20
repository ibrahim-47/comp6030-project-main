import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";
import "./Bookings.css";

const API = "http://localhost:3001";

function StarRating({ bookingId, currentRating, onRate }) {
  const [hover, setHover] = useState(0);

  if (currentRating) {
    return (
      <div className="stars-rate">
        <span className="stars-label">Your rating</span>
        <div className="stars-display">
          {[1,2,3,4,5].map(s => (
            <span key={s} className={`star ${s <= currentRating ? "star--filled" : ""}`}>★</span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="stars-rate">
      <span className="stars-label">Rate this class</span>
      <div className="stars-input">
        {[1,2,3,4,5].map(s => (
          <button
            key={s}
            className={`star-btn ${s <= hover ? "star-btn--hover" : ""}`}
            onMouseEnter={() => setHover(s)}
            onMouseLeave={() => setHover(0)}
            onClick={() => onRate(bookingId, s)}
          >★</button>
        ))}
      </div>
    </div>
  );
}

export default function Bookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState("upcoming");
  const [tick, setTick] = useState(0);

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    if (!user) return;

    fetch(`${API}/my-bookings`, {
      headers: { Authorization: `Bearer ${user.token}` }
    })
      .then(res => {
        if (!res.ok) return [];
        return res.json();
      })
      .then(data => {
        if (!Array.isArray(data)) return;
        const transformed = data
          .filter(b => b.status === "CONFIRMED" || b.status === "WAITLIST")
          .map(b => ({
            id: b.booking_id,
            bookingId: b.booking_id,
            classId: b.class_id,
            name: b.class_name,
            instructor: `${b.coach_first_name} ${b.coach_surname}`,
            date: b.start_time.slice(0, 10),
            time: b.start_time.slice(11, 16),
            type: b.status === "CONFIRMED" ? "confirmed" : "waitlist",
            rating: b.rating,
          }));
        setBookings(transformed);
      })
      .catch(err => console.error("Failed to load bookings:", err));
  }, [user, tick]);

  function refresh() {
    setTick(t => t + 1);
  }

  async function handleCancel(bookingId) {
    try {
      const res = await fetch(`${API}/bookings/${bookingId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${user.token}` }
      });
      if (res.ok) refresh();
    } catch (err) {
      console.error("Cancel failed:", err);
    }
  }

  async function handleRate(bookingId, rating) {
    try {
      const res = await fetch(`${API}/bookings/${bookingId}/rate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`
        },
        body: JSON.stringify({ rating })
      });
      if (res.ok) refresh();
    } catch (err) {
      console.error("Rating failed:", err);
    }
  }

  async function handleLeaveWaitlist(classId) {
    try {
      const res = await fetch(`${API}/waitlist/${classId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${user.token}` }
      });
      if (res.ok) refresh();
    } catch (err) {
      console.error("Leave waitlist failed:", err);
    }
  }

  const upcoming = bookings.filter(b => b.date >= today).sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.time.localeCompare(b.time);
  });

  const past = bookings.filter(b => b.date < today).sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.time.localeCompare(a.time);
  });

  const upcomingConfirmed = upcoming.filter(b => b.type === "confirmed").length;
  const upcomingWaitlist = upcoming.filter(b => b.type === "waitlist").length;

  const current = tab === "upcoming" ? upcoming : past;

  function renderCard(booking, showActions, isNext) {
    return (
      <div
        className={`booking-card booking-card--${booking.type} ${isNext ? "booking-card--next" : ""}`}
        key={booking.id}
      >
        {isNext && <div className="booking-next-label">Next Class</div>}
        <div className="booking-left">
          <div className="booking-date-block">
            <span className="booking-day">
              {new Date(booking.date).toLocaleDateString("en-GB", { weekday: "short" })}
            </span>
            <span className="booking-num">
              {new Date(booking.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
            </span>
          </div>
        </div>
        <div className="booking-middle">
          <h3>{booking.name}</h3>
          <p className="booking-instructor">with {booking.instructor}</p>
        </div>
        <div className="booking-right">
          <span className="booking-time">{booking.time}</span>
          {showActions && (
            <span className={`booking-status ${booking.type}`}>
              {booking.type === "confirmed" ? "Confirmed" : "Waitlist"}
            </span>
          )}
          {showActions && (
            <button
              className={`cancel-btn ${booking.type === "waitlist" ? "cancel-btn--leave" : ""}`}
              onClick={() => booking.type === "confirmed" ? handleCancel(booking.bookingId) : handleLeaveWaitlist(booking.classId)}
            >
              {booking.type === "confirmed" ? "Cancel" : "Leave"}
            </button>
          )}
          {!showActions && booking.type === "confirmed" && (
            <StarRating
              bookingId={booking.bookingId}
              currentRating={booking.rating}
              onRate={handleRate}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bookings-page">

      <div className="bookings-header">
        <h1>My Bookings</h1>
        <p>Manage your upcoming classes and waitlist</p>
      </div>

      <div className="bookings-summary">
        <div className="summary-item">
          <span className="summary-number">{upcomingConfirmed}</span>
          <span className="summary-label">Confirmed</span>
        </div>
        <div className="summary-divider" />
        <div className="summary-item">
          <span className="summary-number">{upcomingWaitlist}</span>
          <span className="summary-label">On Waitlist</span>
        </div>
        <div className="summary-divider" />
        <div className="summary-item">
          <span className="summary-number">{past.length}</span>
          <span className="summary-label">Past</span>
        </div>
      </div>

      <div className="bookings-tabs">
        <button
          className={tab === "upcoming" ? "active" : ""}
          onClick={() => setTab("upcoming")}
        >
          Upcoming
          {upcoming.length > 0 && <span className="tab-count">{upcoming.length}</span>}
        </button>
        <button
          className={tab === "past" ? "active" : ""}
          onClick={() => setTab("past")}
        >
          Past
          {past.length > 0 && <span className="tab-count">{past.length}</span>}
        </button>
      </div>

      {current.length > 0 ? (
        <div className="bookings-list">
          {current.map((b, i) => renderCard(b, tab === "upcoming", tab === "upcoming" && i === 0))}
        </div>
      ) : (
        <div className="empty-state">
          {tab === "upcoming" ? (
            <>
              <p>No upcoming bookings.</p>
              <Link to="/timetable" className="bookings-cta-btn">Browse Timetable</Link>
            </>
          ) : (
            <p>No past bookings.</p>
          )}
        </div>
      )}

    </div>
  );
}
