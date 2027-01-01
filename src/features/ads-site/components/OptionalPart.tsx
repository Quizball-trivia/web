"use client";

import { Component, type ReactNode } from "react";

/** A part the page can do without: if its files do not arrive or it breaks, only that part goes, never the page around it. */
export class OptionalPart extends Component<{ children: ReactNode; onFail?: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail?.();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
