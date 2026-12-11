/**
 * The account a request is made for. The server refuses (409 `account_mismatch`) when the session that ends up
 * signing the request belongs to someone else, so an action started under one account never lands on another
 * after a sign-in change in a second tab.
 */
export const EXPECTED_USER_HEADER = "X-Expected-User";

export function expectedUserHeaders(ownerId: string | null | undefined): Record<string, string> {
  return ownerId ? { [EXPECTED_USER_HEADER]: ownerId } : {};
}

export function isAccountMismatch(status: number, code: string | null | undefined): boolean {
  return status === 409 && (code ?? "").toLowerCase() === "account_mismatch";
}
