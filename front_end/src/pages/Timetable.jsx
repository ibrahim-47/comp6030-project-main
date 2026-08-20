import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import "./Timetable.css";

const API = "http://localhost:3001";

const CLASS_TYPES = ["Yoga", "HIIT", "Cycling", "Boxing Fitness", "Pilates", "Strength & Conditioning"];
const DURATIONS = ["45 min", "60 min"];

function transformClass(cls) {
  const date = cls.start_time.slice(0, 10);
  const time = cls.start_time.slice(11, 16);
  const hour = parseInt(time.split(":")[0]);
  const timeOfDay = hour < 12 ? "Morning" : hour < 17 ? "Afternoon" : "Evening";

  const [h, m] = time.split(":").map(Number);
  const totalMins = h * 60 + m + Number(cls.duration_minutes);
  const endTime = `${String(Math.floor(totalMins / 60) % 24).padStart(2, "0")}:${String(totalMins % 60).padStart(2, "0")}`;

  return {
    id: cls.class_id,
    name: cls.class_name,
    description: cls.description || "",
    instructor: `${cls.first_name} ${cls.surname}`,
    date,
    time,
    endTime,
    timeOfDay,
    duration: `${cls.duration_minutes} min`,
    capacity: cls.max_capacity,
  };
}

export default function Timetable() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [selectedDay, setSelectedDay] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [timeFilter, setTimeFilter] = useState(null);
  const [classFilter, setClassFilter] = useState(null);
  const [durationFilter, setDurationFilter] = useState(null);
  const [instructorFilter, setInstructorFilter] = useState(null);
  const [bookingError, setBookingError] = useState({ id: null, message: "" });
  const [pendingBook, setPendingBook] = useState(null);

  const todayDateStr = new Date().toISOString().split("T")[0];

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch(`${API}/classes`);
        const data = await res.json();
        setSessions(data.map(transformClass));
      } catch (err) {
        console.error("Failed to load classes:", err);
      }

      if (user) {
        try {
          const res = await fetch(`${API}/my-bookings`, {
            headers: { Authorization: `Bearer ${user.token}` }
          });
          if (res.ok) {
            const data = await res.json();
            setMyBookings(data);
          }
        } catch (err) {
          console.error("Failed to load bookings:", err);
        }
      } else {
        setMyBookings([]);
      }

      setLoading(false);
    }

    loadData();
  }, [user, tick]);

  function refresh() {
    setTick(t => t + 1);
  }

  const now = new Date();
  const days = [...new Set(sessions.map(s => s.date))].filter(d => d >= todayDateStr);
  const allTodaySessions = sessions.filter(s => s.date === days[selectedDay]);
  const instructors = [...new Set(sessions.map(s => s.instructor))].sort();
  const activeFilterCount = [timeFilter, classFilter, durationFilter, instructorFilter].filter(Boolean).length;

  const todaySessions = allTodaySessions.filter(s => {
    if (timeFilter && s.timeOfDay !== timeFilter) return false;
    if (classFilter && s.name !== classFilter) return false;
    if (durationFilter && s.duration !== durationFilter) return false;
    if (instructorFilter && s.instructor !== instructorFilter) return false;
    return true;
  });

  function clearFilters() {
    setTimeFilter(null);
    setClassFilter(null);
    setDurationFilter(null);
    setInstructorFilter(null);
  }

  function isBooked(session) {
    return myBookings.some(b => b.class_id === session.id && b.status === "CONFIRMED");
  }

  function isOnWaitlist(session) {
    return myBookings.some(b => b.class_id === session.id && b.status === "WAITLIST");
  }

  function getBookingId(classId) {
    const booking = myBookings.find(b => b.class_id === classId);
    return booking ? booking.booking_id : null;
  }

  async function handleBook(session) {
    if (!user) return;

    try {
      const res = await fetch(`${API}/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`
        },
        body: JSON.stringify({ class_id: session.id })
      });
      const data = await res.json();
      if (!res.ok) {
        setBookingError({ id: session.id, message: data.message });
        return;
      }
      setBookingError({ id: null, message: "" });
      refresh();
    } catch (err) {
      console.error("Booking failed:", err);
    }
  }

  async function handleCancel(session) {
    if (!user) return;
    const bookingId = getBookingId(session.id);
    if (!bookingId) return;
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

  async function handleLeaveWaitlist(session) {
    if (!user) return;
    try {
      const res = await fetch(`${API}/waitlist/${session.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${user.token}` }
      });
      if (res.ok) refresh();
    } catch (err) {
      console.error("Leave waitlist failed:", err);
    }
  }

  function formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  }

  function formatDayTab(dateStr) {
    const date = new Date(dateStr);
    const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
    const dayNum = date.toLocaleDateString("en-GB", { day: "numeric" });
    const isToday = dateStr === todayDateStr;
    return { weekday, dayNum, isToday };
  }

  if (loading) {
    return (
      <div className="timetable-page">
        <p>Loading classes...</p>
      </div>
    );
  }

  return (
    <div className="timetable-page">

      <div className="timetable-header">
        <h1>Class Timetable</h1>
        <p>Browse and book sessions for the week ahead</p>
      </div>

      {days.length > 0 && (
        <div className="day-tabs">
          {days.map((date, idx) => {
            const { weekday, dayNum, isToday } = formatDayTab(date);
            return (
              <button
                key={date}
                className={`day-tab ${selectedDay === idx ? "active" : ""}`}
                onClick={() => setSelectedDay(idx)}
              >
                <span className="day-tab-weekday">{isToday ? "Today" : weekday}</span>
                <span className="day-tab-num">{dayNum}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="timetable-toolbar">
        {days.length > 0 && (
          <p className="timetable-date-label">{formatDate(days[selectedDay])}</p>
        )}

        <div className="filter-dropdown-wrapper">
          <button className="filter-toggle-btn" onClick={() => setFiltersOpen(o => !o)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="8" y1="12" x2="16" y2="12" />
              <line x1="11" y1="18" x2="13" y2="18" />
            </svg>
            Filters
            {activeFilterCount > 0 && (
              <span className="filter-count">{activeFilterCount}</span>
            )}
          </button>

          {filtersOpen && (
            <div className="timetable-filters">
              <div className="filter-row">
                <span className="filter-label">Time of Day</span>
                <div className="filter-tabs">
                  <button className={`cat-tab ${timeFilter === null ? "cat-tab--active" : ""}`} onClick={() => setTimeFilter(null)}>All</button>
                  {["Morning", "Afternoon", "Evening"].map(t => (
                    <button
                      key={t}
                      className={`cat-tab ${timeFilter === t ? "cat-tab--active" : ""}`}
                      onClick={() => setTimeFilter(timeFilter === t ? null : t)}
                    >{t}</button>
                  ))}
                </div>
              </div>

              <div className="filter-row">
                <span className="filter-label">Class Type</span>
                <div className="filter-tabs">
                  <button className={`cat-tab ${classFilter === null ? "cat-tab--active" : ""}`} onClick={() => setClassFilter(null)}>All</button>
                  {CLASS_TYPES.map(n => (
                    <button
                      key={n}
                      className={`cat-tab ${classFilter === n ? "cat-tab--active" : ""}`}
                      onClick={() => setClassFilter(classFilter === n ? null : n)}
                    >{n}</button>
                  ))}
                </div>
              </div>

              <div className="filter-row">
                <span className="filter-label">Duration</span>
                <div className="filter-tabs">
                  <button className={`cat-tab ${durationFilter === null ? "cat-tab--active" : ""}`} onClick={() => setDurationFilter(null)}>All</button>
                  {DURATIONS.map(d => (
                    <button
                      key={d}
                      className={`cat-tab ${durationFilter === d ? "cat-tab--active" : ""}`}
                      onClick={() => setDurationFilter(durationFilter === d ? null : d)}
                    >{d}</button>
                  ))}
                </div>
              </div>

              <div className="filter-row">
                <span className="filter-label">Instructor</span>
                <div className="filter-tabs">
                  <button className={`cat-tab ${instructorFilter === null ? "cat-tab--active" : ""}`} onClick={() => setInstructorFilter(null)}>All</button>
                  {instructors.map(i => (
                    <button
                      key={i}
                      className={`cat-tab ${instructorFilter === i ? "cat-tab--active" : ""}`}
                      onClick={() => setInstructorFilter(instructorFilter === i ? null : i)}
                    >{i}</button>
                  ))}
                </div>
              </div>

              {activeFilterCount > 0 && (
                <button className="filter-clear-btn" onClick={clearFilters}>
                  Clear all filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {days.length === 0 ? (
        <p className="no-results">No upcoming classes scheduled.</p>
      ) : (
        <div className="sessions-list">
          {todaySessions.length === 0 ? (
            <p className="no-results">No classes match your filters.</p>
          ) : (
            todaySessions.map(session => {
              const booked = isBooked(session);
              const onWaitlist = isOnWaitlist(session);
              const isPast = new Date(`${session.date}T${session.time}:00`) < now;

              return (
                <div className={`session-card ${booked ? "session-card--booked" : ""} ${isPast ? "session-card--past" : ""}`} key={session.id} onClick={() => !isPast && navigate(`/timetable/${session.id}`)} style={{ cursor: isPast ? "default" : "pointer" }}>
                  <div className="session-time-block">
                    <span className="session-time">{session.time}</span>
                    <span className="session-duration">{session.duration}</span>
                  </div>

                  <div className="session-info">
                    <h3>{session.name}</h3>
                    <p className="session-instructor">with {session.instructor}</p>
                  </div>

                  <div className="session-right" onClick={e => e.stopPropagation()}>
                    {booked ? (
                      <span className="spots-badge spots-booked">Booked</span>
                    ) : onWaitlist ? (
                      <span className="spots-badge spots-waitlist">Waitlisted</span>
                    ) : (
                      <span className="spots-badge spots-available">Max {session.capacity}</span>
                    )}

                    {bookingError.id === session.id && (
                      <span className="session-booking-error">{bookingError.message}</span>
                    )}

                    {isPast ? (
                      <span className="session-login-hint">Class ended</span>
                    ) : !user ? (
                      <button className="session-btn btn-book" onClick={() => navigate("/login")}>Log in to book</button>
                    ) : booked ? (
                      <button className="session-btn btn-cancel" onClick={() => handleCancel(session)}>Cancel</button>
                    ) : onWaitlist ? (
                      <button className="session-btn btn-waitlist-leave" onClick={() => handleLeaveWaitlist(session)}>Leave Waitlist</button>
                    ) : (
                      <button className="session-btn btn-book" onClick={() => setPendingBook(session)}>Book Now</button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {pendingBook && (
        <div className="session-modal-overlay" onClick={() => setPendingBook(null)}>
          <div className="session-modal confirm-modal" onClick={e => e.stopPropagation()}>
            <h2>Confirm Booking</h2>
            <p className="confirm-modal-subtitle">You're about to book the following class:</p>
            <div className="confirm-modal-details">
              <div className="session-modal-detail">
                <span className="detail-label">Class</span>
                <span className="detail-value">{pendingBook.name}</span>
              </div>
              <div className="session-modal-detail">
                <span className="detail-label">Date</span>
                <span className="detail-value">{formatDate(pendingBook.date)}</span>
              </div>
              <div className="session-modal-detail">
                <span className="detail-label">Time</span>
                <span className="detail-value">{pendingBook.time} – {pendingBook.endTime}</span>
              </div>
              <div className="session-modal-detail">
                <span className="detail-label">Instructor</span>
                <span className="detail-value">{pendingBook.instructor}</span>
              </div>
            </div>
            <div className="confirm-modal-actions">
              <button className="session-modal-btn" onClick={() => { handleBook(pendingBook); setPendingBook(null); }}>Confirm Booking</button>
              <button className="confirm-modal-cancel" onClick={() => setPendingBook(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
