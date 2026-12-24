"use client";

export function ThemeToggle() {
  function toggle() {
    const dark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {
      // Depolama kapalıysa seçim yalnızca bu sayfada geçerli olur.
    }
  }

  return (
    <button type="button" onClick={toggle} aria-label="Açık / karanlık mod" title="Açık / karanlık mod">
      <span className="only-light">🌙</span>
      <span className="only-dark">☀️</span>
    </button>
  );
}
