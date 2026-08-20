import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import sportGroups from "../data/sportGroups";
import classes from "../data/classes";
import "./SportPage.css";

function SportGallery({ images, sportName }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % images.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [images.length]);

  return (
    <div className="sport-carousel">
      <div className="sport-carousel-track">
        {images.map((src, i) => (
          <img
            key={i}
            src={src}
            alt={`${sportName} ${i + 1}`}
            className={`sport-carousel-img${i === current ? " sport-carousel-img--active" : ""}`}
          />
        ))}
      </div>
      <div className="sport-carousel-indicators">
        {images.map((_, i) => (
          <div key={i} className="sport-carousel-indicator">
            {i === current && (
              <div key={current} className="sport-carousel-indicator-fill" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function intensityClass(intensity) {
  if (intensity === "Low") return "badge-low";
  if (intensity === "High") return "badge-high";
  return "badge-medium";
}

function Stars({ rating }) {
  return (
    <div className="sp-review-stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= rating ? "sp-star sp-star--filled" : "sp-star"}>★</span>
      ))}
    </div>
  );
}

export default function SportPage() {
  const { slug } = useParams();
  const sport = sportGroups.find((s) => s.slug === slug);

  if (!sport) {
    return (
      <div className="sport-not-found">
        <h1>Page not found</h1>
        <Link to="/classes">← Back to classes</Link>
      </div>
    );
  }

  const sportClasses = classes.filter((c) => c.sportSlug === slug);

  return (
    <div className="sport-page">

      <div className="sport-hero">
        <img src={sport.img} alt={sport.name} className="sport-hero-img" />
        <div className="sport-hero-overlay">
          <Link to="/classes" className="sport-hero-back">← All classes</Link>
          <div className="sport-hero-meta">
            <span className="sport-hero-category">{sport.category}</span>
            <h1>{sport.name}</h1>
            <p className="sport-hero-tagline">{sport.tagline}</p>
          </div>
        </div>
      </div>

      <div className="sport-body">

        <div className="sport-intro">
          <div className="sport-intro-text">
            <h2>About {sport.name}</h2>
            <p>{sport.description}</p>
          </div>
          <div className="sport-intro-cards">
            <div className="sport-benefits-card">
              <h3>Key benefits</h3>
              {sport.benefits.map((b) => (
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

        {sport.gallery && (
          <SportGallery images={sport.gallery} sportName={sport.name} />
        )}

        <div className="sport-classes-section">
          <div className="sport-section-header">
            <div>
              <h2>Choose your level</h2>
              <p className="sport-section-sub">All sessions are coach-led. Pick the level that suits you and book via the timetable.</p>
            </div>
            <Link to="/timetable" className="sport-timetable-link">View timetable →</Link>
          </div>
          <div className="sport-classes-grid">
            {sportClasses.map((cls) => (
              <div key={cls.id} className="sport-class-card">
                <div className="sport-class-card-header">
                  <h3>{cls.name}</h3>
                  <span className={`badge ${intensityClass(cls.intensity)}`}>{cls.intensity}</span>
                </div>
                <p className="sport-class-desc">{cls.description}</p>
                <div className="sport-class-tags">
                  <span className="class-tag">{cls.duration}</span>
                  <span className="class-tag">{cls.suitable}</span>
                </div>
                <Link to="/timetable" className="sport-book-btn">Book this class</Link>
              </div>
            ))}
          </div>
        </div>

        <div className="sport-reviews-section">
          <h2>What members say about {sport.name}</h2>
          <div className="sport-reviews-grid">
            {sport.reviews.map((review) => (
              <div key={review.id} className="sport-review-card">
                <Stars rating={review.rating} />
                <p className="sp-review-text">"{review.text}"</p>
                <div className="sp-review-author">
                  <span className="sp-review-name">{review.name}</span>
                  <span className="sp-review-membership">{review.membership}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="sport-cta">
          <div>
            <h2>Ready to try {sport.name}?</h2>
            <p>Check the timetable and book your first session — no experience needed.</p>
          </div>
          <Link to="/timetable" className="sport-cta-btn">Book a class</Link>
        </div>

      </div>
    </div>
  );
}
