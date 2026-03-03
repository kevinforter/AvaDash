"use client";

// Plain mutable variable — no React state, no re-render side effects
let _direction: "forward" | "back" = "forward";

export function getNavDirection(): "forward" | "back" {
  return _direction;
}

export function setNavDirection(d: "forward" | "back") {
  _direction = d;
}
