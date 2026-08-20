import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import sportGroups from "../data/sportGroups";
import classes from "../data/classes";
import "./Classes.css";

const stats = [
  { value: "50+", label: "Weekly Classes" },
  { value: "6", label: "Disciplines" },
  { value: "15", label: "Expert Coaches" },
  { value: "All Levels", label: "Welcome" },
];

const allReviews = [];
sportGroups.forEach((s) => {
  s.reviews.forEach((r) => {
    allReviews.push({ ...r, sport: s.name });
  });
});

const categories = [...new Set(sportGroups.map((s) => s.category))];

export default function Classes() {
  const [activeCategory, setActiveCategory] = useState(null);
  const [reviewIndex, setReviewIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setReviewIndex((prev) => (prev + 1) % allReviews.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const visibleReviews = [0, 1, 2].map(
    (offset) => allReviews[(reviewIndex + offset) % allReviews.length]
  );

  const filtered = activeCategory
    ? sportGroups.filter((s) => s.category === activeCategory)
    : sportGroups;

  return (
    <div className="classes-page">

      <div className="classes-header">
        <div>
          <h1>Our Classes</h1>
          <p>Find the right class for you — from high-intensity cardio to mindful movement</p>
        </div>
      </div>

      <div className="classes-category-tabs">
        <button
          className={`cat-tab ${activeCategory === null ? "cat-tab--active" : ""}`}
          onClick={() => setActiveCategory(null)}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            className={`cat-tab ${activeCategory === cat ? "cat-tab--active" : ""}`}
            onClick={() => setActiveCategory(cat === activeCategory ? null : cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="sport-cards-grid">
        {filtered.map((sport) => {
          const classCount = classes.filter((c) => c.sportSlug === sport.slug).length;
          return (
            <Link to={`/classes/${sport.slug}`} className="sport-card" key={sport.slug}>
              <div className="sport-card-img-wrap">
                <img src={sport.img} alt={sport.name} className="sport-card-img" />
                <span className="sport-card-category">{sport.category}</span>
              </div>
              <div className="sport-card-body">
                <h2 className="sport-card-name">{sport.name}</h2>
                <p className="sport-card-tagline">{sport.tagline}</p>
                <div className="sport-card-benefits">
                  {sport.benefits.slice(0, 3).map((b) => (
                    <span key={b} className="sport-benefit-tag">{b}</span>
                  ))}
                </div>
                <div className="sport-card-footer">
                  <span className="sport-class-count">{classCount} classes available</span>
                  <span className="sport-card-link">View →</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="cl-stats-strip">
        {stats.map((s) => (
          <div key={s.label} className="cl-stat">
            <span className="cl-stat-value">{s.value}</span>
            <span className="cl-stat-label">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="cl-reviews-section">
        <div className="cl-reviews-header">
          <h2 className="cl-reviews-heading">What our members say</h2>
          <div className="cl-reviews-arrows">
            <button className="cl-arrow" onClick={() => setReviewIndex((prev) => (prev - 1 + allReviews.length) % allReviews.length)}>‹</button>
            <button className="cl-arrow" onClick={() => setReviewIndex((prev) => (prev + 1) % allReviews.length)}>›</button>
          </div>
        </div>
        <div className="cl-reviews-grid">
          {visibleReviews.map((r, i) => (
            <div key={i} className="cl-review-card">
              <div className="cl-review-stars">
                {[1,2,3,4,5].map((n) => (
                  <span key={n} className={n <= r.rating ? "cl-star cl-star--filled" : "cl-star"}>★</span>
                ))}
              </div>
              <p className="cl-review-text">"{r.text}"</p>
              <div className="cl-review-author">
                <span className="cl-review-name">{r.name}</span>
                <span className="cl-review-sport">{r.sport} · {r.membership}</span>
              </div>
            </div>
          ))}
        </div>
      </div>


    </div>
  );
}
