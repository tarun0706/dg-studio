"use client";

import { Component, type ReactNode } from "react";

type Props = { fallback: ReactNode; onError?: () => void; children: ReactNode };

/**
 * Keeps a failing 3D scene (e.g. WebGL context creation fails or is lost)
 * from taking down the whole page. Renders `fallback` instead.
 */
export default class CanvasBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.warn("3D scene disabled, showing fallback:", error.message);
    this.props.onError?.();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
