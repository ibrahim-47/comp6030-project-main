import { useState } from "react";
import { Link } from "react-router-dom";
import "./Home.css";

// just a small preview of classes for the homepage carousel, full list is on the classes page
const classTypes = [
  { name: "Yoga Flow", img: "/classes/yoga.jpg" },
  { name: "HIIT Blast", img: "/classes/hiit.jpg" },
  { name: "Cycling", img: "/classes/cycling.jpg" },
  { name: "Boxing Fitness", img: "/classes/boxing.jpg" },
  { name: "Pilates", img: "/classes/pilates.jpg" },
  { name: "Strength & Conditioning", img: "/classes/strength.jpg" },
];

const highlights = [
  { stat: "5,000+", title: "Active Members", desc: "Join a thriving community of people all working towards their goals", img: "/home/members.jpg" },
  { stat: "50+", title: "Weekly Classes", desc: "From yoga and pilates to HIIT and boxing — something for every fitness level", img: "/home/classes.jpg" },
  { stat: "15", title: "Expert Coaches", desc: "Qualified instructors across every class — welcoming, supportive and effective", img: "/home/coaches.jpg" },
];

export default function Home() {
  const [carouselIndex, setCarouselIndex] = useState(0);
  const visibleCount = 3;

  const canPrev = carouselIndex > 0;
  const canNext = carouselIndex < classTypes.length - visibleCount;

  const visibleClasses = classTypes.slice(carouselIndex, carouselIndex + visibleCount);

  return (
    <div className="home">

      <section className="hero">
        <video className="hero-video" src="/home/hero.mp4" autoPlay muted loop playsInline />
        <div className="hero-inner">
          <h1 className="hero-title">Train Smarter,<br />Feel Better</h1>
          <div className="hero-actions">
            <Link className="btn primary" to="/login">Join Now</Link>
            <Link className="btn secondary" to="/classes">Browse Classes</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <h2 className="section-title section-title--center">Why ActiveCore?</h2>
        <div className="highlights">
          {highlights.map(h => (
            <div className="highlight-card" key={h.title}>
              <img className="highlight-img" src={h.img} alt={h.title} />
              <div className="highlight-overlay">
                <div className="highlight-stat">{h.stat}</div>
                <h3 className="highlight-title">{h.title}</h3>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="how-it-works">
        <div className="how-inner">
          <h2 className="section-title section-title--center">How It Works</h2>
          <p className="how-sub">Three simple steps and you're ready to go</p>
          <div className="steps">
            <div className="step">
              <div className="step-number">1</div>
              <h3>Create an Account</h3>
            </div>
            <div className="step-divider">→</div>
            <div className="step">
              <div className="step-number">2</div>
              <h3>Browse Classes</h3>
            </div>
            <div className="step-divider">→</div>
            <div className="step">
              <div className="step-number">3</div>
              <h3>Book & Show Up</h3>
            </div>
          </div>
          <div className="how-actions">
            <Link className="btn-how outline-how" to="/membership">Explore Memberships</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <h2 className="section-title section-title--center">Classes We Offer</h2>

        <div className="carousel">
          <button
            className="carousel-arrow"
            onClick={() => setCarouselIndex(carouselIndex - 1)}
            disabled={!canPrev}
          >
            ‹
          </button>

          <div className="carousel-cards">
            {visibleClasses.map((cls) => (
              <Link className="carousel-card" key={cls.name} to="/classes">
                <img className="carousel-card-img" src={cls.img} alt={cls.name} />
                <div className="carousel-card-overlay">
                  <h3>{cls.name}</h3>
                </div>
              </Link>
            ))}
          </div>

          <button
            className="carousel-arrow"
            onClick={() => setCarouselIndex(carouselIndex + 1)}
            disabled={!canNext}
          >
            ›
          </button>
        </div>
        <div className="classes-footer">
          <p className="classes-cta-text">Whatever your goal, there's a class for you.</p>
          <Link className="btn-how outline-how" to="/classes">View All Classes →</Link>
        </div>
      </section>


    </div>
  );
}
