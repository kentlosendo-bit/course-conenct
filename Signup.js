import React, { useState } from "react";
import "./Signup.css";

export default function Signup() {
  const [role, setRole] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    image: null,
  });
  const [passwordStrength, setPasswordStrength] = useState("");
  const [message, setMessage] = useState("");

  const handleRoleSelect = (selectedRole) => {
    setRole(selectedRole);
    setMessage("");
  };

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === "password") checkPasswordStrength(value);
    setFormData((prev) => ({
      ...prev,
      [name]: files ? files[0] : value,
    }));
  };

  const checkPasswordStrength = (password) => {
    let strength = "";
    const strongRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/;
    const mediumRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/;

    if (strongRegex.test(password)) strength = "Strong 💪";
    else if (mediumRegex.test(password)) strength = "Medium 😐";
    else strength = "Weak ⚠️";

    setPasswordStrength(strength);
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    if (!formData.email || !formData.password || !role) {
      setMessage("⚠️ Please fill all required fields.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setMessage("❌ Passwords do not match.");
      return;
    }

    try {
      const fd = new FormData();
      fd.append("name", formData.name);
      fd.append("email", formData.email);
      fd.append("password", formData.password);
      fd.append("role", role);
      if (role === "professor" && formData.image) {
        fd.append("image", formData.image);
      }

      const res = await fetch("http://localhost:5000/signup", {
        method: "POST",
        body: fd,
      });

      const data = await res.json();
      if (res.ok) {
        setMessage("✅ Signup successful! Redirecting...");
        setTimeout(() => {
          window.location.href =
            role === "professor" ? "/pending" : "/login";
        }, 1500);
      } else {
        setMessage(`❌ ${data.message || "Signup failed"}`);
      }
    } catch (err) {
      setMessage("❌ Error connecting to server.");
    }
  };

  return (
    <div className="signup-page">
      {/* Top Navigation */}
      <div className="top-bar">
        <h1 className="logo-text">CourseConnect</h1>
        <div className="nav-links">
          <a href="/" className="nav-link">Home</a>
          <a href="/login" className="nav-link">Login</a>
          <a href="/signup" className="nav-link active">Signup</a>
        </div>
      </div>

      {/* Decorative Background Elements */}
      <div className="floating-bg">
        <div className="circle c1"></div>
        <div className="circle c2"></div>
        <div className="circle c3"></div>
      </div>

      {/* Signup Section */}
      <div className="signup-container">
        {!role ? (
          <div className="role-select animate-pop">
            <h2 className="role-title">Join as</h2>
            <div className="role-options">
              <div
                className="role-card"
                onClick={() => handleRoleSelect("professor")}
              >
                <img src="/prof.png" alt="Professor" />
                <p>Professor</p>
              </div>

              <div
                className="role-card"
                onClick={() => handleRoleSelect("student")}
              >
                <img src="/student.png" alt="Student" />
                <p>Student</p>
              </div>
            </div>
          </div>
        ) : (
          <form className="signup-form animate-slide" onSubmit={handleSignup}>
            <h2>Sign up as {role}</h2>

            <input
              type="text"
              name="name"
              placeholder="Full Name"
              value={formData.name}
              onChange={handleChange}
              required
            />

            <input
              type="email"
              name="email"
              placeholder="Email"
              value={formData.email}
              onChange={handleChange}
              required
            />

            <input
              type="password"
              name="password"
              placeholder="Password (8+ chars, with symbols)"
              value={formData.password}
              onChange={handleChange}
              required
            />
            {formData.password && (
              <p
                className={`strength ${
                  passwordStrength.includes("Strong")
                    ? "strong"
                    : passwordStrength.includes("Medium")
                    ? "medium"
                    : "weak"
                }`}
              >
                {passwordStrength}
              </p>
            )}

            <input
              type="password"
              name="confirmPassword"
              placeholder="Confirm Password"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
            />

            {role === "professor" && (
              <div className="file-field">
                <label>Upload Proof of Documentation</label>
                <input
                  type="file"
                  name="image"
                  accept="image/*"
                  onChange={handleChange}
                />
              </div>
            )}

            <button type="submit" className="signup-btn glow-btn">
              Sign Up
            </button>

            <button
              type="button"
              className="back-btn"
              onClick={() => setRole("")}
            >
              ⬅ Back
            </button>

            {message && <p className="message">{message}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
