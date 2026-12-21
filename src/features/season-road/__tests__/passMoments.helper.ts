import { renderHook } from "@testing-library/react";

import { usePassMoments, type PassMoments } from "../usePass";

/** The shared pass state as a component reads it. */
export const getPassMomentsForTest = (): PassMoments => renderHook(() => usePassMoments()).result.current;
