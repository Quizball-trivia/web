"use client";

import { createContext, useContext } from "react";
import { AVATAR_KIT_ENABLED } from "./kit";

/** Shows the full-body kit (shorts, socks, boots): on with Season 3; the local previews force it on. */
const AvatarKitContext = createContext(AVATAR_KIT_ENABLED);

export const AvatarKitProvider = AvatarKitContext.Provider;
export const useAvatarKit = () => useContext(AvatarKitContext);
