import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "./Membership.css";

const API = "http://localhost:3001";

const perks = [
  {
    id: 1,
    title: "No joining fee",
    description: "Start your membership today with no upfront costs or hidden charges.",
  },
  {
    id: 2,
    title: "Cancel anytime",
    description: "No long-term contracts. You can pause or cancel your membership whenever you need to.",
  },
  {
    id: 3,
    title: "Access from day one",
    description: "Your membership is active immediately after signing up. No waiting around.",
  },
  {
    id: 4,
    title: "Student discount",
    description: "Full-time students get 15% off any plan. Just show your valid student ID at reception.",
  },
];

export default function Membership() {
  const [plans, setPlans] = useState([]);

  useEffect(() => {
    fetch(`${API}/memberships`)
      .then(res => res.json())
      .then(data => setPlans(data))
      .catch(err => console.error("Failed to load memberships:", err));
  }, []);

  return (
    <div className="membership-page">

      <div className="membership-header">
        <h1>Membership Plans</h1>
        <p>No joining fee, cancel any time</p>
      </div>

      <div className="plans-grid">
        {plans.map((plan) => (
          <div
            className={`plan-card ${plan.highlight ? "plan-card--featured" : ""}`}
            key={plan.id}
          >
            <div className="plan-card-strip">
              <h2 className="plan-name">{plan.name}</h2>
              {plan.highlight && <span className="plan-badge">Most Popular</span>}
            </div>

            <div className="plan-body">
              <div>
                <div className="plan-price">
                  <span className="price-amount">£{parseFloat(plan.price).toFixed(2)}</span>
                  <span className="price-period">/ {plan.period}</span>
                </div>
                <p className="plan-tagline">{plan.tagline}</p>
              </div>

              <ul className="plan-features">
                {plan.features.map((feature) => (
                  <li key={feature} className="feature-item feature-item--included">
                    <span className="feature-tick">✓</span>
                    {feature}
                  </li>
                ))}
                {plan.excluded.map((feature) => (
                  <li key={feature} className="feature-item feature-item--excluded">
                    <span className="feature-cross">✕</span>
                    {feature}
                  </li>
                ))}
              </ul>

              <Link to="/login" className="plan-btn">Get Started</Link>
            </div>

          </div>
        ))}
      </div>

      <div className="perks-section">
        <h2>All memberships include</h2>
        <div className="perks-grid">
          {perks.map((perk) => (
            <div className="perk-card" key={perk.id}>
              <h3>{perk.title}</h3>
              <p>{perk.description}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
