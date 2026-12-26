"use client";

import { Component, type ReactNode } from "react";

/** A 3D picture that may fail: if drawing it throws, or the device takes its graphics away, it goes and what is behind it
 * (the photo) stays. `onFail` tells the parent. */
export class SceneGuard extends Component<{ children: ReactNode; className?: string; onFail?: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail?.();
  }
  private lost = () => {
    this.setState({ failed: true });
    this.props.onFail?.();
  };
  // The event does not bubble, but it can be caught on its way down to the canvas.
  private watch = (el: HTMLDivElement | null) => {
    el?.addEventListener("webglcontextlost", this.lost, { capture: true });
  };
  render() {
    if (this.state.failed) return null;
    return <div ref={this.watch} className={this.props.className}>{this.props.children}</div>;
  }
}
