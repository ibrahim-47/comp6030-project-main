import { useState, useEffect } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Login.css";

export default function Login() {
  const { user, login, register, logout } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState("login");
  const [step, setStep] = useState("details");
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [prefs, setPrefs] = useState({ fitness_goal: "", preferred_time: "", experience_level: "" });
  const [plans, setPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isCoachLogin, setIsCoachLogin] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (step === "membership" && plans.length === 0) {
      fetch("http://localhost:3001/memberships")
        .then(res => res.ok ? res.json() : [])
        .then(data => setPlans(Array.isArray(data) ? data : []))
        .catch(() => {});
    }
  }, [step, plans.length]);

  if (user) return <Navigate to={user.role === "coach" ? "/coaches" : "/profile"} replace />;

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
  }

  function handlePrefChange(e) {
    setPrefs({ ...prefs, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (tab === "register" && step === "details") {
      if (form.password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }
      if (!/[A-Z]/.test(form.password)) {
        setError("Password must contain at least one uppercase letter.");
        return;
      }
      if (!/[0-9]/.test(form.password)) {
        setError("Password must contain at least one number.");
        return;
      }
      setStep("membership");
      return;
    }

    if (tab === "register" && step === "membership") {
      setStep("preferences");
      return;
    }

    if (tab === "register" && step === "preferences") {
      await doRegister(prefs);
      return;
    }

    const err = await login(form.email, form.password);
    if (err) return setError(err);

    const stored = JSON.parse(localStorage.getItem("user") || "{}");
    const role = (stored.role || "").toLowerCase();

    if (isCoachLogin && role !== "coach") {
      logout();
      return setError("This account does not have coach access.");
    }

    navigate(role === "coach" ? "/coaches" : "/profile");
  }

  async function doRegister(preferences) {
    setLoading(true);
    const err = await register(form.firstName, form.lastName, form.email, form.password, preferences);
    if (err) {
      setLoading(false);
      return setError(err);
    }
    if (selectedPlan) {
      const stored = JSON.parse(localStorage.getItem("user") || "{}");
      await fetch("http://localhost:3001/my-membership", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${stored.token}`
        },
        body: JSON.stringify({ membership_id: selectedPlan })
      }).catch(() => {});
    }
    setLoading(false);
    navigate("/profile");
  }

  return (
    <div className="login-page">

      <div className="login-image-panel">
        <div className="login-image-overlay">
          <h1 className="login-brand">ActiveCore</h1>
          <p className="login-brand-tagline">Train harder. Live better.</p>
        </div>
      </div>

      <div className="login-form-panel">
        <div className="login-card">

          <h2>
            {tab === "login" ? "Welcome back"
              : step === "details" ? "Create your account"
              : step === "membership" ? "Choose a membership"
              : "Your preferences"}
          </h2>
          <p className="login-subtitle">
            {tab === "login"
              ? "Sign in to manage your bookings and classes"
              : step === "details"
              ? "Join ActiveCore and start booking classes today"
              : step === "membership"
              ? "You can always change this later in your profile."
              : "Help us recommend the right classes for you."}
          </p>

          {tab !== "register" || step === "details" ? (
            <div className="login-tabs">
              <button
                className={tab === "login" ? "active" : ""}
                onClick={() => { setTab("login"); setStep("details"); setError(""); setIsCoachLogin(false); }}
              >
                Login
              </button>
              <button
                className={tab === "register" ? "active" : ""}
                onClick={() => { setTab("register"); setStep("details"); setError(""); setIsCoachLogin(false); }}
              >
                Register
              </button>
            </div>
          ) : null}

          <form onSubmit={handleSubmit}>
            {tab === "register" && step === "membership" ? (
              <>
                <div className="reg-plans">
                  {plans.map(plan => (
                    <div
                      key={plan.id}
                      className={`reg-plan-card ${selectedPlan === plan.id ? "reg-plan-card--selected" : ""}`}
                      onClick={() => setSelectedPlan(plan.id)}
                    >
                      <div className="reg-plan-info">
                        <span className="reg-plan-name">{plan.name}</span>
                        {plan.tagline && <span className="reg-plan-tagline">{plan.tagline}</span>}
                      </div>
                      <span className="reg-plan-price">£{parseFloat(plan.price).toFixed(2)}<span>/{plan.period}</span></span>
                    </div>
                  ))}
                </div>
                {error && <p className="login-error">{error}</p>}
                <button type="submit" className="login-submit">Continue</button>
                <button type="button" className="reg-skip-btn" onClick={() => setStep("preferences")}>Skip for now</button>
              </>
            ) : tab === "register" && step === "preferences" ? (
              <>
                <div className="form-group">
                  <label>Fitness Goal</label>
                  <select name="fitness_goal" value={prefs.fitness_goal} onChange={handlePrefChange} className="reg-select">
                    <option value="">Select a goal</option>
                    <option value="Weight Loss">Lose Weight</option>
                    <option value="Muscle Gain">Build Muscle</option>
                    <option value="Flexibility">Improve Flexibility</option>
                    <option value="General Fitness">General Fitness</option>
                    <option value="Stress Relief">Stress Relief</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Preferred Time</label>
                  <select name="preferred_time" value={prefs.preferred_time} onChange={handlePrefChange} className="reg-select">
                    <option value="">Select a time</option>
                    <option value="Morning">Morning</option>
                    <option value="Afternoon">Afternoon</option>
                    <option value="Evening">Evening</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Experience Level</label>
                  <select name="experience_level" value={prefs.experience_level} onChange={handlePrefChange} className="reg-select">
                    <option value="">Select a level</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                {error && <p className="login-error">{error}</p>}
                <button type="submit" className="login-submit" disabled={loading}>
                  {loading ? "Creating account..." : "Finish"}
                </button>
              </>
            ) : (
              <>
                {tab === "register" && (
                  <div className="form-row">
                    <div className="form-group">
                      <label>First name</label>
                      <input
                        type="text"
                        name="firstName"
                        value={form.firstName}
                        onChange={handleChange}
                        placeholder="Jane"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Last name</label>
                      <input
                        type="text"
                        name="lastName"
                        value={form.lastName}
                        onChange={handleChange}
                        placeholder="Doe"
                        required
                      />
                    </div>
                  </div>
                )}

                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Password</label>
                  <div className="password-wrapper">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="••••••••"
                      required
                    />
                    <button
                      type="button"
                      className="show-password-btn"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                {tab === "login" && (
                  <label className="coach-toggle">
                    <span className="coach-toggle-track" data-on={isCoachLogin}>
                      <span className="coach-toggle-thumb" />
                    </span>
                    <input
                      type="checkbox"
                      checked={isCoachLogin}
                      onChange={e => { setIsCoachLogin(e.target.checked); setError(""); }}
                    />
                    Signing in as a coach
                  </label>
                )}

                {error && <p className="login-error">{error}</p>}

                <button type="submit" className="login-submit">
                  {tab === "login" ? "Sign In" : "Continue"}
                </button>
              </>
            )}
          </form>

          {(tab !== "register" || step === "details") && (
            <p className="login-switch">
              {tab === "login" ? "Don't have an account? " : "Already have an account? "}
              <button onClick={() => { setTab(tab === "login" ? "register" : "login"); setStep("details"); setError(""); }}>
                {tab === "login" ? "Register" : "Sign in"}
              </button>
            </p>
          )}

        </div>
      </div>

    </div>
  );
}
