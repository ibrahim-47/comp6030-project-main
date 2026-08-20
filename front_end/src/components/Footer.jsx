import "./Footer.css";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">

      <div className="footer-container">

        <div className="footer-brand">
          <h3 className="footer-logo">ActiveCore</h3>
          <p className="footer-tagline">Train smarter. Book faster. Stay active.</p>
          <p className="footer-desc">
            A modern gym and fitness platform built to help you book classes,
            manage your membership, and reach your goals.
          </p>
          <div className="footer-socials">
            <span>Instagram</span>
            <span>Facebook</span>
            <span>Twitter</span>
          </div>
        </div>

        <div className="footer-section">
          <h4 className="footer-heading">Explore</h4>
          <Link to="/">Home</Link>
          <Link to="/classes">Classes</Link>
          <Link to="/membership">Membership</Link>
          <Link to="/facilities">Facilities</Link>
        </div>

        <div className="footer-section">
          <h4 className="footer-heading">Contact Us</h4>
          <p>info@activecore.com</p>
          <p>01234 567890</p>
          <p>123 Fitness Street, London, UK</p>
          <div className="footer-hours">
            <p className="hours-title">Opening Hours</p>
            <p>Mon – Fri: 5:00am – 11:00pm</p>
            <p>Sat – Sun: 7:00am – 9:00pm</p>
          </div>
        </div>

      </div>

      <div className="footer-bottom">
        <div className="footer-bottom-inner">
          <p>© 2026 ActiveCore Ltd. All rights reserved.</p>
        </div>
      </div>

    </footer>
  );
}
