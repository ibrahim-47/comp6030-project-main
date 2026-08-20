import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import "./Profile.css";
import "./Timetable.css";
import "./Bookings.css";
import "./CoachPortal.css";

const API = "http://localhost:3001";
const CLASS_TYPES = ["Yoga", "HIIT", "Cycling", "Boxing Fitness", "Pilates", "Strength & Conditioning"];

function CoachPasswordField({ label, name, placeholder, show, form, onChange, onToggle }) {
  return (
    <div className="pw-form-group">
      <label>{label}</label>
      <div className="pw-input-wrapper">
        <input
          type={show[name] ? "text" : "password"}
          name={name}
          value={form[name]}
          onChange={onChange}
          placeholder={placeholder}
          required
        />
        <button type="button" onClick={() => onToggle(name)}>
          {show[name] ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}

function ChangePassword({ user }) {
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [show, setShow] = useState({ current: false, next: false, confirm: false });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
    setSuccess("");
  }

  function toggleShow(name) {
    setShow(s => ({ ...s, [name]: !s[name] }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.next !== form.confirm) return setError("New passwords do not match.");
    if (form.next.length < 8) return setError("New password must be at least 8 characters.");
    if (!/[A-Z]/.test(form.next)) return setError("Password must contain at least one uppercase letter.");
    if (!/[0-9]/.test(form.next)) return setError("Password must contain at least one number.");
    setLoading(true);
    try {
      const res = await fetch(`${API}/change-password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`
        },
        body: JSON.stringify({ currentPassword: form.current, newPassword: form.next })
      });
      const data = await res.json();
      if (!res.ok) return setError(data.message || "Failed to update password.");
      setSuccess("Password updated successfully.");
      setForm({ current: "", next: "", confirm: "" });
    } catch {
      setError("Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="profile-section">
      <h2>Change Password</h2>
      <p className="section-subtitle">Make sure your new password is at least 8 characters.</p>
      <form onSubmit={handleSubmit} className="pw-form">
        <CoachPasswordField label="Current password" name="current" placeholder="••••••••" show={show} form={form} onChange={handleChange} onToggle={toggleShow} />
        <CoachPasswordField label="New password" name="next" placeholder="••••••••" show={show} form={form} onChange={handleChange} onToggle={toggleShow} />
        <CoachPasswordField label="Confirm new password" name="confirm" placeholder="••••••••" show={show} form={form} onChange={handleChange} onToggle={toggleShow} />
        {error && <p className="pw-error">{error}</p>}
        {success && <p className="pw-success">{success}</p>}
        <button type="submit" className="pw-submit" disabled={loading}>
          {loading ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}

function ClassForm({ user, existing, onSuccess, onCancel }) {
  const [form, setForm] = useState({
    class_name: existing?.class_name || "",
    description: existing?.description || "",
    start_time: existing?.start_time ? existing.start_time.slice(0, 16) : "",
    duration_minutes: existing?.duration_minutes || 60,
    max_capacity: existing?.max_capacity || 15
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    const method = existing ? "PUT" : "POST";
    const url = existing ? `${API}/coach/classes/${existing.class_id}` : `${API}/coach/classes`;
    try {
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`
        },
        body: JSON.stringify({ ...form, class_type: form.class_name })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Something went wrong.");
      } else {
        onSuccess();
      }
    } catch {
      setError("Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="class-form">
      <div className="class-form-row">
        <div className="class-form-group">
          <label>Class Name</label>
          <select name="class_name" value={form.class_name} onChange={handleChange} required>
            <option value="">Select a class</option>
            {CLASS_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="class-form-group">
          <label>Date & Time</label>
          <input type="datetime-local" name="start_time" value={form.start_time} onChange={handleChange} required />
        </div>
      </div>
      <div className="class-form-row">
        <div className="class-form-group">
          <label>Duration (minutes)</label>
          <input type="number" name="duration_minutes" value={form.duration_minutes} onChange={handleChange} min="15" max="180" required />
        </div>
        <div className="class-form-group">
          <label>Max Capacity</label>
          <input type="number" name="max_capacity" value={form.max_capacity} onChange={handleChange} min="1" max="50" required />
        </div>
      </div>
      <div className="class-form-group">
        <label>Description</label>
        <textarea name="description" value={form.description} onChange={handleChange} rows={3} placeholder="Brief description of the class..." />
      </div>
      {error && <p className="pw-error">{error}</p>}
      <div className="class-form-actions">
        <button type="submit" className="pw-submit" style={{ maxWidth: 160 }} disabled={loading}>
          {loading ? "Saving..." : existing ? "Save Changes" : "Create Class"}
        </button>
        {onCancel && (
          <button type="button" className="class-form-cancel" onClick={onCancel}>Cancel</button>
        )}
      </div>
    </form>
  );
}

function ClassRatings({ user }) {
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/coach/class-ratings`, {
      headers: { Authorization: `Bearer ${user.token}` }
    })
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        setRatings(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user]);

  if (loading) return <p className="section-subtitle">Loading ratings...</p>;

  if (ratings.length === 0) {
    return (
      <div className="coach-ratings-placeholder">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ccc" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="40" height="40"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
        <p>No ratings yet.</p>
        <span>Once members rate your classes, you'll see your scores here.</span>
      </div>
    );
  }

  return (
    <div className="coach-ratings-list">
      {ratings.map(r => (
        <div key={r.class_id} className="coach-rating-row">
          <div className="coach-rating-info">
            <span className="coach-rating-name">{r.class_name}</span>
            <span className="coach-rating-count">{r.total_ratings} rating{r.total_ratings !== 1 ? "s" : ""}</span>
          </div>
          <div className="coach-rating-right">
            <div className="stars-display">
              {[1,2,3,4,5].map(s => (
                <span key={s} className={`star ${s <= Math.round(r.average_rating) ? "star--filled" : ""}`}>★</span>
              ))}
            </div>
            <span className="coach-rating-avg">{Number(r.average_rating).toFixed(1)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function MyClasses({ user }) {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [attendeesData, setAttendeesData] = useState(null);
  const [attendeesLoading, setAttendeesLoading] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    fetch(`${API}/coach/classes`, {
      headers: { Authorization: `Bearer ${user.token}` }
    })
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        setClasses(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user, tick]);

  function refresh() {
    setTick(t => t + 1);
    setEditingId(null);
    setDeleteId(null);
  }

  async function handleDelete(classId) {
    try {
      const res = await fetch(`${API}/coach/classes/${classId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${user.token}` }
      });
      if (res.ok) refresh();
    } catch (err) {
      console.error("Delete failed:", err);
    }
  }

  async function loadAttendees(cls) {
    setAttendeesLoading(true);
    setAttendeesData({ cls, list: [] });
    try {
      const res = await fetch(`${API}/coach/classes/${cls.class_id}/attendees`, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      const data = await res.json();
      setAttendeesData({ cls, list: Array.isArray(data) ? data : [] });
    } catch (err) {
      console.error("Failed to load attendees:", err);
    }
    setAttendeesLoading(false);
  }

  if (loading) return <div className="profile-section"><p className="section-subtitle">Loading...</p></div>;

  const now = new Date();
  const upcoming = classes.filter(c => new Date(c.start_time) >= now);
  const past = classes.filter(c => new Date(c.start_time) < now);

  function renderClass(cls, isPast) {
    const isEditing = editingId === cls.class_id;
    const isDeleting = deleteId === cls.class_id;
    return (
      <div key={cls.class_id} className={`coach-class-card ${isPast ? "coach-class-card--past" : ""}`}>
        <div className="coach-class-main">
          <div className="coach-class-info">
            <h3>{cls.class_name}</h3>
            <p className="coach-class-meta">
              {new Date(cls.start_time).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
              {" · "}{cls.start_time.slice(11, 16)}
              {" · "}{cls.duration_minutes} min
            </p>
            <p className="coach-class-capacity">Capacity: {cls.max_capacity}</p>
          </div>
          <div className="coach-class-actions">
            {!isPast && (
              <>
                <button className="coach-action-btn" onClick={() => setEditingId(isEditing ? null : cls.class_id)}>
                  {isEditing ? "Cancel" : "Edit"}
                </button>
                <button className="coach-action-btn coach-action-btn--danger" onClick={() => setDeleteId(isDeleting ? null : cls.class_id)}>
                  Delete
                </button>
              </>
            )}
            <button className="coach-action-btn" onClick={() => loadAttendees(cls)}>
              Attendees
            </button>
          </div>
        </div>

        {isEditing && (
          <div className="coach-class-edit">
            <ClassForm user={user} existing={cls} onSuccess={refresh} onCancel={() => setEditingId(null)} />
          </div>
        )}

        {isDeleting && (
          <div className="coach-delete-confirm">
            <p>Are you sure you want to delete this class? This will also remove all bookings.</p>
            <div className="coach-delete-btns">
              <button className="coach-action-btn coach-action-btn--danger" onClick={() => handleDelete(cls.class_id)}>Yes, delete</button>
              <button className="coach-action-btn" onClick={() => setDeleteId(null)}>Cancel</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="profile-section">
        <h2>My Classes</h2>
        {upcoming.length === 0 ? (
          <p className="section-placeholder">No upcoming classes. Use Create Class to add one.</p>
        ) : (
          <div className="coach-classes-list">
            {upcoming.map(cls => renderClass(cls, false))}
          </div>
        )}

        {past.length > 0 && (
          <>
            <h2 style={{ marginTop: 28 }}>Past Classes</h2>
            <div className="coach-classes-list">
              {past.map(cls => renderClass(cls, true))}
            </div>
          </>
        )}
      </div>

      {attendeesData && (
        <div className="session-modal-overlay" onClick={() => setAttendeesData(null)}>
          <div className="session-modal" onClick={e => e.stopPropagation()}>
            <button className="session-modal-close" onClick={() => setAttendeesData(null)}>✕</button>
            <div className="session-modal-header">
              <h2>{attendeesData.cls.class_name}</h2>
              <span className="session-modal-time">
                {new Date(attendeesData.cls.start_time).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
                {" · "}{attendeesData.cls.start_time.slice(11, 16)}
              </span>
            </div>
            {attendeesLoading ? (
              <p className="section-subtitle">Loading attendees...</p>
            ) : attendeesData.list.length === 0 ? (
              <p className="section-placeholder">No attendees yet.</p>
            ) : (
              <div className="attendees-list">
                {attendeesData.list.map(a => (
                  <div key={a.id} className="attendee-row">
                    <div className="attendee-name">{a.first_name} {a.surname}</div>
                    <div className="attendee-email">{a.email}</div>
                    <span className={`booking-status ${a.status === "CONFIRMED" ? "confirmed" : "waitlist"}`}>
                      {a.status === "CONFIRMED" ? "Confirmed" : "Waitlist"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default function CoachPortal() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("classes");

  function handleLogout() {
    logout();
    navigate("/");
  }

  const navItems = [
    {
      id: "classes", label: "My Classes", icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
      )
    },
    {
      id: "create", label: "Create Class", icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
      )
    },
    {
      id: "ratings", label: "Class Ratings", icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
      )
    },
    {
      id: "details", label: "My Details", icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
      )
    },
    {
      id: "password", label: "Change Password", icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
      )
    },
  ];

  return (
    <div className="profile-page">

      <aside className="profile-sidebar">
        <div className="profile-avatar">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#888">
            <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/>
          </svg>
        </div>
        <div className="profile-sidebar-info">
          <p className="profile-sidebar-name">Hi, {user.name.split(" ")[0]}</p>
          <span className="coach-badge">Coach</span>
        </div>

        <nav className="profile-nav">
          <div className="profile-nav-group">
            {navItems.map(item => (
              <button
                key={item.id}
                className={`profile-nav-item ${activeSection === item.id ? "profile-nav-item--active" : ""}`}
                onClick={() => setActiveSection(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
        </nav>

        <div className="profile-nav-divider" />
        <button className="logout-btn" onClick={handleLogout}>
          <span className="nav-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          </span>
          Sign Out
        </button>
      </aside>

      <div className="profile-content">

        {activeSection === "classes" && <MyClasses user={user} />}

        {activeSection === "create" && (
          <div className="profile-section">
            <h2>Create a Class</h2>
            <p className="section-subtitle">Add a new class to the timetable.</p>
            <ClassForm user={user} onSuccess={() => setActiveSection("classes")} />
          </div>
        )}

        {activeSection === "ratings" && (
          <div className="profile-section">
            <h2>Class Ratings</h2>
            <p className="section-subtitle">See how members have rated your past classes.</p>
            <ClassRatings user={user} />
          </div>
        )}

        {activeSection === "details" && (
          <div className="profile-section">
            <h2>My Details</h2>
            <div className="profile-detail">
              <span className="detail-label">Name</span>
              <span className="detail-value">{user.name}</span>
            </div>
            <div className="profile-detail">
              <span className="detail-label">Email</span>
              <span className="detail-value">{user.email}</span>
            </div>
            <div className="profile-detail">
              <span className="detail-label">Role</span>
              <span className="detail-value">Coach</span>
            </div>
          </div>
        )}

        {activeSection === "password" && <ChangePassword user={user} />}

      </div>
    </div>
  );
}
