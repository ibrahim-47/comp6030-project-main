/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState } from "react";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {

  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("user");
    return stored ? JSON.parse(stored) : null;
  });

  async function login(email, password) {
    try {
      const res = await fetch("http://localhost:3001/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) return data.message;

      const payload = JSON.parse(atob(data.token.split(".")[1]));

      const userData = {
        email: payload.email,
        firstName: payload.first_name,
        lastName: payload.surname,
        name: `${payload.first_name} ${payload.surname}`,
        role: payload.role,
        token: data.token,
      };

      localStorage.setItem("user", JSON.stringify(userData));
      setUser(userData);
      return null;
    } catch {
      return "Could not connect to the server.";
    }
  }

  async function register(firstName, lastName, email, password, preferences = {}) {
    try {
      const res = await fetch("http://localhost:3001/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ first_name: firstName, surname: lastName, email, password, ...preferences }),
      });

      const data = await res.json();
      if (!res.ok) return data.message;

      return await login(email, password);
    } catch  {
      return "Could not connect to the server.";
    }
  }

  function logout() {
    localStorage.removeItem("user");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
