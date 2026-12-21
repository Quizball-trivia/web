"use client";

import { Component, type ComponentProps, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { keepLoading } from "@/lib/recovery/keepLoading";
import type DiceStage from "./DiceStage";

// three.js only runs in the browser.
const Stage = dynamic(() => keepLoading(() => import("./DiceStage")), { ssr: false });

/** No WebGL on this device: no die, and the game goes on. */
class WithoutDie extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

/** The 3D die. The game never waits for it: the roll button rolls too. */
export function Dice(props: ComponentProps<typeof DiceStage>) {
  return <WithoutDie><Stage {...props} /></WithoutDie>;
}
