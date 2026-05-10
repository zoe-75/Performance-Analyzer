import React from "react";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="app-footer">
      © {currentYear} Built by Eliolabs.co. All rights reserved.
    </footer>
  );
}