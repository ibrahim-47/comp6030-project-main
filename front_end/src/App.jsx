import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Classes from "./pages/Classes";
import Facilities from "./pages/Facilities";
import Membership from "./pages/Membership";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import Bookings from "./pages/Bookings";
import Timetable from "./pages/Timetable";
import SportPage from "./pages/SportPage";
import CoachPortal from "./pages/CoachPortal";
import SessionDetail from "./pages/SessionDetail";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
          <Navbar />
          <main style={{ flex: 1, padding: "40px", paddingTop: "80px" }}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/classes" element={<Classes />} />
              <Route path="/classes/:slug" element={<SportPage />} />
              <Route path="/facilities" element={<Facilities />} />
              <Route path="/membership" element={<Membership />} />
              <Route path="/login" element={<Login />} />
              <Route path="/timetable" element={<Timetable />} />
              <Route path="/timetable/:id" element={<SessionDetail />} />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bookings"
                element={
                  <ProtectedRoute>
                    <Bookings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/coaches"
                element={
                  <ProtectedRoute>
                    <CoachPortal />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </main>
          <Footer />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
