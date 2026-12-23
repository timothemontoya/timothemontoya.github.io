"use client";

import { Component, type ReactNode } from "react";
import { reportWebGLFailure, useWebGL } from "@/lib/webgl";

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    reportWebGLFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Enveloppe de toute scène 3D : `fallback` (une image fixe) la remplace si la 3D manque ou plante. */
export function Scene({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  const webgl = useWebGL();
  if (webgl === "pending") return null;
  if (webgl === "no") return fallback;
  return <Boundary>{children}</Boundary>;
}
