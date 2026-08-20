import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import Bookings from "./Bookings";
import Timetable from "./Timetable";
import Explore from "./Explore";
import "./Profile.css";

const API = "http://localhost:3001";

const navGroups = [
  {
    items: [
      { id: "bookings", label: "My Bookings", icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
      )},
      { id: "ratings", label: "My Ratings", icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
      )},
      { id: "timetable", label: "Timetable", icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
      )},
      { id: "explore", label: "Explore", icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
      )},
    ]
  },
  {
    items: [
      { id: "details", label: "My Details", icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
      )},
      { id: "password", label: "Change Password", icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
      )},
      { id: "membership", label: "Manage Membership", icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
      )},
      { id: "preferences", label: "Change Preferences", icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M8.46 8.46a5 5 0 0 0 0 7.07"/></svg>
      )},
    ]
  }
];

function PasswordField({ label, name, placeholder, show, form, onChange, onToggle }) {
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
        <PasswordField label="Current password" name="current" placeholder="••••••••" show={show} form={form} onChange={handleChange} onToggle={toggleShow} />
        <PasswordField label="New password" name="next" placeholder="••••••••" show={show} form={form} onChange={handleChange} onToggle={toggleShow} />
        <PasswordField label="Confirm new password" name="confirm" placeholder="••••••••" show={show} form={form} onChange={handleChange} onToggle={toggleShow} />
        {error && <p className="pw-error">{error}</p>}
        {success && <p className="pw-success">{success}</p>}
        <button type="submit" className="pw-submit" disabled={loading}>
          {loading ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}

function ManageMembership({ user }) {
  const [plans, setPlans] = useState([]);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [selecting, setSelecting] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${API}/memberships`);
        const data = await res.json();
        setPlans(data);
      } catch (err) {
        console.error("Failed to load memberships:", err);
      }

      try {
        const res = await fetch(`${API}/my-membership`, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setCurrentPlan(data);
        }
      } catch {
        setCurrentPlan(null);
      }

      setLoading(false);
    }

    load();
  }, [user]);

  async function handleCancel() {
    setMessage("");
    try {
      const res = await fetch(`${API}/my-membership`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`
        },
        body: JSON.stringify({ membership_id: null })
      });
      if (!res.ok) { setMessage("Failed to cancel membership."); return; }
      setCurrentPlan(null);
      setMessage("Membership cancelled.");
    } catch {
      setMessage("Could not connect to the server.");
    }
  }

  async function handleSelect(plan) {
    setSelecting(plan.id);
    setMessage("");
    try {
      const res = await fetch(`${API}/my-membership`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`
        },
        body: JSON.stringify({ membership_id: plan.id })
      });
      const data = await res.json();
      if (!res.ok) return setMessage(data.message || "Failed to update membership.");
      setCurrentPlan(plan);
      setMessage(`You're now on the ${plan.name} plan.`);
    } catch {
      setMessage("Could not connect to the server.");
    } finally {
      setSelecting(null);
    }
  }

  if (loading) return <div className="profile-section"><p className="section-subtitle">Loading...</p></div>;

  return (
    <div className="profile-section">
      <h2>Manage Membership</h2>

      {(currentPlan?.membership_id || currentPlan?.id) ? (
        <div className="current-plan-banner">
          <div>
            <p className="current-plan-label">Current plan</p>
            <p className="current-plan-name">{currentPlan.name}</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span className="current-plan-badge">Active</span>
            <button className="cancel-membership-btn" onClick={handleCancel}>Cancel</button>
          </div>
        </div>
      ) : (
        <div className="current-plan-banner current-plan-banner--none">
          <p>You don't have an active membership plan.</p>
        </div>
      )}

      {message && <p className="pw-success" style={{ marginTop: 12 }}>{message}</p>}

      <div className="membership-plans-list">
        {plans.map(plan => {
          const isCurrent = currentPlan?.membership_id === plan.id || currentPlan?.id === plan.id || (currentPlan?.name && currentPlan.name === plan.name);
          return (
            <div className={`membership-plan-row ${isCurrent ? "membership-plan-row--active" : ""}`} key={plan.id}>
              <div className="membership-plan-info">
                <p className="membership-plan-name">{plan.name}</p>
                <p className="membership-plan-price">
                  £{parseFloat(plan.price).toFixed(2)} <span>/ {plan.period}</span>
                </p>
                <ul className="membership-plan-features">
                  {plan.features?.slice(0, 3).map(f => <li key={f}>{f}</li>)}
                </ul>
              </div>
              <button
                className={`membership-select-btn ${isCurrent ? "membership-select-btn--current" : ""}`}
                onClick={() => !isCurrent && handleSelect(plan)}
                disabled={isCurrent || selecting === plan.id}
              >
                {isCurrent ? "Current plan" : selecting === plan.id ? "Updating..." : "Select"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ChangePreferences({ user }) {
  const [form, setForm] = useState({ fitness_goal: "", preferred_time: "", experience_level: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetch(`${API}/profile`, {
      headers: { Authorization: `Bearer ${user.token}` }
    })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data) {
          setForm({
            fitness_goal: data.fitness_goal || "",
            preferred_time: data.preferred_time || "",
            experience_level: data.experience_level || ""
          });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
    setSuccess("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`${API}/profile/preferences`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`
        },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) return setError(data.message || "Failed to update preferences.");
      setSuccess("Preferences updated successfully.");
    } catch {
      setError("Could not connect to the server.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="profile-section"><p className="section-subtitle">Loading...</p></div>;

  return (
    <div className="profile-section">
      <h2>Change Preferences</h2>
      <p className="section-subtitle">Update your fitness goals and schedule preferences.</p>
      <form onSubmit={handleSubmit} className="pw-form">
        <div className="pw-form-group">
          <label>Fitness Goal</label>
          <select name="fitness_goal" value={form.fitness_goal} onChange={handleChange} className="pref-select">
            <option value="">Select a goal</option>
            <option value="Weight Loss">Lose Weight</option>
            <option value="Muscle Gain">Build Muscle</option>
            <option value="Flexibility">Improve Flexibility</option>
            <option value="General Fitness">General Fitness</option>
            <option value="Stress Relief">Stress Relief</option>
          </select>
        </div>
        <div className="pw-form-group">
          <label>Preferred Time</label>
          <select name="preferred_time" value={form.preferred_time} onChange={handleChange} className="pref-select">
            <option value="">Select a time</option>
            <option value="Morning">Morning</option>
            <option value="Afternoon">Afternoon</option>
            <option value="Evening">Evening</option>
          </select>
        </div>
        <div className="pw-form-group">
          <label>Experience Level</label>
          <select name="experience_level" value={form.experience_level} onChange={handleChange} className="pref-select">
            <option value="">Select a level</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>
        {error && <p className="pw-error">{error}</p>}
        {success && <p className="pw-success">{success}</p>}
        <button type="submit" className="pw-submit" disabled={saving}>
          {saving ? "Saving..." : "Save Preferences"}
        </button>
      </form>
    </div>
  );
}

function MyRatings({ user }) {
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterCoach, setFilterCoach] = useState(null);
  const [filterClass, setFilterClass] = useState(null);
  const [filterType, setFilterType] = useState(null);
  const [filterStar, setFilterStar] = useState(null);

  useEffect(() => {
    fetch(`${API}/my-bookings`, {
      headers: { Authorization: `Bearer ${user.token}` }
    })
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        const rated = (Array.isArray(data) ? data : []).filter(b => b.rating !== null);
        rated.sort((a, b) => new Date(b.start_time) - new Date(a.start_time));
        setRatings(rated);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user]);

  if (loading) return <div className="profile-section"><p className="section-subtitle">Loading...</p></div>;

  const coaches = [...new Set(ratings.map(b => `${b.coach_first_name} ${b.coach_surname}`))];
  const classes = [...new Set(ratings.map(b => b.class_name))];
  const types = [...new Set(ratings.map(b => b.class_type).filter(Boolean))];
  const activeFilterCount = [filterCoach, filterClass, filterType, filterStar].filter(Boolean).length;

  const visible = ratings.filter(b => {
    if (filterCoach && `${b.coach_first_name} ${b.coach_surname}` !== filterCoach) return false;
    if (filterClass && b.class_name !== filterClass) return false;
    if (filterType && b.class_type !== filterType) return false;
    if (filterStar && b.rating !== filterStar) return false;
    return true;
  });

  function clearFilters() {
    setFilterCoach(null);
    setFilterClass(null);
    setFilterType(null);
    setFilterStar(null);
  }

  return (
    <div className="profile-section">
      <h2>My Ratings</h2>
      {ratings.length === 0 ? (
        <p className="section-subtitle">You haven't rated any classes yet.</p>
      ) : (
        <>
          <div className="filter-dropdown-wrapper" style={{ marginBottom: 20 }}>
            <button className="filter-toggle-btn" onClick={() => setFiltersOpen(o => !o)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="8" y1="12" x2="16" y2="12" />
                <line x1="11" y1="18" x2="13" y2="18" />
              </svg>
              Filters
              {activeFilterCount > 0 && <span className="filter-count">{activeFilterCount}</span>}
            </button>

            {filtersOpen && (
              <div className="timetable-filters">
                <div className="filter-row">
                  <span className="filter-label">Coach</span>
                  <div className="filter-tabs">
                    <button className={`cat-tab ${filterCoach === null ? "cat-tab--active" : ""}`} onClick={() => setFilterCoach(null)}>All</button>
                    {coaches.map(c => (
                      <button key={c} className={`cat-tab ${filterCoach === c ? "cat-tab--active" : ""}`} onClick={() => setFilterCoach(filterCoach === c ? null : c)}>{c}</button>
                    ))}
                  </div>
                </div>

                <div className="filter-row">
                  <span className="filter-label">Class</span>
                  <div className="filter-tabs">
                    <button className={`cat-tab ${filterClass === null ? "cat-tab--active" : ""}`} onClick={() => setFilterClass(null)}>All</button>
                    {classes.map(c => (
                      <button key={c} className={`cat-tab ${filterClass === c ? "cat-tab--active" : ""}`} onClick={() => setFilterClass(filterClass === c ? null : c)}>{c}</button>
                    ))}
                  </div>
                </div>

                {types.length > 0 && (
                  <div className="filter-row">
                    <span className="filter-label">Class Type</span>
                    <div className="filter-tabs">
                      <button className={`cat-tab ${filterType === null ? "cat-tab--active" : ""}`} onClick={() => setFilterType(null)}>All</button>
                      {types.map(t => (
                        <button key={t} className={`cat-tab ${filterType === t ? "cat-tab--active" : ""}`} onClick={() => setFilterType(filterType === t ? null : t)}>{t}</button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="filter-row">
                  <span className="filter-label">Star Rating</span>
                  <div className="filter-tabs">
                    <button className={`cat-tab ${filterStar === null ? "cat-tab--active" : ""}`} onClick={() => setFilterStar(null)}>All</button>
                    {[5, 4, 3, 2, 1].map(s => (
                      <button key={s} className={`cat-tab ${filterStar === s ? "cat-tab--active" : ""}`} onClick={() => setFilterStar(filterStar === s ? null : s)}>
                        {"★".repeat(s)}
                      </button>
                    ))}
                  </div>
                </div>

                {activeFilterCount > 0 && (
                  <button className="filter-clear-btn" onClick={clearFilters}>Clear all filters</button>
                )}
              </div>
            )}
          </div>

          {visible.length === 0 ? (
            <p className="section-subtitle">No ratings match your filters.</p>
          ) : (
            <div className="my-ratings-list">
              {visible.map(b => (
                <div key={b.booking_id} className="my-rating-row">
                  <div className="my-rating-info">
                    <p className="my-rating-name">{b.class_name}</p>
                    <p className="my-rating-meta">
                      {new Date(b.start_time).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                      {" · "}
                      {b.coach_first_name} {b.coach_surname}
                      {b.class_type && ` · ${b.class_type}`}
                    </p>
                  </div>
                  <div className="my-rating-stars">
                    {[1, 2, 3, 4, 5].map(s => (
                      <span key={s} className={`star ${s <= b.rating ? "star--filled" : ""}`}>★</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("bookings");

  function handleLogout() {
    logout();
    navigate("/");
  }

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
        </div>

        <nav className="profile-nav">
          {navGroups.map((group, gi) => (
            <div key={gi} className="profile-nav-group">
              {group.items.map(item => (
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
          ))}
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

        {activeSection === "bookings" && <Bookings />}

        {activeSection === "ratings" && <MyRatings user={user} />}

        {activeSection === "timetable" && <Timetable />}

        {activeSection === "explore" && <Explore />}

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
            {user.joinedDate && (
              <div className="profile-detail">
                <span className="detail-label">Member since</span>
                <span className="detail-value">
                  {new Date(user.joinedDate).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
                </span>
              </div>
            )}
          </div>
        )}

        {activeSection === "password" && <ChangePassword user={user} />}

        {activeSection === "membership" && <ManageMembership user={user} />}

        {activeSection === "preferences" && <ChangePreferences user={user} />}

      </div>
    </div>
  );
}
