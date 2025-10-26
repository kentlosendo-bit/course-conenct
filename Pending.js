import React from "react";
import "./Pending.css";

export default function Pending() {
  return (
    <div className="pending-root">
      <div className="pending-card">
        <h1>🕒 Account Pending Approval</h1>
        <p>
          Thank you for signing up as a <strong>Professor</strong>.
          Your account is currently awaiting admin verification.
        </p>
        <p>
          Please allow some time for approval. You’ll be able to access your
          account once verified.
        </p>
        <a href="/">Return Home</a>
      </div>
    </div>
  );
}
