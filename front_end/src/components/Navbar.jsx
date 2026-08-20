import { Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import "./Navbar.css";
import logo from "../assets/logo.png";
import { useAuth } from "../context/AuthContext";
import sportGroups from "../data/sportGroups";

export default function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [classesOpen, setClassesOpen] = useState(false);

  const isHome = location.pathname === "/";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 40);
    }
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  function closeMenu() {
    setMenuOpen(false);
    setClassesOpen(false);
  }

  return (
    <>
      <nav className={`navbar ${isHome && !scrolled ? "navbar--transparent" : "navbar--solid"}`}>
        <div className="navbar-container">

          <button className="menu-btn" onClick={() => setMenuOpen(true)}>
            <div className="hamburger-icon">
              <span className="hamburger-line" />
              <span className="hamburger-line" />
              <span className="hamburger-line" />
            </div>
            <span className="menu-label">Menu</span>
          </button>

          <Link to="/" className="logo-link">
            <span>ActiveCore</span>
          </Link>

          {user ? (
            <Link to={user.role === "coach" ? "/coaches" : "/profile"} className="nav_profile">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/>
              </svg>
              <span className="profile-label">Profile</span>
            </Link>
          ) : (
            <Link to="/login" className="nav_profile">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/>
              </svg>
              <span className="profile-label">Profile</span>
            </Link>
          )}

        </div>
      </nav>

      {menuOpen && (
        <div className="drawer-overlay" onClick={closeMenu} />
      )}
      <div className={`menu-drawer ${menuOpen ? "menu-drawer--open" : ""}`}>
        <div className="drawer-header">
          <img src={logo} alt="ActiveCore" className="drawer-logo" />
          <button className="drawer-close" onClick={closeMenu}>✕</button>
        </div>
        <div className={`drawer-panels ${classesOpen ? "drawer-panels--sub" : ""}`}>
          <nav className="drawer-nav drawer-panel">
            <Link to="/" className="drawer-item" onClick={closeMenu}>Home</Link>
            <div className="drawer-item drawer-item--expandable" onClick={() => setClassesOpen(true)}>
              <span className="drawer-item-label">Classes</span>
              <span className="drawer-expand-btn">›</span>
            </div>
            <Link to="/timetable" className="drawer-item" onClick={closeMenu}>Timetable</Link>
            <Link to="/facilities" className="drawer-item" onClick={closeMenu}>Facilities</Link>
            <Link to="/membership" className="drawer-item" onClick={closeMenu}>Membership</Link>
          </nav>

          <nav className="drawer-nav drawer-panel drawer-sub-panel">
            <button className="drawer-item drawer-back-btn" onClick={() => setClassesOpen(false)}>
              ‹ <span>Classes</span>
            </button>
            <Link to="/classes" className="drawer-item" onClick={closeMenu}>
              All classes
            </Link>
            {sportGroups.map((sport) => (
              <Link
                key={sport.slug}
                to={`/classes/${sport.slug}`}
                className="drawer-item"
                onClick={closeMenu}
              >
                {sport.name}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}
