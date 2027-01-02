export interface paths {
    "/api/v1/auth/register": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Register new user */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: email */
                        email: string;
                        password: string;
                        /** Format: uri */
                        redirect_to?: string;
                        /** @enum {string} */
                        locale?: "en" | "ka" | "es" | "tr" | "ru" | "pt" | "de" | "fr" | "el" | "it" | "id" | "ar";
                    };
                };
            };
            responses: {
                /** @description User registered */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuthResponse"];
                    };
                };
                /** @description Bad request */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Sign in with email and password */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: email */
                        email: string;
                        password: string;
                    };
                };
            };
            responses: {
                /** @description Login successful */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuthResponse"];
                    };
                };
                /** @description Authentication failed */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/login/restore": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Restore pending-deletion account with email and password */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: email */
                        email: string;
                        password: string;
                    };
                };
            };
            responses: {
                /** @description Account restored and login successful */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuthResponse"];
                    };
                };
                /** @description Account is not restorable */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Authentication failed */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/refresh": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Refresh access token */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        refresh_token: string;
                    };
                };
            };
            responses: {
                /** @description Token refreshed */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuthResponse"];
                    };
                };
                /** @description Invalid refresh token */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/restore-pending-deletion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Restore pending-deletion account with refresh token
         * @description Used by OAuth callback flows after the provider has returned a valid Supabase refresh token. The endpoint restores only the account matching that token; it never accepts a user id. The refresh token may be supplied either in the request body OR via the httpOnly qb_refresh_token cookie (injected server-side), which is why `refresh_token` is optional in the body schema; a 400 is returned when neither source provides one.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        refresh_token?: string;
                    };
                };
            };
            responses: {
                /** @description Account restored and session established */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuthResponse"];
                    };
                };
                /** @description Missing token or account is not restorable */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid refresh token */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/forgot-password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Send password reset email */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: email */
                        email: string;
                        /** Format: uri */
                        redirect_to?: string;
                    };
                };
            };
            responses: {
                /** @description Reset email sent */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["MessageResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/reset-password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Reset password
         * @description Sets a new password for the session identified by the Authorization Bearer token (a Supabase recovery session, or a logged-in user adding/changing a password). The token is read from the Authorization header, not the body.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        new_password: string;
                    };
                };
            };
            responses: {
                /** @description Password reset successful */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["MessageResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/social-login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Get OAuth authorization URL */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** @enum {string} */
                        provider: "google" | "apple" | "facebook" | "github";
                        /** Format: uri */
                        redirect_to: string;
                        scopes?: string | string[];
                    };
                };
            };
            responses: {
                /** @description OAuth URL returned */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["SocialLoginResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/social-login-token": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Exchange a provider-issued OIDC id_token for a session
         * @description Used by client-side OAuth flows like Google Identity Services and Sign in with Apple that return a signed id_token instead of doing a browser redirect. Required for in-app browsers where the classic OAuth redirect endpoint is blocked.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** @enum {string} */
                        provider: "google" | "apple";
                        id_token: string;
                        nonce?: string;
                        restore_pending_deletion?: boolean;
                    };
                };
            };
            responses: {
                /** @description Session created */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuthResponse"];
                    };
                };
                /** @description Invalid id_token */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/phone/ge/availability": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Check Georgian phone auth availability
         * @description Detects the request country and reports whether Georgian phone sign-in should be shown to the client.
         */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Availability resolved */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["GeorgianPhoneAvailabilityResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/phone/ge/start": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Start Georgian phone OTP sign-in or sign-up
         * @description Starts Supabase phone OTP for Georgian mobile numbers only. SMS delivery is handled by the configured Supabase Send SMS hook.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        phone: string;
                    };
                };
            };
            responses: {
                /** @description Verification code sent */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["MessageResponse"];
                    };
                };
                /** @description Unsupported or invalid phone number */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/phone/ge/verify": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Verify Georgian phone OTP */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        phone: string;
                        token: string;
                        restore_pending_deletion?: boolean;
                    };
                };
            };
            responses: {
                /** @description Session created */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuthResponse"];
                    };
                };
                /** @description Invalid request */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid OTP */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/phone/ge/link/start": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Start linking a Georgian phone number
         * @description Starts a Supabase phone-change OTP for the authenticated account. Use this from Settings so Google/email users link a phone to the same account.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        phone: string;
                    };
                };
            };
            responses: {
                /** @description Verification code sent or already linked */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PhoneLinkStartResponse"];
                    };
                };
                /** @description Unsupported or invalid phone number */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Phone number already linked elsewhere */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/phone/ge/link/verify": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Verify linked Georgian phone number
         * @description Verifies the phone-change OTP and stores the verified phone number on the current QuizBall user.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        phone: string;
                        token: string;
                    };
                };
            };
            responses: {
                /** @description Phone number linked */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** Format: uuid */
                            id: string;
                            /** Format: email */
                            email: string | null;
                            phone_number: string | null;
                            /** Format: date-time */
                            phone_verified_at: string | null;
                            /** @enum {string} */
                            role: "admin" | "user" | "partner_staff";
                            nickname: string | null;
                            country: string | null;
                            /** Format: uri */
                            avatar_url: string | null;
                            avatar_customization: {
                                skin?: string;
                                jersey?: string;
                                hair?: string;
                                glasses?: string;
                                facialHair?: string;
                                headwear?: string;
                                earwear?: string;
                                frame?: string;
                                shorts?: string;
                                socks?: string;
                                boots?: string;
                                /** @enum {string} */
                                hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
                            } | null;
                            favorite_club: string | null;
                            preferred_language: string | null;
                            onboarding_complete: boolean;
                            progression: {
                                level: number;
                                totalXp: number;
                                currentLevelXp: number;
                                xpForNextLevel: number;
                                progressPct: number;
                            };
                            /** Format: date-time */
                            created_at: string;
                            nickname_changes_remaining?: number;
                            nickname_changes_total?: number;
                            /** Format: date-time */
                            nickname_next_change_at?: string | null;
                        };
                    };
                };
                /** @description Invalid request */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid OTP or not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Phone number already linked elsewhere */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/sms/supabase-hook": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Supabase Send SMS hook for SMSOffice
         * @description Called by Supabase Auth Send SMS hook. Sends only Georgian phone OTP messages through SMSOffice. Authenticated by the shared hook secret in the Authorization Bearer header.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        user: {
                            phone?: string | null;
                        };
                        sms: {
                            otp: string;
                        };
                    };
                };
            };
            responses: {
                /** @description SMS accepted */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["MessageResponse"];
                    };
                };
                /** @description Invalid hook authorization */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description SMS provider failed */
                502: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/sms/smsoffice-callback": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * SMSOffice delivery callback
         * @description Receives SMSOffice delivery status updates. Responds with plain text OK. Authenticated by the shared callback secret in the `secret` query parameter.
         */
        get: {
            parameters: {
                query: {
                    reference: string;
                    status: string;
                    reason?: string;
                    destination: string;
                    timestamp?: string;
                    operator?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Callback accepted */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "text/plain": string;
                    };
                };
                /** @description Invalid callback secret */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/sms/smsoffice-status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Check SMSOffice message status
         * @description Polls SMSOffice message status by destination and reference. Intended for manual/internal verification. Authenticated by the shared hook secret in the Authorization Bearer header.
         */
        get: {
            parameters: {
                query: {
                    destination: string;
                    reference: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description SMSOffice status */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["SmsOfficeStatusResponse"];
                    };
                };
                /** @description Invalid status authorization */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description SMS provider failed */
                502: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Logout */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Logged out */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["MessageResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/stats/party-matches/{matchId}/rewards": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read confirmed Party Quiz rewards for the authenticated participant */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    matchId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Saved reward amounts and processing status */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** Format: uuid */
                            matchId: string;
                            /** @enum {string} */
                            status: "pending" | "complete" | "failed" | "ineligible";
                            xpEarned: number | null;
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description No completed Party Quiz match for this participant */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/stats/head-to-head": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get head-to-head summary for two users */
        get: {
            parameters: {
                query: {
                    userA: string;
                    userB: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Head-to-head summary */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** Format: uuid */
                            userAId: string;
                            /** Format: uuid */
                            userBId: string;
                            winsA: number;
                            winsB: number;
                            draws: number;
                            total: number;
                            /** Format: date-time */
                            lastPlayedAt: string | null;
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/stats/recent-matches": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get recent matches for authenticated user */
        get: {
            parameters: {
                query?: {
                    limit?: number;
                    userId?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Recent matches list */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            items: {
                                /** Format: uuid */
                                matchId: string;
                                /** @enum {string} */
                                mode: "friendly" | "ranked" | "auction";
                                /** @enum {string} */
                                competition: "friendly" | "placement" | "ranked" | "auction";
                                /** @enum {string|null} */
                                game?: "football_grid" | null;
                                /** @enum {string} */
                                status: "completed" | "abandoned";
                                /** @enum {string} */
                                result: "win" | "loss" | "draw";
                                /** Format: date-time */
                                endedAt: string | null;
                                playerScore: number;
                                opponentScore: number;
                                playerGoals: number;
                                playerPenaltyGoals: number;
                                opponentGoals: number;
                                opponentPenaltyGoals: number;
                                /** @enum {string|null} */
                                winnerDecisionMethod: "goals" | "penalty_goals" | "total_points" | "total_points_fallback" | "forfeit" | "draw" | null;
                                /** @default false */
                                cancelledNoContest: boolean;
                                rpDelta: number | null;
                                placement: number | null;
                                /** @default 2 */
                                playerCount: number;
                                /** @default [] */
                                opponents: {
                                    /** Format: uuid */
                                    id: string | null;
                                    username: string;
                                    /** Format: uri */
                                    avatarUrl: string | null;
                                    avatarCustomization: {
                                        skin?: string;
                                        jersey?: string;
                                        hair?: string;
                                        glasses?: string;
                                        facialHair?: string;
                                        headwear?: string;
                                        earwear?: string;
                                        frame?: string;
                                        shorts?: string;
                                        socks?: string;
                                        boots?: string;
                                        /** @enum {string} */
                                        hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
                                    } | null;
                                    isAi: boolean;
                                    placement: number | null;
                                }[];
                                opponent: {
                                    /** Format: uuid */
                                    id: string | null;
                                    username: string;
                                    /** Format: uri */
                                    avatarUrl: string | null;
                                    avatarCustomization: {
                                        skin?: string;
                                        jersey?: string;
                                        hair?: string;
                                        glasses?: string;
                                        facialHair?: string;
                                        headwear?: string;
                                        earwear?: string;
                                        frame?: string;
                                        shorts?: string;
                                        socks?: string;
                                        boots?: string;
                                        /** @enum {string} */
                                        hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
                                    } | null;
                                    isAi: boolean;
                                    /** @enum {string|null} */
                                    tier: "Academy" | "Youth Prospect" | "Reserve" | "Bench" | "Rotation" | "Starting11" | "Key Player" | "Captain" | "World-Class" | "Legend" | "GOAT" | null;
                                };
                            }[];
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/stats/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get aggregate match stats for authenticated user */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Aggregate stats summary */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            overall: {
                                gamesPlayed: number;
                                wins: number;
                                losses: number;
                                draws: number;
                                winRate: number;
                            };
                            ranked: {
                                gamesPlayed: number;
                                wins: number;
                                losses: number;
                                draws: number;
                                winRate: number;
                            };
                            friendly: {
                                gamesPlayed: number;
                                wins: number;
                                losses: number;
                                draws: number;
                                winRate: number;
                            };
                            rankedSeasons: {
                                current: {
                                    gamesPlayed: number;
                                    wins: number;
                                    losses: number;
                                    draws: number;
                                    winRate: number;
                                };
                                previous: {
                                    gamesPlayed: number;
                                    wins: number;
                                    losses: number;
                                    draws: number;
                                    winRate: number;
                                };
                                currentSeasonNumber: number;
                                previousSeasonNumber: number | null;
                            };
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/stats/persons": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Browse real registered users or playing guest journeys (admin) */
        get: {
            parameters: {
                query?: {
                    kind?: "registered" | "guest";
                    search?: string;
                    limit?: number;
                    offset?: number | null;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Paged person rows */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            persons: {
                                id: string;
                                /** @enum {string} */
                                kind: "registered" | "guest";
                                nickname: string | null;
                                email: string | null;
                                country: string | null;
                                createdAt: string;
                                coins: number | null;
                                converted: boolean;
                            }[];
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/stats/persons/{kind}/{id}/activity": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** One person's activity timeline from the production database (admin) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    kind: "registered" | "guest";
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Newest-first activity entries */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            activity: {
                                at: string;
                                type: string;
                                meta: {
                                    [key: string]: unknown;
                                };
                            }[];
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/stats/analytics-overview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Real-numbers product analytics overview from the production database (admin) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Totals, actives, 30-day series and country breakdown (Asia/Tbilisi days) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            totals: {
                                registered: number;
                                playingGuests: number;
                                totalUsers: number;
                                guestConversionPct30d: number;
                            };
                            actives: {
                                dau: number;
                                wau: number;
                                mau: number;
                            };
                            dauSeries: {
                                day: string;
                                count: number;
                            }[];
                            signupsPerDay: {
                                day: string;
                                count: number;
                            }[];
                            gamesPerDay: {
                                day: string;
                                mode: string;
                                games: number;
                            }[];
                            countries: {
                                country: string;
                                registered: number;
                                guests: number;
                                total: number;
                            }[];
                            breakdown?: {
                                quizball: {
                                    totalUsers: number;
                                    dau: number;
                                    wau: number;
                                    mau: number;
                                };
                                tableDerby: {
                                    day: string;
                                    updatedAt: string;
                                    totalUsers: number;
                                    newUsers: number;
                                    dau: number;
                                    wau: number;
                                    mau: number;
                                    matches: number;
                                    dauSeries: {
                                        day: string;
                                        count: number;
                                    }[];
                                    signupsPerDay: {
                                        day: string;
                                        count: number;
                                    }[];
                                } | null;
                            };
                            generatedAt: string;
                            /** @enum {string} */
                            timezone: "Asia/Tbilisi";
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/stats/audience": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Players per period: each person once, new vs returning, countries, top games and sources (admin) */
        get: {
            parameters: {
                query?: {
                    period?: "today" | "yesterday" | "7d" | "30d";
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Audience for today, yesterday, the last 7 or 30 complete Georgia days */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            period: "today" | "yesterday" | "7d" | "30d";
                            range: {
                                from: string;
                                to: string;
                            };
                            partial: boolean;
                            summary: {
                                active: number;
                                registered: number;
                                guests: number;
                                plays: number;
                                newPlayers: number | null;
                                newGuests: number | null;
                                returning: number | null;
                                newRegistered: number;
                                newRegisteredPlayed: number;
                                signupPlatforms: {
                                    web: number;
                                    android: number;
                                    ios: number;
                                };
                            };
                            previous: {
                                range: {
                                    from: string;
                                    to: string;
                                };
                                active: number;
                                registered: number;
                                guests: number;
                                newGuests: number | null;
                                newRegistered: number;
                            } | null;
                            countries: {
                                country: string;
                                active: number;
                                registered: number;
                                guests: number;
                                newRegistered: number;
                            }[];
                            games: {
                                mode: string;
                                players: number;
                                registered: number;
                                guests: number;
                                plays: number;
                            }[];
                            trend: {
                                day: string;
                                active: number;
                                registered: number;
                                guests: number;
                                counted: boolean;
                            }[];
                            sources: {
                                /** @enum {boolean} */
                                connected: false;
                            } | {
                                /** @enum {boolean} */
                                connected: true;
                                error: string;
                            } | {
                                /** @enum {boolean} */
                                connected: true;
                                newVisitors: number;
                                referrers: {
                                    key: string;
                                    people: number;
                                }[];
                                landingPages: {
                                    key: string;
                                    people: number;
                                }[];
                                utmSources: {
                                    key: string;
                                    people: number;
                                }[];
                            };
                            coverage: {
                                start: string;
                                firstCompleteDay: string | null;
                                incompleteDays: number;
                                historyComplete: boolean;
                                refreshedAt: string | null;
                            };
                            generatedAt: string;
                            /** @enum {string} */
                            timezone: "Asia/Tbilisi";
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/analytics/tiles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Dashboard tiles the database can answer (admin) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Tile ids */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            ids: string[];
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/analytics/tiles/batch": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Batch of dashboard tiles in one cached round-trip (admin) */
        get: {
            parameters: {
                query: {
                    ids: string;
                    fresh?: "1";
                    cachedOnly?: "1";
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Loaded tiles keyed by id, plus unported ids and per-tile errors */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            tiles: {
                                [key: string]: {
                                    /** @enum {string} */
                                    engine?: "clickhouse";
                                    id: string;
                                    columns: string[];
                                    rows: {
                                        [key: string]: string | number | unknown | unknown;
                                    }[];
                                    note: string | null;
                                    computedAt: string;
                                };
                            };
                            missing: string[];
                            errors: {
                                [key: string]: string;
                            };
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid tile ids list */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/analytics/tiles/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** One dashboard tile's rows, Georgia days (admin) */
        get: {
            parameters: {
                query?: {
                    fresh?: "1";
                };
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Rows named like the PostHog query the tile replaces */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            engine?: "clickhouse";
                            id: string;
                            columns: string[];
                            rows: {
                                [key: string]: string | number | unknown | unknown;
                            }[];
                            note: string | null;
                            computedAt: string;
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Tile not ported yet */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/analytics/persons": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Persons catalog: members, playing guests or Freecroco players (admin) */
        get: {
            parameters: {
                query?: {
                    kind?: "member" | "guest" | "freecroco";
                    search?: string;
                    hideInternal?: "true" | "false";
                    sort?: "newest" | "oldest";
                    limit?: number;
                    offset?: number | null;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description One page plus the total count */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            total: number;
                            persons: {
                                /** @enum {string} */
                                kind: "member" | "guest" | "freecroco";
                                id: string;
                                name: string | null;
                                email: string | null;
                                country: string | null;
                                firstSeen: string;
                                lastSeen: string | null;
                                lastSeenIsDay: boolean;
                            }[];
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/analytics/persons/{kind}/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** One person: profile, stats, games and properties (admin) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    kind: "registered" | "guest";
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description The person */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            kind: "registered" | "guest";
                            id: string;
                            name: string | null;
                            email: string | null;
                            country: string | null;
                            avatarUrl: string | null;
                            createdAt: string | null;
                            distinctIds: string[];
                            linkedGuests: string[];
                            identityTruncated: boolean;
                            mergedInto: string | null;
                            tracked: boolean;
                            stats: {
                                [key: string]: string | number | boolean | {
                                    currency: string;
                                    cents: number;
                                }[] | unknown;
                            };
                            games: {
                                mode: string;
                                plays: number;
                                days: number;
                                lastDay: string;
                            }[];
                            matchModes: {
                                mode: string;
                                matches: number;
                                wins: number;
                            }[];
                            properties: {
                                [key: string]: string | number | boolean | unknown;
                            };
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description No such person */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid kind or id */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/analytics/persons/{kind}/{id}/events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** One person's tracked events, newest first (admin) */
        get: {
            parameters: {
                query?: {
                    before?: string;
                    limit?: number;
                };
                header?: never;
                path: {
                    kind: "registered" | "guest";
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description A page of events and the cursor for the next */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            events: {
                                id: string;
                                at: string;
                                event: string;
                                /** @enum {string} */
                                source: "web" | "server";
                                path: string | null;
                                host: string | null;
                                country: string | null;
                                browser: string | null;
                                os: string | null;
                                deviceType: string | null;
                                props: {
                                    [key: string]: string | number | boolean | unknown;
                                };
                            }[];
                            nextBefore: string | null;
                            tracked: boolean;
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description No such person */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid kind, id, cursor (before) or limit */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/app/telemetry": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Steps and problems from the mobile app (signed in or out) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** @enum {number} */
                        v: 1;
                        session: {
                            /** Format: uuid */
                            id: string;
                            /** Format: uuid */
                            install: string;
                            started: number;
                            /** @enum {string} */
                            platform: "ios" | "android";
                            os?: string | null;
                            model?: string | null;
                            memoryMb?: number | null;
                            appVersion: string;
                            build?: string | null;
                            update?: string | null;
                            locale?: string | null;
                            graphics?: string | null;
                            test?: boolean;
                        };
                        seq: number;
                        steps: (number | string)[][];
                        problems: {
                            /** Format: uuid */
                            id: string;
                            at: number;
                            /** @enum {string} */
                            kind: "js_error" | "promise" | "render" | "native_crash" | "freeze" | "memory" | "exit";
                            fatal: boolean;
                            name?: string | null;
                            message?: string | null;
                            stack?: string | null;
                            screen?: string | null;
                            trail?: (number | string)[][] | null;
                            /** Format: uuid */
                            session: string;
                            version?: {
                                appVersion: string;
                                build?: string | null;
                                update?: string | null;
                            } | null;
                            info?: {
                                [key: string]: string | number | boolean;
                            } | null;
                        }[];
                    };
                };
            };
            responses: {
                /** @description Accepted, best effort; stored already if it holds a fatal problem. The app may forget the batch */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Not a telemetry batch; the app drops it */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Telemetry is switched off; the app sends nothing until its next start */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Over 96 KB; the app drops it */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Too many batches; the app tries again later */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not stored; the app tries again later */
                503: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/analytics/app-health/overview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** App health: sessions, crashes, screens and buttons (admin) */
        get: {
            parameters: {
                query?: {
                    range?: "24h" | "7d" | "30d";
                    platform?: "ios" | "android";
                    version?: string;
                    includeTest?: "true" | "false";
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description The numbers of the window */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            from: string;
                            computedAt: string;
                            sessions: number;
                            players: number;
                            sessionsWithCrash: number;
                            playersWithCrash: number;
                            crashFreeSessions: number | null;
                            crashFreePlayers: number | null;
                            averageSessionSeconds: number | null;
                            days: {
                                day: string;
                                sessions: number;
                                sessionsWithCrash: number;
                                problems: {
                                    [key: string]: number;
                                };
                            }[];
                            worstScreens: {
                                screen: string;
                                opens: number;
                                problems: number;
                                deadTaps: number;
                                angryTaps: number;
                                badRequests: number;
                            }[];
                            topScreens: {
                                screen: string;
                                opens: number;
                            }[];
                            topButtons: {
                                screen: string;
                                button: string;
                                taps: number;
                            }[];
                            versions: {
                                version: string;
                                sessions: number;
                                sessionsWithCrash: number;
                            }[];
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/analytics/app-health/versions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** App versions in use, most sessions first (admin) */
        get: {
            parameters: {
                query?: {
                    range?: "24h" | "7d" | "30d";
                    platform?: "ios" | "android";
                    includeTest?: "true" | "false";
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description For the version filter */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            versions: string[];
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/analytics/app-health/problems": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** App problem groups, most players hit first (admin) */
        get: {
            parameters: {
                query?: {
                    range?: "24h" | "7d" | "30d";
                    platform?: "ios" | "android";
                    version?: string;
                    includeTest?: "true" | "false";
                    state?: "active" | "all" | "new" | "open" | "fixed" | "came_back" | "ignored";
                    limit?: number;
                    offset?: number | null;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description One page and the total */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            total: number;
                            groups: {
                                fingerprint: string;
                                /** @enum {string} */
                                state: "new" | "open" | "fixed" | "came_back" | "ignored";
                                stateAt: string | null;
                                kind: string;
                                fatal: boolean;
                                name: string;
                                message: string;
                                count: number;
                                players: number;
                                firstSeen: string;
                                lastSeen: string;
                                platforms: {
                                    name: string;
                                    count: number;
                                }[];
                                versions: {
                                    name: string;
                                    count: number;
                                }[];
                                phones: {
                                    name: string;
                                    count: number;
                                }[];
                                screens: {
                                    name: string;
                                    count: number;
                                }[];
                            }[];
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/analytics/app-health/problems/{fingerprint}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** One app problem group with its latest occurrences (admin) */
        get: {
            parameters: {
                query?: {
                    includeTest?: "true" | "false";
                };
                header?: never;
                path: {
                    fingerprint: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description The group */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            fingerprint: string;
                            /** @enum {string} */
                            state: "new" | "open" | "fixed" | "came_back" | "ignored";
                            stateAt: string | null;
                            kind: string;
                            fatal: boolean;
                            name: string;
                            message: string;
                            count: number;
                            players: number;
                            firstSeen: string;
                            lastSeen: string;
                            platforms: {
                                name: string;
                                count: number;
                            }[];
                            versions: {
                                name: string;
                                count: number;
                            }[];
                            phones: {
                                name: string;
                                count: number;
                            }[];
                            screens: {
                                name: string;
                                count: number;
                            }[];
                            days: {
                                day: string;
                                count: number;
                            }[];
                            occurrences: {
                                id: string;
                                at: string;
                                fatal: boolean;
                                name: string;
                                message: string;
                                stack: string;
                                screen: string;
                                trail: (number | string)[][];
                                info: {
                                    [key: string]: string | number | boolean;
                                };
                                sessionId: string | null;
                                sessionStartedAt: string | null;
                                install: string;
                                userId: string | null;
                                nickname: string | null;
                                platform: string;
                                os: string | null;
                                model: string | null;
                                memoryMb: number | null;
                                graphics: string | null;
                                appVersion: string;
                                build: string | null;
                                update: string | null;
                                test: boolean;
                            }[];
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/analytics/app-health/problems/{fingerprint}/state": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Mark an app problem group fixed or ignored, or reopen it (admin) */
        put: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    fingerprint: string;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** @enum {string} */
                        state: "open" | "fixed" | "ignored";
                    };
                };
            };
            responses: {
                /** @description Saved */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/analytics/app-health/sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** App sessions, newest first (admin) */
        get: {
            parameters: {
                query?: {
                    user?: string;
                    install?: string;
                    problems?: "true" | "false";
                    platform?: "ios" | "android";
                    version?: string;
                    includeTest?: "true" | "false";
                    before?: string;
                    beforeId?: string;
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description One page and the cursor of the next */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            sessions: {
                                id: string;
                                install: string;
                                userId: string | null;
                                nickname: string | null;
                                platform: string;
                                os: string | null;
                                model: string | null;
                                memoryMb: number | null;
                                appVersion: string;
                                build: string | null;
                                update: string | null;
                                locale: string | null;
                                graphics: string | null;
                                test: boolean;
                                country: string | null;
                                startedAt: string;
                                lastAt: string;
                                screens: number;
                                taps: number;
                                deadTaps: number;
                                angryTaps: number;
                                events: number;
                                problems: number;
                                crashed: boolean;
                            }[];
                            next: {
                                before: string;
                                beforeId: string;
                            } | null;
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/analytics/app-health/sessions/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** One app session, step by step (admin) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description The session */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            session: {
                                id: string;
                                install: string;
                                userId: string | null;
                                nickname: string | null;
                                platform: string;
                                os: string | null;
                                model: string | null;
                                memoryMb: number | null;
                                appVersion: string;
                                build: string | null;
                                update: string | null;
                                locale: string | null;
                                graphics: string | null;
                                test: boolean;
                                country: string | null;
                                startedAt: string;
                                lastAt: string;
                                screens: number;
                                taps: number;
                                deadTaps: number;
                                angryTaps: number;
                                events: number;
                                problems: number;
                                crashed: boolean;
                            };
                            steps: (number | string)[][];
                            stepsExpired: boolean;
                            stepsCut: boolean;
                            problemsCut: boolean;
                            problems: {
                                id: string;
                                fingerprint: string;
                                kind: string;
                                fatal: boolean;
                                name: string;
                                message: string;
                                screen: string;
                                test: boolean;
                                at: string;
                            }[];
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/internal/ops/app-health-alerts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** App alerts due now, for the monitor that sends them */
        get: {
            parameters: {
                query?: never;
                header: {
                    "x-ops-report-token": string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Alerts with a stable key each */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            computedAt: string;
                            alerts: {
                                key: string;
                                /** @enum {string} */
                                type: "new_crash" | "crash_free_low";
                                text: string;
                            }[];
                            lastHour: {
                                sessions: number;
                                sessionsWithCrash: number;
                                crashFreeSessions: number | null;
                            };
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/lobbies/public": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List public lobbies */
        get: {
            parameters: {
                query?: {
                    limit?: number;
                    joinableOnly?: boolean | null;
                    games?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Public lobby list */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            items: {
                                /** Format: uuid */
                                lobbyId: string;
                                inviteCode: string;
                                displayName: string;
                                /** @enum {string} */
                                gameMode: "friendly_possession" | "friendly_party_quiz" | "football_grid" | "auction" | "ranked_sim" | "duel" | "room_game";
                                /** @enum {string|null} */
                                duelGame: "buscaminas" | "pistas" | "ultimo" | "minuto" | null;
                                /** @enum {string|null} */
                                roomGame: "aproximado" | "shared_player" | "name_chain" | "tenable" | "football_race" | "codenames" | "dato_falso" | "conexiones" | "darts501" | "zone_match" | "draft" | "minuto" | "buscaminas" | "pistas" | "ultimo" | "countdown" | "career_path" | "football_treble" | null;
                                isPublic: boolean;
                                /** Format: date-time */
                                createdAt: string;
                                memberCount: number;
                                participantAvatars: ({
                                    skin?: string;
                                    jersey?: string;
                                    hair?: string;
                                    glasses?: string;
                                    facialHair?: string;
                                    headwear?: string;
                                    earwear?: string;
                                    frame?: string;
                                    shorts?: string;
                                    socks?: string;
                                    boots?: string;
                                    /** @enum {string} */
                                    hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
                                } | null)[];
                                maxMembers: number;
                                host: {
                                    /** Format: uuid */
                                    id: string;
                                    username: string | null;
                                    /** Format: uri */
                                    avatarUrl: string | null;
                                    avatarCustomization: {
                                        skin?: string;
                                        jersey?: string;
                                        hair?: string;
                                        glasses?: string;
                                        facialHair?: string;
                                        headwear?: string;
                                        earwear?: string;
                                        frame?: string;
                                        shorts?: string;
                                        socks?: string;
                                        boots?: string;
                                        /** @enum {string} */
                                        hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
                                    } | null;
                                    flair?: {
                                        frame: {
                                            item: string;
                                            /** @enum {string} */
                                            kind: "store" | "wl" | "season";
                                            stamp: {
                                                ref: string;
                                                /** @enum {string} */
                                                kind: "wl" | "season";
                                                params: {
                                                    [key: string]: string | number;
                                                };
                                            } | null;
                                        } | null;
                                        title: {
                                            id: string;
                                            /** @enum {string} */
                                            seal: "bronze" | "silver" | "gold" | "animated";
                                            params: {
                                                [key: string]: string;
                                            };
                                            validUntil: string | null;
                                        } | null;
                                        pins: {
                                            ref: string;
                                            badge: string;
                                            family: string;
                                            grade: number;
                                            params: {
                                                [key: string]: string;
                                            };
                                        }[];
                                        stadium?: string | null;
                                        ball?: string;
                                    } | null;
                                };
                            }[];
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ranked/profile": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get ranked profile for authenticated user */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Ranked profile */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            rp: number;
                            /** @enum {string} */
                            tier: "Academy" | "Youth Prospect" | "Reserve" | "Bench" | "Rotation" | "Starting11" | "Key Player" | "Captain" | "World-Class" | "Legend" | "GOAT";
                            /** @enum {string} */
                            placementStatus: "unplaced" | "in_progress" | "placed";
                            placementPlayed: number;
                            placementRequired: number;
                            placementWins: number;
                            currentWinStreak: number;
                            /** Format: date-time */
                            lastRankedMatchAt: string | null;
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ranked/leaderboard": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the live or archived ranked leaderboard */
        get: {
            parameters: {
                query?: {
                    scope?: "global" | "country" | "club";
                    country?: string;
                    club?: string;
                    limit?: number;
                    offset?: number | null;
                    season?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Ranked leaderboard */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            entries: {
                                /** Format: uuid */
                                userId: string;
                                username: string;
                                avatarUrl: string | null;
                                avatarCustomization?: unknown;
                                flair?: {
                                    frame: {
                                        item: string;
                                        /** @enum {string} */
                                        kind: "store" | "wl" | "season";
                                        stamp: {
                                            ref: string;
                                            /** @enum {string} */
                                            kind: "wl" | "season";
                                            params: {
                                                [key: string]: string | number;
                                            };
                                        } | null;
                                    } | null;
                                    title: {
                                        id: string;
                                        /** @enum {string} */
                                        seal: "bronze" | "silver" | "gold" | "animated";
                                        params: {
                                            [key: string]: string;
                                        };
                                        validUntil: string | null;
                                    } | null;
                                    pins: {
                                        ref: string;
                                        badge: string;
                                        family: string;
                                        grade: number;
                                        params: {
                                            [key: string]: string;
                                        };
                                    }[];
                                    stadium?: string | null;
                                    ball?: string;
                                } | null;
                                rp: number;
                                /** @enum {string} */
                                tier: "Academy" | "Youth Prospect" | "Reserve" | "Bench" | "Rotation" | "Starting11" | "Key Player" | "Captain" | "World-Class" | "Legend" | "GOAT";
                                country: string | null;
                                rank: number;
                                /** @enum {string} */
                                trend: "up" | "down" | "same";
                                trendValue: number;
                            }[];
                        };
                    };
                };
                /** @description Invalid query parameters */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Query validation failed */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ranked/leaderboard/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get the authenticated user's live or archived rank */
        get: {
            parameters: {
                query?: {
                    scope?: "global" | "country" | "club";
                    country?: string;
                    club?: string;
                    season?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Rank information, or null when unranked */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** Format: uuid */
                            userId: string;
                            username: string;
                            avatarUrl: string | null;
                            avatarCustomization?: unknown;
                            flair?: {
                                frame: {
                                    item: string;
                                    /** @enum {string} */
                                    kind: "store" | "wl" | "season";
                                    stamp: {
                                        ref: string;
                                        /** @enum {string} */
                                        kind: "wl" | "season";
                                        params: {
                                            [key: string]: string | number;
                                        };
                                    } | null;
                                } | null;
                                title: {
                                    id: string;
                                    /** @enum {string} */
                                    seal: "bronze" | "silver" | "gold" | "animated";
                                    params: {
                                        [key: string]: string;
                                    };
                                    validUntil: string | null;
                                } | null;
                                pins: {
                                    ref: string;
                                    badge: string;
                                    family: string;
                                    grade: number;
                                    params: {
                                        [key: string]: string;
                                    };
                                }[];
                                stadium?: string | null;
                                ball?: string;
                            } | null;
                            rp: number;
                            /** @enum {string} */
                            tier: "Academy" | "Youth Prospect" | "Reserve" | "Bench" | "Rotation" | "Starting11" | "Key Player" | "Captain" | "World-Class" | "Legend" | "GOAT";
                            country: string | null;
                            rank: number;
                            /** @enum {string} */
                            trend: "up" | "down" | "same";
                            trendValue: number;
                            total: number;
                            nextTarget: {
                                username: string;
                                rank: number;
                                gap: number;
                            } | null;
                        } | null;
                    };
                };
                /** @description Invalid query parameters */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Query validation failed */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ranked/leaderboard/seasons": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List completed ranked seasons */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Completed seasons and current season number */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            seasons: {
                                /** Format: uuid */
                                id: string;
                                seasonNumber: number;
                                /** Format: date-time */
                                startedAt: string;
                                /** Format: date-time */
                                endedAt: string;
                            }[];
                            currentSeasonNumber: number;
                        };
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/leaderboard/reset": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Reset the global leaderboard (ranks & placement)
         * @description Requires admin role. Archives current standings into the reset archive tables, then sets every real user's RP to 0 (tier 'Academy') and clears placement progress so all users re-do placement.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** @enum {boolean} */
                        confirm: true;
                        notes?: string;
                        seasonNumber?: number;
                    };
                };
            };
            responses: {
                /** @description Leaderboard reset summary */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["LeaderboardResetResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/products": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List active store products */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Active store products */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            items: {
                                /** Format: uuid */
                                id: string;
                                slug: string;
                                /** @enum {string} */
                                type: "coin_pack" | "ticket_pack" | "avatar" | "chance_card" | "cosmetic" | "cosmetic_bundle" | "chest" | "auction_pack" | "helpline" | "helpline_pack";
                                /** @default {} */
                                name: {
                                    [key: string]: string;
                                };
                                /** @default {} */
                                description: {
                                    [key: string]: string;
                                };
                                priceCents: number;
                                currency: string;
                                metadata: {
                                    [key: string]: unknown;
                                } | null;
                            }[];
                        };
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/earn": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Season 3: items earned, not bought (path, your progress, owned share) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Earn-only items (empty while Season 3 items are off) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            items: {
                                slug: string;
                                /** @enum {string} */
                                type: "cosmetic" | "avatar";
                                slot: string;
                                itemId: string;
                                name: {
                                    [key: string]: string;
                                };
                                /** @enum {string|null} */
                                rarity: "starter" | "common" | "rare" | "epic" | "legendary" | "iconic" | null;
                                /** @enum {string} */
                                acquire: "buy" | "earn" | "both";
                                buyVia: string | null;
                                season: number | null;
                                path: {
                                    /** @enum {string} */
                                    source: "badge" | "road" | "season_tier" | "event" | "ranked_wins";
                                    badge?: string;
                                    grade?: number;
                                    target: number | null;
                                    level?: number;
                                    wins?: number;
                                    season?: number;
                                };
                                owned: boolean;
                                progress: {
                                    current: number;
                                    target: number;
                                } | null;
                                ownedShare: {
                                    pct: number;
                                    below: boolean;
                                    owners: number;
                                    members: number;
                                } | null;
                            }[];
                            granted: string[];
                        };
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/checkout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Create Stripe checkout session */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        productSlug: string;
                        quoteHash?: string;
                        /** @enum {string} */
                        tier?: "standard";
                        choice?: string;
                        /** @enum {string} */
                        locale?: "en" | "de" | "el" | "es" | "fr" | "ar" | "id" | "it" | "ka" | "pt" | "ru" | "tr";
                        withdrawalWaiver?: boolean;
                        replaces?: string[];
                    };
                };
            };
            responses: {
                /** @description Checkout URL created (Season 3: with the quote it charges for) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** Format: uri */
                            url: string;
                            quote?: {
                                /** @enum {number} */
                                v: 2;
                                /** @enum {string} */
                                kind: "coin_pack" | "chest" | "season_pass" | "freeze_pack" | "auction_pack";
                                productSlug: string;
                                /** Format: uuid */
                                productId: string;
                                /** @enum {string} */
                                tier: "standard" | "reduced";
                                priceCents: number;
                                currency: string;
                                coins: number;
                                choice: string | null;
                                items: {
                                    slug: string;
                                    /** Format: uuid */
                                    productId: string;
                                    /** @enum {string} */
                                    type: "cosmetic" | "avatar";
                                    quantity: number;
                                    from: string;
                                    value: number;
                                }[];
                                converted: {
                                    slug: string;
                                    /** Format: uuid */
                                    productId: string;
                                    coins: number;
                                }[];
                                totalCoins: number;
                                packs?: string[];
                                kit?: {
                                    claim: string;
                                    club: string | null;
                                    country: string | null;
                                };
                            };
                            quoteHash?: string;
                            sessionId?: string;
                        };
                    };
                };
                /** @description Season 3 product without quoteHash, or without a valid pick (choice) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Guests cannot buy (CAPABILITY_REQUIRED); the cash switch is off (feature_disabled) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Product not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description The quote changed (price_changed, details.quote), the item is unavailable, or a once-only bundle was already bought (already_claimed) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Stripe checkout creation failed */
                502: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/real-money/offers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Season 3 coin packs and bundles in the request country's price tier, with what each gives this account now */
        get: {
            parameters: {
                query?: {
                    tier?: "standard";
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Offers with their quotes */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            tier: "standard" | "reduced";
                            offers: {
                                slug: string;
                                quote: {
                                    /** @enum {number} */
                                    v: 2;
                                    /** @enum {string} */
                                    kind: "coin_pack" | "chest" | "season_pass" | "freeze_pack" | "auction_pack";
                                    productSlug: string;
                                    /** Format: uuid */
                                    productId: string;
                                    /** @enum {string} */
                                    tier: "standard" | "reduced";
                                    priceCents: number;
                                    currency: string;
                                    coins: number;
                                    choice: string | null;
                                    items: {
                                        slug: string;
                                        /** Format: uuid */
                                        productId: string;
                                        /** @enum {string} */
                                        type: "cosmetic" | "avatar";
                                        quantity: number;
                                        from: string;
                                        value: number;
                                    }[];
                                    converted: {
                                        slug: string;
                                        /** Format: uuid */
                                        productId: string;
                                        coins: number;
                                    }[];
                                    totalCoins: number;
                                    packs?: string[];
                                    kit?: {
                                        claim: string;
                                        club: string | null;
                                        country: string | null;
                                    };
                                };
                                quoteHash: string;
                                standardPriceCents: number;
                                storeValue: number | null;
                                storeValueCents: number | null;
                                /** @enum {string|null} */
                                limit: "account" | "season" | "club" | null;
                                claimed: boolean;
                                claimRefunded: boolean;
                                choices: {
                                    slug: string;
                                    quote: {
                                        /** @enum {number} */
                                        v: 2;
                                        /** @enum {string} */
                                        kind: "coin_pack" | "chest" | "season_pass" | "freeze_pack" | "auction_pack";
                                        productSlug: string;
                                        /** Format: uuid */
                                        productId: string;
                                        /** @enum {string} */
                                        tier: "standard" | "reduced";
                                        priceCents: number;
                                        currency: string;
                                        coins: number;
                                        choice: string | null;
                                        items: {
                                            slug: string;
                                            /** Format: uuid */
                                            productId: string;
                                            /** @enum {string} */
                                            type: "cosmetic" | "avatar";
                                            quantity: number;
                                            from: string;
                                            value: number;
                                        }[];
                                        converted: {
                                            slug: string;
                                            /** Format: uuid */
                                            productId: string;
                                            coins: number;
                                        }[];
                                        totalCoins: number;
                                        packs?: string[];
                                        kit?: {
                                            claim: string;
                                            club: string | null;
                                            country: string | null;
                                        };
                                    };
                                    quoteHash: string;
                                }[] | null;
                                contents: {
                                    slug: string;
                                    /** @enum {string} */
                                    line: "fixed" | "option";
                                    type: string;
                                    name: {
                                        [key: string]: string;
                                    };
                                    game: string | null;
                                    slot: string | null;
                                    itemId: string | null;
                                    rarity: string | null;
                                }[] | null;
                                launch?: {
                                    /** Format: date-time */
                                    until: string;
                                    thenPriceCents: number;
                                };
                                fanKit?: {
                                    /** @enum {string} */
                                    kind: "full" | "club" | "nation" | "classics";
                                    club: string | null;
                                    country: string | null;
                                    slots: {
                                        key: string;
                                        /** @enum {string} */
                                        kind: "club" | "nation" | "classic";
                                        code: string | null;
                                        options: {
                                            /** @enum {string} */
                                            era: "current" | "alt" | "retro";
                                            slug: string;
                                            owned: boolean;
                                        }[];
                                    }[];
                                };
                            }[];
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description The cash switch is off (feature_disabled) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Season 3 items are off */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/real-money/star-packs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The Star Packs on sale in the request country's price tier, with this buyer's quote for each */
        get: {
            parameters: {
                query?: {
                    tier?: "standard";
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Star Packs with their quotes (none while they are off sale) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            tier: "standard" | "reduced";
                            club: string | null;
                            country: string | null;
                            offers: {
                                slug: string;
                                priceCents: number;
                                quoteHash: string;
                                standardPriceCents: number;
                                coinPrice: number | null;
                                claimed: boolean;
                                claimRefunded: boolean;
                            }[];
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description The cash switch is off (feature_disabled) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Season 3 items are off */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/real-money/purchases/{sessionId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The caller's Season 3 purchase by its Checkout session id */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    sessionId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Purchase status, its quote and (once paid) what was granted */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            status: "pending" | "completed" | "failed" | "refunded";
                            productSlug: string;
                            /** @enum {string} */
                            productType: "coin_pack" | "ticket_pack" | "avatar" | "chance_card" | "cosmetic" | "cosmetic_bundle" | "chest" | "auction_pack" | "helpline" | "helpline_pack";
                            quote: {
                                /** @enum {number} */
                                v: 2;
                                /** @enum {string} */
                                kind: "coin_pack" | "chest" | "season_pass" | "freeze_pack" | "auction_pack";
                                productSlug: string;
                                /** Format: uuid */
                                productId: string;
                                /** @enum {string} */
                                tier: "standard" | "reduced";
                                priceCents: number;
                                currency: string;
                                coins: number;
                                choice: string | null;
                                items: {
                                    slug: string;
                                    /** Format: uuid */
                                    productId: string;
                                    /** @enum {string} */
                                    type: "cosmetic" | "avatar";
                                    quantity: number;
                                    from: string;
                                    value: number;
                                }[];
                                converted: {
                                    slug: string;
                                    /** Format: uuid */
                                    productId: string;
                                    coins: number;
                                }[];
                                totalCoins: number;
                                packs?: string[];
                                kit?: {
                                    claim: string;
                                    club: string | null;
                                    country: string | null;
                                };
                            };
                            result: {
                                freezes?: number;
                                nothingLeft?: boolean;
                                coins: number;
                                items: {
                                    slug: string;
                                    /** Format: uuid */
                                    productId: string;
                                    /** @enum {string} */
                                    type: "cosmetic" | "avatar";
                                    quantity: number;
                                }[];
                                converted: {
                                    slug: string;
                                    /** Format: uuid */
                                    productId: string;
                                    coins: number;
                                    late: boolean;
                                }[];
                                totalCoins: number;
                                /** Format: uuid */
                                duplicateOf?: string;
                                skipped?: string[];
                                packs?: string[];
                                /** Format: uuid */
                                redundantOf?: string;
                            } | null;
                            reversalOpen?: boolean;
                            voided: {
                                /** @enum {string} */
                                reason: "tier_mismatch" | "quote_mismatch" | "claim_taken" | "authorization_lost";
                                cardCountry: string | null;
                            } | null;
                            wallet: {
                                coins: number;
                                coinDebt?: number;
                                /** @description Deprecated: always 5. Kept only for clients cached before tickets were removed. */
                                tickets: number;
                                /** @description Deprecated: never buyable. Kept only for clients cached before tickets were removed. */
                                ticketPurchaseCooldown: {
                                    canBuy: boolean;
                                    /** Format: date-time */
                                    nextAvailableAt: string | null;
                                    remainingSeconds: number;
                                    ticketsRemainingInWindow: number;
                                };
                                /**
                                 * @description Deprecated: always false. Tells clients cached before tickets were removed to hide every ticket surface.
                                 * @enum {boolean}
                                 */
                                ticketsEnabled: false;
                            };
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description No such purchase for this account */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/purchase-coins": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Purchase non-coin-pack products with coin balance
         * @description Game items (cosmetic, cosmetic_bundle) require requestId: a retry with the same id returns the first receipt (replayed: true) and never charges twice. The Season Pass requires the quoted maxPrice and is limited to one claim per season. Legacy types ignore requestId.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        productSlug: string;
                        /** Format: uuid */
                        requestId?: string;
                        maxPrice?: number;
                    };
                };
            };
            responses: {
                /** @description Product purchased with coins */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            wallet: {
                                coins: number;
                                coinDebt?: number;
                                /** @description Deprecated: always 5. Kept only for clients cached before tickets were removed. */
                                tickets: number;
                                /** @description Deprecated: never buyable. Kept only for clients cached before tickets were removed. */
                                ticketPurchaseCooldown: {
                                    canBuy: boolean;
                                    /** Format: date-time */
                                    nextAvailableAt: string | null;
                                    remainingSeconds: number;
                                    ticketsRemainingInWindow: number;
                                };
                                /**
                                 * @description Deprecated: always false. Tells clients cached before tickets were removed to hide every ticket surface.
                                 * @enum {boolean}
                                 */
                                ticketsEnabled: false;
                            };
                            receipt?: {
                                /** Format: uuid */
                                purchaseId: string;
                                /** Format: uuid */
                                requestId: string;
                                productSlug: string;
                                /** @enum {string} */
                                productType: "coin_pack" | "ticket_pack" | "avatar" | "chance_card" | "cosmetic" | "cosmetic_bundle" | "chest" | "auction_pack" | "helpline" | "helpline_pack";
                                coinsSpent: number;
                                granted: {
                                    [key: string]: number;
                                };
                                replayed: boolean;
                            };
                        };
                    };
                };
                /** @description Insufficient coins or invalid product type */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Product not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Game items: already_owned, item_unavailable, price_changed (above maxPrice), request_id_reused. Season 3 avatar parts and Season Pass: already_owned, price_changed (above maxPrice). Season Pass: already_claimed */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/crates": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Season 3 crates: what each can give and its tier odds, for this member
         * @description Items are listed common to epic; the legendary tier is never named (special: its chance and count only). Where crates are refused (account or trusted request country blocked, or neither known) blocked is true and crates is empty.
         */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Crates for this member */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            blocked: boolean;
                            crates: {
                                id: string;
                                version: number;
                                name: {
                                    [key: string]: string;
                                };
                                price: number;
                                odds: {
                                    common: number;
                                    rare: number;
                                    epic: number;
                                    legendary: number;
                                };
                                duplicateCoins: number;
                                available: boolean;
                                duplicateChance: number;
                                items: {
                                    key: string;
                                    /** @enum {string} */
                                    kind: "item";
                                    /** @enum {string} */
                                    slot: "frame" | "jersey" | "kit" | "ball" | "celebration" | "card_animation" | "tifo" | "stadium";
                                    part: string;
                                    itemId: string;
                                    name: {
                                        [key: string]: string;
                                    };
                                    /** @enum {string} */
                                    rarity: "common" | "rare" | "epic" | "legendary";
                                    /** @enum {boolean} */
                                    earnedOnly: false;
                                    /** @enum {string} */
                                    acquire: "buy";
                                    owned: boolean;
                                    chance: number;
                                }[];
                                special: {
                                    chance: number;
                                    count: number;
                                } | null;
                            }[];
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Crates are off: flag or runtime switch (feature_disabled) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/crates/history": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The member's own crate opens, newest first
         * @description Readable while the runtime switch is off or the country is refused.
         */
        get: {
            parameters: {
                query?: {
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Receipts (prize as it was when opened) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            opens: {
                                /** Format: uuid */
                                requestId: string;
                                crateId: string;
                                version: number;
                                prize: {
                                    key: string;
                                    /** @enum {string} */
                                    kind: "item";
                                    /** @enum {string} */
                                    slot: "frame" | "jersey" | "kit" | "ball" | "celebration" | "card_animation" | "tifo" | "stadium";
                                    part: string;
                                    itemId: string;
                                    name: {
                                        [key: string]: string;
                                    };
                                    /** @enum {string} */
                                    rarity: "common" | "rare" | "epic" | "legendary";
                                    /** @enum {boolean} */
                                    earnedOnly: false;
                                    /** @enum {string} */
                                    acquire: "buy";
                                    owned: boolean;
                                    chance: number;
                                };
                                duplicate: boolean;
                                coinsSpent: number;
                                coinsBack: number;
                                coinsToDebt: number;
                                /** Format: date-time */
                                openedAt: string;
                            }[];
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Crates are off (feature_disabled) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid limit (1-50) */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/crates/pending": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The member's confirmed crate opens that have not settled
         * @description For recovery after a lost reply. Readable while the runtime switch is off or the country is refused; an open of a pending intent is then refused (and the refusal stored), never charged.
         */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Pending intents, oldest first */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            pending: {
                                /** Format: uuid */
                                requestId: string;
                                crateId: string;
                                version: number;
                                /** Format: date-time */
                                createdAt: string;
                            }[];
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Crates are off (feature_disabled) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/crates/{crateId}/intent": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Start a crate open: the requestId to open it with
         * @description Returns the member's pending intent for this crate, or makes one (at most one pending per member and crate, served under the member's wallet lock, so every tab and device gets the same requestId). Same checks as an open except funds; no coins move. Once an open settles it (opened or refused), the next call makes a new one.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    crateId: string;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        version: number;
                    };
                };
            };
            responses: {
                /** @description The pending intent */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** Format: uuid */
                            requestId: string;
                            crateId: string;
                            version: number;
                            created: boolean;
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Guests cannot buy (CAPABILITY_REQUIRED); refused in this country (item_unavailable, details.reason country_blocked | country_unknown) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Crates are off (feature_disabled), or no such crate */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Stale version (price_changed, details.version), crate unavailable (item_unavailable) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/crates/{crateId}/open": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Open a crate for an intent (server-side draw, one charge per requestId)
         * @description requestId must come from POST /intent for this crate. Each intent settles once, under the wallet lock: a retry returns the first receipt (replayed: true), even after the crate changed or was switched off, or the same refusal again (details.intent = 'refused'; that requestId is spent, get a new intent). The intent's version is the one opened. replayOnly: never runs a pending intent (409, details.reason intent_pending). An intent for a crate that no longer exists is refused (item_unavailable) on any call. coinsBack is what reached the wallet; coinsToDebt what repaid coin debt.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    crateId: string;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        requestId: string;
                        version: number;
                        replayOnly?: boolean;
                    };
                };
            };
            responses: {
                /** @description The receipt and the wallet after it */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            wallet: {
                                coins: number;
                                coinDebt?: number;
                                /** @description Deprecated: always 5. Kept only for clients cached before tickets were removed. */
                                tickets: number;
                                /** @description Deprecated: never buyable. Kept only for clients cached before tickets were removed. */
                                ticketPurchaseCooldown: {
                                    canBuy: boolean;
                                    /** Format: date-time */
                                    nextAvailableAt: string | null;
                                    remainingSeconds: number;
                                    ticketsRemainingInWindow: number;
                                };
                                /**
                                 * @description Deprecated: always false. Tells clients cached before tickets were removed to hide every ticket surface.
                                 * @enum {boolean}
                                 */
                                ticketsEnabled: false;
                            };
                            receipt: {
                                /** Format: uuid */
                                requestId: string;
                                crateId: string;
                                version: number;
                                prize: {
                                    key: string;
                                    /** @enum {string} */
                                    kind: "item";
                                    /** @enum {string} */
                                    slot: "frame" | "jersey" | "kit" | "ball" | "celebration" | "card_animation" | "tifo" | "stadium";
                                    part: string;
                                    itemId: string;
                                    name: {
                                        [key: string]: string;
                                    };
                                    /** @enum {string} */
                                    rarity: "common" | "rare" | "epic" | "legendary";
                                    /** @enum {boolean} */
                                    earnedOnly: false;
                                    /** @enum {string} */
                                    acquire: "buy";
                                    owned: boolean;
                                    chance: number;
                                };
                                duplicate: boolean;
                                coinsSpent: number;
                                coinsBack: number;
                                coinsToDebt: number;
                                replayed: boolean;
                            };
                        };
                    };
                };
                /** @description Not enough coins (not_enough_coins) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Guests cannot buy (CAPABILITY_REQUIRED); refused in this country (item_unavailable, details.reason country_blocked | country_unknown) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Crates are off (feature_disabled), or no such crate */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Unknown requestId (CONFLICT, details.reason intent_required), pending with replayOnly (CONFLICT, details.reason intent_pending), stale version (price_changed, details.version), crate unavailable (item_unavailable), or requestId used for another crate (request_id_reused) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/wallet": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get authenticated wallet balances */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Wallet balances */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            coins: number;
                            coinDebt?: number;
                            /** @description Deprecated: always 5. Kept only for clients cached before tickets were removed. */
                            tickets: number;
                            /** @description Deprecated: never buyable. Kept only for clients cached before tickets were removed. */
                            ticketPurchaseCooldown: {
                                canBuy: boolean;
                                /** Format: date-time */
                                nextAvailableAt: string | null;
                                remainingSeconds: number;
                                ticketsRemainingInWindow: number;
                            };
                            /**
                             * @description Deprecated: always false. Tells clients cached before tickets were removed to hide every ticket surface.
                             * @enum {boolean}
                             */
                            ticketsEnabled: false;
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/inventory": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get authenticated user inventory */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description User inventory */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            items: {
                                /** Format: uuid */
                                inventoryId: string;
                                /** Format: uuid */
                                productId: string;
                                slug: string;
                                /** @enum {string} */
                                type: "coin_pack" | "ticket_pack" | "avatar" | "chance_card" | "cosmetic" | "cosmetic_bundle" | "chest" | "auction_pack" | "helpline" | "helpline_pack";
                                /** @default {} */
                                name: {
                                    [key: string]: string;
                                };
                                /** @default {} */
                                description: {
                                    [key: string]: string;
                                };
                                metadata: {
                                    [key: string]: unknown;
                                } | null;
                                quantity: number;
                                /** Format: date-time */
                                acquiredAt: string;
                            }[];
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/dev/grant-self": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Development-only self wallet grant
         * @description Local development helper for quickly granting coins to the authenticated user.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        coinsDelta: number;
                        /**
                         * @description Deprecated: tickets were removed. Only 0 is accepted.
                         * @enum {number}
                         */
                        ticketsDelta?: 0;
                    };
                };
            };
            responses: {
                /** @description Updated wallet after grant */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            wallet: {
                                coins: number;
                                coinDebt?: number;
                                /** @description Deprecated: always 5. Kept only for clients cached before tickets were removed. */
                                tickets: number;
                                /** @description Deprecated: never buyable. Kept only for clients cached before tickets were removed. */
                                ticketPurchaseCooldown: {
                                    canBuy: boolean;
                                    /** Format: date-time */
                                    nextAvailableAt: string | null;
                                    remainingSeconds: number;
                                    ticketsRemainingInWindow: number;
                                };
                                /**
                                 * @description Deprecated: always false. Tells clients cached before tickets were removed to hide every ticket surface.
                                 * @enum {boolean}
                                 */
                                ticketsEnabled: false;
                            };
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not available outside local environment */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/admin/adjustments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Apply manual admin adjustment
         * @description Requires admin role
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        userId: string;
                        coinsDelta?: number;
                        /**
                         * @description Deprecated: tickets were removed. Only 0 is accepted.
                         * @enum {number}
                         */
                        ticketsDelta?: 0;
                        inventoryGrants?: {
                            productSlug: string;
                            /** @default 1 */
                            quantity?: number;
                        }[];
                        reason: string;
                        idempotencyKey?: string;
                        /** @default false */
                        notify?: boolean;
                    };
                };
            };
            responses: {
                /** @description Adjustment result */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            applied: boolean;
                            wallet: {
                                coins: number;
                                coinDebt?: number;
                                /** @description Deprecated: always 5. Kept only for clients cached before tickets were removed. */
                                tickets: number;
                                /** @description Deprecated: never buyable. Kept only for clients cached before tickets were removed. */
                                ticketPurchaseCooldown: {
                                    canBuy: boolean;
                                    /** Format: date-time */
                                    nextAvailableAt: string | null;
                                    remainingSeconds: number;
                                    ticketsRemainingInWindow: number;
                                };
                                /**
                                 * @description Deprecated: always false. Tells clients cached before tickets were removed to hide every ticket surface.
                                 * @enum {boolean}
                                 */
                                ticketsEnabled: false;
                            };
                            inventoryApplied: {
                                productSlug: string;
                                /** @default 1 */
                                quantity: number;
                            }[];
                        };
                    };
                };
                /** @description Invalid adjustment request */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/store/admin/transactions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List store transaction logs
         * @description Requires admin role
         */
        get: {
            parameters: {
                query?: {
                    userId?: string;
                    purchaseId?: string;
                    eventType?: "checkout_session_created" | "checkout_session_failed" | "webhook_received" | "webhook_signature_invalid" | "fulfillment_succeeded" | "fulfillment_failed" | "manual_adjustment_succeeded" | "manual_adjustment_failed" | "objective_reward_succeeded" | "admin_progression_adjustment" | "leaderboard_reset" | "admin_ticket_window_reset" | "admin_account_ban" | "admin_account_unban" | "free_kicks_stake" | "free_kicks_payout" | "road_to_goal_stake" | "road_to_goal_payout" | "guess_the_goal_reward" | "trivia_mines_stake" | "trivia_mines_payout" | "trivia_mines_refund" | "squad_spin_stake" | "squad_spin_payout" | "squad_spin_refund" | "wl_reward" | "refund_clawback";
                    outcome?: "success" | "failure";
                    from?: string;
                    to?: string;
                    page?: number;
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Paginated store transaction logs */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            items: {
                                /** Format: uuid */
                                id: string;
                                /** @enum {string} */
                                eventType: "checkout_session_created" | "checkout_session_failed" | "webhook_received" | "webhook_signature_invalid" | "fulfillment_succeeded" | "fulfillment_failed" | "manual_adjustment_succeeded" | "manual_adjustment_failed" | "objective_reward_succeeded" | "admin_progression_adjustment" | "leaderboard_reset" | "admin_ticket_window_reset" | "admin_account_ban" | "admin_account_unban" | "free_kicks_stake" | "free_kicks_payout" | "road_to_goal_stake" | "road_to_goal_payout" | "guess_the_goal_reward" | "trivia_mines_stake" | "trivia_mines_payout" | "trivia_mines_refund" | "squad_spin_stake" | "squad_spin_payout" | "squad_spin_refund" | "wl_reward" | "refund_clawback";
                                /** @enum {string} */
                                outcome: "success" | "failure";
                                /** Format: uuid */
                                purchaseId: string | null;
                                /** Format: uuid */
                                userId: string | null;
                                /** Format: uuid */
                                actorUserId: string | null;
                                /** Format: uuid */
                                productId: string | null;
                                stripeCheckoutId: string | null;
                                stripePaymentIntent: string | null;
                                coinsDelta: number;
                                coinsDeltaMinor: number;
                                coinsDeltaExact: number;
                                ticketsDelta: number;
                                inventoryDelta: {
                                    [key: string]: unknown;
                                } | null;
                                reason: string | null;
                                errorCode: string | null;
                                errorMessage: string | null;
                                requestId: string | null;
                                metadata: {
                                    [key: string]: unknown;
                                } | null;
                                idempotencyKey: string | null;
                                /** Format: date-time */
                                createdAt: string;
                            }[];
                            page: number;
                            limit: number;
                            total: number;
                            totalPages: number;
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/rank/users/{id}/games": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * A player's standing in every ranked game of a season (the open one by default), when their Stats visibility lets the caller see it
         * @description Open season: every game whose ranked queue is open now, played or not. A finished season (`season`): the games played in it. Empty `games` while no season is open or no game is switched on.
         */
        get: {
            parameters: {
                query?: {
                    season?: number;
                };
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Standings (visible: false = hidden by the owner, or the player is banned) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /**
                             * Format: uuid
                             * @description The caller this answer was decided for
                             */
                            viewerId: string;
                            /** @enum {string} */
                            visibility: "everyone" | "friends" | "only_me";
                            visible: boolean;
                            season: number | null;
                            games: {
                                game: string;
                                season: number;
                                placed: boolean;
                                placement: {
                                    played: number;
                                    needed: number;
                                };
                                rp?: number;
                                tier?: string;
                                peakRp?: number;
                                rank?: number | null;
                                total?: number | null;
                                games: number;
                                wins: number;
                                draws: number;
                                losses: number;
                                bands: {
                                    tier: string;
                                    minRp: number;
                                }[];
                            }[];
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Season 3 profile switched off (feature_disabled) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description No such visible player */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a uuid, or a bad season number */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/season-road/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The caller's Season Road: Season XP, level, every level's rewards with their state and how to equip them */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Season Road ({ enabled: false } while switched off) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {boolean} */
                            enabled: false;
                        } | {
                            /** @enum {boolean} */
                            enabled: true;
                            seasonId: number | null;
                            roadSeason: number | null;
                            xp: number;
                            level: number;
                            maxLevel: number;
                            levelXp: number;
                            nextLevelXp: number | null;
                            complete: boolean;
                            passOwned: boolean;
                            coinPass?: {
                                slug: string;
                                price: number;
                            };
                            levels: {
                                level: number;
                                xp: number;
                                rewards: {
                                    key: string;
                                    /** @enum {string} */
                                    kind: "skin" | "title" | "badge" | "coins";
                                    /** @enum {string} */
                                    state: "locked" | "earned" | "pass";
                                    owed: boolean;
                                    slug?: string;
                                    /** @enum {string} */
                                    game?: "zone_match" | "profile";
                                    /** @enum {string} */
                                    slot?: "ball" | "tifo" | "celebration" | "card_animation" | "frame" | "stadium";
                                    itemId?: string;
                                    titleId?: string;
                                    grade?: number;
                                    coins?: number;
                                    ref?: string | null;
                                    equip?: {
                                        /** @enum {string} */
                                        method: "PUT";
                                        /** @enum {string} */
                                        path: "/api/v1/zone-match/loadout" | "/api/v1/profile-items/loadout" | "/api/v1/profile-items/card-animations";
                                        body: {
                                            [key: string]: unknown;
                                        };
                                    } | null;
                                }[];
                            }[];
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Guests have no Season Road */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/unlocks/pending-count": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** How many unseen unlocks wait for the caller (capped at 20) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Count ({ enabled: false, count: 0 } while switched off) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            enabled: boolean;
                            count: number;
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Guests have no unlocks */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/unlocks/claim": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Claims up to `limit` (default 5) unseen unlocks for this device, oldest first; a claim older than 2 minutes may be taken again */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        limit?: number;
                    };
                };
            };
            responses: {
                /** @description The claimed unlocks with this claim's token and expiry ({ enabled: false, events: [] } while switched off) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            enabled: boolean;
                            /** Format: uuid */
                            claimToken: string | null;
                            expiresAt: string | null;
                            expiresInMs: number;
                            events: {
                                /** Format: uuid */
                                id: string;
                                /** @enum {string} */
                                kind: "item" | "badge" | "title";
                                ref: string;
                                createdAt: string;
                                display: {
                                    slug?: string;
                                    slot?: string;
                                    itemId?: string;
                                    rarity?: string | null;
                                    name?: {
                                        [key: string]: string;
                                    };
                                    source?: string | null;
                                    badge?: string;
                                    grade?: number;
                                    scope?: string;
                                    titleId?: string;
                                    titleRef?: string;
                                };
                                entry: {
                                    key: string;
                                    /** @enum {string} */
                                    kind: "item" | "title" | "badge";
                                    /** @enum {string} */
                                    slot: "frame" | "jersey" | "kit" | "ball" | "celebration" | "card_animation" | "tifo" | "stadium" | "title" | "badge" | "style";
                                    owned: boolean;
                                    part?: string;
                                    itemId?: string;
                                    name?: {
                                        [key: string]: string;
                                    };
                                    /** @enum {string|null} */
                                    rarity: "starter" | "common" | "rare" | "epic" | "legendary" | "iconic" | null;
                                    earnedOnly: boolean;
                                    /** @enum {string} */
                                    acquire?: "buy" | "earn" | "both";
                                    path?: {
                                        /** @enum {string} */
                                        source: "badge" | "road" | "season_tier" | "event" | "ranked_wins";
                                        badge?: string;
                                        wins?: number;
                                        grade?: number;
                                        target: number | null;
                                        level?: number;
                                        season?: number;
                                        tier?: string;
                                        event?: string;
                                        place?: number;
                                    } | null;
                                    title?: {
                                        id: string;
                                        /** @enum {string} */
                                        seal: "bronze" | "silver" | "gold" | "animated";
                                        params: {
                                            [key: string]: string;
                                        };
                                    };
                                    badge?: {
                                        ref: string;
                                        badge: string;
                                        family: string;
                                        grade: number;
                                        params: {
                                            [key: string]: string;
                                        };
                                    };
                                };
                            }[];
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Guests have no unlocks */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid body */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/unlocks/seen": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Marks the caller's unlocks seen that this claim token still holds while its 2-minute lease runs (other members' ids, rows another device has claimed since and expired leases change nothing) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        ids: string[];
                        /** Format: uuid */
                        claimToken: string;
                    };
                };
            };
            responses: {
                /** @description How many were marked now */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            enabled: boolean;
                            seen: number;
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Guests have no unlocks */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid body */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/play/favourites": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The caller's pinned Play page games, in order (updatedAt null until a list was first saved) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description The list */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            games: string[];
                            updatedAt: string | null;
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Guests keep favourites in their browser */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Switched off (feature_disabled) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description X-Expected-User names another account (account_mismatch) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        /** Replaces the caller's pinned games (at most 30, each once, known Play page games only) */
        put: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        games: string[];
                        onlyIfNew?: boolean;
                    };
                };
            };
            responses: {
                /** @description The saved list */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            games: string[];
                            updatedAt: string | null;
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Guests keep favourites in their browser */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Switched off (feature_disabled) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description onlyIfNew and the account already saved a list (CONFLICT), or account_mismatch */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid body: too many, a duplicate or an unknown game */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/play/done-today": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The daily run games (Minuto, Pistas, Draft…) the caller finished on today's Buenos Aires day; classic Daily Challenges are not included */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Today and the finished games */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            day: string;
                            games: string[];
                            ownDay?: {
                                game: string;
                                day: string;
                            }[];
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Guests keep favourites in their browser */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Switched off (feature_disabled) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description X-Expected-User names another account (account_mismatch) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/play/history/{game}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The caller's record in one game by its Play card slug: solo runs, online (queue) and friend matches, the latest plays */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    game: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description The record (null per mode never played) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            game: string;
                            supports: ("solo" | "online" | "friends")[];
                            modes: ("solo" | "online" | "friends")[];
                            stat: {
                                key: string;
                                /** @enum {string} */
                                better: "high" | "low";
                            } | null;
                            solo: {
                                plays: number;
                                average: number | null;
                                best: number | null;
                                max: number | null;
                                successes: number | null;
                                bestStat: number | null;
                                last: (number | null)[];
                                trend: number | null;
                                recent: {
                                    at: string;
                                    day: string | null;
                                    value: number | null;
                                    max: number | null;
                                    stat: number | null;
                                    success: boolean | null;
                                }[];
                            } | null;
                            online: {
                                plays: number;
                                wins: number;
                                draws: number;
                                losses: number;
                                winRate: number | null;
                                currentStreak: number;
                                bestStreak: number;
                                last: ("W" | "D" | "L" | null)[];
                                recent: {
                                    id: string;
                                    at: string;
                                    /** @enum {string|null} */
                                    outcome: "win" | "loss" | "draw" | null;
                                    walkedOut: boolean;
                                    place: number | null;
                                    seats: number;
                                    points: number | null;
                                    opponents: {
                                        id: string | null;
                                        name: string | null;
                                        deleted: boolean;
                                        avatarUrl: string | null;
                                        avatarCustomization?: unknown;
                                        points: number | null;
                                        place: number | null;
                                    }[];
                                }[];
                            } | null;
                            friends: {
                                plays: number;
                                wins: number;
                                draws: number;
                                losses: number;
                                winRate: number | null;
                                currentStreak: number;
                                bestStreak: number;
                                last: ("W" | "D" | "L" | null)[];
                                recent: {
                                    id: string;
                                    at: string;
                                    /** @enum {string|null} */
                                    outcome: "win" | "loss" | "draw" | null;
                                    walkedOut: boolean;
                                    place: number | null;
                                    seats: number;
                                    points: number | null;
                                    opponents: {
                                        id: string | null;
                                        name: string | null;
                                        deleted: boolean;
                                        avatarUrl: string | null;
                                        avatarCustomization?: unknown;
                                        points: number | null;
                                        place: number | null;
                                    }[];
                                }[];
                                rival: {
                                    player: {
                                        id: string | null;
                                        name: string | null;
                                        deleted: boolean;
                                        avatarUrl: string | null;
                                        avatarCustomization?: unknown;
                                        points: number | null;
                                        place: number | null;
                                    };
                                    wins: number;
                                    draws: number;
                                    losses: number;
                                } | null;
                            } | null;
                            capped: ("solo" | "online" | "friends")[];
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Guests keep favourites in their browser */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Switched off (feature_disabled), or a game with no record (NOT_FOUND) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description X-Expected-User names another account (account_mismatch) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description A malformed game slug */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/zone-match/locker": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The caller's Quiz Match cosmetics: owned, defaults and equipped */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Locker */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            enabled: boolean;
                            owned: {
                                celebration: string[];
                                ball: string[];
                                tifo: string[];
                            };
                            defaults: {
                                celebration: string;
                                ball: string;
                                tifo: string;
                            };
                            equipped: {
                                celebration: string;
                                ball: string;
                                tifo: string;
                            };
                        };
                    };
                };
                /** @description Not signed in (guests too: they carry no member token) */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a member account (CAPABILITY_REQUIRED) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/zone-match/loadout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Equip Quiz Match cosmetics (only the given slots; null = the free default) */
        put: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        celebration?: string | null;
                        ball?: string | null;
                        tifo?: string | null;
                    };
                };
            };
            responses: {
                /** @description Locker after the change */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            enabled: boolean;
                            owned: {
                                celebration: string[];
                                ball: string[];
                                tifo: string[];
                            };
                            defaults: {
                                celebration: string;
                                ball: string;
                                tifo: string;
                            };
                            equipped: {
                                celebration: string;
                                ball: string;
                                tifo: string;
                            };
                        };
                    };
                };
                /** @description Item not owned (not_owned) or invalid body */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not signed in (guests too: they carry no member token) */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a member account (CAPABILITY_REQUIRED) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/zone-match/quote/{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** What a Quiz Match item costs this account now (bundles: 25 % off the items not owned yet) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    slug: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Quote */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            slug: string;
                            /** @enum {string} */
                            type: "coin_pack" | "ticket_pack" | "avatar" | "chance_card" | "cosmetic" | "cosmetic_bundle" | "chest" | "auction_pack" | "helpline" | "helpline_pack";
                            listPrice: number;
                            price: number;
                            worth: number;
                            owned: boolean;
                            grants: {
                                slug: string;
                                quantity: number;
                            }[];
                        };
                    };
                };
                /** @description Not signed in (guests too: they carry no member token) */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a member account (CAPABILITY_REQUIRED) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a game item on sale, or items switched off */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description A bundle item is off sale (item_unavailable) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/moments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The caller's celebrations for the moments of the ranked games: owned and equipped, per moment */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Every moment */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            moments: {
                                /** @enum {string} */
                                moment: "kickoffSave" | "kickoffWon" | "auctionWon" | "auctionGoal" | "auctionTitle" | "gridSquare" | "gridMiss" | "gridWon";
                                owned: string[];
                                pick: string | null;
                            }[];
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a member account (CAPABILITY_REQUIRED) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        /** Equip a celebration for one moment (null: everything owned for it takes turns) */
        put: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** @enum {string} */
                        moment: "kickoffSave" | "kickoffWon" | "auctionWon" | "auctionGoal" | "auctionTitle" | "gridSquare" | "gridMiss" | "gridWon";
                        pick: string | null;
                    };
                };
            };
            responses: {
                /** @description Every moment after the change */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            moments: {
                                /** @enum {string} */
                                moment: "kickoffSave" | "kickoffWon" | "auctionWon" | "auctionGoal" | "auctionTitle" | "gridSquare" | "gridMiss" | "gridWon";
                                owned: string[];
                                pick: string | null;
                            }[];
                        };
                    };
                };
                /** @description Not owned (not_owned) or invalid body */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a member account (CAPABILITY_REQUIRED) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/profile-items/card-animations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The caller's card animations: owned, picked, and the Animate-my-card switch */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Card animations */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            enabled: boolean;
                            owned: string[];
                            default: string;
                            equipped: string;
                            on: boolean;
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a member account (CAPABILITY_REQUIRED) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        /** Pick a card animation (null = the free default) and/or switch it on or off */
        put: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        animation?: string | null;
                        on?: boolean;
                    };
                };
            };
            responses: {
                /** @description Card animations after the change */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            enabled: boolean;
                            owned: string[];
                            default: string;
                            equipped: string;
                            on: boolean;
                        };
                    };
                };
                /** @description Animation not owned (not_owned) or invalid body */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a member account (CAPABILITY_REQUIRED) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/profile-items/quote/{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** What a profile item costs this account now (bundles: 25 % off the items not owned yet) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    slug: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Quote */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            slug: string;
                            /** @enum {string} */
                            type: "coin_pack" | "ticket_pack" | "avatar" | "chance_card" | "cosmetic" | "cosmetic_bundle" | "chest" | "auction_pack" | "helpline" | "helpline_pack";
                            listPrice: number;
                            price: number;
                            worth: number;
                            owned: boolean;
                            grants: {
                                slug: string;
                                quantity: number;
                            }[];
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a member account (CAPABILITY_REQUIRED) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a game item on sale, or items switched off */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description A bundle item is off sale (item_unavailable) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/{userId}/collection": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** A player's Collection (the catalogue with what they own marked), when their visibility lets the caller see it */
        get: {
            parameters: {
                query?: {
                    slot?: "frame" | "jersey" | "kit" | "ball" | "celebration" | "card_animation" | "tifo" | "stadium" | "title" | "badge" | "style";
                    filter?: "all" | "rare" | "earned";
                    scope?: "all" | "owned";
                    offset?: number | null;
                    limit?: number | null;
                };
                header?: never;
                path: {
                    userId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Collection (visible: false = hidden by the owner) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            visibility: "everyone" | "friends" | "only_me";
                            visible: boolean;
                            summary: {
                                owned: number;
                                total: number;
                                earnedOnly: number;
                                badges: number;
                                bySlot: {
                                    [key: string]: {
                                        owned: number;
                                        total: number;
                                    };
                                };
                            } | null;
                            items: {
                                key: string;
                                /** @enum {string} */
                                kind: "item" | "title" | "badge";
                                /** @enum {string} */
                                slot: "frame" | "jersey" | "kit" | "ball" | "celebration" | "card_animation" | "tifo" | "stadium" | "title" | "badge" | "style";
                                owned: boolean;
                                part?: string;
                                itemId?: string;
                                name?: {
                                    [key: string]: string;
                                };
                                /** @enum {string|null} */
                                rarity: "starter" | "common" | "rare" | "epic" | "legendary" | "iconic" | null;
                                earnedOnly: boolean;
                                /** @enum {string} */
                                acquire?: "buy" | "earn" | "both";
                                ownedShare?: {
                                    pct: number;
                                    below: boolean;
                                    owners: number;
                                } | null;
                                serial?: {
                                    no: number;
                                    of: number | null;
                                    season: number | null;
                                } | null;
                                path?: {
                                    /** @enum {string} */
                                    source: "badge" | "road" | "season_tier" | "event" | "ranked_wins";
                                    badge?: string;
                                    grade?: number;
                                    target: number | null;
                                    level?: number;
                                    wins?: number;
                                    season?: number;
                                    tier?: string;
                                    event?: string;
                                    place?: number;
                                } | null;
                                price?: number | null;
                                title?: {
                                    id: string;
                                    /** @enum {string} */
                                    seal: "bronze" | "silver" | "gold" | "animated";
                                    params: {
                                        [key: string]: string;
                                    };
                                };
                                badge?: {
                                    ref: string;
                                    badge: string;
                                    family: string;
                                    grade: number;
                                    params: {
                                        [key: string]: string;
                                    };
                                };
                                viewerOwns?: boolean;
                            }[];
                            nextOffset: number | null;
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Season 3 profile switched off (feature_disabled) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description No such visible player */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/{userId}/play-stats": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** A player's hours per game (lifetime, last two weeks), plays, wins, best tier, when their visibility lets the caller see it */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    userId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Play stats (visible: false = hidden by the owner) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            visibility: "everyone" | "friends" | "only_me";
                            visible: boolean;
                            rulesVersion?: number;
                            computedAt?: string | null;
                            pending?: boolean;
                            since?: string | null;
                            totals?: {
                                ms: number;
                                recentMs: number;
                                plays: number;
                            };
                            mostPlayed?: string | null;
                            games?: {
                                game: string;
                                ms: number;
                                recentMs: number;
                                plays: number;
                                wins: number;
                                decided: number;
                                lastPlayedAt: string;
                                bestTier: string | null;
                            }[];
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Season 3 profile switched off (feature_disabled) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description No such visible player */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/profile-items/profile-settings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The caller's Collection / Stats visibility */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Settings */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            collectionVisibility: "everyone" | "friends" | "only_me";
                            /** @enum {string} */
                            statsVisibility: "everyone" | "friends" | "only_me";
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Season 3 profile switched off (feature_disabled) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        /** Set Collection / Stats visibility (everyone | friends | only_me) */
        put: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** @enum {string} */
                        collectionVisibility?: "everyone" | "friends" | "only_me";
                        /** @enum {string} */
                        statsVisibility?: "everyone" | "friends" | "only_me";
                    };
                };
            };
            responses: {
                /** @description Settings after the change */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            collectionVisibility: "everyone" | "friends" | "only_me";
                            /** @enum {string} */
                            statsVisibility: "everyone" | "friends" | "only_me";
                        };
                    };
                };
                /** @description Invalid body */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Season 3 profile switched off (feature_disabled) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/profile-items/loadout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The caller's frame (+ stamp), earned title, pinned badges and home stadium, and what they own */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Identity loadout */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            enabled: boolean;
                            badgesEnabled: boolean;
                            frame: {
                                equipped: {
                                    item: string;
                                    /** @enum {string} */
                                    kind: "store" | "wl" | "season";
                                    stampRef: string | null;
                                } | null;
                                owned: {
                                    item: string;
                                    /** @enum {string} */
                                    kind: "store" | "wl" | "season";
                                    stamps: {
                                        ref: string;
                                        params: {
                                            [key: string]: string | number;
                                        };
                                    }[];
                                }[];
                            };
                            title: {
                                equipped: {
                                    id: string;
                                    ref: string;
                                    /** @enum {string} */
                                    seal: "bronze" | "silver" | "gold" | "animated";
                                    params: {
                                        [key: string]: string;
                                    };
                                    validUntil: string | null;
                                } | null;
                                owned: {
                                    id: string;
                                    ref: string;
                                    /** @enum {string} */
                                    seal: "bronze" | "silver" | "gold" | "animated";
                                    params: {
                                        [key: string]: string;
                                    };
                                    validUntil: string | null;
                                }[];
                            };
                            pins: string[];
                            stadium: {
                                equipped: string | null;
                                owned: string[];
                            };
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a member account, or switched off (feature_disabled) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        /** Equip a frame (+ stamp), an earned title, up to 3 pinned badges and a home stadium (owned / earned only) */
        put: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        frame?: string | null;
                        frameStamp?: string | null;
                        title?: {
                            id: string;
                            ref: string;
                        } | null;
                        pins?: string[];
                        stadium?: string | null;
                    };
                };
            };
            responses: {
                /** @description Identity loadout after the change */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            enabled: boolean;
                            badgesEnabled: boolean;
                            frame: {
                                equipped: {
                                    item: string;
                                    /** @enum {string} */
                                    kind: "store" | "wl" | "season";
                                    stampRef: string | null;
                                } | null;
                                owned: {
                                    item: string;
                                    /** @enum {string} */
                                    kind: "store" | "wl" | "season";
                                    stamps: {
                                        ref: string;
                                        params: {
                                            [key: string]: string | number;
                                        };
                                    }[];
                                }[];
                            };
                            title: {
                                equipped: {
                                    id: string;
                                    ref: string;
                                    /** @enum {string} */
                                    seal: "bronze" | "silver" | "gold" | "animated";
                                    params: {
                                        [key: string]: string;
                                    };
                                    validUntil: string | null;
                                } | null;
                                owned: {
                                    id: string;
                                    ref: string;
                                    /** @enum {string} */
                                    seal: "bronze" | "silver" | "gold" | "animated";
                                    params: {
                                        [key: string]: string;
                                    };
                                    validUntil: string | null;
                                }[];
                            };
                            pins: string[];
                            stadium: {
                                equipped: string | null;
                                owned: string[];
                            };
                        };
                    };
                };
                /** @description not_owned, invalid_pin, stamp_mismatch, or an invalid body */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a member account, or switched off (feature_disabled) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/badges/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The caller's badge cabinet: earned and locked badges with progress, cabinet tier, streaks, titles, pins */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Cabinet */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            enabled: boolean;
                            badges: {
                                ref: string | null;
                                badge: string;
                                family: string;
                                grade: number;
                                maxGrade: number;
                                params: {
                                    [key: string]: string;
                                };
                                earnedAt: string | null;
                                editions: {
                                    ref: string;
                                    at: string | null;
                                    params: {
                                        [key: string]: string;
                                    };
                                }[];
                                progress: {
                                    value: number;
                                    target: number;
                                } | null;
                                locked: boolean;
                                unseen: boolean;
                            }[];
                            coming: string[];
                            tier: {
                                grade: number;
                                count: number;
                                next: number | null;
                            };
                            streak: {
                                current: number;
                                best: number;
                            };
                            almostThere: {
                                ref: string | null;
                                badge: string;
                                family: string;
                                grade: number;
                                maxGrade: number;
                                params: {
                                    [key: string]: string;
                                };
                                earnedAt: string | null;
                                editions: {
                                    ref: string;
                                    at: string | null;
                                    params: {
                                        [key: string]: string;
                                    };
                                }[];
                                progress: {
                                    value: number;
                                    target: number;
                                } | null;
                                locked: boolean;
                                unseen: boolean;
                            }[];
                            titles: {
                                owned: {
                                    id: string;
                                    ref: string;
                                    /** @enum {string} */
                                    seal: "bronze" | "silver" | "gold" | "animated";
                                    params: {
                                        [key: string]: string;
                                    };
                                    validUntil: string | null;
                                }[];
                                locked: {
                                    id: string;
                                    /** @enum {string} */
                                    seal: "bronze" | "silver" | "gold" | "animated";
                                }[];
                            };
                            pins: string[];
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a member account, or switched off (feature_disabled) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/badges/me/new": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Badges granted or raised in the last 10 minutes and not seen yet (the unlock strip) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description New badges */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            badges: {
                                ref: string;
                                badge: string;
                                scope: string;
                                params: {
                                    [key: string]: string;
                                };
                                grade: number;
                                at: string;
                            }[];
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a member account, or switched off (feature_disabled) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/badges/me/seen": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Mark badges seen */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        refs: string[];
                    };
                };
            };
            responses: {
                /** @description Marked */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a member account, or switched off (feature_disabled) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/{userId}/badges": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** A player's earned badges and cabinet tier */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    userId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Earned badges */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            badges: {
                                ref: string;
                                badge: string;
                                family: string;
                                grade: number;
                                params: {
                                    [key: string]: string;
                                };
                            }[];
                            tier: {
                                grade: number;
                                count: number;
                            };
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a member account, or switched off (feature_disabled) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a public player */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me/season-recap": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The caller's latest published season: story while its window is open, rewards, Team of the Season spot */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Season recap (recap null: nothing to show) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            enabled: boolean;
                            recap: {
                                season: number;
                                shouldShow: boolean;
                                open: boolean;
                                opensAt: string | null;
                                closesAt: string | null;
                                seasonFrom: string;
                                seasonDays: number;
                                playersRounded: number;
                                days: number;
                                plays: number;
                                tier: string | null;
                                rp: number | null;
                                story: {
                                    days: number[];
                                    plays: number;
                                    games: number;
                                    top: {
                                        game: string;
                                        plays: number;
                                    }[];
                                    streak: {
                                        len: number;
                                        from: number;
                                        to: number;
                                    };
                                    bigDay: {
                                        day: number;
                                        plays: number;
                                    };
                                    topDaysPct: number;
                                    topPlaysPct: number;
                                    qm: {
                                        matches: number;
                                        wins: number;
                                        goals: number;
                                        correct: number;
                                        ms: number | null;
                                    } | null;
                                    hours: number | null;
                                    favHour: number | null;
                                    favDow: number | null;
                                    rival: {
                                        player: {
                                            /** Format: uuid */
                                            userId: string | null;
                                            nickname: string | null;
                                            country: string | null;
                                            avatar: {
                                                [key: string]: unknown;
                                            } | null;
                                            private: boolean;
                                        };
                                        n: number;
                                        w: number;
                                        l: number;
                                    } | null;
                                } | null;
                                awards: {
                                    award: string;
                                    /** @enum {string} */
                                    group: "everyone" | "trophy" | "game" | "medal";
                                    scope: string;
                                    params: {
                                        [key: string]: string | number;
                                    };
                                }[];
                                tots: {
                                    slot: string;
                                    game: string;
                                    gameRank: number;
                                    params: {
                                        [key: string]: string | number;
                                    };
                                } | null;
                                boardTrophies: {
                                    /** Format: uuid */
                                    id: string;
                                    eventSlug: string;
                                    place: number;
                                }[];
                            } | null;
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me/season-recap/{season}/seen": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Acknowledge the season recap (and the season board trophies shown inside it) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    season: number;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** @default [] */
                        trophyIds?: string[];
                    };
                };
            };
            responses: {
                /** @description Acknowledged */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            acknowledged: boolean;
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Switched off */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/{userId}/season-honours": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** A member's season awards, per published season (hidden when their Collection is hidden from the caller) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    userId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Season honours */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            enabled: boolean;
                            hidden: boolean;
                            seasons: {
                                season: number;
                                from: string;
                                to: string;
                                awards: {
                                    award: string;
                                    /** @enum {string} */
                                    group: "everyone" | "trophy" | "game" | "medal";
                                    scope: string;
                                    params: {
                                        [key: string]: string | number;
                                    };
                                }[];
                                tots: {
                                    slot: string;
                                    game: string;
                                    gameRank: number;
                                    params: {
                                        [key: string]: string | number;
                                    };
                                } | null;
                            }[];
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not a public player */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/seasons/{season}/team": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Team of the Season: XI, bench and manager, each place a game */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    season: number;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Team of the Season */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            season: number;
                            spots: {
                                slot: string;
                                game: string;
                                gameRank: number;
                                params: {
                                    [key: string]: string | number;
                                };
                                player: {
                                    /** Format: uuid */
                                    userId: string | null;
                                    nickname: string | null;
                                    country: string | null;
                                    avatar: {
                                        [key: string]: unknown;
                                    } | null;
                                    private: boolean;
                                };
                            }[];
                        };
                    };
                };
                /** @description Not signed in */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description No published team, or switched off */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/road-to-goal/rounds/commitments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Commit the run before disclosing the player seed
         * @description The stable request nonce makes preparation idempotent. The returned commitment binds the server seed, fixed round id, stake, auto-cashout setting, calibration, rules manifest, and ordered question-set hash before the backend accepts a player seed.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        stake: 10 | 25 | 50;
                        /** Format: uuid */
                        request_nonce: string;
                        /** @default null */
                        auto_cashout_zone?: number | null;
                    };
                };
            };
            responses: {
                /** @description Prepared server commitment */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["RoadToGoalCommitmentResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Round state conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Validation failed */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Game disabled */
                503: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/road-to-goal/rounds": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Start or replay a Road to Goal round
         * @description Finalizes a prepared commitment after the player seed is disclosed. The client nonce makes finalization idempotent.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        commitment_id: string;
                        /** Format: uuid */
                        client_nonce: string;
                        client_seed: string;
                    };
                };
            };
            responses: {
                /** @description Round created or replayed */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["RoadToGoalStateResponse"];
                    };
                };
                /** @description Insufficient coins */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Round state conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Validation failed */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Game disabled or question pool unavailable */
                503: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/road-to-goal/rounds/{roundId}/proof": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Verify a settled Road to Goal round
         * @description After settlement, reveals the committed server seed, ordered question metadata, and every deterministic zone roll so the complete run can be independently verified.
         */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    roundId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Verifiable round proof */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["RoadToGoalProofResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Round not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Round is still active */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Validation failed */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/road-to-goal/rounds/current": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Resume the active Road to Goal round */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Current round state */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["RoadToGoalStateResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description No active round */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/road-to-goal/rounds/{roundId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read an owned Road to Goal round */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    roundId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Round state */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["RoadToGoalStateResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Round not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Validation failed */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/road-to-goal/rounds/answer": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Answer the current Road to Goal question */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        round_id: string;
                        /** Format: uuid */
                        question_id: string;
                        option_id: string;
                        expected_version: number;
                        /** Format: uuid */
                        request_nonce: string;
                    };
                };
            };
            responses: {
                /** @description Answer outcome and updated state */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["RoadToGoalAnswerResponse"];
                    };
                };
                /** @description Option does not belong to the question */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Round not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Round state conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Validation failed */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/road-to-goal/rounds/continue": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Continue to the next zone */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        round_id: string;
                        expected_version: number;
                        /** Format: uuid */
                        request_nonce: string;
                    };
                };
            };
            responses: {
                /** @description Updated round state */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["RoadToGoalStateResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Round not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Round state conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Validation failed */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/road-to-goal/rounds/cashout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Cash out the current return */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        round_id: string;
                        expected_version: number;
                        /** Format: uuid */
                        request_nonce: string;
                    };
                };
            };
            responses: {
                /** @description Updated round state */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["RoadToGoalStateResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Round not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Round state conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Validation failed */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/road-to-goal/rounds/heartbeat": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Keep the active round session alive */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Heartbeat recorded */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get current user profile */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description User profile */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["UserResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        /** Update current user profile */
        put: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        nickname?: string;
                        /** @enum {string} */
                        country?: "AD" | "AE" | "AF" | "AG" | "AI" | "AL" | "AM" | "AO" | "AQ" | "AR" | "AS" | "AT" | "AU" | "AW" | "AX" | "AZ" | "BA" | "BB" | "BD" | "BE" | "BF" | "BG" | "BH" | "BI" | "BJ" | "BL" | "BM" | "BN" | "BO" | "BQ" | "BR" | "BS" | "BT" | "BV" | "BW" | "BY" | "BZ" | "CA" | "CC" | "CD" | "CF" | "CG" | "CH" | "CI" | "CK" | "CL" | "CM" | "CN" | "CO" | "CR" | "CU" | "CV" | "CW" | "CX" | "CY" | "CZ" | "DE" | "DJ" | "DK" | "DM" | "DO" | "DZ" | "EC" | "EE" | "EG" | "EH" | "ER" | "ES" | "ET" | "FI" | "FJ" | "FK" | "FM" | "FO" | "FR" | "GA" | "GB" | "GD" | "GE" | "GF" | "GG" | "GH" | "GI" | "GL" | "GM" | "GN" | "GP" | "GQ" | "GR" | "GS" | "GT" | "GU" | "GW" | "GY" | "HK" | "HM" | "HN" | "HR" | "HT" | "HU" | "ID" | "IE" | "IL" | "IM" | "IN" | "IO" | "IQ" | "IR" | "IS" | "IT" | "JE" | "JM" | "JO" | "JP" | "KE" | "KG" | "KH" | "KI" | "KM" | "KN" | "KP" | "KR" | "KW" | "KY" | "KZ" | "LA" | "LB" | "LC" | "LI" | "LK" | "LR" | "LS" | "LT" | "LU" | "LV" | "LY" | "MA" | "MC" | "MD" | "ME" | "MF" | "MG" | "MH" | "MK" | "ML" | "MM" | "MN" | "MO" | "MP" | "MQ" | "MR" | "MS" | "MT" | "MU" | "MV" | "MW" | "MX" | "MY" | "MZ" | "NA" | "NC" | "NE" | "NF" | "NG" | "NI" | "NL" | "NO" | "NP" | "NR" | "NU" | "NZ" | "OM" | "PA" | "PE" | "PF" | "PG" | "PH" | "PK" | "PL" | "PM" | "PN" | "PR" | "PS" | "PT" | "PW" | "PY" | "QA" | "RE" | "RO" | "RS" | "RU" | "RW" | "SA" | "SB" | "SC" | "SD" | "SE" | "SG" | "SH" | "SI" | "SJ" | "SK" | "SL" | "SM" | "SN" | "SO" | "SR" | "SS" | "ST" | "SV" | "SX" | "SY" | "SZ" | "TC" | "TD" | "TF" | "TG" | "TH" | "TJ" | "TK" | "TL" | "TM" | "TN" | "TO" | "TR" | "TT" | "TV" | "TW" | "TZ" | "UA" | "UG" | "UM" | "US" | "UY" | "UZ" | "VA" | "VC" | "VE" | "VG" | "VI" | "VN" | "VU" | "WF" | "WS" | "YE" | "YT" | "ZA" | "ZM" | "ZW";
                        /** Format: uri */
                        avatar_url?: string | null;
                        avatar_customization?: {
                            skin?: string;
                            jersey?: string;
                            hair?: string;
                            glasses?: string;
                            facialHair?: string;
                            headwear?: string;
                            earwear?: string;
                            frame?: string;
                            shorts?: string;
                            socks?: string;
                            boots?: string;
                            /** @enum {string} */
                            hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
                        } | null;
                        favorite_club?: string | null;
                        preferred_language?: string;
                    };
                };
            };
            responses: {
                /** @description Profile updated */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["UserResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me/complete-onboarding": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Mark onboarding as complete */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Onboarding completed */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["UserResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me/deletion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Schedule current user account for deletion */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Account deletion scheduled */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AccountDeletionResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/by-nickname/{nickname}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Resolve a nickname to a user id */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    nickname: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Owner of the nickname */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** Format: uuid */
                            user_id: string;
                            nickname: string;
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description No user with that nickname */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/{userId}/profile": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get public profile for a user */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    userId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Public profile data */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PublicProfileResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description User not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me/reset-onboarding": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Reset onboarding flag for the current admin (dev-only)
         * @description Dev-only. Requires admin role and NODE_ENV='local'. Flips onboarding_complete back to false so the onboarding flow can be re-tested. Operates on the caller's own user.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Onboarding reset */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["UserResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/users/{userId}/deletion/restore": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Restore a user account pending deletion
         * @description Requires admin role. Only works before the 30-day grace period expires.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    userId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Account deletion cancelled */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["UserResponse"];
                    };
                };
                /** @description Account is not restorable */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description User not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/users": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List users with progression, RP and wallet
         * @description Requires admin role. Paginated and searchable by nickname/email.
         */
        get: {
            parameters: {
                query?: {
                    search?: string;
                    page?: number;
                    limit?: number;
                    orderBy?: "created_at" | "total_xp" | "rp" | "nickname";
                    orderDir?: "asc" | "desc";
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Paginated users list */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AdminUsersListResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/users/{userId}/progression": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Set or grant a user XP, RP and per-game ranks
         * @description Requires admin role. At least one of `xp`, `rp` or a `gameRanks` entry must be provided (enforced server-side). Records the acting admin id for audit. Each may be a set (absolute) or delta (grant). `gameRanks` sets the open season rank in Kickoff, Tic Tac Toe or Auction (the Elo used by their leaderboards and matchmaking); `rp` is the old Kickoff ladder.
         */
        patch: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    userId: string;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        xp?: {
                            /** @enum {string} */
                            mode: "set" | "delta";
                            value: number;
                        };
                        rp?: {
                            /** @enum {string} */
                            mode: "set" | "delta";
                            value: number;
                        };
                        gameRanks?: {
                            kickoff?: {
                                /** @enum {string} */
                                mode: "set" | "delta";
                                value: number;
                            };
                            tic_tac_toe?: {
                                /** @enum {string} */
                                mode: "set" | "delta";
                                value: number;
                            };
                            auction?: {
                                /** @enum {string} */
                                mode: "set" | "delta";
                                value: number;
                            };
                        };
                        reason: string;
                        /** @default true */
                        notify?: boolean;
                    };
                };
            };
            responses: {
                /** @description Progression updated */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AdminProgressionResult"];
                    };
                };
                /** @description Invalid adjustment request */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description User not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/users/me/achievements": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get achievements for the current user */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Achievements list */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AchievementsResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/{userId}/achievements": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get achievements for a specific user */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    userId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Achievements list */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AchievementsResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description User not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/search": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Search users by nickname */
        get: {
            parameters: {
                query: {
                    q: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Search results */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            results: {
                                /** Format: uuid */
                                id: string;
                                nickname: string | null;
                                /** Format: uri */
                                avatarUrl: string | null;
                                avatarCustomization: {
                                    skin?: string;
                                    jersey?: string;
                                    hair?: string;
                                    glasses?: string;
                                    facialHair?: string;
                                    headwear?: string;
                                    earwear?: string;
                                    frame?: string;
                                    shorts?: string;
                                    socks?: string;
                                    boots?: string;
                                    /** @enum {string} */
                                    hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
                                } | null;
                                level: number;
                                pendingDeletion: boolean;
                                ranked: {
                                    rp: number;
                                    /** @enum {string} */
                                    tier: "Academy" | "Youth Prospect" | "Reserve" | "Bench" | "Rotation" | "Starting11" | "Key Player" | "Captain" | "World-Class" | "Legend" | "GOAT";
                                    /** @enum {string} */
                                    placementStatus: "unplaced" | "in_progress" | "placed";
                                    placementPlayed: number;
                                    placementRequired: number;
                                    placementWins: number;
                                    currentWinStreak: number;
                                    /** Format: date-time */
                                    lastRankedMatchAt: string | null;
                                } | null;
                                /** @enum {string} */
                                friendStatus: "none" | "pending_sent" | "pending_received" | "friends";
                                ballId?: string;
                            }[];
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/stats/user-total": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Guest-inclusive user total for the CMS dashboard
         * @description Requires admin role. total = registered + guestsPlayed - converters. Read-only.
         */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description User total */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AdminUserTotalResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/friends": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List accepted friends for the authenticated user */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Friends list */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            friends: {
                                /** Format: uuid */
                                id: string;
                                nickname: string | null;
                                /** Format: uri */
                                avatarUrl: string | null;
                                avatarCustomization: {
                                    skin?: string;
                                    jersey?: string;
                                    hair?: string;
                                    glasses?: string;
                                    facialHair?: string;
                                    headwear?: string;
                                    earwear?: string;
                                    frame?: string;
                                    shorts?: string;
                                    socks?: string;
                                    boots?: string;
                                    /** @enum {string} */
                                    hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
                                } | null;
                                ballId?: string;
                                level: number;
                                pendingDeletion: boolean;
                                ranked: {
                                    rp: number;
                                    /** @enum {string} */
                                    tier: "Academy" | "Youth Prospect" | "Reserve" | "Bench" | "Rotation" | "Starting11" | "Key Player" | "Captain" | "World-Class" | "Legend" | "GOAT";
                                    /** @enum {string} */
                                    placementStatus: "unplaced" | "in_progress" | "placed";
                                    placementPlayed: number;
                                    placementRequired: number;
                                    placementWins: number;
                                    currentWinStreak: number;
                                    /** Format: date-time */
                                    lastRankedMatchAt: string | null;
                                } | null;
                                /** @enum {string} */
                                friendStatus: "friends";
                            }[];
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/friends/requests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List incoming and outgoing friend requests */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Friend request lists */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            incoming: {
                                /** Format: uuid */
                                requestId: string;
                                /** Format: date-time */
                                createdAt: string;
                                user: {
                                    /** Format: uuid */
                                    id: string;
                                    nickname: string | null;
                                    /** Format: uri */
                                    avatarUrl: string | null;
                                    avatarCustomization: {
                                        skin?: string;
                                        jersey?: string;
                                        hair?: string;
                                        glasses?: string;
                                        facialHair?: string;
                                        headwear?: string;
                                        earwear?: string;
                                        frame?: string;
                                        shorts?: string;
                                        socks?: string;
                                        boots?: string;
                                        /** @enum {string} */
                                        hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
                                    } | null;
                                    ballId?: string;
                                    level: number;
                                    pendingDeletion: boolean;
                                    ranked: {
                                        rp: number;
                                        /** @enum {string} */
                                        tier: "Academy" | "Youth Prospect" | "Reserve" | "Bench" | "Rotation" | "Starting11" | "Key Player" | "Captain" | "World-Class" | "Legend" | "GOAT";
                                        /** @enum {string} */
                                        placementStatus: "unplaced" | "in_progress" | "placed";
                                        placementPlayed: number;
                                        placementRequired: number;
                                        placementWins: number;
                                        currentWinStreak: number;
                                        /** Format: date-time */
                                        lastRankedMatchAt: string | null;
                                    } | null;
                                    /** @enum {string} */
                                    friendStatus: "pending_sent" | "pending_received";
                                };
                            }[];
                            outgoing: {
                                /** Format: uuid */
                                requestId: string;
                                /** Format: date-time */
                                createdAt: string;
                                user: {
                                    /** Format: uuid */
                                    id: string;
                                    nickname: string | null;
                                    /** Format: uri */
                                    avatarUrl: string | null;
                                    avatarCustomization: {
                                        skin?: string;
                                        jersey?: string;
                                        hair?: string;
                                        glasses?: string;
                                        facialHair?: string;
                                        headwear?: string;
                                        earwear?: string;
                                        frame?: string;
                                        shorts?: string;
                                        socks?: string;
                                        boots?: string;
                                        /** @enum {string} */
                                        hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
                                    } | null;
                                    ballId?: string;
                                    level: number;
                                    pendingDeletion: boolean;
                                    ranked: {
                                        rp: number;
                                        /** @enum {string} */
                                        tier: "Academy" | "Youth Prospect" | "Reserve" | "Bench" | "Rotation" | "Starting11" | "Key Player" | "Captain" | "World-Class" | "Legend" | "GOAT";
                                        /** @enum {string} */
                                        placementStatus: "unplaced" | "in_progress" | "placed";
                                        placementPlayed: number;
                                        placementRequired: number;
                                        placementWins: number;
                                        currentWinStreak: number;
                                        /** Format: date-time */
                                        lastRankedMatchAt: string | null;
                                    } | null;
                                    /** @enum {string} */
                                    friendStatus: "pending_sent" | "pending_received";
                                };
                            }[];
                            incomingCount: number;
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        /** Send a friend request */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        targetUserId: string;
                    };
                };
            };
            responses: {
                /** @description Friend request created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** Format: uuid */
                            requestId: string;
                            /** @enum {string} */
                            status: "pending";
                        };
                    };
                };
                /** @description Bad request */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Target user not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Friend request conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Validation error */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/friends/requests/{requestId}/accept": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Accept a received friend request */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    requestId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Friend request accepted */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {boolean} */
                            success: true;
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Friend request not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Validation error */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/friends/requests/{requestId}/decline": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Decline a received friend request */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    requestId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Friend request declined */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {boolean} */
                            success: true;
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Friend request not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Validation error */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/friends/requests/{requestId}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Cancel a sent friend request */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    requestId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Friend request cancelled */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {boolean} */
                            success: true;
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Friend request not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Validation error */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/friends/{friendUserId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Remove an existing friend */
        delete: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    friendUserId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Friend removed */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {boolean} */
                            success: true;
                        };
                    };
                };
                /** @description Bad request */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Friendship not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Validation error */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/objectives": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List current daily and weekly objectives for the current user */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Current objective progress */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            daily: {
                                /** Format: date-time */
                                periodStart: string;
                                /** Format: date-time */
                                periodEnd: string;
                                completedCount: number;
                                totalCount: number;
                                objectives: {
                                    id: string;
                                    /** @enum {string} */
                                    periodType: "daily" | "weekly";
                                    title: {
                                        [key: string]: string;
                                    };
                                    description: {
                                        [key: string]: string;
                                    };
                                    icon: string;
                                    progress: number;
                                    target: number;
                                    completed: boolean;
                                    rewarded: boolean;
                                    /** Format: date-time */
                                    completedAt: string | null;
                                    /** Format: date-time */
                                    rewardedAt: string | null;
                                    rewardCoins: number;
                                    rewardXp: number;
                                    metadata?: {
                                        /** Format: uuid */
                                        leadingCategoryId?: string;
                                        leadingCategoryName?: string;
                                        categoryProgress?: {
                                            [key: string]: number;
                                        };
                                    };
                                }[];
                            };
                            weekly: {
                                /** Format: date-time */
                                periodStart: string;
                                /** Format: date-time */
                                periodEnd: string;
                                completedCount: number;
                                totalCount: number;
                                objectives: {
                                    id: string;
                                    /** @enum {string} */
                                    periodType: "daily" | "weekly";
                                    title: {
                                        [key: string]: string;
                                    };
                                    description: {
                                        [key: string]: string;
                                    };
                                    icon: string;
                                    progress: number;
                                    target: number;
                                    completed: boolean;
                                    rewarded: boolean;
                                    /** Format: date-time */
                                    completedAt: string | null;
                                    /** Format: date-time */
                                    rewardedAt: string | null;
                                    rewardCoins: number;
                                    rewardXp: number;
                                    metadata?: {
                                        /** Format: uuid */
                                        leadingCategoryId?: string;
                                        leadingCategoryName?: string;
                                        categoryProgress?: {
                                            [key: string]: number;
                                        };
                                    };
                                }[];
                            };
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/categories": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List all categories */
        get: {
            parameters: {
                query?: {
                    parent_id?: string;
                    is_active?: string;
                    min_questions?: number;
                    slugs?: string;
                    page?: number;
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description List of categories */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginatedCategoriesResponse"];
                    };
                };
            };
        };
        put?: never;
        /**
         * Create a new category
         * @description Requires admin role
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        slug: string;
                        /** Format: uuid */
                        parent_id?: string | null;
                        name: components["schemas"]["I18nField"];
                        description?: components["schemas"]["I18nField"] & unknown;
                        icon?: string | null;
                        /** Format: uri */
                        image_url?: string | null;
                        is_active?: boolean;
                    };
                };
            };
            responses: {
                /** @description Category created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["CategoryResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions (admin role required) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Slug already exists */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/categories/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get category by ID */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Category found */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["CategoryResponse"];
                    };
                };
                /** @description Category not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        /**
         * Update a category
         * @description Requires admin role
         */
        put: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        slug?: string;
                        /** Format: uuid */
                        parent_id?: string | null;
                        name?: components["schemas"]["I18nField"];
                        description?: components["schemas"]["I18nField"] & unknown;
                        icon?: string | null;
                        /** Format: uri */
                        image_url?: string | null;
                        is_active?: boolean;
                    };
                };
            };
            responses: {
                /** @description Category updated */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["CategoryResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions (admin role required) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Category not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Slug already exists */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        post?: never;
        /**
         * Delete a category
         * @description Delete a category. Use cascade=true to also delete associated questions. Requires admin role.
         */
        delete: {
            parameters: {
                query?: {
                    cascade?: string;
                };
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Category deleted or archived */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            action: "deleted" | "archived";
                            /** @enum {string} */
                            entity_type: "category";
                            /** Format: uuid */
                            entity_id: string;
                            message: string;
                            archived_questions?: number;
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions (admin role required) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Category not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Category has children or questions (when cascade=false) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/categories/{id}/dependencies": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get category dependencies
         * @description Returns child categories, associated questions, and featured status
         */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Category dependencies */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["CategoryDependenciesResponse"];
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Admin role required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Category not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/featured-categories": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List all featured categories */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description List of featured categories with joined category data */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["FeaturedCategoryResponse"][];
                    };
                };
            };
        };
        put?: never;
        /**
         * Add a category to featured
         * @description Requires admin role
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        category_id: string;
                        sort_order?: number;
                    };
                };
            };
            responses: {
                /** @description Category added to featured */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["FeaturedCategoryResponse"];
                    };
                };
                /** @description Invalid category ID */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions (admin role required) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Category already featured */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/featured-categories/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get featured category by ID */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Featured category found */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["FeaturedCategoryResponse"];
                    };
                };
                /** @description Featured category not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        /**
         * Update featured category sort order
         * @description Requires admin role
         */
        put: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        sort_order: number;
                    };
                };
            };
            responses: {
                /** @description Featured category updated */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["FeaturedCategoryResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions (admin role required) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Featured category not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        post?: never;
        /**
         * Remove category from featured
         * @description Requires admin role
         */
        delete: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Category removed from featured */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions (admin role required) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Featured category not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/featured-categories/reorder": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Bulk reorder featured categories
         * @description Requires admin role
         */
        put: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        items: {
                            /** Format: uuid */
                            id: string;
                            sort_order: number;
                        }[];
                    };
                };
            };
            responses: {
                /** @description Featured categories reordered */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["FeaturedCategoryResponse"][];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions (admin role required) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description One or more featured category IDs not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/questions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List questions with pagination and filters
         * @description Requires authentication. Players are restricted to published questions; full filters and search require admin role. Search terms shorter than 3 characters are ignored.
         */
        get: {
            parameters: {
                query?: {
                    category_id?: string;
                    status?: "draft" | "published" | "archived";
                    difficulty?: "easy" | "medium" | "hard";
                    type?: "mcq_single" | "true_false" | "input_text" | "countdown_list" | "clue_chain" | "put_in_order" | "imposter_multi_select" | "career_path" | "high_low" | "football_logic" | "missing_xi" | "pass_chain" | "stat_sniper";
                    visibility?: "public" | "wl_private";
                    search?: string;
                    page?: number;
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Paginated list of questions */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginatedQuestionsResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        /**
         * Create a new question with payload
         * @description Requires admin role
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        category_id: string;
                        /** @enum {string} */
                        type: "mcq_single" | "true_false" | "input_text" | "countdown_list" | "clue_chain" | "put_in_order" | "imposter_multi_select" | "career_path" | "high_low" | "football_logic" | "missing_xi" | "pass_chain" | "stat_sniper";
                        /** @enum {string} */
                        difficulty: "easy" | "medium" | "hard";
                        /** @enum {string} */
                        status?: "draft" | "published" | "archived";
                        /** @enum {string} */
                        visibility?: "public" | "wl_private";
                        prompt: components["schemas"]["I18nField"];
                        explanation?: components["schemas"]["I18nField"] & unknown;
                        payload: components["schemas"]["QuestionPayload"];
                    };
                };
            };
            responses: {
                /** @description Question created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["QuestionResponse"];
                    };
                };
                /** @description Invalid category */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions (admin role required) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/questions/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get question by ID with payload
         * @description Requires authentication. Players can retrieve published questions only; admins can retrieve any status.
         */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Question found */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["QuestionResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Question not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        /**
         * Update a question with payload
         * @description Requires admin role
         */
        put: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        category_id?: string;
                        /** @enum {string} */
                        type?: "mcq_single" | "true_false" | "input_text" | "countdown_list" | "clue_chain" | "put_in_order" | "imposter_multi_select" | "career_path" | "high_low" | "football_logic" | "missing_xi" | "pass_chain" | "stat_sniper";
                        /** @enum {string} */
                        difficulty?: "easy" | "medium" | "hard";
                        /** @enum {string} */
                        status?: "draft" | "published" | "archived";
                        /** @enum {string} */
                        visibility?: "public" | "wl_private";
                        prompt?: components["schemas"]["I18nField"];
                        explanation?: components["schemas"]["I18nField"] & unknown;
                        payload?: components["schemas"]["QuestionPayload"];
                    };
                };
            };
            responses: {
                /** @description Question updated */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["QuestionResponse"];
                    };
                };
                /** @description Invalid category */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions (admin role required) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Question not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        post?: never;
        /**
         * Delete a question
         * @description Requires admin role
         */
        delete: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Question deleted or archived */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            action: "deleted" | "archived";
                            /** @enum {string} */
                            entity_type: "question";
                            /** Format: uuid */
                            entity_id: string;
                            message: string;
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions (admin role required) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Question not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/questions/bulk": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Bulk create questions
         * @description Create multiple questions in a single request. Maximum 100 questions per upload. Requires admin role.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        category_id: string;
                        questions: {
                            /** @enum {string} */
                            type: "mcq_single" | "true_false" | "input_text" | "countdown_list" | "clue_chain" | "put_in_order" | "imposter_multi_select" | "career_path" | "high_low" | "football_logic" | "missing_xi" | "pass_chain" | "stat_sniper";
                            /** @enum {string} */
                            difficulty: "easy" | "medium" | "hard";
                            /** @enum {string} */
                            status?: "draft" | "published" | "archived";
                            /** @enum {string} */
                            visibility?: "public" | "wl_private";
                            prompt: components["schemas"]["I18nField"];
                            explanation?: components["schemas"]["I18nField"] & unknown;
                            payload: components["schemas"]["QuestionPayload"];
                        }[];
                    };
                };
            };
            responses: {
                /** @description Questions created (may include partial failures) */
                207: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["BulkCreateResponse"];
                    };
                };
                /** @description Invalid request or category not found */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions (admin role required) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/questions/{id}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Update question status
         * @description Requires admin role
         */
        patch: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** @enum {string} */
                        status: "draft" | "published" | "archived";
                    };
                };
            };
            responses: {
                /** @description Status updated */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["QuestionResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions (admin role required) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Question not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/questions/duplicates": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Find duplicate questions
         * @description Detect questions with identical prompt text. Returns groups of questions with the same prompt, either within the same category or across different categories. Requires admin role.
         */
        get: {
            parameters: {
                query?: {
                    type?: "cross_category" | "same_category" | "all";
                    category_id?: string;
                    include_drafts?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Duplicate groups found successfully */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["DuplicatesResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions (admin role required) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/questions/check-duplicates": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Check for duplicate prompts before bulk upload
         * @description Check if question prompts already exist in the database. Used during bulk upload preview to show users which questions are duplicates. Requires admin role.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /**
                         * @description Array of question prompts to check
                         * @example [
                         *       {
                         *         "en": "What is the capital of France?"
                         *       },
                         *       {
                         *         "en": "What is 2+2?"
                         *       }
                         *     ]
                         */
                        prompts: components["schemas"]["I18nField"][];
                    };
                };
            };
            responses: {
                /** @description Duplicate check completed successfully */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["CheckDuplicatesResponse"];
                    };
                };
                /** @description Invalid request (e.g., too many prompts) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions (admin role required) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/daily-challenges": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List active daily challenges for the current user */
        get: {
            parameters: {
                query?: {
                    locale?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Active daily challenge lineup */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            items: {
                                /** @enum {string} */
                                challengeType: "moneyDrop" | "trueFalse" | "clues" | "countdown" | "putInOrder" | "imposter" | "careerPath" | "highLow" | "footballLogic" | "fifaCards" | "cardDetective" | "missingXi" | "passChain" | "statSniper";
                                title: string;
                                description: string;
                                /** @enum {string} */
                                iconToken: "dollarSign" | "checkCircle" | "lightbulb" | "timer" | "list" | "users" | "route" | "trendingUp" | "image" | "cards";
                                coinReward: number;
                                xpReward: number;
                                showOnHome: boolean;
                                completedToday: boolean;
                                availableToday: boolean;
                            }[];
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/daily-challenges/{challengeType}/session": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Create a playable daily challenge session */
        post: {
            parameters: {
                query?: {
                    locale?: string;
                };
                header?: never;
                path: {
                    challengeType: "moneyDrop" | "trueFalse" | "clues" | "countdown" | "putInOrder" | "imposter" | "careerPath" | "highLow" | "footballLogic" | "fifaCards" | "cardDetective" | "missingXi" | "passChain" | "statSniper";
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Daily challenge session payload */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            challengeType: "moneyDrop";
                            title: string;
                            description: string;
                            questionCount: number;
                            secondsPerQuestion: number;
                            startingMoney: number;
                            personalBest?: number | null;
                            questions: {
                                /** Format: uuid */
                                id: string;
                                category: string;
                                /** @enum {string} */
                                difficulty: "easy" | "medium" | "hard";
                                prompt: string;
                                options: string[];
                                correctAnswerIndex: number;
                                clue: string | null;
                            }[];
                        } | {
                            /** @enum {string} */
                            challengeType: "trueFalse";
                            title: string;
                            description: string;
                            questionCount: number;
                            secondsPerQuestion: number;
                            questions: {
                                /** Format: uuid */
                                id: string;
                                category: string;
                                /** @enum {string} */
                                difficulty: "easy" | "medium" | "hard";
                                prompt: string;
                                trueLabel: string;
                                falseLabel: string;
                                correctAnswer: boolean;
                            }[];
                        } | {
                            /** @enum {string} */
                            challengeType: "countdown";
                            title: string;
                            description: string;
                            roundCount: number;
                            secondsPerRound: number;
                            personalBest?: number | null;
                            rounds: {
                                /** Format: uuid */
                                id: string;
                                category: string;
                                prompt: string;
                                answerGroups: {
                                    id: string;
                                    display: string;
                                    acceptedAnswers: string[];
                                }[];
                            }[];
                        } | {
                            /** @enum {string} */
                            challengeType: "clues";
                            title: string;
                            description: string;
                            questionCount: number;
                            secondsPerClueStep: number;
                            questions: {
                                /** Format: uuid */
                                id: string;
                                category: string;
                                /** @enum {string} */
                                difficulty: "easy" | "medium" | "hard";
                                displayAnswer: string;
                                acceptedAnswers: string[];
                                clues: {
                                    /** @enum {string} */
                                    type: "text" | "emoji";
                                    content: string;
                                }[];
                            }[];
                        } | {
                            /** @enum {string} */
                            challengeType: "putInOrder";
                            title: string;
                            description: string;
                            roundCount: number;
                            itemsPerRound: number;
                            rounds: {
                                /** Format: uuid */
                                id: string;
                                category: string;
                                prompt: string;
                                /** @enum {string} */
                                direction: "asc" | "desc";
                                items: {
                                    id: string;
                                    label: string;
                                    details: string | null;
                                    emoji: string | null;
                                    sortValue: number;
                                }[];
                            }[];
                        } | {
                            /** @enum {string} */
                            challengeType: "imposter";
                            title: string;
                            description: string;
                            questionCount: number;
                            secondsPerQuestion: number;
                            questions: {
                                /** Format: uuid */
                                id: string;
                                category: string;
                                /** @enum {string} */
                                difficulty: "easy" | "medium" | "hard";
                                prompt: string;
                                options: {
                                    id: string;
                                    text: string;
                                }[];
                                correctOptionIds: string[];
                            }[];
                        } | {
                            /** @enum {string} */
                            challengeType: "careerPath";
                            title: string;
                            description: string;
                            questionCount: number;
                            secondsPerQuestion: number;
                            questions: {
                                /** Format: uuid */
                                id: string;
                                category: string;
                                /** @enum {string} */
                                difficulty: "easy" | "medium" | "hard";
                                prompt: string;
                                clubs: string[];
                                clubMatchNames: string[];
                                displayAnswer: string;
                                acceptedAnswers: string[];
                            }[];
                        } | {
                            /** @enum {string} */
                            challengeType: "highLow";
                            title: string;
                            description: string;
                            roundCount: number;
                            secondsPerRound: number;
                            rounds: {
                                /** Format: uuid */
                                id: string;
                                category: string;
                                /** @enum {string} */
                                difficulty: "easy" | "medium" | "hard";
                                prompt: string;
                                statLabel: string;
                                matchups: {
                                    id: string;
                                    leftName: string;
                                    leftValue: number;
                                    rightName: string;
                                    rightValue: number;
                                }[];
                            }[];
                        } | {
                            /** @enum {string} */
                            challengeType: "footballLogic";
                            title: string;
                            description: string;
                            questionCount: number;
                            secondsPerQuestion: number;
                            questions: {
                                /** Format: uuid */
                                id: string;
                                category: string;
                                /** @enum {string} */
                                difficulty: "easy" | "medium" | "hard";
                                prompt: string | null;
                                /** Format: uri */
                                imageAUrl: string;
                                /** Format: uri */
                                imageBUrl: string;
                                displayAnswer: string;
                                acceptedAnswers: string[];
                                explanation: string | null;
                            }[];
                        } | {
                            /** @enum {string} */
                            challengeType: "missingXi";
                            title: string;
                            description: string;
                            squadCount: number;
                            secondsPerSquad: number;
                            squads: {
                                /** Format: uuid */
                                id: string;
                                /** @enum {string} */
                                difficulty: "easy" | "medium" | "hard";
                                team: string;
                                opponent: string;
                                matchLabel: string;
                                score: string | null;
                                formation: string;
                                slots: {
                                    id: string;
                                    position: string;
                                    number: number | null;
                                    x: number;
                                    y: number;
                                    name: string;
                                    acceptedAnswers: string[];
                                    imageUrl: string | null;
                                }[];
                            }[];
                        } | {
                            /** @enum {string} */
                            challengeType: "passChain";
                            title: string;
                            description: string;
                            puzzleCount: number;
                            secondsPerPuzzle: number;
                            puzzles: {
                                /** Format: uuid */
                                id: string;
                                /** @enum {string} */
                                difficulty: "easy" | "medium" | "hard";
                                par: number;
                                start: {
                                    /** Format: uuid */
                                    id: string;
                                    name: string;
                                    clubs: string[];
                                    imageUrl: string | null;
                                };
                                target: {
                                    /** Format: uuid */
                                    id: string;
                                    name: string;
                                    clubs: string[];
                                    imageUrl: string | null;
                                };
                                solution: {
                                    player: {
                                        /** Format: uuid */
                                        id: string;
                                        name: string;
                                        clubs: string[];
                                        imageUrl: string | null;
                                    };
                                    via: string;
                                    /** @enum {string} */
                                    kind: "club" | "manager";
                                }[];
                            }[];
                        } | {
                            /** @enum {string} */
                            challengeType: "statSniper";
                            title: string;
                            description: string;
                            questionCount: number;
                            secondsPerQuestion: number;
                            personalBest?: number | null;
                            questions: {
                                /** Format: uuid */
                                id: string;
                                /** @enum {string} */
                                difficulty: "easy" | "medium" | "hard";
                                kind: string;
                                prompt: string;
                                unit: string;
                                value: number;
                                min: number;
                                max: number;
                                step: number;
                            }[];
                        } | {
                            /** @enum {string} */
                            challengeType: "fifaCards";
                            title: string;
                            description: string;
                            cardCount: number;
                            pointsPerSolve: number;
                            cards: {
                                /** Format: uuid */
                                id: string;
                                edition: string;
                                editionLabel: string;
                                name: string;
                                acceptedAnswers: string[];
                                overall: number;
                                position: string;
                                nation: string;
                                nationCode: string;
                                league: string;
                                club: string;
                                /** @description League and club in the reader's language. */
                                leagueName?: string;
                                clubName?: string;
                                stats: {
                                    pac: number;
                                    sho: number;
                                    pas: number;
                                    dri: number;
                                    def: number;
                                    phy: number;
                                };
                                faceUrl: string | null;
                                /** @enum {string} */
                                difficulty: "easy" | "medium" | "hard" | "veryHard";
                            }[];
                        } | {
                            /** @enum {string} */
                            challengeType: "cardDetective";
                            title: string;
                            description: string;
                            cardCount: number;
                            startCoins: number;
                            clueCosts: {
                                rating: number;
                                position: number;
                                nation: number;
                                league: number;
                                club: number;
                                pac: number;
                                sho: number;
                                pas: number;
                                dri: number;
                                def: number;
                                phy: number;
                            };
                            wrongGuessCost: number;
                            cards: {
                                /** Format: uuid */
                                id: string;
                                edition: string;
                                editionLabel: string;
                                name: string;
                                acceptedAnswers: string[];
                                overall: number;
                                position: string;
                                nation: string;
                                nationCode: string;
                                league: string;
                                club: string;
                                /** @description League and club in the reader's language. */
                                leagueName?: string;
                                clubName?: string;
                                stats: {
                                    pac: number;
                                    sho: number;
                                    pas: number;
                                    dri: number;
                                    def: number;
                                    phy: number;
                                };
                                faceUrl: string | null;
                                /** @enum {string} */
                                difficulty: "easy" | "medium" | "hard" | "veryHard";
                            }[];
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Challenge not available */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Already completed or content unavailable */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/daily-challenges/comeback": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get server-authoritative Daily comeback streak and reminder state */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Projected streak, bonus, and reminder availability */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            projectedStreakDays: number;
                            tomorrowBonusCoins: number;
                            rewardEnabled: boolean;
                            remindersEnabled: boolean;
                            reminderScheduled: boolean;
                            /** Format: date-time */
                            reminderAt: string | null;
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/daily-challenges/comeback/reminder": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Schedule or cancel the next Daily Challenge reminder */
        put: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        enabled: boolean;
                    };
                };
            };
            responses: {
                /** @description Reminder state updated */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            enabled: boolean;
                            /** Format: date-time */
                            reminderAt: string | null;
                        };
                    };
                };
                /** @description Daily reminders are not enabled */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/daily-challenges/stat-sniper/leaderboard": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Today's most accurate Stat Sniper players and the caller's rank */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Leaderboard for the current challenge day */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            challengeDay: string;
                            entries: {
                                /** Format: uuid */
                                userId: string;
                                rank: number;
                                username: string;
                                avatarCustomization?: unknown;
                                ballId?: string;
                                country: string | null;
                                score: number;
                            }[];
                            me: {
                                rank: number;
                                score: number;
                                total: number;
                            } | null;
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/daily-challenges/pass-chain/link": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Validate one typed link in a Pass Chain puzzle */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        puzzleId: string;
                        /** Format: uuid */
                        fromPlayerId: string;
                        text: string;
                        locale?: string;
                    };
                };
            };
            responses: {
                /** @description Link verdict */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            status: "linked" | "unknown" | "noLink";
                            /** @enum {string} */
                            why?: "which_one" | "surname_needed";
                            player: {
                                /** Format: uuid */
                                id: string;
                                name: string;
                                clubs: string[];
                                imageUrl: string | null;
                            } | null;
                            viaClub: string | null;
                            /** @enum {string|null} */
                            viaKind: "club" | "manager" | null;
                            reachesTarget: boolean;
                            targetClub: string | null;
                            /** @enum {string|null} */
                            targetKind: "club" | "manager" | null;
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Puzzle not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/daily-challenges/{challengeType}/complete": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Complete a daily challenge for the day */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    challengeType: "moneyDrop" | "trueFalse" | "clues" | "countdown" | "putInOrder" | "imposter" | "careerPath" | "highLow" | "footballLogic" | "fifaCards" | "cardDetective" | "missingXi" | "passChain" | "statSniper";
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** @default 0 */
                        score?: number;
                        outcomes?: {
                            /** Format: uuid */
                            cardId: string;
                            solved: boolean;
                            /** @default 0 */
                            cluesRevealed?: number;
                            coinsLeft?: number;
                        }[];
                    };
                };
            };
            responses: {
                /** @description Completion recorded and rewards granted */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            challengeType: "moneyDrop" | "trueFalse" | "clues" | "countdown" | "putInOrder" | "imposter" | "careerPath" | "highLow" | "footballLogic" | "fifaCards" | "cardDetective" | "missingXi" | "passChain" | "statSniper";
                            /** @enum {boolean} */
                            completedToday: true;
                            coinsAwarded: number;
                            streakBonusAwarded: number;
                            dailyStreakDays: number;
                            nextStreakBonusCoins: number;
                            xpAwarded: number;
                            wallet?: {
                                coins: number;
                                /** @description Deprecated: always 5. Kept only for clients cached before tickets were removed. */
                                tickets: number;
                            };
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Challenge not available */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Already completed today */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid completion (e.g. FIFA Cards outcomes missing, unknown or duplicate, or no set served today) */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/daily-challenges/dev/{challengeType}/reset": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Reset today completion for a daily challenge (dev-only) */
        delete: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    challengeType: "moneyDrop" | "trueFalse" | "clues" | "countdown" | "putInOrder" | "imposter" | "careerPath" | "highLow" | "footballLogic" | "fifaCards" | "cardDetective" | "missingXi" | "passChain" | "statSniper";
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Today completion reset */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string} */
                            challengeType: "moneyDrop" | "trueFalse" | "clues" | "countdown" | "putInOrder" | "imposter" | "careerPath" | "highLow" | "footballLogic" | "fifaCards" | "cardDetective" | "missingXi" | "passChain" | "statSniper";
                            /** @enum {boolean} */
                            reset: true;
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not allowed to use dev reset */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/daily-challenges": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List daily challenge CMS configs */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Admin daily challenge configs */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            items: {
                                /** @enum {string} */
                                challengeType: "moneyDrop" | "trueFalse" | "clues" | "countdown" | "putInOrder" | "imposter" | "careerPath" | "highLow" | "footballLogic" | "fifaCards" | "cardDetective" | "missingXi" | "passChain" | "statSniper";
                                title: string;
                                description: string;
                                /** @enum {string} */
                                iconToken: "dollarSign" | "checkCircle" | "lightbulb" | "timer" | "list" | "users" | "route" | "trendingUp" | "image" | "cards";
                                coinReward: number;
                                xpReward: number;
                                showOnHome: boolean;
                                completedToday: boolean;
                                availableToday: boolean;
                                settings: {
                                    /** @default [] */
                                    categoryIds: string[];
                                    questionCount: number;
                                    secondsPerQuestion: number;
                                    startingMoney: number;
                                    /** @enum {string} */
                                    challengeType: "moneyDrop";
                                } | {
                                    /** @default [] */
                                    categoryIds: string[];
                                    questionCount: number;
                                    secondsPerQuestion: number;
                                    /** @enum {string} */
                                    challengeType: "trueFalse";
                                } | {
                                    /** @default [] */
                                    categoryIds: string[];
                                    roundCount: number;
                                    secondsPerRound: number;
                                    /** @enum {string} */
                                    challengeType: "countdown";
                                } | {
                                    /** @default [] */
                                    categoryIds: string[];
                                    questionCount: number;
                                    secondsPerClueStep: number;
                                    /** @enum {string} */
                                    challengeType: "clues";
                                } | {
                                    /** @default [] */
                                    categoryIds: string[];
                                    roundCount: number;
                                    itemsPerRound: number;
                                    /** @enum {string} */
                                    challengeType: "putInOrder";
                                } | {
                                    /** @default [] */
                                    categoryIds: string[];
                                    questionCount: number;
                                    secondsPerQuestion: number;
                                    /** @enum {string} */
                                    challengeType: "imposter";
                                } | {
                                    /** @default [] */
                                    categoryIds: string[];
                                    questionCount: number;
                                    secondsPerQuestion: number;
                                    /** @enum {string} */
                                    challengeType: "careerPath";
                                } | {
                                    /** @default [] */
                                    categoryIds: string[];
                                    roundCount: number;
                                    secondsPerRound: number;
                                    /** @enum {string} */
                                    challengeType: "highLow";
                                } | {
                                    /** @default [] */
                                    categoryIds: string[];
                                    questionCount: number;
                                    secondsPerQuestion: number;
                                    /** @enum {string} */
                                    challengeType: "footballLogic";
                                } | {
                                    /** @default [] */
                                    categoryIds: string[];
                                    cardCount: number;
                                    /** @enum {string} */
                                    challengeType: "fifaCards";
                                } | {
                                    /** @default [] */
                                    categoryIds: string[];
                                    cardCount: number;
                                    /** @enum {string} */
                                    challengeType: "cardDetective";
                                } | {
                                    /** @default [] */
                                    categoryIds: string[];
                                    squadCount: number;
                                    secondsPerSquad: number;
                                    /** @enum {string} */
                                    challengeType: "missingXi";
                                } | {
                                    /** @default [] */
                                    categoryIds: string[];
                                    puzzleCount: number;
                                    secondsPerPuzzle: number;
                                    /** @enum {string} */
                                    challengeType: "passChain";
                                } | {
                                    /** @default [] */
                                    categoryIds: string[];
                                    questionCount: number;
                                    secondsPerQuestion: number;
                                    /** @enum {string} */
                                    challengeType: "statSniper";
                                };
                                sortOrder: number;
                                isActive: boolean;
                                availableCategories: {
                                    /** Format: uuid */
                                    id: string;
                                    slug: string;
                                    name: {
                                        [key: string]: string;
                                    };
                                    questionCount: number;
                                    easyCount: number;
                                    mediumCount: number;
                                    hardCount: number;
                                }[];
                            }[];
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/daily-challenges/{challengeType}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Update one daily challenge CMS config */
        put: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    challengeType: "moneyDrop" | "trueFalse" | "clues" | "countdown" | "putInOrder" | "imposter" | "careerPath" | "highLow" | "footballLogic" | "fifaCards" | "cardDetective" | "missingXi" | "passChain" | "statSniper";
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        isActive: boolean;
                        sortOrder: number;
                        showOnHome: boolean;
                        coinReward: number;
                        xpReward: number;
                        settings: components["schemas"]["DailyChallengeSettings"];
                    };
                };
            };
            responses: {
                /** @description Updated admin daily challenge config */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AdminDailyChallengeConfigResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Insufficient permissions */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notifications/devices/register": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Register this account’s native push device */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        expoPushToken: string;
                        /** @enum {string} */
                        platform: "ios" | "android";
                        clientRevision: number;
                        /**
                         * @default en
                         * @enum {string}
                         */
                        locale?: "en" | "ka" | "es" | "tr" | "ru" | "pt" | "de" | "fr" | "el" | "it" | "id" | "ar";
                        /** @default UTC */
                        timezone?: string;
                        appVersion?: string;
                    };
                };
            };
            responses: {
                /** @description Push account state or queue result; a queue/ticket is not proof of delivery */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            registered: boolean;
                        };
                    };
                };
                /** @description Bearer authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Account or admin permission required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid request */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Request limit exceeded */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Push capability is not configured or enabled */
                503: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notifications/devices/unregister": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Unregister this account’s native push device */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        expoPushToken: string;
                        /** @enum {string} */
                        platform: "ios" | "android";
                        clientRevision: number;
                    };
                };
            };
            responses: {
                /** @description Push account state or queue result; a queue/ticket is not proof of delivery */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {boolean} */
                            unregistered: true;
                        };
                    };
                };
                /** @description Bearer authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Account or admin permission required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid request */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Request limit exceeded */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Push capability is not configured or enabled */
                503: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notifications/preferences": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read the account’s push consent and local reminder time */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Push account state or queue result; a queue/ticket is not proof of delivery */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            matchInvitesEnabled: boolean;
                            dailyRemindersEnabled: boolean;
                            newGamesEnabled: boolean;
                            dailyReminderHour: number;
                            timezone: string;
                        };
                    };
                };
                /** @description Bearer authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Account or admin permission required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid request */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Request limit exceeded */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Push capability is not configured or enabled */
                503: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Update explicit push consent and reminder time */
        patch: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        matchInvitesEnabled?: boolean;
                        dailyRemindersEnabled?: boolean;
                        newGamesEnabled?: boolean;
                        dailyReminderHour?: number;
                        timezone?: string;
                    };
                };
            };
            responses: {
                /** @description Push account state or queue result; a queue/ticket is not proof of delivery */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            matchInvitesEnabled: boolean;
                            dailyRemindersEnabled: boolean;
                            newGamesEnabled: boolean;
                            dailyReminderHour: number;
                            timezone: string;
                        };
                    };
                };
                /** @description Bearer authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Account or admin permission required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid request */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Request limit exceeded */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Push capability is not configured or enabled */
                503: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/notifications/devices/test": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Queue a notification only to the current account’s devices */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Push account state or queue result; a queue/ticket is not proof of delivery */
                202: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            queued: number;
                        };
                    };
                };
                /** @description Bearer authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Account or admin permission required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid request */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Request limit exceeded */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Push capability is not configured or enabled */
                503: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notifications/campaigns/preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Admin: count eligible opted-in campaign recipients */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Push account state or queue result; a queue/ticket is not proof of delivery */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            users: number;
                            devices: number;
                            alreadyCapped: number;
                        };
                    };
                };
                /** @description Bearer authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Account or admin permission required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid request */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Request limit exceeded */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Push capability is not configured or enabled */
                503: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notifications/campaigns/send": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Admin: explicitly queue an idempotent production campaign */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        campaignId: string;
                        title: {
                            en: string;
                            ka: string;
                            es: string;
                            tr: string;
                            ru?: string;
                            pt?: string;
                            de?: string;
                            id?: string;
                            ar?: string;
                            it?: string;
                            fr?: string;
                            el?: string;
                        };
                        body: {
                            en: string;
                            ka: string;
                            es: string;
                            tr: string;
                            ru?: string;
                            pt?: string;
                            de?: string;
                            id?: string;
                            ar?: string;
                            it?: string;
                            fr?: string;
                            el?: string;
                        };
                        /** @enum {string} */
                        route: "/(tabs)" | "/(tabs)/events" | "/(tabs)/leaderboard" | "/(app)/daily/challenges" | "/(game)/training" | "/(game)/grid-training" | "/(tabs)/store";
                        /** @enum {boolean} */
                        confirmSend: true;
                    };
                };
            };
            responses: {
                /** @description Push account state or queue result; a queue/ticket is not proof of delivery */
                202: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            queued: number;
                            duplicate: boolean;
                        };
                    };
                };
                /** @description Bearer authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Account or admin permission required */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid request */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Request limit exceeded */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Push capability is not configured or enabled */
                503: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notifications": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the current user notifications */
        get: {
            parameters: {
                query?: {
                    limit?: number;
                    before?: string;
                    beforeId?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Notification feed with unread count */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListNotificationsResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notifications/unread-count": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get the current user unread notification count */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Unread count */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["UnreadCountResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notifications/{notificationId}/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Mark a notification as read */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    notificationId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Updated unread count */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["UnreadCountResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notifications/read-all": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Mark all notifications as read */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Updated unread count (zero) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["UnreadCountResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/weekend-league/current": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Current Weekend League tournament + the caller's standing */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Tournament phase, timestamps, counts, entry and QP */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlCurrentResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/weekend-league/orshabatoba/history": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Past ორშაბათობა show nights (episode, date, podium, players) and the next one */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Show-night history, newest first, and the next episode */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["OrshabatobaHistoryResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/weekend-league/orshabatoba/history/{episode}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** One past ორშაბათობა show night's full leaderboard (real players, host left out) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    episode: number;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Final standings; is_you marks the signed-in caller */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["OrshabatobaLeaderboardResponse"];
                    };
                };
                /** @description Episode is not a number */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description No such episode */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/weekend-league/qp": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Caller's QP running balance (resets when a ticket is claimed) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description QP total, W/L and qualification state */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlQpResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/weekend-league/enter": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Claim entry into the open tournament */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Entry outcome (idempotent) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlEnterResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/weekend-league/checkin": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Check in during the pre-kickoff window (Saturday or final) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Check-in outcome (idempotent) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlCheckinResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/weekend-league/host-start": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Host-run event: the named host starts the game for everyone (short countdown) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        tournament_id: string;
                    };
                };
            };
            responses: {
                /** @description Start outcome (idempotent) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlHostStartResponse"];
                    };
                };
                /** @description Event not open yet */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not the event host */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description No host-run event */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/weekend-league/rewards": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The caller's granted Weekend League rewards, newest first */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Granted rewards with a seen flag */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlRewardsResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/weekend-league/rewards/{rewardId}/seen": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Acknowledge a reward reveal (grants nothing) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    rewardId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Whether this call acknowledged it */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlRewardSeenResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/tournaments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Recent WL tournaments with live counts (admin) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Tournament list */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlAdminTournamentsResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/tournaments/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** One WL tournament: field, standings, awards, stream health (admin) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Tournament detail */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlAdminTournamentDetailResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        /** Delete a TEST tournament (real events must be cancelled instead) */
        delete: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Deleted */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlAdminDeleteTestResponse"];
                    };
                };
                /** @description Not a test event */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/create-test": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Create a compressed/any-date TEST tournament (admin, non-prod)
         * @description config.event_date is refused (400): it keys the weekly host-run show, one per slug and date.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: date-time */
                        entry_opens_at?: string;
                        /** Format: date-time */
                        entry_closes_at?: string;
                        /** Format: date-time */
                        qualifier_starts_at?: string;
                        /** Format: date-time */
                        final_starts_at?: string;
                        compressed?: {
                            entry_seconds: number;
                            checkin_seconds: number;
                            to_final_seconds: number;
                        };
                        config?: {
                            rules_version?: 1 | 2 | 3;
                            launch_edition?: boolean;
                            /**
                             * @default live
                             * @enum {string}
                             */
                            engine?: "live" | "stub";
                            /** @default false */
                            free_entry?: boolean;
                            qp_target?: number;
                            question_time_ms?: number;
                            dispatch_lead_ms?: number;
                            break_ms?: number;
                            checkin_window_ms?: number;
                            /** @default 30000 */
                            spectator_delay_ms?: number;
                            /** @default 0 */
                            bot_fill_min_field?: number;
                            bot_fill_extra?: number;
                            /** @default false */
                            reward_payout?: boolean;
                            single_game?: boolean;
                            /** Format: email */
                            host_email?: string;
                            event_slug?: string;
                            /** Format: date-time */
                            scheduled_at?: string;
                            event_date?: string;
                        };
                    };
                };
            };
            responses: {
                /** @description Created */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlAdminCreateTestResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/tournaments/{id}/pause": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** pause a WL tournament (admin) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Outcome */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlAdminPauseResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/tournaments/{id}/resume": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** resume a WL tournament (admin) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Outcome */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlAdminResumeResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/tournaments/{id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** cancel a WL tournament (admin) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Outcome */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlAdminCancelResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/tournaments/{id}/fill-bots": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Top the field up with roster bots (admin) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        min_field: number;
                    };
                };
            };
            responses: {
                /** @description Bots entered */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlAdminFillBotsResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/stock": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** WL question-stock levels per kind and visibility (admin) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Stock counts */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlAdminStockResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/content/check": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Validate + dedupe uploaded WL questions against the pool and every past event (admin) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        questions: {
                            /** @enum {string} */
                            type: "mcq_single" | "true_false" | "input_text" | "countdown_list" | "clue_chain" | "put_in_order" | "imposter_multi_select" | "career_path" | "high_low" | "football_logic" | "missing_xi" | "pass_chain" | "stat_sniper";
                            /** @enum {string} */
                            difficulty: "easy" | "medium" | "hard";
                            /**
                             * @default draft
                             * @enum {string}
                             */
                            status?: "draft" | "published" | "archived";
                            /** @enum {string} */
                            visibility?: "public" | "wl_private";
                            prompt: {
                                [key: string]: string;
                            };
                            explanation?: {
                                [key: string]: string;
                            } | null;
                            payload: {
                                /** @enum {string} */
                                type: "mcq_single";
                                image?: {
                                    /** Format: uri */
                                    url: string;
                                    width: number;
                                    height: number;
                                    aspect_ratio?: string;
                                    /** Format: uri */
                                    source_url?: string | null;
                                    /** @enum {string} */
                                    storage_status?: "stored" | "external_fallback";
                                    storage_error?: string | null;
                                    /** Format: date-time */
                                    storage_attempted_at?: string | null;
                                    title?: string | null;
                                    author?: string | null;
                                    license?: string | null;
                                    /** Format: uri */
                                    license_url?: string | null;
                                    provider?: string | null;
                                };
                                options: {
                                    id: string;
                                    text: {
                                        [key: string]: string;
                                    };
                                    is_correct: boolean;
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "true_false";
                                options: ({
                                    /** @enum {string} */
                                    id: "true";
                                    text: {
                                        [key: string]: string;
                                    };
                                    is_correct: boolean;
                                } | {
                                    /** @enum {string} */
                                    id: "false";
                                    text: {
                                        [key: string]: string;
                                    };
                                    is_correct: boolean;
                                })[];
                            } | {
                                /** @enum {string} */
                                type: "imposter_multi_select";
                                options: {
                                    id: string;
                                    text: {
                                        [key: string]: string;
                                    };
                                    is_correct: boolean;
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "input_text";
                                accepted_answers: {
                                    [key: string]: string;
                                }[];
                                case_sensitive: boolean;
                            } | {
                                /** @enum {string} */
                                type: "countdown_list";
                                prompt: {
                                    [key: string]: string;
                                };
                                answer_groups: {
                                    id: string;
                                    display: {
                                        [key: string]: string;
                                    };
                                    accepted_answers: string[];
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "clue_chain";
                                display_answer: {
                                    [key: string]: string;
                                };
                                accepted_answers: string[];
                                clues: {
                                    /** @enum {string} */
                                    type: "text" | "emoji";
                                    content: {
                                        [key: string]: string;
                                    };
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "put_in_order";
                                prompt: {
                                    [key: string]: string;
                                };
                                /** @enum {string} */
                                direction: "asc" | "desc";
                                items: {
                                    id: string;
                                    label: {
                                        [key: string]: string;
                                    };
                                    details?: {
                                        [key: string]: string;
                                    } | null;
                                    emoji?: string | null;
                                    sort_value: number;
                                    value?: number;
                                    source?: string;
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "career_path";
                                clubs: {
                                    [key: string]: string;
                                }[];
                                display_answer: {
                                    [key: string]: string;
                                };
                                accepted_answers: string[];
                            } | {
                                /** @enum {string} */
                                type: "high_low";
                                stat_label: {
                                    [key: string]: string;
                                };
                                matchups: {
                                    id: string;
                                    left_name: {
                                        [key: string]: string;
                                    };
                                    left_value: number;
                                    right_name: {
                                        [key: string]: string;
                                    };
                                    right_value: number;
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "football_logic";
                                /** Format: uri */
                                image_a_url: string;
                                /** Format: uri */
                                image_b_url: string;
                                display_answer: {
                                    [key: string]: string;
                                };
                                accepted_answers: string[];
                                prompt?: {
                                    [key: string]: string;
                                };
                                explanation?: {
                                    [key: string]: string;
                                } | null;
                            } | {
                                /** @enum {string} */
                                type: "missing_xi";
                                team: {
                                    [key: string]: string;
                                };
                                opponent: {
                                    [key: string]: string;
                                };
                                match_label: {
                                    [key: string]: string;
                                };
                                formation: string;
                                score?: string | null;
                                season?: number | null;
                                slots: {
                                    id: string;
                                    position: string;
                                    number: number | null;
                                    x: number;
                                    y: number;
                                    name: {
                                        [key: string]: string;
                                    };
                                    accepted_answers: string[];
                                    tm_id?: number | null;
                                }[];
                                tm_formation?: string | null;
                                layout_version?: number | null;
                                verified?: {
                                    source: string;
                                    matchId?: string | null;
                                    checkedAt: string;
                                } | null;
                            } | {
                                /** @enum {string} */
                                type: "pass_chain";
                                start_tm_id: number;
                                target_tm_id: number;
                                par: number;
                                bridges?: number | null;
                                solution: {
                                    tm_id: number;
                                    /**
                                     * @default club
                                     * @enum {string}
                                     */
                                    kind?: "club" | "manager";
                                    via: {
                                        [key: string]: string;
                                    };
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "stat_sniper";
                                kind: string;
                                prompt: {
                                    [key: string]: string;
                                };
                                unit: {
                                    [key: string]: string;
                                };
                                value: number;
                                min: number;
                                max: number;
                                step: number;
                                source?: {
                                    [key: string]: string | number | boolean | unknown | unknown;
                                } | null;
                            };
                        }[];
                    };
                };
            };
            responses: {
                /** @description Per-row report */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlContentCheckResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/content/import": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Publish uploaded WL questions into the protected pool as a batch (admin, async) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** @enum {string} */
                        kind: "true_false" | "put_in_order" | "mcq_single" | "career_path" | "clue_chain";
                        note?: string;
                        /** @default false */
                        sync_to_staging?: boolean;
                        /** @default [] */
                        force_indexes?: number[];
                        questions: {
                            /** @enum {string} */
                            type: "mcq_single" | "true_false" | "input_text" | "countdown_list" | "clue_chain" | "put_in_order" | "imposter_multi_select" | "career_path" | "high_low" | "football_logic" | "missing_xi" | "pass_chain" | "stat_sniper";
                            /** @enum {string} */
                            difficulty: "easy" | "medium" | "hard";
                            /**
                             * @default draft
                             * @enum {string}
                             */
                            status?: "draft" | "published" | "archived";
                            /** @enum {string} */
                            visibility?: "public" | "wl_private";
                            prompt: {
                                [key: string]: string;
                            };
                            explanation?: {
                                [key: string]: string;
                            } | null;
                            payload: {
                                /** @enum {string} */
                                type: "mcq_single";
                                image?: {
                                    /** Format: uri */
                                    url: string;
                                    width: number;
                                    height: number;
                                    aspect_ratio?: string;
                                    /** Format: uri */
                                    source_url?: string | null;
                                    /** @enum {string} */
                                    storage_status?: "stored" | "external_fallback";
                                    storage_error?: string | null;
                                    /** Format: date-time */
                                    storage_attempted_at?: string | null;
                                    title?: string | null;
                                    author?: string | null;
                                    license?: string | null;
                                    /** Format: uri */
                                    license_url?: string | null;
                                    provider?: string | null;
                                };
                                options: {
                                    id: string;
                                    text: {
                                        [key: string]: string;
                                    };
                                    is_correct: boolean;
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "true_false";
                                options: ({
                                    /** @enum {string} */
                                    id: "true";
                                    text: {
                                        [key: string]: string;
                                    };
                                    is_correct: boolean;
                                } | {
                                    /** @enum {string} */
                                    id: "false";
                                    text: {
                                        [key: string]: string;
                                    };
                                    is_correct: boolean;
                                })[];
                            } | {
                                /** @enum {string} */
                                type: "imposter_multi_select";
                                options: {
                                    id: string;
                                    text: {
                                        [key: string]: string;
                                    };
                                    is_correct: boolean;
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "input_text";
                                accepted_answers: {
                                    [key: string]: string;
                                }[];
                                case_sensitive: boolean;
                            } | {
                                /** @enum {string} */
                                type: "countdown_list";
                                prompt: {
                                    [key: string]: string;
                                };
                                answer_groups: {
                                    id: string;
                                    display: {
                                        [key: string]: string;
                                    };
                                    accepted_answers: string[];
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "clue_chain";
                                display_answer: {
                                    [key: string]: string;
                                };
                                accepted_answers: string[];
                                clues: {
                                    /** @enum {string} */
                                    type: "text" | "emoji";
                                    content: {
                                        [key: string]: string;
                                    };
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "put_in_order";
                                prompt: {
                                    [key: string]: string;
                                };
                                /** @enum {string} */
                                direction: "asc" | "desc";
                                items: {
                                    id: string;
                                    label: {
                                        [key: string]: string;
                                    };
                                    details?: {
                                        [key: string]: string;
                                    } | null;
                                    emoji?: string | null;
                                    sort_value: number;
                                    value?: number;
                                    source?: string;
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "career_path";
                                clubs: {
                                    [key: string]: string;
                                }[];
                                display_answer: {
                                    [key: string]: string;
                                };
                                accepted_answers: string[];
                            } | {
                                /** @enum {string} */
                                type: "high_low";
                                stat_label: {
                                    [key: string]: string;
                                };
                                matchups: {
                                    id: string;
                                    left_name: {
                                        [key: string]: string;
                                    };
                                    left_value: number;
                                    right_name: {
                                        [key: string]: string;
                                    };
                                    right_value: number;
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "football_logic";
                                /** Format: uri */
                                image_a_url: string;
                                /** Format: uri */
                                image_b_url: string;
                                display_answer: {
                                    [key: string]: string;
                                };
                                accepted_answers: string[];
                                prompt?: {
                                    [key: string]: string;
                                };
                                explanation?: {
                                    [key: string]: string;
                                } | null;
                            } | {
                                /** @enum {string} */
                                type: "missing_xi";
                                team: {
                                    [key: string]: string;
                                };
                                opponent: {
                                    [key: string]: string;
                                };
                                match_label: {
                                    [key: string]: string;
                                };
                                formation: string;
                                score?: string | null;
                                season?: number | null;
                                slots: {
                                    id: string;
                                    position: string;
                                    number: number | null;
                                    x: number;
                                    y: number;
                                    name: {
                                        [key: string]: string;
                                    };
                                    accepted_answers: string[];
                                    tm_id?: number | null;
                                }[];
                                tm_formation?: string | null;
                                layout_version?: number | null;
                                verified?: {
                                    source: string;
                                    matchId?: string | null;
                                    checkedAt: string;
                                } | null;
                            } | {
                                /** @enum {string} */
                                type: "pass_chain";
                                start_tm_id: number;
                                target_tm_id: number;
                                par: number;
                                bridges?: number | null;
                                solution: {
                                    tm_id: number;
                                    /**
                                     * @default club
                                     * @enum {string}
                                     */
                                    kind?: "club" | "manager";
                                    via: {
                                        [key: string]: string;
                                    };
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "stat_sniper";
                                kind: string;
                                prompt: {
                                    [key: string]: string;
                                };
                                unit: {
                                    [key: string]: string;
                                };
                                value: number;
                                min: number;
                                max: number;
                                step: number;
                                source?: {
                                    [key: string]: string | number | boolean | unknown | unknown;
                                } | null;
                            };
                        }[];
                    };
                };
            };
            responses: {
                /** @description Batch accepted; poll the batch for progress */
                202: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlContentImportResponse"];
                    };
                };
                /** @description Rows blocked (errors / unforced duplicates) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/content/batches": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Recent WL content import batches (admin) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Batches */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlContentBatchesResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/content/batches/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** One WL content batch with per-row state (admin) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Batch detail */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlContentBatchDetail"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        /** Undo a WL content batch: delete its questions that were never dealt (admin) */
        delete: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Undo outcome */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlContentUndoResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Batch still processing */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/content/batches/{id}/schedule": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Re-draw the coming WL event with this batch's questions first (admin) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /**
                         * Format: uuid
                         * @description Event to re-draw; defaults to the coming one
                         */
                        tournament_id?: string;
                    };
                };
            };
            responses: {
                /** @description Schedule outcome */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlContentScheduleResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Batch not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Batch not published, no coming event, or play has started */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/content/runway": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Fresh editor inventory vs. drawable WL stock per round kind (admin) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Runway */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlContentRunway"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/content/next-event": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Frozen content of the coming WL event, per game and round (admin) */
        get: {
            parameters: {
                query?: {
                    /** @description Event to show; defaults to the coming one */
                    tournament_id?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Next event content */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlContentNextEventResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/content/lineup/events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Weekends a lineup can be uploaded for, with lock reasons (admin) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Events */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlLineupEventsResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/content/lineup/preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Validate a lineup upload and preview its exact placements; returns a preview id when it can be saved (admin) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        tournament_id: string;
                        /** @enum {string} */
                        scope: "game_0" | "game_1" | "game_2" | "game_3" | "saturday" | "weekend";
                        note?: string | null;
                        questions: {
                            /** @enum {string} */
                            type: "mcq_single" | "true_false" | "input_text" | "countdown_list" | "clue_chain" | "put_in_order" | "imposter_multi_select" | "career_path" | "high_low" | "football_logic" | "missing_xi" | "pass_chain" | "stat_sniper";
                            /** @enum {string} */
                            difficulty: "easy" | "medium" | "hard";
                            /**
                             * @default draft
                             * @enum {string}
                             */
                            status?: "draft" | "published" | "archived";
                            /** @enum {string} */
                            visibility?: "public" | "wl_private";
                            prompt: {
                                [key: string]: string;
                            };
                            explanation?: {
                                [key: string]: string;
                            } | null;
                            payload: {
                                /** @enum {string} */
                                type: "mcq_single";
                                image?: {
                                    /** Format: uri */
                                    url: string;
                                    width: number;
                                    height: number;
                                    aspect_ratio?: string;
                                    /** Format: uri */
                                    source_url?: string | null;
                                    /** @enum {string} */
                                    storage_status?: "stored" | "external_fallback";
                                    storage_error?: string | null;
                                    /** Format: date-time */
                                    storage_attempted_at?: string | null;
                                    title?: string | null;
                                    author?: string | null;
                                    license?: string | null;
                                    /** Format: uri */
                                    license_url?: string | null;
                                    provider?: string | null;
                                };
                                options: {
                                    id: string;
                                    text: {
                                        [key: string]: string;
                                    };
                                    is_correct: boolean;
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "true_false";
                                options: ({
                                    /** @enum {string} */
                                    id: "true";
                                    text: {
                                        [key: string]: string;
                                    };
                                    is_correct: boolean;
                                } | {
                                    /** @enum {string} */
                                    id: "false";
                                    text: {
                                        [key: string]: string;
                                    };
                                    is_correct: boolean;
                                })[];
                            } | {
                                /** @enum {string} */
                                type: "imposter_multi_select";
                                options: {
                                    id: string;
                                    text: {
                                        [key: string]: string;
                                    };
                                    is_correct: boolean;
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "input_text";
                                accepted_answers: {
                                    [key: string]: string;
                                }[];
                                case_sensitive: boolean;
                            } | {
                                /** @enum {string} */
                                type: "countdown_list";
                                prompt: {
                                    [key: string]: string;
                                };
                                answer_groups: {
                                    id: string;
                                    display: {
                                        [key: string]: string;
                                    };
                                    accepted_answers: string[];
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "clue_chain";
                                display_answer: {
                                    [key: string]: string;
                                };
                                accepted_answers: string[];
                                clues: {
                                    /** @enum {string} */
                                    type: "text" | "emoji";
                                    content: {
                                        [key: string]: string;
                                    };
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "put_in_order";
                                prompt: {
                                    [key: string]: string;
                                };
                                /** @enum {string} */
                                direction: "asc" | "desc";
                                items: {
                                    id: string;
                                    label: {
                                        [key: string]: string;
                                    };
                                    details?: {
                                        [key: string]: string;
                                    } | null;
                                    emoji?: string | null;
                                    sort_value: number;
                                    value?: number;
                                    source?: string;
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "career_path";
                                clubs: {
                                    [key: string]: string;
                                }[];
                                display_answer: {
                                    [key: string]: string;
                                };
                                accepted_answers: string[];
                            } | {
                                /** @enum {string} */
                                type: "high_low";
                                stat_label: {
                                    [key: string]: string;
                                };
                                matchups: {
                                    id: string;
                                    left_name: {
                                        [key: string]: string;
                                    };
                                    left_value: number;
                                    right_name: {
                                        [key: string]: string;
                                    };
                                    right_value: number;
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "football_logic";
                                /** Format: uri */
                                image_a_url: string;
                                /** Format: uri */
                                image_b_url: string;
                                display_answer: {
                                    [key: string]: string;
                                };
                                accepted_answers: string[];
                                prompt?: {
                                    [key: string]: string;
                                };
                                explanation?: {
                                    [key: string]: string;
                                } | null;
                            } | {
                                /** @enum {string} */
                                type: "missing_xi";
                                team: {
                                    [key: string]: string;
                                };
                                opponent: {
                                    [key: string]: string;
                                };
                                match_label: {
                                    [key: string]: string;
                                };
                                formation: string;
                                score?: string | null;
                                season?: number | null;
                                slots: {
                                    id: string;
                                    position: string;
                                    number: number | null;
                                    x: number;
                                    y: number;
                                    name: {
                                        [key: string]: string;
                                    };
                                    accepted_answers: string[];
                                    tm_id?: number | null;
                                }[];
                                tm_formation?: string | null;
                                layout_version?: number | null;
                                verified?: {
                                    source: string;
                                    matchId?: string | null;
                                    checkedAt: string;
                                } | null;
                            } | {
                                /** @enum {string} */
                                type: "pass_chain";
                                start_tm_id: number;
                                target_tm_id: number;
                                par: number;
                                bridges?: number | null;
                                solution: {
                                    tm_id: number;
                                    /**
                                     * @default club
                                     * @enum {string}
                                     */
                                    kind?: "club" | "manager";
                                    via: {
                                        [key: string]: string;
                                    };
                                }[];
                            } | {
                                /** @enum {string} */
                                type: "stat_sniper";
                                kind: string;
                                prompt: {
                                    [key: string]: string;
                                };
                                unit: {
                                    [key: string]: string;
                                };
                                value: number;
                                min: number;
                                max: number;
                                step: number;
                                source?: {
                                    [key: string]: string | number | boolean | unknown | unknown;
                                } | null;
                            };
                        }[];
                        slots: {
                            game_index: number;
                            round_index: number | null;
                            question_index: number | null;
                            reserve_ordinal: number;
                        }[];
                        lines?: (number | null)[];
                        /** @default [] */
                        force_indexes?: number[];
                    };
                };
            };
            responses: {
                /** @description Preview */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlLineupPreviewResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Weekend not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/content/lineup/save": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Save a previewed lineup: publishes its questions and places them exactly as previewed, or nothing (admin) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        preview_id: string;
                    };
                };
            };
            responses: {
                /** @description Saving started (poll the batch) */
                202: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlLineupSaveResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Preview not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Preview expired, weekend changed or locked */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/content/tournaments/{id}/reseed": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Re-draw a not-yet-played tournament's content from the current pool (admin) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Reseed outcome */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlContentReseedResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Play started or wrong status */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/wl/force-tick": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Run one locked orchestrator tick now (admin) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Tick outcome */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["WlAdminForceTickResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/announcements": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List active announcements (player News feed) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Active announcements, newest first */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListAnnouncementsResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/announcements": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List all announcements (admin) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description All announcements, newest first */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListAnnouncementsResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        /** Create an announcement (admin) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        title: {
                            [key: string]: string;
                        };
                        body: {
                            [key: string]: string;
                        };
                        /**
                         * @default update
                         * @enum {string}
                         */
                        type?: "update" | "info" | "event";
                        /** @default true */
                        isActive?: boolean;
                        /** Format: date-time */
                        activeFrom?: string | null;
                        /** Format: date-time */
                        activeTo?: string | null;
                    };
                };
            };
            responses: {
                /** @description Created announcement */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Announcement"];
                    };
                };
                /** @description Invalid input */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/announcements/{announcementId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Delete an announcement (admin) */
        delete: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    announcementId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Deleted */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Invalid announcement id */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        /** Update an announcement (admin) */
        patch: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    announcementId: string;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        title?: {
                            [key: string]: string;
                        };
                        body?: {
                            [key: string]: string;
                        };
                        /** @enum {string} */
                        type?: "update" | "info" | "event";
                        isActive?: boolean;
                        /** Format: date-time */
                        activeFrom?: string | null;
                        /** Format: date-time */
                        activeTo?: string | null;
                    };
                };
            };
            responses: {
                /** @description Updated announcement */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Announcement"];
                    };
                };
                /** @description Invalid input */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/feedback/season3/claim": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Season 3 survey claim (authenticated) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        matchId: string;
                    };
                };
            };
            responses: {
                /** @description Survey operation completed */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** @enum {string|null} */
                            kind: "vote" | "idea" | null;
                            saved: boolean;
                        };
                    };
                };
                /** @description Invalid or expired survey */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Too many requests */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/feedback/season3/dismiss": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Season 3 survey dismiss (authenticated) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        matchId: string;
                    };
                };
            };
            responses: {
                /** @description Survey operation completed */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            ok: boolean;
                        };
                    };
                };
                /** @description Invalid or expired survey */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Too many requests */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/feedback/season3": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Season 3 survey submit (authenticated) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        matchId: string;
                        /** @enum {string} */
                        locale: "en" | "ka" | "es" | "tr" | "ru" | "pt" | "de" | "fr" | "el" | "it" | "id" | "ar";
                        /** @enum {string} */
                        kind: "vote";
                        removeOrder: boolean;
                        removeWho: boolean;
                    } | {
                        /** Format: uuid */
                        matchId: string;
                        /** @enum {string} */
                        locale: "en" | "ka" | "es" | "tr" | "ru" | "pt" | "de" | "fr" | "el" | "it" | "id" | "ar";
                        /** @enum {string} */
                        kind: "idea";
                        idea: string;
                    };
                };
            };
            responses: {
                /** @description Survey operation completed */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            ok: boolean;
                        };
                    };
                };
                /** @description Invalid or expired survey */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Too many requests */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/feedback": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Submit contact / bug-report feedback (emailed to support) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** @enum {string} */
                        category: "bug" | "feedback" | "other";
                        message: string;
                        /** Format: email */
                        email: string;
                        nickname: string;
                        context?: string;
                        attachments?: string[];
                    };
                };
            };
            responses: {
                /** @description Feedback received */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["SubmitFeedbackResponse"];
                    };
                };
                /** @description Invalid input */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Too many submissions (rate limited) */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Email provider error */
                502: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/auction/cards": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List Auction cards for CMS review */
        get: {
            parameters: {
                query?: {
                    page?: number;
                    limit?: number;
                    status?: "draft" | "needs_review" | "approved" | "published" | "rejected";
                    position_group?: "GK" | "DEF" | "MID" | "FWD";
                    card_type?: "normal" | "safe_star" | "bargain" | "trap" | "obscure_gem" | "lookalike_story" | "legend";
                    difficulty?: "easy" | "medium" | "hard" | "expert";
                    fame_bucket?: "superstar" | "known" | "niche" | "obscure" | "legend";
                    verification_status?: "passed" | "failed" | "needs_review";
                    search?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Paginated Auction card summaries */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginatedAuctionCardsResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/auction/cards/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get Auction card detail for CMS review */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Auction card detail */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuctionCardDetail"];
                    };
                };
                /** @description Invalid card id */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Auction card not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Update editable Auction card fields and clues */
        patch: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        true_value_eur?: number;
                        starting_price_eur?: number;
                        /** @enum {string} */
                        value_type?: "current" | "peak" | "synthetic";
                        /** @enum {string} */
                        card_type?: "normal" | "safe_star" | "bargain" | "trap" | "obscure_gem" | "lookalike_story" | "legend";
                        /** @enum {string} */
                        difficulty?: "easy" | "medium" | "hard" | "expert";
                        /** @enum {string} */
                        verification_status?: "passed" | "failed" | "needs_review";
                        verification_notes?: string | null;
                        editor_notes?: string | null;
                        clues?: {
                            clue_order: number;
                            clue_en: string;
                            clue_ka: string;
                            clue_kind: string;
                            /** @default [] */
                            supported_fact_ids?: string[];
                        }[];
                    };
                };
            };
            responses: {
                /** @description Updated Auction card detail */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuctionCardDetail"];
                    };
                };
                /** @description Invalid card content */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Auction card not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/admin/auction/cards/{id}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Update Auction card status */
        patch: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** @enum {string} */
                        status: "draft" | "needs_review" | "approved" | "published" | "rejected";
                        /** @default false */
                        force?: boolean;
                    };
                };
            };
            responses: {
                /** @description Updated Auction card detail */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuctionCardDetail"];
                    };
                };
                /** @description Card is not publishable */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Auction card not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/auction/leaderboard": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the Auction leaderboard */
        get: {
            parameters: {
                query?: {
                    scope?: "global" | "country" | "club";
                    country?: string;
                    club?: string;
                    limit?: number;
                    offset?: number | null;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Auction leaderboard */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            entries: {
                                /** Format: uuid */
                                userId: string;
                                username: string;
                                avatarUrl: string | null;
                                avatarCustomization?: unknown;
                                flair?: {
                                    frame: {
                                        item: string;
                                        /** @enum {string} */
                                        kind: "store" | "wl" | "season";
                                        stamp: {
                                            ref: string;
                                            /** @enum {string} */
                                            kind: "wl" | "season";
                                            params: {
                                                [key: string]: string | number;
                                            };
                                        } | null;
                                    } | null;
                                    title: {
                                        id: string;
                                        /** @enum {string} */
                                        seal: "bronze" | "silver" | "gold" | "animated";
                                        params: {
                                            [key: string]: string;
                                        };
                                        validUntil: string | null;
                                    } | null;
                                    pins: {
                                        ref: string;
                                        badge: string;
                                        family: string;
                                        grade: number;
                                        params: {
                                            [key: string]: string;
                                        };
                                    }[];
                                    stadium?: string | null;
                                    ball?: string;
                                } | null;
                                auctionPoints: number;
                                country: string | null;
                                tier: string | null;
                                rank: number;
                            }[];
                        };
                    };
                };
                /** @description Invalid query parameters */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Query validation failed */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auction/leaderboard/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get the authenticated user's Auction rank */
        get: {
            parameters: {
                query?: {
                    scope?: "global" | "country" | "club";
                    country?: string;
                    club?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Rank information, or null when unranked */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** Format: uuid */
                            userId: string;
                            username: string;
                            avatarUrl: string | null;
                            avatarCustomization?: unknown;
                            flair?: {
                                frame: {
                                    item: string;
                                    /** @enum {string} */
                                    kind: "store" | "wl" | "season";
                                    stamp: {
                                        ref: string;
                                        /** @enum {string} */
                                        kind: "wl" | "season";
                                        params: {
                                            [key: string]: string | number;
                                        };
                                    } | null;
                                } | null;
                                title: {
                                    id: string;
                                    /** @enum {string} */
                                    seal: "bronze" | "silver" | "gold" | "animated";
                                    params: {
                                        [key: string]: string;
                                    };
                                    validUntil: string | null;
                                } | null;
                                pins: {
                                    ref: string;
                                    badge: string;
                                    family: string;
                                    grade: number;
                                    params: {
                                        [key: string]: string;
                                    };
                                }[];
                                stadium?: string | null;
                                ball?: string;
                            } | null;
                            auctionPoints: number;
                            country: string | null;
                            tier: string | null;
                            rank: number;
                            total: number;
                            nextTarget: {
                                username: string;
                                rank: number;
                                gap: number;
                            } | null;
                        } | null;
                    };
                };
                /** @description Invalid query parameters */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Query validation failed */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/player-clue-cards/import/preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Preview parsed player clue card import (no DB writes) */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        text: string;
                        /** @enum {string} */
                        locale: "en" | "ka" | "es" | "tr" | "ru" | "pt" | "de" | "fr" | "el" | "it" | "id" | "ar";
                        /** @default cms-import */
                        promptVersion?: string;
                        /**
                         * @default medium
                         * @enum {string}
                         */
                        defaultDifficulty?: "easy" | "medium" | "hard";
                        /** @default editor_first_person */
                        style?: string;
                    };
                };
            };
            responses: {
                /** @description Parsed preview with match results */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PlayerClueCardPreviewResponse"];
                    };
                };
                /** @description Invalid input */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/player-clue-cards/import/commit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Commit player clue card import rows as needs_review or approved */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** @enum {string} */
                        locale: "en" | "ka" | "es" | "tr" | "ru" | "pt" | "de" | "fr" | "el" | "it" | "id" | "ar";
                        /** @default cms-import */
                        promptVersion?: string;
                        /**
                         * @default medium
                         * @enum {string}
                         */
                        defaultDifficulty?: "easy" | "medium" | "hard";
                        /**
                         * @default needs_review
                         * @enum {string}
                         */
                        status?: "needs_review" | "approved";
                        /** @default false */
                        force?: boolean;
                        rows: {
                            rowIndex: number;
                            answerName: string;
                            /** @enum {string|null} */
                            difficulty?: "easy" | "medium" | "hard" | null;
                            clue1: string;
                            clue2: string;
                            clue3: string;
                            /** Format: uuid */
                            footballPlayerId: string;
                            /** @default  */
                            originalText?: string;
                            sourcePlayerNumber?: number | null;
                            /** @default false */
                            manualMapping?: boolean;
                            matchMethod?: string | null;
                            /** @enum {string|null} */
                            matchConfidence?: "high" | "medium" | "low" | null;
                            /** @default [] */
                            factRiskFlags?: string[];
                        }[];
                    };
                };
            };
            responses: {
                /** @description Commit result with per-row status */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PlayerClueCardCommitResponse"];
                    };
                };
                /** @description Invalid input */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/player-clue-cards/{id}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Update player clue card status (approve, publish, reject) */
        patch: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        /** @enum {string} */
                        status: "needs_review" | "approved" | "published" | "rejected";
                        reviewNotes?: string | null;
                        rejectionReason?: string | null;
                    };
                };
            };
            responses: {
                /** @description Updated player clue card */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PlayerClueCardDetail"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Card not found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/admin/player-clue-cards/status/bulk": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Bulk update player clue card status (approve, publish, reject) */
        patch: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        ids: string[];
                        /** @enum {string} */
                        status: "approved" | "published" | "rejected";
                        reviewNotes?: string | null;
                    };
                };
            };
            responses: {
                /** @description Number of updated cards */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            updated: number;
                        };
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/admin/auction-pipeline/stats": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Auction card generation pipeline status counters */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Pipeline stage, attempt and coverage counters */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuctionPipelineStatsResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/auction-pipeline/workers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Live card generation worker heartbeats */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Workers with stale flags */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuctionPipelineWorkersResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/auction-pipeline/prompts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Operator prompt overrides for the card pipeline */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Stored prompt overrides */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuctionPipelinePromptsResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/auction-pipeline/prompts/{key}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Create or replace a card pipeline prompt override */
        put: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    key: "generator_rules" | "verifier_rules" | "judge_rules" | "variant_medium" | "variant_hard";
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        text: string;
                        /**
                         * @default append
                         * @enum {string}
                         */
                        mode?: "append" | "replace";
                    };
                };
            };
            responses: {
                /** @description Stored prompt override */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuctionPipelinePrompt"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid prompt key or text */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        post?: never;
        /** Reset a prompt override so the built-in rules apply again */
        delete: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    key: "generator_rules" | "verifier_rules" | "judge_rules" | "variant_medium" | "variant_hard";
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Whether an override was removed */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuctionPipelinePromptResetResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid prompt key */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/auction-pipeline/requeue": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reset rejected or failed generation tasks back to queued */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": {
                        taskIds?: string[];
                        /** @enum {string} */
                        filter?: "failed" | "rejected";
                    };
                };
            };
            responses: {
                /** @description Number of tasks requeued */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AuctionPipelineRequeueResponse"];
                    };
                };
                /** @description Not authenticated */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Not an admin */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Invalid requeue selector */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/football-grid/leaderboard": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the Football Tic Tac Toe leaderboard */
        get: {
            parameters: {
                query?: {
                    scope?: "global" | "country" | "club";
                    country?: string;
                    club?: string;
                    limit?: number;
                    offset?: number | null;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Football Tic Tac Toe leaderboard */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            entries: {
                                /** Format: uuid */
                                userId: string;
                                username: string;
                                avatarUrl: string | null;
                                avatarCustomization?: unknown;
                                flair?: {
                                    frame: {
                                        item: string;
                                        /** @enum {string} */
                                        kind: "store" | "wl" | "season";
                                        stamp: {
                                            ref: string;
                                            /** @enum {string} */
                                            kind: "wl" | "season";
                                            params: {
                                                [key: string]: string | number;
                                            };
                                        } | null;
                                    } | null;
                                    title: {
                                        id: string;
                                        /** @enum {string} */
                                        seal: "bronze" | "silver" | "gold" | "animated";
                                        params: {
                                            [key: string]: string;
                                        };
                                        validUntil: string | null;
                                    } | null;
                                    pins: {
                                        ref: string;
                                        badge: string;
                                        family: string;
                                        grade: number;
                                        params: {
                                            [key: string]: string;
                                        };
                                    }[];
                                    stadium?: string | null;
                                    ball?: string;
                                } | null;
                                ticTacToePoints: number;
                                country: string | null;
                                tier: string | null;
                                rank: number;
                            }[];
                        };
                    };
                };
                /** @description Invalid query parameters */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Query validation failed */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/football-grid/leaderboard/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get the authenticated user's Football Tic Tac Toe rank */
        get: {
            parameters: {
                query?: {
                    scope?: "global" | "country" | "club";
                    country?: string;
                    club?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Rank information, or null when unranked */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            /** Format: uuid */
                            userId: string;
                            username: string;
                            avatarUrl: string | null;
                            avatarCustomization?: unknown;
                            flair?: {
                                frame: {
                                    item: string;
                                    /** @enum {string} */
                                    kind: "store" | "wl" | "season";
                                    stamp: {
                                        ref: string;
                                        /** @enum {string} */
                                        kind: "wl" | "season";
                                        params: {
                                            [key: string]: string | number;
                                        };
                                    } | null;
                                } | null;
                                title: {
                                    id: string;
                                    /** @enum {string} */
                                    seal: "bronze" | "silver" | "gold" | "animated";
                                    params: {
                                        [key: string]: string;
                                    };
                                    validUntil: string | null;
                                } | null;
                                pins: {
                                    ref: string;
                                    badge: string;
                                    family: string;
                                    grade: number;
                                    params: {
                                        [key: string]: string;
                                    };
                                }[];
                                stadium?: string | null;
                                ball?: string;
                            } | null;
                            ticTacToePoints: number;
                            country: string | null;
                            tier: string | null;
                            rank: number;
                            total: number;
                            nextTarget: {
                                username: string;
                                rank: number;
                                gap: number;
                            } | null;
                        } | null;
                    };
                };
                /** @description Invalid query parameters */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Authentication required */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
                /** @description Query validation failed */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorResponse"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        ErrorResponse: {
            /** @example VALIDATION_ERROR */
            code: string;
            /** @example Validation failed */
            message: string;
            details?: unknown;
            /** @example uuid-here */
            request_id: string | null;
        };
        I18nField: {
            [key: string]: string;
        };
        AuthUser: {
            /** Format: email */
            email: string | null;
            phone: string | null;
            provider_sub: string;
        };
        AuthResponse: {
            access_token: string | null;
            refresh_token: string | null;
            expires_in: number | null;
            token_type: string;
            user: components["schemas"]["AuthUser"] & unknown;
            provider: string;
            already_registered?: boolean;
            pending_deletion?: boolean;
        };
        MessageResponse: {
            message: string;
        };
        PhoneLinkStartResponse: components["schemas"]["MessageResponse"] & {
            phone: string;
            otp_required: boolean;
        };
        GeorgianPhoneAvailabilityResponse: {
            country: string | null;
            phone_auth_available: boolean;
        };
        SmsOfficeStatusResponse: {
            reference: string;
            destination: string;
            status: string;
            message: string | null;
        };
        SocialLoginResponse: {
            /** Format: uri */
            url: string;
        };
        HeadToHeadResponse: {
            /** Format: uuid */
            userAId: string;
            /** Format: uuid */
            userBId: string;
            winsA: number;
            winsB: number;
            draws: number;
            total: number;
            /** Format: date-time */
            lastPlayedAt: string | null;
        };
        RecentMatchesResponse: {
            items: {
                /** Format: uuid */
                matchId: string;
                /** @enum {string} */
                mode: "friendly" | "ranked" | "auction";
                /** @enum {string} */
                competition: "friendly" | "placement" | "ranked" | "auction";
                /** @enum {string|null} */
                game?: "football_grid" | null;
                /** @enum {string} */
                status: "completed" | "abandoned";
                /** @enum {string} */
                result: "win" | "loss" | "draw";
                /** Format: date-time */
                endedAt: string | null;
                playerScore: number;
                opponentScore: number;
                playerGoals: number;
                playerPenaltyGoals: number;
                opponentGoals: number;
                opponentPenaltyGoals: number;
                /** @enum {string|null} */
                winnerDecisionMethod: "goals" | "penalty_goals" | "total_points" | "total_points_fallback" | "forfeit" | "draw" | null;
                /** @default false */
                cancelledNoContest: boolean;
                rpDelta: number | null;
                placement: number | null;
                /** @default 2 */
                playerCount: number;
                /** @default [] */
                opponents: {
                    /** Format: uuid */
                    id: string | null;
                    username: string;
                    /** Format: uri */
                    avatarUrl: string | null;
                    avatarCustomization: {
                        skin?: string;
                        jersey?: string;
                        hair?: string;
                        glasses?: string;
                        facialHair?: string;
                        headwear?: string;
                        earwear?: string;
                        frame?: string;
                        shorts?: string;
                        socks?: string;
                        boots?: string;
                        /** @enum {string} */
                        hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
                    } | null;
                    isAi: boolean;
                    placement: number | null;
                }[];
                opponent: {
                    /** Format: uuid */
                    id: string | null;
                    username: string;
                    /** Format: uri */
                    avatarUrl: string | null;
                    avatarCustomization: {
                        skin?: string;
                        jersey?: string;
                        hair?: string;
                        glasses?: string;
                        facialHair?: string;
                        headwear?: string;
                        earwear?: string;
                        frame?: string;
                        shorts?: string;
                        socks?: string;
                        boots?: string;
                        /** @enum {string} */
                        hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
                    } | null;
                    isAi: boolean;
                    /** @enum {string|null} */
                    tier: "Academy" | "Youth Prospect" | "Reserve" | "Bench" | "Rotation" | "Starting11" | "Key Player" | "Captain" | "World-Class" | "Legend" | "GOAT" | null;
                };
            }[];
        };
        StatsSummaryResponse: {
            overall: {
                gamesPlayed: number;
                wins: number;
                losses: number;
                draws: number;
                winRate: number;
            };
            ranked: {
                gamesPlayed: number;
                wins: number;
                losses: number;
                draws: number;
                winRate: number;
            };
            friendly: {
                gamesPlayed: number;
                wins: number;
                losses: number;
                draws: number;
                winRate: number;
            };
            rankedSeasons: {
                current: {
                    gamesPlayed: number;
                    wins: number;
                    losses: number;
                    draws: number;
                    winRate: number;
                };
                previous: {
                    gamesPlayed: number;
                    wins: number;
                    losses: number;
                    draws: number;
                    winRate: number;
                };
                currentSeasonNumber: number;
                previousSeasonNumber: number | null;
            };
        };
        AnalyticsOverviewResponse: {
            totals: {
                registered: number;
                playingGuests: number;
                totalUsers: number;
                guestConversionPct30d: number;
            };
            actives: {
                dau: number;
                wau: number;
                mau: number;
            };
            dauSeries: {
                day: string;
                count: number;
            }[];
            signupsPerDay: {
                day: string;
                count: number;
            }[];
            gamesPerDay: {
                day: string;
                mode: string;
                games: number;
            }[];
            countries: {
                country: string;
                registered: number;
                guests: number;
                total: number;
            }[];
            breakdown?: {
                quizball: {
                    totalUsers: number;
                    dau: number;
                    wau: number;
                    mau: number;
                };
                tableDerby: {
                    day: string;
                    updatedAt: string;
                    totalUsers: number;
                    newUsers: number;
                    dau: number;
                    wau: number;
                    mau: number;
                    matches: number;
                    dauSeries: {
                        day: string;
                        count: number;
                    }[];
                    signupsPerDay: {
                        day: string;
                        count: number;
                    }[];
                } | null;
            };
            generatedAt: string;
            /** @enum {string} */
            timezone: "Asia/Tbilisi";
        };
        RankedProfileResponse: {
            rp: number;
            /** @enum {string} */
            tier: "Academy" | "Youth Prospect" | "Reserve" | "Bench" | "Rotation" | "Starting11" | "Key Player" | "Captain" | "World-Class" | "Legend" | "GOAT";
            /** @enum {string} */
            placementStatus: "unplaced" | "in_progress" | "placed";
            placementPlayed: number;
            placementRequired: number;
            placementWins: number;
            currentWinStreak: number;
            /** Format: date-time */
            lastRankedMatchAt: string | null;
        };
        LeaderboardResetResponse: {
            /** Format: uuid */
            batchId: string;
            profilesReset: number;
            profilesArchived: number;
            rpChangesArchived: number | null;
        };
        StoreProductsResponse: {
            items: {
                /** Format: uuid */
                id: string;
                slug: string;
                /** @enum {string} */
                type: "coin_pack" | "ticket_pack" | "avatar" | "chance_card" | "cosmetic" | "cosmetic_bundle" | "chest" | "auction_pack" | "helpline" | "helpline_pack";
                /** @default {} */
                name: {
                    [key: string]: string;
                };
                /** @default {} */
                description: {
                    [key: string]: string;
                };
                priceCents: number;
                currency: string;
                metadata: {
                    [key: string]: unknown;
                } | null;
            }[];
        };
        EarnItemsResponse: {
            items: {
                slug: string;
                /** @enum {string} */
                type: "cosmetic" | "avatar";
                slot: string;
                itemId: string;
                name: {
                    [key: string]: string;
                };
                /** @enum {string|null} */
                rarity: "starter" | "common" | "rare" | "epic" | "legendary" | "iconic" | null;
                /** @enum {string} */
                acquire: "buy" | "earn" | "both";
                buyVia: string | null;
                season: number | null;
                path: {
                    /** @enum {string} */
                    source: "badge" | "road" | "season_tier" | "event" | "ranked_wins";
                    badge?: string;
                    grade?: number;
                    target: number | null;
                    level?: number;
                    wins?: number;
                    season?: number;
                };
                owned: boolean;
                progress: {
                    current: number;
                    target: number;
                } | null;
                ownedShare: {
                    pct: number;
                    below: boolean;
                    owners: number;
                    members: number;
                } | null;
            }[];
            granted: string[];
        };
        StoreWalletResponse: {
            coins: number;
            coinDebt?: number;
            /** @description Deprecated: always 5. Kept only for clients cached before tickets were removed. */
            tickets: number;
            /** @description Deprecated: never buyable. Kept only for clients cached before tickets were removed. */
            ticketPurchaseCooldown: {
                canBuy: boolean;
                /** Format: date-time */
                nextAvailableAt: string | null;
                remainingSeconds: number;
                ticketsRemainingInWindow: number;
            };
            /**
             * @description Deprecated: always false. Tells clients cached before tickets were removed to hide every ticket surface.
             * @enum {boolean}
             */
            ticketsEnabled: false;
        };
        StoreInventoryResponse: {
            items: {
                /** Format: uuid */
                inventoryId: string;
                /** Format: uuid */
                productId: string;
                slug: string;
                /** @enum {string} */
                type: "coin_pack" | "ticket_pack" | "avatar" | "chance_card" | "cosmetic" | "cosmetic_bundle" | "chest" | "auction_pack" | "helpline" | "helpline_pack";
                /** @default {} */
                name: {
                    [key: string]: string;
                };
                /** @default {} */
                description: {
                    [key: string]: string;
                };
                metadata: {
                    [key: string]: unknown;
                } | null;
                quantity: number;
                /** Format: date-time */
                acquiredAt: string;
            }[];
        };
        CreateCheckoutResponse: {
            /** Format: uri */
            url: string;
            quote?: {
                /** @enum {number} */
                v: 2;
                /** @enum {string} */
                kind: "coin_pack" | "chest" | "season_pass" | "freeze_pack" | "auction_pack";
                productSlug: string;
                /** Format: uuid */
                productId: string;
                /** @enum {string} */
                tier: "standard" | "reduced";
                priceCents: number;
                currency: string;
                coins: number;
                choice: string | null;
                items: {
                    slug: string;
                    /** Format: uuid */
                    productId: string;
                    /** @enum {string} */
                    type: "cosmetic" | "avatar";
                    quantity: number;
                    from: string;
                    value: number;
                }[];
                converted: {
                    slug: string;
                    /** Format: uuid */
                    productId: string;
                    coins: number;
                }[];
                totalCoins: number;
                packs?: string[];
                kit?: {
                    claim: string;
                    club: string | null;
                    country: string | null;
                };
            };
            quoteHash?: string;
            sessionId?: string;
        };
        PurchaseWithCoinsResponse: {
            wallet: {
                coins: number;
                coinDebt?: number;
                /** @description Deprecated: always 5. Kept only for clients cached before tickets were removed. */
                tickets: number;
                /** @description Deprecated: never buyable. Kept only for clients cached before tickets were removed. */
                ticketPurchaseCooldown: {
                    canBuy: boolean;
                    /** Format: date-time */
                    nextAvailableAt: string | null;
                    remainingSeconds: number;
                    ticketsRemainingInWindow: number;
                };
                /**
                 * @description Deprecated: always false. Tells clients cached before tickets were removed to hide every ticket surface.
                 * @enum {boolean}
                 */
                ticketsEnabled: false;
            };
            receipt?: {
                /** Format: uuid */
                purchaseId: string;
                /** Format: uuid */
                requestId: string;
                productSlug: string;
                /** @enum {string} */
                productType: "coin_pack" | "ticket_pack" | "avatar" | "chance_card" | "cosmetic" | "cosmetic_bundle" | "chest" | "auction_pack" | "helpline" | "helpline_pack";
                coinsSpent: number;
                granted: {
                    [key: string]: number;
                };
                replayed: boolean;
            };
        };
        ManualAdjustmentResponse: {
            applied: boolean;
            wallet: {
                coins: number;
                coinDebt?: number;
                /** @description Deprecated: always 5. Kept only for clients cached before tickets were removed. */
                tickets: number;
                /** @description Deprecated: never buyable. Kept only for clients cached before tickets were removed. */
                ticketPurchaseCooldown: {
                    canBuy: boolean;
                    /** Format: date-time */
                    nextAvailableAt: string | null;
                    remainingSeconds: number;
                    ticketsRemainingInWindow: number;
                };
                /**
                 * @description Deprecated: always false. Tells clients cached before tickets were removed to hide every ticket surface.
                 * @enum {boolean}
                 */
                ticketsEnabled: false;
            };
            inventoryApplied: {
                productSlug: string;
                /** @default 1 */
                quantity: number;
            }[];
        };
        StoreTransactionLogResponse: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            eventType: "checkout_session_created" | "checkout_session_failed" | "webhook_received" | "webhook_signature_invalid" | "fulfillment_succeeded" | "fulfillment_failed" | "manual_adjustment_succeeded" | "manual_adjustment_failed" | "objective_reward_succeeded" | "admin_progression_adjustment" | "leaderboard_reset" | "admin_ticket_window_reset" | "admin_account_ban" | "admin_account_unban" | "free_kicks_stake" | "free_kicks_payout" | "road_to_goal_stake" | "road_to_goal_payout" | "guess_the_goal_reward" | "trivia_mines_stake" | "trivia_mines_payout" | "trivia_mines_refund" | "squad_spin_stake" | "squad_spin_payout" | "squad_spin_refund" | "wl_reward" | "refund_clawback";
            /** @enum {string} */
            outcome: "success" | "failure";
            /** Format: uuid */
            purchaseId: string | null;
            /** Format: uuid */
            userId: string | null;
            /** Format: uuid */
            actorUserId: string | null;
            /** Format: uuid */
            productId: string | null;
            stripeCheckoutId: string | null;
            stripePaymentIntent: string | null;
            coinsDelta: number;
            coinsDeltaMinor: number;
            coinsDeltaExact: number;
            ticketsDelta: number;
            inventoryDelta: {
                [key: string]: unknown;
            } | null;
            reason: string | null;
            errorCode: string | null;
            errorMessage: string | null;
            requestId: string | null;
            metadata: {
                [key: string]: unknown;
            } | null;
            idempotencyKey: string | null;
            /** Format: date-time */
            createdAt: string;
        };
        ListStoreTransactionsResponse: {
            items: {
                /** Format: uuid */
                id: string;
                /** @enum {string} */
                eventType: "checkout_session_created" | "checkout_session_failed" | "webhook_received" | "webhook_signature_invalid" | "fulfillment_succeeded" | "fulfillment_failed" | "manual_adjustment_succeeded" | "manual_adjustment_failed" | "objective_reward_succeeded" | "admin_progression_adjustment" | "leaderboard_reset" | "admin_ticket_window_reset" | "admin_account_ban" | "admin_account_unban" | "free_kicks_stake" | "free_kicks_payout" | "road_to_goal_stake" | "road_to_goal_payout" | "guess_the_goal_reward" | "trivia_mines_stake" | "trivia_mines_payout" | "trivia_mines_refund" | "squad_spin_stake" | "squad_spin_payout" | "squad_spin_refund" | "wl_reward" | "refund_clawback";
                /** @enum {string} */
                outcome: "success" | "failure";
                /** Format: uuid */
                purchaseId: string | null;
                /** Format: uuid */
                userId: string | null;
                /** Format: uuid */
                actorUserId: string | null;
                /** Format: uuid */
                productId: string | null;
                stripeCheckoutId: string | null;
                stripePaymentIntent: string | null;
                coinsDelta: number;
                coinsDeltaMinor: number;
                coinsDeltaExact: number;
                ticketsDelta: number;
                inventoryDelta: {
                    [key: string]: unknown;
                } | null;
                reason: string | null;
                errorCode: string | null;
                errorMessage: string | null;
                requestId: string | null;
                metadata: {
                    [key: string]: unknown;
                } | null;
                idempotencyKey: string | null;
                /** Format: date-time */
                createdAt: string;
            }[];
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
        CratesListResponse: {
            blocked: boolean;
            crates: {
                id: string;
                version: number;
                name: {
                    [key: string]: string;
                };
                price: number;
                odds: {
                    common: number;
                    rare: number;
                    epic: number;
                    legendary: number;
                };
                duplicateCoins: number;
                available: boolean;
                duplicateChance: number;
                items: {
                    key: string;
                    /** @enum {string} */
                    kind: "item";
                    /** @enum {string} */
                    slot: "frame" | "jersey" | "kit" | "ball" | "celebration" | "card_animation" | "tifo" | "stadium";
                    part: string;
                    itemId: string;
                    name: {
                        [key: string]: string;
                    };
                    /** @enum {string} */
                    rarity: "common" | "rare" | "epic" | "legendary";
                    /** @enum {boolean} */
                    earnedOnly: false;
                    /** @enum {string} */
                    acquire: "buy";
                    owned: boolean;
                    chance: number;
                }[];
                special: {
                    chance: number;
                    count: number;
                } | null;
            }[];
        };
        OpenCrateResponse: {
            wallet: {
                coins: number;
                coinDebt?: number;
                /** @description Deprecated: always 5. Kept only for clients cached before tickets were removed. */
                tickets: number;
                /** @description Deprecated: never buyable. Kept only for clients cached before tickets were removed. */
                ticketPurchaseCooldown: {
                    canBuy: boolean;
                    /** Format: date-time */
                    nextAvailableAt: string | null;
                    remainingSeconds: number;
                    ticketsRemainingInWindow: number;
                };
                /**
                 * @description Deprecated: always false. Tells clients cached before tickets were removed to hide every ticket surface.
                 * @enum {boolean}
                 */
                ticketsEnabled: false;
            };
            receipt: {
                /** Format: uuid */
                requestId: string;
                crateId: string;
                version: number;
                prize: {
                    key: string;
                    /** @enum {string} */
                    kind: "item";
                    /** @enum {string} */
                    slot: "frame" | "jersey" | "kit" | "ball" | "celebration" | "card_animation" | "tifo" | "stadium";
                    part: string;
                    itemId: string;
                    name: {
                        [key: string]: string;
                    };
                    /** @enum {string} */
                    rarity: "common" | "rare" | "epic" | "legendary";
                    /** @enum {boolean} */
                    earnedOnly: false;
                    /** @enum {string} */
                    acquire: "buy";
                    owned: boolean;
                    chance: number;
                };
                duplicate: boolean;
                coinsSpent: number;
                coinsBack: number;
                coinsToDebt: number;
                replayed: boolean;
            };
        };
        CrateHistoryResponse: {
            opens: {
                /** Format: uuid */
                requestId: string;
                crateId: string;
                version: number;
                prize: {
                    key: string;
                    /** @enum {string} */
                    kind: "item";
                    /** @enum {string} */
                    slot: "frame" | "jersey" | "kit" | "ball" | "celebration" | "card_animation" | "tifo" | "stadium";
                    part: string;
                    itemId: string;
                    name: {
                        [key: string]: string;
                    };
                    /** @enum {string} */
                    rarity: "common" | "rare" | "epic" | "legendary";
                    /** @enum {boolean} */
                    earnedOnly: false;
                    /** @enum {string} */
                    acquire: "buy";
                    owned: boolean;
                    chance: number;
                };
                duplicate: boolean;
                coinsSpent: number;
                coinsBack: number;
                coinsToDebt: number;
                /** Format: date-time */
                openedAt: string;
            }[];
        };
        CrateIntentResponse: {
            /** Format: uuid */
            requestId: string;
            crateId: string;
            version: number;
            created: boolean;
        };
        CratePendingResponse: {
            pending: {
                /** Format: uuid */
                requestId: string;
                crateId: string;
                version: number;
                /** Format: date-time */
                createdAt: string;
            }[];
        };
        GameStanding: {
            game: string;
            season: number;
            placed: boolean;
            placement: {
                played: number;
                needed: number;
            };
            rp?: number;
            tier?: string;
            peakRp?: number;
            rank?: number | null;
            total?: number | null;
            games: number;
            wins: number;
            draws: number;
            losses: number;
            bands: {
                tier: string;
                minRp: number;
            }[];
        };
        UserGamesResponse: {
            /**
             * Format: uuid
             * @description The caller this answer was decided for
             */
            viewerId: string;
            /** @enum {string} */
            visibility: "everyone" | "friends" | "only_me";
            visible: boolean;
            season: number | null;
            games: {
                game: string;
                season: number;
                placed: boolean;
                placement: {
                    played: number;
                    needed: number;
                };
                rp?: number;
                tier?: string;
                peakRp?: number;
                rank?: number | null;
                total?: number | null;
                games: number;
                wins: number;
                draws: number;
                losses: number;
                bands: {
                    tier: string;
                    minRp: number;
                }[];
            }[];
        };
        PlayFavouritesResponse: {
            games: string[];
            updatedAt: string | null;
        };
        PlayDoneTodayResponse: {
            day: string;
            games: string[];
            ownDay?: {
                game: string;
                day: string;
            }[];
        };
        PlayHistoryResponse: {
            game: string;
            supports: ("solo" | "online" | "friends")[];
            modes: ("solo" | "online" | "friends")[];
            stat: {
                key: string;
                /** @enum {string} */
                better: "high" | "low";
            } | null;
            solo: {
                plays: number;
                average: number | null;
                best: number | null;
                max: number | null;
                successes: number | null;
                bestStat: number | null;
                last: (number | null)[];
                trend: number | null;
                recent: {
                    at: string;
                    day: string | null;
                    value: number | null;
                    max: number | null;
                    stat: number | null;
                    success: boolean | null;
                }[];
            } | null;
            online: {
                plays: number;
                wins: number;
                draws: number;
                losses: number;
                winRate: number | null;
                currentStreak: number;
                bestStreak: number;
                last: ("W" | "D" | "L" | null)[];
                recent: {
                    id: string;
                    at: string;
                    /** @enum {string|null} */
                    outcome: "win" | "loss" | "draw" | null;
                    walkedOut: boolean;
                    place: number | null;
                    seats: number;
                    points: number | null;
                    opponents: {
                        id: string | null;
                        name: string | null;
                        deleted: boolean;
                        avatarUrl: string | null;
                        avatarCustomization?: unknown;
                        points: number | null;
                        place: number | null;
                    }[];
                }[];
            } | null;
            friends: {
                plays: number;
                wins: number;
                draws: number;
                losses: number;
                winRate: number | null;
                currentStreak: number;
                bestStreak: number;
                last: ("W" | "D" | "L" | null)[];
                recent: {
                    id: string;
                    at: string;
                    /** @enum {string|null} */
                    outcome: "win" | "loss" | "draw" | null;
                    walkedOut: boolean;
                    place: number | null;
                    seats: number;
                    points: number | null;
                    opponents: {
                        id: string | null;
                        name: string | null;
                        deleted: boolean;
                        avatarUrl: string | null;
                        avatarCustomization?: unknown;
                        points: number | null;
                        place: number | null;
                    }[];
                }[];
                rival: {
                    player: {
                        id: string | null;
                        name: string | null;
                        deleted: boolean;
                        avatarUrl: string | null;
                        avatarCustomization?: unknown;
                        points: number | null;
                        place: number | null;
                    };
                    wins: number;
                    draws: number;
                    losses: number;
                } | null;
            } | null;
            capped: ("solo" | "online" | "friends")[];
        };
        ZoneLockerResponse: {
            enabled: boolean;
            owned: {
                celebration: string[];
                ball: string[];
                tifo: string[];
            };
            defaults: {
                celebration: string;
                ball: string;
                tifo: string;
            };
            equipped: {
                celebration: string;
                ball: string;
                tifo: string;
            };
        };
        ZoneQuoteResponse: {
            slug: string;
            /** @enum {string} */
            type: "coin_pack" | "ticket_pack" | "avatar" | "chance_card" | "cosmetic" | "cosmetic_bundle" | "chest" | "auction_pack" | "helpline" | "helpline_pack";
            listPrice: number;
            price: number;
            worth: number;
            owned: boolean;
            grants: {
                slug: string;
                quantity: number;
            }[];
        };
        MomentSlotsResponse: {
            moments: {
                /** @enum {string} */
                moment: "kickoffSave" | "kickoffWon" | "auctionWon" | "auctionGoal" | "auctionTitle" | "gridSquare" | "gridMiss" | "gridWon";
                owned: string[];
                pick: string | null;
            }[];
        };
        CardAnimationLockerResponse: {
            enabled: boolean;
            owned: string[];
            default: string;
            equipped: string;
            on: boolean;
        };
        CollectionEntry: {
            key: string;
            /** @enum {string} */
            kind: "item" | "title" | "badge";
            /** @enum {string} */
            slot: "frame" | "jersey" | "kit" | "ball" | "celebration" | "card_animation" | "tifo" | "stadium" | "title" | "badge" | "style";
            owned: boolean;
            part?: string;
            itemId?: string;
            name?: {
                [key: string]: string;
            };
            /** @enum {string|null} */
            rarity: "starter" | "common" | "rare" | "epic" | "legendary" | "iconic" | null;
            earnedOnly: boolean;
            /** @enum {string} */
            acquire?: "buy" | "earn" | "both";
            ownedShare?: {
                pct: number;
                below: boolean;
                owners: number;
            } | null;
            serial?: {
                no: number;
                of: number | null;
                season: number | null;
            } | null;
            path?: {
                /** @enum {string} */
                source: "badge" | "road" | "season_tier" | "event" | "ranked_wins";
                badge?: string;
                grade?: number;
                target: number | null;
                level?: number;
                wins?: number;
                season?: number;
                tier?: string;
                event?: string;
                place?: number;
            } | null;
            price?: number | null;
            title?: {
                id: string;
                /** @enum {string} */
                seal: "bronze" | "silver" | "gold" | "animated";
                params: {
                    [key: string]: string;
                };
            };
            badge?: {
                ref: string;
                badge: string;
                family: string;
                grade: number;
                params: {
                    [key: string]: string;
                };
            };
            viewerOwns?: boolean;
        };
        CollectionResponse: {
            /** @enum {string} */
            visibility: "everyone" | "friends" | "only_me";
            visible: boolean;
            summary: {
                owned: number;
                total: number;
                earnedOnly: number;
                badges: number;
                bySlot: {
                    [key: string]: {
                        owned: number;
                        total: number;
                    };
                };
            } | null;
            items: {
                key: string;
                /** @enum {string} */
                kind: "item" | "title" | "badge";
                /** @enum {string} */
                slot: "frame" | "jersey" | "kit" | "ball" | "celebration" | "card_animation" | "tifo" | "stadium" | "title" | "badge" | "style";
                owned: boolean;
                part?: string;
                itemId?: string;
                name?: {
                    [key: string]: string;
                };
                /** @enum {string|null} */
                rarity: "starter" | "common" | "rare" | "epic" | "legendary" | "iconic" | null;
                earnedOnly: boolean;
                /** @enum {string} */
                acquire?: "buy" | "earn" | "both";
                ownedShare?: {
                    pct: number;
                    below: boolean;
                    owners: number;
                } | null;
                serial?: {
                    no: number;
                    of: number | null;
                    season: number | null;
                } | null;
                path?: {
                    /** @enum {string} */
                    source: "badge" | "road" | "season_tier" | "event" | "ranked_wins";
                    badge?: string;
                    grade?: number;
                    target: number | null;
                    level?: number;
                    wins?: number;
                    season?: number;
                    tier?: string;
                    event?: string;
                    place?: number;
                } | null;
                price?: number | null;
                title?: {
                    id: string;
                    /** @enum {string} */
                    seal: "bronze" | "silver" | "gold" | "animated";
                    params: {
                        [key: string]: string;
                    };
                };
                badge?: {
                    ref: string;
                    badge: string;
                    family: string;
                    grade: number;
                    params: {
                        [key: string]: string;
                    };
                };
                viewerOwns?: boolean;
            }[];
            nextOffset: number | null;
        };
        PlayStatsResponse: {
            /** @enum {string} */
            visibility: "everyone" | "friends" | "only_me";
            visible: boolean;
            rulesVersion?: number;
            computedAt?: string | null;
            pending?: boolean;
            since?: string | null;
            totals?: {
                ms: number;
                recentMs: number;
                plays: number;
            };
            mostPlayed?: string | null;
            games?: {
                game: string;
                ms: number;
                recentMs: number;
                plays: number;
                wins: number;
                decided: number;
                lastPlayedAt: string;
                bestTier: string | null;
            }[];
        };
        ProfileSettingsResponse: {
            /** @enum {string} */
            collectionVisibility: "everyone" | "friends" | "only_me";
            /** @enum {string} */
            statsVisibility: "everyone" | "friends" | "only_me";
        };
        Flair: {
            frame: {
                item: string;
                /** @enum {string} */
                kind: "store" | "wl" | "season";
                stamp: {
                    ref: string;
                    /** @enum {string} */
                    kind: "wl" | "season";
                    params: {
                        [key: string]: string | number;
                    };
                } | null;
            } | null;
            title: {
                id: string;
                /** @enum {string} */
                seal: "bronze" | "silver" | "gold" | "animated";
                params: {
                    [key: string]: string;
                };
                validUntil: string | null;
            } | null;
            pins: {
                ref: string;
                badge: string;
                family: string;
                grade: number;
                params: {
                    [key: string]: string;
                };
            }[];
            stadium?: string | null;
            ball?: string;
        };
        IdentityLoadoutResponse: {
            enabled: boolean;
            badgesEnabled: boolean;
            frame: {
                equipped: {
                    item: string;
                    /** @enum {string} */
                    kind: "store" | "wl" | "season";
                    stampRef: string | null;
                } | null;
                owned: {
                    item: string;
                    /** @enum {string} */
                    kind: "store" | "wl" | "season";
                    stamps: {
                        ref: string;
                        params: {
                            [key: string]: string | number;
                        };
                    }[];
                }[];
            };
            title: {
                equipped: {
                    id: string;
                    ref: string;
                    /** @enum {string} */
                    seal: "bronze" | "silver" | "gold" | "animated";
                    params: {
                        [key: string]: string;
                    };
                    validUntil: string | null;
                } | null;
                owned: {
                    id: string;
                    ref: string;
                    /** @enum {string} */
                    seal: "bronze" | "silver" | "gold" | "animated";
                    params: {
                        [key: string]: string;
                    };
                    validUntil: string | null;
                }[];
            };
            pins: string[];
            stadium: {
                equipped: string | null;
                owned: string[];
            };
        };
        BadgeCabinetResponse: {
            enabled: boolean;
            badges: {
                ref: string | null;
                badge: string;
                family: string;
                grade: number;
                maxGrade: number;
                params: {
                    [key: string]: string;
                };
                earnedAt: string | null;
                editions: {
                    ref: string;
                    at: string | null;
                    params: {
                        [key: string]: string;
                    };
                }[];
                progress: {
                    value: number;
                    target: number;
                } | null;
                locked: boolean;
                unseen: boolean;
            }[];
            coming: string[];
            tier: {
                grade: number;
                count: number;
                next: number | null;
            };
            streak: {
                current: number;
                best: number;
            };
            almostThere: {
                ref: string | null;
                badge: string;
                family: string;
                grade: number;
                maxGrade: number;
                params: {
                    [key: string]: string;
                };
                earnedAt: string | null;
                editions: {
                    ref: string;
                    at: string | null;
                    params: {
                        [key: string]: string;
                    };
                }[];
                progress: {
                    value: number;
                    target: number;
                } | null;
                locked: boolean;
                unseen: boolean;
            }[];
            titles: {
                owned: {
                    id: string;
                    ref: string;
                    /** @enum {string} */
                    seal: "bronze" | "silver" | "gold" | "animated";
                    params: {
                        [key: string]: string;
                    };
                    validUntil: string | null;
                }[];
                locked: {
                    id: string;
                    /** @enum {string} */
                    seal: "bronze" | "silver" | "gold" | "animated";
                }[];
            };
            pins: string[];
        };
        NewBadgesResponse: {
            badges: {
                ref: string;
                badge: string;
                scope: string;
                params: {
                    [key: string]: string;
                };
                grade: number;
                at: string;
            }[];
        };
        PublicBadgesResponse: {
            badges: {
                ref: string;
                badge: string;
                family: string;
                grade: number;
                params: {
                    [key: string]: string;
                };
            }[];
            tier: {
                grade: number;
                count: number;
            };
        };
        SeasonRecapResponse: {
            enabled: boolean;
            recap: {
                season: number;
                shouldShow: boolean;
                open: boolean;
                opensAt: string | null;
                closesAt: string | null;
                seasonFrom: string;
                seasonDays: number;
                playersRounded: number;
                days: number;
                plays: number;
                tier: string | null;
                rp: number | null;
                story: {
                    days: number[];
                    plays: number;
                    games: number;
                    top: {
                        game: string;
                        plays: number;
                    }[];
                    streak: {
                        len: number;
                        from: number;
                        to: number;
                    };
                    bigDay: {
                        day: number;
                        plays: number;
                    };
                    topDaysPct: number;
                    topPlaysPct: number;
                    qm: {
                        matches: number;
                        wins: number;
                        goals: number;
                        correct: number;
                        ms: number | null;
                    } | null;
                    hours: number | null;
                    favHour: number | null;
                    favDow: number | null;
                    rival: {
                        player: {
                            /** Format: uuid */
                            userId: string | null;
                            nickname: string | null;
                            country: string | null;
                            avatar: {
                                [key: string]: unknown;
                            } | null;
                            private: boolean;
                        };
                        n: number;
                        w: number;
                        l: number;
                    } | null;
                } | null;
                awards: {
                    award: string;
                    /** @enum {string} */
                    group: "everyone" | "trophy" | "game" | "medal";
                    scope: string;
                    params: {
                        [key: string]: string | number;
                    };
                }[];
                tots: {
                    slot: string;
                    game: string;
                    gameRank: number;
                    params: {
                        [key: string]: string | number;
                    };
                } | null;
                boardTrophies: {
                    /** Format: uuid */
                    id: string;
                    eventSlug: string;
                    place: number;
                }[];
            } | null;
        };
        SeasonHonoursResponse: {
            enabled: boolean;
            hidden: boolean;
            seasons: {
                season: number;
                from: string;
                to: string;
                awards: {
                    award: string;
                    /** @enum {string} */
                    group: "everyone" | "trophy" | "game" | "medal";
                    scope: string;
                    params: {
                        [key: string]: string | number;
                    };
                }[];
                tots: {
                    slot: string;
                    game: string;
                    gameRank: number;
                    params: {
                        [key: string]: string | number;
                    };
                } | null;
            }[];
        };
        SeasonTeamResponse: {
            season: number;
            spots: {
                slot: string;
                game: string;
                gameRank: number;
                params: {
                    [key: string]: string | number;
                };
                player: {
                    /** Format: uuid */
                    userId: string | null;
                    nickname: string | null;
                    country: string | null;
                    avatar: {
                        [key: string]: unknown;
                    } | null;
                    private: boolean;
                };
            }[];
        };
        RoadToGoalStateResponse: {
            /** Format: uuid */
            round_id: string;
            /** @enum {string} */
            status: "active" | "cashed" | "lost" | "completed";
            /** @enum {string} */
            phase: "question" | "decision" | "settled";
            state_version: number;
            stake_coins: 10 | 25 | 50;
            cleared_zones: number;
            /** @enum {number} */
            total_zones: 11;
            current_multiplier_bp: number;
            next_multiplier_bp: number | null;
            current_return_coins: number;
            next_return_coins: number | null;
            zone_multipliers_bp: number[];
            /** Format: uuid */
            calibration_version_id: string | null;
            /** @enum {number|null} */
            commitment_version: 3 | null;
            commit_hash: string | null;
            rules_manifest_hash: string | null;
            question_set_hash: string | null;
            client_seed: string | null;
            server_seed: string | null;
            auto_cashout_zone: number | null;
            /** Format: date-time */
            decision_deadline_at: string | null;
            settlement_reason: string | null;
            question: {
                /** Format: uuid */
                question_id: string;
                zone: number;
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard";
                prompt: {
                    [key: string]: string;
                };
                image: {
                    /** Format: uri */
                    url: string;
                    width: number;
                    height: number;
                    aspect_ratio?: string;
                } | null;
                options: {
                    id: string;
                    text: {
                        [key: string]: string;
                    };
                }[];
                duration_ms: number;
                /** Format: date-time */
                deadline_at: string;
                expected_accuracy_bp: number;
                target_survival_bp: number;
                correct_survival_bp: number;
                wrong_survival_bp: number;
            } | null;
            payout_coins: number | null;
            /** Format: date-time */
            server_now: string;
        };
        RoadToGoalCommitmentResponse: {
            /** Format: uuid */
            commitment_id: string;
            /** @enum {number} */
            commitment_version: 3;
            /** Format: uuid */
            calibration_version_id: string;
            stake_coins: 10 | 25 | 50;
            auto_cashout_zone: number | null;
            commit_hash: string;
            rules_manifest: {
                /** @enum {string} */
                game: "road-to-goal";
                /** @enum {number} */
                version: 3;
                fairnessVersion: number;
                targetRtpBp: number;
                desiredSkillGapBp: number;
                minimumAccuracyBp: number;
                maximumAccuracyBp: number;
                minimumSurvivalBp: number;
                maximumSurvivalBp: number;
                multiplierLadderBp: number[];
                difficulties: ("easy" | "medium" | "hard")[];
                zoneAccuracyPriorsBp: number[];
                /** @enum {string} */
                timeoutTreatment: "gameplay_incorrect_editorial_separate";
            };
            rules_manifest_hash: string;
            question_set_hash: string;
            question_hashes: string[];
            /** Format: date-time */
            expires_at: string;
            /** Format: date-time */
            server_now: string;
        };
        RoadToGoalAnswerResponse: {
            /** @enum {string} */
            outcome: "correct" | "wrong" | "late";
            correct_option_id: string;
            survived: boolean;
            expected_accuracy_bp: number;
            target_survival_bp: number;
            correct_survival_bp: number;
            wrong_survival_bp: number;
            applied_survival_bp: number;
            roll_bp: number;
            state: {
                /** Format: uuid */
                round_id: string;
                /** @enum {string} */
                status: "active" | "cashed" | "lost" | "completed";
                /** @enum {string} */
                phase: "question" | "decision" | "settled";
                state_version: number;
                stake_coins: 10 | 25 | 50;
                cleared_zones: number;
                /** @enum {number} */
                total_zones: 11;
                current_multiplier_bp: number;
                next_multiplier_bp: number | null;
                current_return_coins: number;
                next_return_coins: number | null;
                zone_multipliers_bp: number[];
                /** Format: uuid */
                calibration_version_id: string | null;
                /** @enum {number|null} */
                commitment_version: 3 | null;
                commit_hash: string | null;
                rules_manifest_hash: string | null;
                question_set_hash: string | null;
                client_seed: string | null;
                server_seed: string | null;
                auto_cashout_zone: number | null;
                /** Format: date-time */
                decision_deadline_at: string | null;
                settlement_reason: string | null;
                question: {
                    /** Format: uuid */
                    question_id: string;
                    zone: number;
                    /** @enum {string} */
                    difficulty: "easy" | "medium" | "hard";
                    prompt: {
                        [key: string]: string;
                    };
                    image: {
                        /** Format: uri */
                        url: string;
                        width: number;
                        height: number;
                        aspect_ratio?: string;
                    } | null;
                    options: {
                        id: string;
                        text: {
                            [key: string]: string;
                        };
                    }[];
                    duration_ms: number;
                    /** Format: date-time */
                    deadline_at: string;
                    expected_accuracy_bp: number;
                    target_survival_bp: number;
                    correct_survival_bp: number;
                    wrong_survival_bp: number;
                } | null;
                payout_coins: number | null;
                /** Format: date-time */
                server_now: string;
            };
        };
        RoadToGoalProofResponse: {
            /** @enum {number} */
            version: 3;
            /** Format: uuid */
            round_id: string;
            /** Format: uuid */
            calibration_version_id: string | null;
            /** @enum {number} */
            commitment_version: 3;
            commit_hash: string;
            rules_manifest: {
                /** @enum {string} */
                game: "road-to-goal";
                /** @enum {number} */
                version: 3;
                fairnessVersion: number;
                targetRtpBp: number;
                desiredSkillGapBp: number;
                minimumAccuracyBp: number;
                maximumAccuracyBp: number;
                minimumSurvivalBp: number;
                maximumSurvivalBp: number;
                multiplierLadderBp: number[];
                difficulties: ("easy" | "medium" | "hard")[];
                zoneAccuracyPriorsBp: number[];
                /** @enum {string} */
                timeoutTreatment: "gameplay_incorrect_editorial_separate";
            };
            rules_manifest_hash: string;
            question_set_hash: string;
            question_hashes: string[];
            stake_coins: 10 | 25 | 50;
            auto_cashout_zone: number | null;
            question_set: {
                zone: number;
                commitment_salt: string;
                /** Format: uuid */
                question_id: string;
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard";
                prompt: {
                    [key: string]: string;
                };
                image: {
                    /** Format: uri */
                    url: string;
                    width: number;
                    height: number;
                    aspect_ratio?: string;
                } | null;
                options: {
                    id: string;
                    text: {
                        [key: string]: string;
                    };
                }[];
                correct_option_id: string;
                expected_accuracy_bp: number;
                /** @enum {string} */
                calibration_source: "difficulty_prior" | "ranked" | "blended" | "road";
            }[];
            server_seed: string;
            client_seed: string;
            /** @enum {string} */
            status: "cashed" | "lost" | "completed";
            payout_coins: number;
            cleared_zones: number;
            zones: {
                zone: number;
                /** Format: uuid */
                question_id: string;
                answer_option_id: string | null;
                correct_option_id: string;
                /** @enum {string} */
                outcome: "correct" | "wrong" | "late";
                expected_accuracy_bp: number;
                target_survival_bp: number;
                correct_survival_bp: number;
                wrong_survival_bp: number;
                applied_survival_bp: number;
                roll_bp: number;
                survived: boolean;
            }[];
        };
        ProgressionResponse: {
            level: number;
            totalXp: number;
            currentLevelXp: number;
            xpForNextLevel: number;
            progressPct: number;
        };
        UserResponse: {
            /** Format: uuid */
            id: string;
            /** Format: email */
            email: string | null;
            phone_number: string | null;
            /** Format: date-time */
            phone_verified_at: string | null;
            /** @enum {string} */
            role: "admin" | "user" | "partner_staff";
            nickname: string | null;
            country: string | null;
            /** Format: uri */
            avatar_url: string | null;
            avatar_customization: {
                skin?: string;
                jersey?: string;
                hair?: string;
                glasses?: string;
                facialHair?: string;
                headwear?: string;
                earwear?: string;
                frame?: string;
                shorts?: string;
                socks?: string;
                boots?: string;
                /** @enum {string} */
                hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
            } | null;
            favorite_club: string | null;
            preferred_language: string | null;
            onboarding_complete: boolean;
            progression: components["schemas"]["ProgressionResponse"];
            /** Format: date-time */
            created_at: string;
            nickname_changes_remaining?: number;
            nickname_changes_total?: number;
            /** Format: date-time */
            nickname_next_change_at?: string | null;
        };
        PublicProfileResponse: {
            /** Format: uuid */
            id: string;
            nickname: string | null;
            /** Format: uri */
            avatarUrl: string | null;
            avatarCustomization: {
                skin?: string;
                jersey?: string;
                hair?: string;
                glasses?: string;
                facialHair?: string;
                headwear?: string;
                earwear?: string;
                frame?: string;
                shorts?: string;
                socks?: string;
                boots?: string;
                /** @enum {string} */
                hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
            } | null;
            country: string | null;
            favoriteClub: string | null;
            progression: components["schemas"]["ProgressionResponse"];
            ranked: components["schemas"]["RankedProfileResponse"] | null;
            stats: components["schemas"]["StatsSummaryResponse"];
            headToHead: components["schemas"]["HeadToHeadResponse"] | null;
            globalRank: {
                rank: number;
                total: number;
            } | null;
            countryRank: {
                rank: number;
                total: number;
            } | null;
            previousNicknames: {
                nickname: string;
                /** Format: date-time */
                changedAt: string;
            }[];
            cardAnimation?: string | null;
            boards?: {
                ticTacToe: {
                    rank: number;
                    total: number;
                    points: number;
                } | null;
                auction: {
                    rank: number;
                    total: number;
                    points: number;
                } | null;
            };
            flair?: {
                frame: {
                    item: string;
                    /** @enum {string} */
                    kind: "store" | "wl" | "season";
                    stamp: {
                        ref: string;
                        /** @enum {string} */
                        kind: "wl" | "season";
                        params: {
                            [key: string]: string | number;
                        };
                    } | null;
                } | null;
                title: {
                    id: string;
                    /** @enum {string} */
                    seal: "bronze" | "silver" | "gold" | "animated";
                    params: {
                        [key: string]: string;
                    };
                    validUntil: string | null;
                } | null;
                pins: {
                    ref: string;
                    badge: string;
                    family: string;
                    grade: number;
                    params: {
                        [key: string]: string;
                    };
                }[];
                stadium?: string | null;
                ball?: string;
            } | null;
        };
        AccountDeletionResponse: {
            /** Format: date-time */
            deletionRequestedAt: string;
            /** Format: date-time */
            pendingDeletionAt: string;
        };
        AchievementsResponse: {
            achievements: {
                id: string;
                title: {
                    [key: string]: string;
                };
                description: {
                    [key: string]: string;
                };
                icon: string;
                unlocked: boolean;
                progress: number;
                target: number;
                /** Format: date-time */
                unlockedAt: string | null;
            }[];
        };
        AdminUsersListResponse: {
            items: {
                /** Format: uuid */
                id: string;
                email: string | null;
                nickname: string | null;
                country: string | null;
                /** Format: uri */
                avatar_url: string | null;
                total_xp: number;
                level: number;
                rp: number | null;
                tier: string | null;
                /** @enum {string|null} */
                placement_status: "unplaced" | "in_progress" | "placed" | null;
                game_ranks: {
                    kickoff: {
                        rp: number | null;
                        placement_played: number;
                        placed: boolean;
                    };
                    tic_tac_toe: {
                        rp: number | null;
                        placement_played: number;
                        placed: boolean;
                    };
                    auction: {
                        rp: number | null;
                        placement_played: number;
                        placed: boolean;
                    };
                } | null;
                coins: number;
                /** @description Deprecated: always 0. Tickets were removed; kept only for admin clients that still read it. */
                tickets: number;
                /** Format: date-time */
                created_at: string;
                is_banned: boolean;
            }[];
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
        AdminProgressionResult: {
            /** Format: uuid */
            userId: string;
            total_xp: number;
            level: number;
            rp: number | null;
            tier: string | null;
            game_ranks: {
                kickoff: {
                    rp: number | null;
                    placement_played: number;
                    placed: boolean;
                };
                tic_tac_toe: {
                    rp: number | null;
                    placement_played: number;
                    placed: boolean;
                };
                auction: {
                    rp: number | null;
                    placement_played: number;
                    placed: boolean;
                };
            } | null;
        };
        AdminUserTotalResponse: {
            registered: number;
            guestsPlayed: number;
            converters: number;
            tableDerby?: number;
            total: number;
        };
        FriendsResponse: {
            friends: {
                /** Format: uuid */
                id: string;
                nickname: string | null;
                /** Format: uri */
                avatarUrl: string | null;
                avatarCustomization: {
                    skin?: string;
                    jersey?: string;
                    hair?: string;
                    glasses?: string;
                    facialHair?: string;
                    headwear?: string;
                    earwear?: string;
                    frame?: string;
                    shorts?: string;
                    socks?: string;
                    boots?: string;
                    /** @enum {string} */
                    hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
                } | null;
                ballId?: string;
                level: number;
                pendingDeletion: boolean;
                ranked: {
                    rp: number;
                    /** @enum {string} */
                    tier: "Academy" | "Youth Prospect" | "Reserve" | "Bench" | "Rotation" | "Starting11" | "Key Player" | "Captain" | "World-Class" | "Legend" | "GOAT";
                    /** @enum {string} */
                    placementStatus: "unplaced" | "in_progress" | "placed";
                    placementPlayed: number;
                    placementRequired: number;
                    placementWins: number;
                    currentWinStreak: number;
                    /** Format: date-time */
                    lastRankedMatchAt: string | null;
                } | null;
                /** @enum {string} */
                friendStatus: "friends";
            }[];
        };
        FriendRequestsResponse: {
            incoming: {
                /** Format: uuid */
                requestId: string;
                /** Format: date-time */
                createdAt: string;
                user: {
                    /** Format: uuid */
                    id: string;
                    nickname: string | null;
                    /** Format: uri */
                    avatarUrl: string | null;
                    avatarCustomization: {
                        skin?: string;
                        jersey?: string;
                        hair?: string;
                        glasses?: string;
                        facialHair?: string;
                        headwear?: string;
                        earwear?: string;
                        frame?: string;
                        shorts?: string;
                        socks?: string;
                        boots?: string;
                        /** @enum {string} */
                        hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
                    } | null;
                    ballId?: string;
                    level: number;
                    pendingDeletion: boolean;
                    ranked: {
                        rp: number;
                        /** @enum {string} */
                        tier: "Academy" | "Youth Prospect" | "Reserve" | "Bench" | "Rotation" | "Starting11" | "Key Player" | "Captain" | "World-Class" | "Legend" | "GOAT";
                        /** @enum {string} */
                        placementStatus: "unplaced" | "in_progress" | "placed";
                        placementPlayed: number;
                        placementRequired: number;
                        placementWins: number;
                        currentWinStreak: number;
                        /** Format: date-time */
                        lastRankedMatchAt: string | null;
                    } | null;
                    /** @enum {string} */
                    friendStatus: "pending_sent" | "pending_received";
                };
            }[];
            outgoing: {
                /** Format: uuid */
                requestId: string;
                /** Format: date-time */
                createdAt: string;
                user: {
                    /** Format: uuid */
                    id: string;
                    nickname: string | null;
                    /** Format: uri */
                    avatarUrl: string | null;
                    avatarCustomization: {
                        skin?: string;
                        jersey?: string;
                        hair?: string;
                        glasses?: string;
                        facialHair?: string;
                        headwear?: string;
                        earwear?: string;
                        frame?: string;
                        shorts?: string;
                        socks?: string;
                        boots?: string;
                        /** @enum {string} */
                        hairColor?: "natural" | "platinum" | "ginger" | "silver" | "blue_tips" | "pink_streaks";
                    } | null;
                    ballId?: string;
                    level: number;
                    pendingDeletion: boolean;
                    ranked: {
                        rp: number;
                        /** @enum {string} */
                        tier: "Academy" | "Youth Prospect" | "Reserve" | "Bench" | "Rotation" | "Starting11" | "Key Player" | "Captain" | "World-Class" | "Legend" | "GOAT";
                        /** @enum {string} */
                        placementStatus: "unplaced" | "in_progress" | "placed";
                        placementPlayed: number;
                        placementRequired: number;
                        placementWins: number;
                        currentWinStreak: number;
                        /** Format: date-time */
                        lastRankedMatchAt: string | null;
                    } | null;
                    /** @enum {string} */
                    friendStatus: "pending_sent" | "pending_received";
                };
            }[];
            incomingCount: number;
        };
        CreateFriendRequestResponse: {
            /** Format: uuid */
            requestId: string;
            /** @enum {string} */
            status: "pending";
        };
        FriendActionResponse: {
            /** @enum {boolean} */
            success: true;
        };
        ObjectivesResponse: {
            daily: {
                /** Format: date-time */
                periodStart: string;
                /** Format: date-time */
                periodEnd: string;
                completedCount: number;
                totalCount: number;
                objectives: {
                    id: string;
                    /** @enum {string} */
                    periodType: "daily" | "weekly";
                    title: {
                        [key: string]: string;
                    };
                    description: {
                        [key: string]: string;
                    };
                    icon: string;
                    progress: number;
                    target: number;
                    completed: boolean;
                    rewarded: boolean;
                    /** Format: date-time */
                    completedAt: string | null;
                    /** Format: date-time */
                    rewardedAt: string | null;
                    rewardCoins: number;
                    rewardXp: number;
                    metadata?: {
                        /** Format: uuid */
                        leadingCategoryId?: string;
                        leadingCategoryName?: string;
                        categoryProgress?: {
                            [key: string]: number;
                        };
                    };
                }[];
            };
            weekly: {
                /** Format: date-time */
                periodStart: string;
                /** Format: date-time */
                periodEnd: string;
                completedCount: number;
                totalCount: number;
                objectives: {
                    id: string;
                    /** @enum {string} */
                    periodType: "daily" | "weekly";
                    title: {
                        [key: string]: string;
                    };
                    description: {
                        [key: string]: string;
                    };
                    icon: string;
                    progress: number;
                    target: number;
                    completed: boolean;
                    rewarded: boolean;
                    /** Format: date-time */
                    completedAt: string | null;
                    /** Format: date-time */
                    rewardedAt: string | null;
                    rewardCoins: number;
                    rewardXp: number;
                    metadata?: {
                        /** Format: uuid */
                        leadingCategoryId?: string;
                        leadingCategoryName?: string;
                        categoryProgress?: {
                            [key: string]: number;
                        };
                    };
                }[];
            };
        };
        CategoryResponse: {
            /** Format: uuid */
            id: string;
            slug: string;
            /** Format: uuid */
            parent_id: string | null;
            name: components["schemas"]["I18nField"];
            description: components["schemas"]["I18nField"] & unknown;
            icon: string | null;
            /** Format: uri */
            image_url: string | null;
            is_active: boolean;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            updated_at: string;
        };
        DeleteCategoryResult: {
            /** @enum {string} */
            action: "deleted" | "archived";
            /** @enum {string} */
            entity_type: "category";
            /** Format: uuid */
            entity_id: string;
            message: string;
            archived_questions?: number;
        };
        PaginatedCategoriesResponse: {
            data: components["schemas"]["CategoryResponse"][];
            page: number;
            limit: number;
            total: number;
            total_pages: number;
        };
        CategoryDependenciesResponse: {
            children: {
                /** Format: uuid */
                id: string;
                name: components["schemas"]["I18nField"];
                slug: string;
            }[];
            questions: {
                /** Format: uuid */
                id: string;
                prompt: components["schemas"]["I18nField"];
                type: string;
                difficulty: string;
            }[];
            featured: boolean;
        };
        FeaturedCategoryResponse: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            category_id: string;
            sort_order: number;
            /** Format: date-time */
            created_at: string;
            category: components["schemas"]["CategoryResponse"];
        };
        QuestionPayload: {
            /** @enum {string} */
            type: "mcq_single";
            options: {
                id: string;
                text: components["schemas"]["I18nField"];
                is_correct: boolean;
            }[];
        } | {
            /** @enum {string} */
            type: "true_false";
            options: ({
                /** @enum {string} */
                id: "true";
                text: components["schemas"]["I18nField"];
                is_correct: boolean;
            } | {
                /** @enum {string} */
                id: "false";
                text: components["schemas"]["I18nField"];
                is_correct: boolean;
            })[];
        } | {
            /** @enum {string} */
            type: "imposter_multi_select";
            options: {
                id: string;
                text: components["schemas"]["I18nField"];
                is_correct: boolean;
            }[];
        } | {
            /** @enum {string} */
            type: "input_text";
            accepted_answers: components["schemas"]["I18nField"][];
            case_sensitive: boolean;
        } | {
            /** @enum {string} */
            type: "countdown_list";
            prompt: components["schemas"]["I18nField"];
            answer_groups: {
                id: string;
                display: components["schemas"]["I18nField"];
                accepted_answers: string[];
            }[];
        } | {
            /** @enum {string} */
            type: "clue_chain";
            display_answer: components["schemas"]["I18nField"];
            accepted_answers: string[];
            clues: {
                /** @enum {string} */
                type: "text" | "emoji";
                content: components["schemas"]["I18nField"];
            }[];
        } | {
            /** @enum {string} */
            type: "put_in_order";
            prompt: components["schemas"]["I18nField"];
            /** @enum {string} */
            direction: "asc" | "desc";
            items: {
                id: string;
                label: components["schemas"]["I18nField"];
                details?: components["schemas"]["I18nField"] & unknown;
                emoji?: string | null;
                sort_value: number;
                value?: number;
                source?: string;
            }[];
        } | {
            /** @enum {string} */
            type: "career_path";
            clubs: components["schemas"]["I18nField"][];
            display_answer: components["schemas"]["I18nField"];
            accepted_answers: string[];
        } | {
            /** @enum {string} */
            type: "high_low";
            stat_label: components["schemas"]["I18nField"];
            matchups: {
                id: string;
                left_name: components["schemas"]["I18nField"];
                left_value: number;
                right_name: components["schemas"]["I18nField"];
                right_value: number;
            }[];
        } | {
            /** @enum {string} */
            type: "football_logic";
            /** Format: uri */
            image_a_url: string;
            /** Format: uri */
            image_b_url: string;
            display_answer: components["schemas"]["I18nField"];
            accepted_answers: string[];
            prompt?: components["schemas"]["I18nField"];
            explanation?: components["schemas"]["I18nField"] & unknown;
        } | {
            /** @enum {string} */
            type: "missing_xi";
            team: components["schemas"]["I18nField"];
            opponent: components["schemas"]["I18nField"];
            match_label: components["schemas"]["I18nField"];
            formation: string;
            score?: string | null;
            season?: number | null;
            slots: {
                id: string;
                position: string;
                number: number | null;
                x: number;
                y: number;
                name: components["schemas"]["I18nField"];
                accepted_answers: string[];
            }[];
        } | {
            /** @enum {string} */
            type: "pass_chain";
            start_tm_id: number;
            target_tm_id: number;
            par: number;
            bridges?: number | null;
            solution: {
                tm_id: number;
                /** @enum {string} */
                kind?: "club" | "manager";
                via: components["schemas"]["I18nField"];
            }[];
        } | {
            /** @enum {string} */
            type: "stat_sniper";
            kind: string;
            prompt: components["schemas"]["I18nField"];
            unit: components["schemas"]["I18nField"];
            value: number;
            min: number;
            max: number;
            step: number;
            source?: {
                [key: string]: unknown;
            } | null;
        };
        QuestionResponse: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            category_id: string;
            /** @enum {string} */
            type: "mcq_single" | "true_false" | "input_text" | "countdown_list" | "clue_chain" | "put_in_order" | "imposter_multi_select" | "career_path" | "high_low" | "football_logic" | "missing_xi" | "pass_chain" | "stat_sniper";
            /** @enum {string} */
            difficulty: "easy" | "medium" | "hard";
            /** @enum {string} */
            status: "draft" | "published" | "archived";
            /** @enum {string} */
            visibility: "public" | "wl_private";
            prompt: components["schemas"]["I18nField"];
            explanation: components["schemas"]["I18nField"] & unknown;
            payload: components["schemas"]["QuestionPayload"] | null;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            updated_at: string;
        };
        DeleteQuestionResult: {
            /** @enum {string} */
            action: "deleted" | "archived";
            /** @enum {string} */
            entity_type: "question";
            /** Format: uuid */
            entity_id: string;
            message: string;
        };
        PaginatedQuestionsResponse: {
            data: components["schemas"]["QuestionResponse"][];
            page: number;
            limit: number;
            total: number;
            total_pages: number;
        };
        BulkCreateResponse: {
            total: number;
            successful: number;
            failed: number;
            created: components["schemas"]["QuestionResponse"][];
            errors: {
                index: number;
                question?: unknown;
                error: string;
            }[];
        };
        CategorySummary: {
            /** Format: uuid */
            id: string;
            name: string;
        };
        DuplicateGroup: {
            id: string;
            /** @enum {string} */
            type: "cross_category" | "same_category";
            prompt: string;
            count: number;
            questions: components["schemas"]["QuestionResponse"][];
            categories: components["schemas"]["CategorySummary"][];
        };
        DuplicatesResponse: {
            total_groups: number;
            groups: components["schemas"]["DuplicateGroup"][];
        };
        DuplicateQuestionInfo: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            category_id: string;
            category_name: components["schemas"]["I18nField"];
            /** Format: date-time */
            created_at: string;
        };
        CheckDuplicatesResponse: {
            duplicates: {
                index: number;
                prompt: components["schemas"]["I18nField"];
                existingQuestions: components["schemas"]["DuplicateQuestionInfo"][];
            }[];
        };
        DailyChallengeMetadata: {
            /** @enum {string} */
            challengeType: "moneyDrop" | "trueFalse" | "clues" | "countdown" | "putInOrder" | "imposter" | "careerPath" | "highLow" | "footballLogic" | "fifaCards" | "cardDetective" | "missingXi" | "passChain" | "statSniper";
            title: string;
            description: string;
            /** @enum {string} */
            iconToken: "dollarSign" | "checkCircle" | "lightbulb" | "timer" | "list" | "users" | "route" | "trendingUp" | "image" | "cards";
            coinReward: number;
            xpReward: number;
            showOnHome: boolean;
            completedToday: boolean;
            availableToday: boolean;
        };
        DailyChallengeSettings: {
            /** @default [] */
            categoryIds: string[];
            questionCount: number;
            secondsPerQuestion: number;
            startingMoney: number;
            /** @enum {string} */
            challengeType: "moneyDrop";
        } | {
            /** @default [] */
            categoryIds: string[];
            questionCount: number;
            secondsPerQuestion: number;
            /** @enum {string} */
            challengeType: "trueFalse";
        } | {
            /** @default [] */
            categoryIds: string[];
            roundCount: number;
            secondsPerRound: number;
            /** @enum {string} */
            challengeType: "countdown";
        } | {
            /** @default [] */
            categoryIds: string[];
            questionCount: number;
            secondsPerClueStep: number;
            /** @enum {string} */
            challengeType: "clues";
        } | {
            /** @default [] */
            categoryIds: string[];
            roundCount: number;
            itemsPerRound: number;
            /** @enum {string} */
            challengeType: "putInOrder";
        } | {
            /** @default [] */
            categoryIds: string[];
            questionCount: number;
            secondsPerQuestion: number;
            /** @enum {string} */
            challengeType: "imposter";
        } | {
            /** @default [] */
            categoryIds: string[];
            questionCount: number;
            secondsPerQuestion: number;
            /** @enum {string} */
            challengeType: "careerPath";
        } | {
            /** @default [] */
            categoryIds: string[];
            roundCount: number;
            secondsPerRound: number;
            /** @enum {string} */
            challengeType: "highLow";
        } | {
            /** @default [] */
            categoryIds: string[];
            questionCount: number;
            secondsPerQuestion: number;
            /** @enum {string} */
            challengeType: "footballLogic";
        } | {
            /** @default [] */
            categoryIds: string[];
            cardCount: number;
            /** @enum {string} */
            challengeType: "fifaCards";
        } | {
            /** @default [] */
            categoryIds: string[];
            cardCount: number;
            /** @enum {string} */
            challengeType: "cardDetective";
        } | {
            /** @default [] */
            categoryIds: string[];
            squadCount: number;
            secondsPerSquad: number;
            /** @enum {string} */
            challengeType: "missingXi";
        } | {
            /** @default [] */
            categoryIds: string[];
            puzzleCount: number;
            secondsPerPuzzle: number;
            /** @enum {string} */
            challengeType: "passChain";
        } | {
            /** @default [] */
            categoryIds: string[];
            questionCount: number;
            secondsPerQuestion: number;
            /** @enum {string} */
            challengeType: "statSniper";
        };
        AdminDailyChallengeCategoryOption: {
            /** Format: uuid */
            id: string;
            slug: string;
            name: {
                [key: string]: string;
            };
            questionCount: number;
            easyCount: number;
            mediumCount: number;
            hardCount: number;
        };
        DailyChallengeSessionResponse: {
            /** @enum {string} */
            challengeType: "moneyDrop";
            title: string;
            description: string;
            questionCount: number;
            secondsPerQuestion: number;
            startingMoney: number;
            personalBest?: number | null;
            questions: {
                /** Format: uuid */
                id: string;
                category: string;
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard";
                prompt: string;
                options: string[];
                correctAnswerIndex: number;
                clue: string | null;
            }[];
        } | {
            /** @enum {string} */
            challengeType: "trueFalse";
            title: string;
            description: string;
            questionCount: number;
            secondsPerQuestion: number;
            questions: {
                /** Format: uuid */
                id: string;
                category: string;
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard";
                prompt: string;
                trueLabel: string;
                falseLabel: string;
                correctAnswer: boolean;
            }[];
        } | {
            /** @enum {string} */
            challengeType: "countdown";
            title: string;
            description: string;
            roundCount: number;
            secondsPerRound: number;
            personalBest?: number | null;
            rounds: {
                /** Format: uuid */
                id: string;
                category: string;
                prompt: string;
                answerGroups: {
                    id: string;
                    display: string;
                    acceptedAnswers: string[];
                }[];
            }[];
        } | {
            /** @enum {string} */
            challengeType: "clues";
            title: string;
            description: string;
            questionCount: number;
            secondsPerClueStep: number;
            questions: {
                /** Format: uuid */
                id: string;
                category: string;
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard";
                displayAnswer: string;
                acceptedAnswers: string[];
                clues: {
                    /** @enum {string} */
                    type: "text" | "emoji";
                    content: string;
                }[];
            }[];
        } | {
            /** @enum {string} */
            challengeType: "putInOrder";
            title: string;
            description: string;
            roundCount: number;
            itemsPerRound: number;
            rounds: {
                /** Format: uuid */
                id: string;
                category: string;
                prompt: string;
                /** @enum {string} */
                direction: "asc" | "desc";
                items: {
                    id: string;
                    label: string;
                    details: string | null;
                    emoji: string | null;
                    sortValue: number;
                }[];
            }[];
        } | {
            /** @enum {string} */
            challengeType: "imposter";
            title: string;
            description: string;
            questionCount: number;
            secondsPerQuestion: number;
            questions: {
                /** Format: uuid */
                id: string;
                category: string;
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard";
                prompt: string;
                options: {
                    id: string;
                    text: string;
                }[];
                correctOptionIds: string[];
            }[];
        } | {
            /** @enum {string} */
            challengeType: "careerPath";
            title: string;
            description: string;
            questionCount: number;
            secondsPerQuestion: number;
            questions: {
                /** Format: uuid */
                id: string;
                category: string;
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard";
                prompt: string;
                clubs: string[];
                clubMatchNames: string[];
                displayAnswer: string;
                acceptedAnswers: string[];
            }[];
        } | {
            /** @enum {string} */
            challengeType: "highLow";
            title: string;
            description: string;
            roundCount: number;
            secondsPerRound: number;
            rounds: {
                /** Format: uuid */
                id: string;
                category: string;
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard";
                prompt: string;
                statLabel: string;
                matchups: {
                    id: string;
                    leftName: string;
                    leftValue: number;
                    rightName: string;
                    rightValue: number;
                }[];
            }[];
        } | {
            /** @enum {string} */
            challengeType: "footballLogic";
            title: string;
            description: string;
            questionCount: number;
            secondsPerQuestion: number;
            questions: {
                /** Format: uuid */
                id: string;
                category: string;
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard";
                prompt: string | null;
                /** Format: uri */
                imageAUrl: string;
                /** Format: uri */
                imageBUrl: string;
                displayAnswer: string;
                acceptedAnswers: string[];
                explanation: string | null;
            }[];
        } | {
            /** @enum {string} */
            challengeType: "missingXi";
            title: string;
            description: string;
            squadCount: number;
            secondsPerSquad: number;
            squads: {
                /** Format: uuid */
                id: string;
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard";
                team: string;
                opponent: string;
                matchLabel: string;
                score: string | null;
                formation: string;
                slots: {
                    id: string;
                    position: string;
                    number: number | null;
                    x: number;
                    y: number;
                    name: string;
                    acceptedAnswers: string[];
                    imageUrl: string | null;
                }[];
            }[];
        } | {
            /** @enum {string} */
            challengeType: "passChain";
            title: string;
            description: string;
            puzzleCount: number;
            secondsPerPuzzle: number;
            puzzles: {
                /** Format: uuid */
                id: string;
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard";
                par: number;
                start: {
                    /** Format: uuid */
                    id: string;
                    name: string;
                    clubs: string[];
                    imageUrl: string | null;
                };
                target: {
                    /** Format: uuid */
                    id: string;
                    name: string;
                    clubs: string[];
                    imageUrl: string | null;
                };
                solution: {
                    player: {
                        /** Format: uuid */
                        id: string;
                        name: string;
                        clubs: string[];
                        imageUrl: string | null;
                    };
                    via: string;
                    /** @enum {string} */
                    kind: "club" | "manager";
                }[];
            }[];
        } | {
            /** @enum {string} */
            challengeType: "statSniper";
            title: string;
            description: string;
            questionCount: number;
            secondsPerQuestion: number;
            personalBest?: number | null;
            questions: {
                /** Format: uuid */
                id: string;
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard";
                kind: string;
                prompt: string;
                unit: string;
                value: number;
                min: number;
                max: number;
                step: number;
            }[];
        } | {
            /** @enum {string} */
            challengeType: "fifaCards";
            title: string;
            description: string;
            cardCount: number;
            pointsPerSolve: number;
            cards: {
                /** Format: uuid */
                id: string;
                edition: string;
                editionLabel: string;
                name: string;
                acceptedAnswers: string[];
                overall: number;
                position: string;
                nation: string;
                nationCode: string;
                league: string;
                club: string;
                /** @description League and club in the reader's language. */
                leagueName?: string;
                clubName?: string;
                stats: {
                    pac: number;
                    sho: number;
                    pas: number;
                    dri: number;
                    def: number;
                    phy: number;
                };
                faceUrl: string | null;
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard" | "veryHard";
            }[];
        } | {
            /** @enum {string} */
            challengeType: "cardDetective";
            title: string;
            description: string;
            cardCount: number;
            startCoins: number;
            clueCosts: {
                rating: number;
                position: number;
                nation: number;
                league: number;
                club: number;
                pac: number;
                sho: number;
                pas: number;
                dri: number;
                def: number;
                phy: number;
            };
            wrongGuessCost: number;
            cards: {
                /** Format: uuid */
                id: string;
                edition: string;
                editionLabel: string;
                name: string;
                acceptedAnswers: string[];
                overall: number;
                position: string;
                nation: string;
                nationCode: string;
                league: string;
                club: string;
                /** @description League and club in the reader's language. */
                leagueName?: string;
                clubName?: string;
                stats: {
                    pac: number;
                    sho: number;
                    pas: number;
                    dri: number;
                    def: number;
                    phy: number;
                };
                faceUrl: string | null;
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard" | "veryHard";
            }[];
        };
        CompleteDailyChallengeResponse: {
            /** @enum {string} */
            challengeType: "moneyDrop" | "trueFalse" | "clues" | "countdown" | "putInOrder" | "imposter" | "careerPath" | "highLow" | "footballLogic" | "fifaCards" | "cardDetective" | "missingXi" | "passChain" | "statSniper";
            /** @enum {boolean} */
            completedToday: true;
            coinsAwarded: number;
            streakBonusAwarded: number;
            dailyStreakDays: number;
            nextStreakBonusCoins: number;
            xpAwarded: number;
            wallet?: {
                coins: number;
                /** @description Deprecated: always 5. Kept only for clients cached before tickets were removed. */
                tickets: number;
            };
        };
        DailyComebackStateResponse: {
            projectedStreakDays: number;
            tomorrowBonusCoins: number;
            rewardEnabled: boolean;
            remindersEnabled: boolean;
            reminderScheduled: boolean;
            /** Format: date-time */
            reminderAt: string | null;
        };
        SetDailyComebackReminderResponse: {
            enabled: boolean;
            /** Format: date-time */
            reminderAt: string | null;
        };
        ResetDailyChallengeResponse: {
            /** @enum {string} */
            challengeType: "moneyDrop" | "trueFalse" | "clues" | "countdown" | "putInOrder" | "imposter" | "careerPath" | "highLow" | "footballLogic" | "fifaCards" | "cardDetective" | "missingXi" | "passChain" | "statSniper";
            /** @enum {boolean} */
            reset: true;
        };
        AdminDailyChallengeConfigResponse: {
            /** @enum {string} */
            challengeType: "moneyDrop" | "trueFalse" | "clues" | "countdown" | "putInOrder" | "imposter" | "careerPath" | "highLow" | "footballLogic" | "fifaCards" | "cardDetective" | "missingXi" | "passChain" | "statSniper";
            title: string;
            description: string;
            /** @enum {string} */
            iconToken: "dollarSign" | "checkCircle" | "lightbulb" | "timer" | "list" | "users" | "route" | "trendingUp" | "image" | "cards";
            coinReward: number;
            xpReward: number;
            showOnHome: boolean;
            completedToday: boolean;
            availableToday: boolean;
            settings: {
                /** @default [] */
                categoryIds: string[];
                questionCount: number;
                secondsPerQuestion: number;
                startingMoney: number;
                /** @enum {string} */
                challengeType: "moneyDrop";
            } | {
                /** @default [] */
                categoryIds: string[];
                questionCount: number;
                secondsPerQuestion: number;
                /** @enum {string} */
                challengeType: "trueFalse";
            } | {
                /** @default [] */
                categoryIds: string[];
                roundCount: number;
                secondsPerRound: number;
                /** @enum {string} */
                challengeType: "countdown";
            } | {
                /** @default [] */
                categoryIds: string[];
                questionCount: number;
                secondsPerClueStep: number;
                /** @enum {string} */
                challengeType: "clues";
            } | {
                /** @default [] */
                categoryIds: string[];
                roundCount: number;
                itemsPerRound: number;
                /** @enum {string} */
                challengeType: "putInOrder";
            } | {
                /** @default [] */
                categoryIds: string[];
                questionCount: number;
                secondsPerQuestion: number;
                /** @enum {string} */
                challengeType: "imposter";
            } | {
                /** @default [] */
                categoryIds: string[];
                questionCount: number;
                secondsPerQuestion: number;
                /** @enum {string} */
                challengeType: "careerPath";
            } | {
                /** @default [] */
                categoryIds: string[];
                roundCount: number;
                secondsPerRound: number;
                /** @enum {string} */
                challengeType: "highLow";
            } | {
                /** @default [] */
                categoryIds: string[];
                questionCount: number;
                secondsPerQuestion: number;
                /** @enum {string} */
                challengeType: "footballLogic";
            } | {
                /** @default [] */
                categoryIds: string[];
                cardCount: number;
                /** @enum {string} */
                challengeType: "fifaCards";
            } | {
                /** @default [] */
                categoryIds: string[];
                cardCount: number;
                /** @enum {string} */
                challengeType: "cardDetective";
            } | {
                /** @default [] */
                categoryIds: string[];
                squadCount: number;
                secondsPerSquad: number;
                /** @enum {string} */
                challengeType: "missingXi";
            } | {
                /** @default [] */
                categoryIds: string[];
                puzzleCount: number;
                secondsPerPuzzle: number;
                /** @enum {string} */
                challengeType: "passChain";
            } | {
                /** @default [] */
                categoryIds: string[];
                questionCount: number;
                secondsPerQuestion: number;
                /** @enum {string} */
                challengeType: "statSniper";
            };
            sortOrder: number;
            isActive: boolean;
            availableCategories: {
                /** Format: uuid */
                id: string;
                slug: string;
                name: {
                    [key: string]: string;
                };
                questionCount: number;
                easyCount: number;
                mediumCount: number;
                hardCount: number;
            }[];
        };
        ListNotificationsResponse: {
            items: {
                /** Format: uuid */
                id: string;
                /** @enum {string} */
                type: "points_adjustment" | "season_award" | "announcement" | "friend_request" | "weekend_league";
                title: {
                    [key: string]: string;
                };
                body: {
                    [key: string]: string;
                } | null;
                data: {
                    [key: string]: unknown;
                };
                /** Format: date-time */
                readAt: string | null;
                /** Format: date-time */
                createdAt: string;
            }[];
            unreadCount: number;
        };
        UnreadCountResponse: {
            unreadCount: number;
        };
        WlCurrentResponse: {
            tournament: {
                /** Format: uuid */
                id: string;
                week_key: string | null;
                /** @enum {string} */
                status: "scheduled" | "content_pending" | "ready" | "entry_open" | "entry_closed" | "checkin" | "game_live" | "break" | "qualifier_done" | "final_checkin" | "final_live" | "completed" | "cancelled" | "voided" | "paused";
                is_test: boolean;
                entry_opens_at: string | null;
                entry_closes_at: string | null;
                qualifier_starts_at: string | null;
                final_starts_at: string | null;
                registered_count: number;
                checked_in_count: number;
                launch_edition: boolean;
                qp_target: number;
                current_game_index: number;
                break_until_ms: number | null;
                spectator_delay_ms: number;
                server_now_ms: number;
                host_run: boolean;
                event_slug: string | null;
                scheduled_at: string | null;
                single_game: boolean;
                show_rounds: {
                    kind: string;
                    count: number;
                    title?: {
                        ka: string;
                        en: string;
                    };
                    cut?: {
                        keep_percent?: number;
                        keep_count?: number;
                    };
                }[] | null;
            } | null;
            you: {
                entered: boolean;
                /** @enum {string|null} */
                state: "entered" | "playing" | "eliminated" | "finalist" | "champion" | "no_show" | "withdrawn" | "disqualified" | "cancelled" | null;
                checked_in: boolean;
                final_checked_in: boolean;
                last_game_rank: number | null;
                qp: {
                    week_key: string | null;
                    points: number;
                    wins: number;
                    losses: number;
                    target: number;
                    qualified: boolean;
                };
                is_host: boolean;
            } | null;
        };
        WlQpResponse: {
            week_key: string | null;
            points: number;
            wins: number;
            losses: number;
            target: number;
            qualified: boolean;
        };
        WlEnterResponse: {
            entered: boolean;
            already_entered: boolean;
            /** @enum {string} */
            reason?: "ok" | "no_tournament" | "window_closed" | "not_qualified";
        };
        WlCheckinResponse: {
            checked_in: boolean;
            already_checked_in: boolean;
            /** @enum {string} */
            reason?: "ok" | "no_tournament" | "window_closed" | "not_entered" | "not_finalist";
        };
        OrshabatobaHistoryResponse: {
            next: {
                episode: number;
                event_date: string;
            };
            editions: {
                episode: number;
                event_date: string;
                players: number;
                podium: {
                    rank: number;
                    nickname: string | null;
                    avatar_url: string | null;
                    points: number;
                }[];
            }[];
        };
        OrshabatobaLeaderboardResponse: {
            episode: number;
            event_date: string;
            rows: {
                rank: number;
                nickname: string | null;
                avatar_url: string | null;
                points: number;
                is_you: boolean;
            }[];
        };
        WlHostStartResponse: {
            started: boolean;
            /** @enum {string} */
            reason: "ok" | "already_started" | "not_enough_players" | "not_open" | "questions_updating" | "questions_invalid" | "wrong_event";
            kickoff_at_ms: number | null;
            registered: number;
        };
        WlAdminTournamentRow: {
            [key: string]: unknown;
        };
        WlAdminTournamentsResponse: {
            tournaments: components["schemas"]["WlAdminTournamentRow"][];
        };
        WlAdminTournamentDetailResponse: {
            tournament: components["schemas"]["WlAdminTournamentRow"];
            registrants: {
                [key: string]: unknown;
            }[];
            entry_states: {
                state: string;
                n: number;
                bots: number;
            }[];
            current_game_index: number;
            board: {
                user_id: string;
                points: number;
                time_ms_total: number;
                rank: number;
                nickname: string | null;
                is_ai: boolean | null;
            }[];
            game_results: {
                [key: string]: unknown;
            }[];
            awards: {
                [key: string]: unknown;
            }[];
            stream: {
                head: number | null;
                pending: number;
                poisonish: number;
            } | null;
        };
        WlContentCheckResponse: {
            rows: {
                index: number;
                type: string;
                /** @enum {string} */
                status: "ready" | "warning" | "duplicate" | "played" | "error";
                issues: {
                    code: string;
                    message: string;
                    /** @enum {string} */
                    severity: "error" | "warning";
                }[];
                duplicate_of: {
                    /** Format: uuid */
                    question_id: string | null;
                    /** @enum {string} */
                    where: "pool" | "public" | "history" | "batch";
                    played: boolean;
                    week_key: string | null;
                    status: string | null;
                } | null;
                similar_to: {
                    /** Format: uuid */
                    question_id: string | null;
                    /** @enum {string} */
                    where: "pool" | "public" | "history" | "batch";
                    week_key: string | null;
                } | null;
                crests: {
                    club: string;
                    club_id: string | null;
                    logo_url: string | null;
                }[];
                image: {
                    ok: boolean;
                    url: string;
                    width: number | null;
                    height: number | null;
                    bytes: number | null;
                    content_type: string | null;
                    reason: string | null;
                } | null;
            }[];
            staging_configured: boolean;
            summary: {
                ready: number;
                warning: number;
                duplicate: number;
                played: number;
                error: number;
            };
        };
        WlContentImportResponse: {
            /** Format: uuid */
            batch_id: string;
            accepted: number;
        };
        WlContentBatch: {
            /** Format: uuid */
            id: string;
            created_at: string;
            /** Format: uuid */
            created_by: string | null;
            created_by_email: string | null;
            kind: string;
            note: string | null;
            /** @enum {string} */
            status: "processing" | "done" | "failed" | "undoing" | "undone";
            row_count: number;
            sync_to_staging: boolean;
            result: {
                [key: string]: unknown;
            } | null;
            error: string | null;
            undone_at: string | null;
            counts: {
                pending: number;
                created: number;
                translated: number;
                published: number;
                failed: number;
                deleted: number;
            };
        };
        WlContentBatchDetail: {
            /** Format: uuid */
            id: string;
            created_at: string;
            /** Format: uuid */
            created_by: string | null;
            created_by_email: string | null;
            kind: string;
            note: string | null;
            /** @enum {string} */
            status: "processing" | "done" | "failed" | "undoing" | "undone";
            row_count: number;
            sync_to_staging: boolean;
            result: {
                [key: string]: unknown;
            } | null;
            error: string | null;
            undone_at: string | null;
            counts: {
                pending: number;
                created: number;
                translated: number;
                published: number;
                failed: number;
                deleted: number;
            };
            rows: {
                row_index: number;
                /** Format: uuid */
                question_id: string | null;
                /** @enum {string} */
                state: "pending" | "created" | "translated" | "published" | "failed" | "deleted";
                error: string | null;
                summary: string;
                placements: {
                    week_key: string;
                    status: string;
                    game_index: number;
                    round_index: number | null;
                    question_index: number | null;
                    reserve_ordinal: number;
                    kind: string;
                }[];
                in_backup: boolean;
            }[];
            lineup: {
                /** Format: uuid */
                tournament_id: string;
                week_key: string;
                games: number[];
                at: string;
                slots: {
                    game_index: number;
                    round_index: number | null;
                    question_index: number | null;
                    reserve_ordinal: number;
                    kind: string;
                    /** @enum {string} */
                    origin: "upload" | "pool";
                    /** Format: uuid */
                    source_question_id: string;
                    summary: string;
                    current: boolean;
                }[];
            } | null;
        };
        WlContentRunway: {
            need_per_event: {
                [key: string]: number;
            };
            inventory: {
                type: string;
                difficulty: string;
                photo: boolean;
                fresh: number;
            }[];
            drawable: {
                kind: string;
                drawable: number;
                need: number;
                events_left: number;
            }[];
            fresh_events_left: {
                [key: string]: number;
            };
        };
        WlContentReseedResponse: {
            ok: boolean;
            inserted: number;
            previous_rows: number;
            shortages?: {
                [key: string]: {
                    need: number;
                    have: number;
                };
            };
            /** Format: uuid */
            reseed_id: string | null;
        };
        WlContentScheduleResponse: {
            ok: boolean;
            inserted: number;
            previous_rows: number;
            shortages?: {
                [key: string]: {
                    need: number;
                    have: number;
                };
            };
            /** Format: uuid */
            reseed_id: string | null;
            week_key: string;
            placed_main: number;
            placed_reserve: number;
            not_placed: number;
        };
        Announcement: {
            /** Format: uuid */
            id: string;
            title: {
                [key: string]: string;
            };
            body: {
                [key: string]: string;
            };
            /** @enum {string} */
            type: "update" | "info" | "event";
            isActive: boolean;
            /** Format: date-time */
            activeFrom: string | null;
            /** Format: date-time */
            activeTo: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        ListAnnouncementsResponse: {
            items: {
                /** Format: uuid */
                id: string;
                title: {
                    [key: string]: string;
                };
                body: {
                    [key: string]: string;
                };
                /** @enum {string} */
                type: "update" | "info" | "event";
                isActive: boolean;
                /** Format: date-time */
                activeFrom: string | null;
                /** Format: date-time */
                activeTo: string | null;
                /** Format: date-time */
                createdAt: string;
                /** Format: date-time */
                updatedAt: string;
            }[];
        };
        SubmitFeedbackResponse: {
            ok: boolean;
        };
        AuctionCardSummary: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            player_id: string;
            /** @enum {string} */
            position_group: "GK" | "DEF" | "MID" | "FWD";
            true_value_eur: number;
            starting_price_eur: number;
            /** @enum {string} */
            value_type: "current" | "peak" | "synthetic";
            /** @enum {string} */
            card_type: "normal" | "safe_star" | "bargain" | "trap" | "obscure_gem" | "lookalike_story" | "legend";
            /** @enum {string} */
            difficulty: "easy" | "medium" | "hard" | "expert";
            /** @enum {string} */
            status: "draft" | "needs_review" | "approved" | "published" | "rejected";
            generator_model: string | null;
            verifier_model: string | null;
            prompt_version: string | null;
            /** @enum {string} */
            verification_status: "passed" | "failed" | "needs_review";
            /** Format: date-time */
            published_at: string | null;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            updated_at: string;
            player: {
                /** Format: uuid */
                id: string;
                name: string;
                display_name: {
                    [key: string]: unknown;
                };
                nationality: string | null;
                nationality_code: string | null;
                /** @enum {string|null} */
                position_group: "GK" | "DEF" | "MID" | "FWD" | null;
                current_club: string | null;
                /** @enum {string} */
                active_status: "active" | "retired" | "legend" | "unknown";
                image_url: string | null;
                fame_score: number | null;
                /** @enum {string|null} */
                fame_bucket: "superstar" | "known" | "niche" | "obscure" | "legend" | null;
                /** @enum {string} */
                data_quality_status: "pending" | "usable" | "needs_review" | "rejected";
            };
            clue_count: number;
        };
        AuctionCardDetail: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            player_id: string;
            /** @enum {string} */
            position_group: "GK" | "DEF" | "MID" | "FWD";
            true_value_eur: number;
            starting_price_eur: number;
            /** @enum {string} */
            value_type: "current" | "peak" | "synthetic";
            /** @enum {string} */
            card_type: "normal" | "safe_star" | "bargain" | "trap" | "obscure_gem" | "lookalike_story" | "legend";
            /** @enum {string} */
            difficulty: "easy" | "medium" | "hard" | "expert";
            /** @enum {string} */
            status: "draft" | "needs_review" | "approved" | "published" | "rejected";
            generator_model: string | null;
            verifier_model: string | null;
            prompt_version: string | null;
            /** Format: uuid */
            generation_run_id: string | null;
            /** @enum {string} */
            verification_status: "passed" | "failed" | "needs_review";
            verification_notes: string | null;
            editor_notes: string | null;
            /** Format: date-time */
            published_at: string | null;
            /** Format: uuid */
            published_by: string | null;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            updated_at: string;
            player: {
                /** Format: uuid */
                id: string;
                name: string;
                display_name: {
                    [key: string]: unknown;
                };
                nationality: string | null;
                nationality_code: string | null;
                /** @enum {string|null} */
                position_group: "GK" | "DEF" | "MID" | "FWD" | null;
                current_club: string | null;
                /** @enum {string} */
                active_status: "active" | "retired" | "legend" | "unknown";
                image_url: string | null;
                fame_score: number | null;
                /** @enum {string|null} */
                fame_bucket: "superstar" | "known" | "niche" | "obscure" | "legend" | null;
                /** @enum {string} */
                data_quality_status: "pending" | "usable" | "needs_review" | "rejected";
                transfermarkt_id: string | null;
                wikidata_id: string | null;
                date_of_birth: string | null;
                current_value_eur: number | null;
                peak_value_eur: number | null;
                source_payload: {
                    [key: string]: unknown;
                };
                /** Format: date-time */
                created_at: string;
                /** Format: date-time */
                updated_at: string;
            };
            clues: {
                /** Format: uuid */
                id: string;
                /** Format: uuid */
                auction_card_id: string;
                clue_order: number;
                clue_en: string;
                clue_ka: string;
                clue_kind: string;
                supported_fact_ids: string[];
                /** Format: date-time */
                created_at: string;
                /** Format: date-time */
                updated_at: string;
            }[];
            supported_facts: {
                /** Format: uuid */
                id: string;
                /** Format: uuid */
                player_id: string;
                fact_type: string;
                fact_text_en: string;
                fact_text_ka: string | null;
                source_name: string | null;
                source_url: string | null;
                evidence_quote: string | null;
                confidence: number | null;
                /** @enum {string} */
                status: "candidate" | "verified" | "rejected" | "needs_review";
                /** @enum {string} */
                discovered_by: "transfermarkt_dataset" | "wikidata" | "wikipedia" | "llm_research" | "manual" | "derived";
                verified_by_model: string | null;
                verifier_notes: string | null;
                /** Format: date-time */
                created_at: string;
                /** Format: date-time */
                updated_at: string;
            }[];
            generation_run: {
                /** Format: uuid */
                id: string;
                job_name: string;
                model_name: string;
                /** @enum {string} */
                model_role: "researcher" | "generator" | "verifier" | "translator";
                prompt_version: string;
                /** @enum {string} */
                status: "success" | "failed" | "invalid_json" | "rejected";
                error_message: string | null;
                latency_ms: number | null;
                token_usage: {
                    [key: string]: unknown;
                };
                cost_estimate: number | null;
                editor_rating: number | null;
                editor_selected: boolean;
                /** Format: date-time */
                created_at: string;
            } | null;
        };
        PaginatedAuctionCardsResponse: {
            data: {
                /** Format: uuid */
                id: string;
                /** Format: uuid */
                player_id: string;
                /** @enum {string} */
                position_group: "GK" | "DEF" | "MID" | "FWD";
                true_value_eur: number;
                starting_price_eur: number;
                /** @enum {string} */
                value_type: "current" | "peak" | "synthetic";
                /** @enum {string} */
                card_type: "normal" | "safe_star" | "bargain" | "trap" | "obscure_gem" | "lookalike_story" | "legend";
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard" | "expert";
                /** @enum {string} */
                status: "draft" | "needs_review" | "approved" | "published" | "rejected";
                generator_model: string | null;
                verifier_model: string | null;
                prompt_version: string | null;
                /** @enum {string} */
                verification_status: "passed" | "failed" | "needs_review";
                /** Format: date-time */
                published_at: string | null;
                /** Format: date-time */
                created_at: string;
                /** Format: date-time */
                updated_at: string;
                player: {
                    /** Format: uuid */
                    id: string;
                    name: string;
                    display_name: {
                        [key: string]: unknown;
                    };
                    nationality: string | null;
                    nationality_code: string | null;
                    /** @enum {string|null} */
                    position_group: "GK" | "DEF" | "MID" | "FWD" | null;
                    current_club: string | null;
                    /** @enum {string} */
                    active_status: "active" | "retired" | "legend" | "unknown";
                    image_url: string | null;
                    fame_score: number | null;
                    /** @enum {string|null} */
                    fame_bucket: "superstar" | "known" | "niche" | "obscure" | "legend" | null;
                    /** @enum {string} */
                    data_quality_status: "pending" | "usable" | "needs_review" | "rejected";
                };
                clue_count: number;
            }[];
            page: number;
            limit: number;
            total: number;
            total_pages: number;
        };
        PlayerClueCardPreviewResponse: {
            rowsParsed: number;
            matchedCount: number;
            ambiguousCount: number;
            unmatchedCount: number;
            warningCount: number;
            rows: {
                rowIndex: number;
                sourcePlayerNumber: number | null;
                answerName: string;
                /** @enum {string} */
                difficulty: "easy" | "medium" | "hard";
                clue1: string;
                clue2: string;
                clue3: string;
                warnings: string[];
                validationErrors: string[];
                factRiskFlags: string[];
                originalText: string;
                /** @enum {string} */
                matchStatus: "matched" | "ambiguous" | "unmatched";
                matchedPlayer: {
                    /** Format: uuid */
                    footballPlayerId: string;
                    transfermarktId?: number | null;
                    name: string;
                    currentClub?: string | null;
                    nationality?: string | null;
                    positionGroup?: string | null;
                    imageUrl?: string | null;
                    currentValueEur?: number | null;
                } | null;
                candidates: {
                    /** Format: uuid */
                    footballPlayerId: string;
                    transfermarktId?: number | null;
                    name: string;
                    currentClub?: string | null;
                    nationality?: string | null;
                    positionGroup?: string | null;
                    imageUrl?: string | null;
                    currentValueEur?: number | null;
                }[];
                matchMethod?: string | null;
                /** @enum {string|null} */
                matchConfidence?: "high" | "medium" | "low" | null;
            }[];
        };
        PlayerClueCardCommitResponse: {
            total: number;
            inserted: number;
            updated: number;
            skippedExisting: number;
            failed: number;
            rows: {
                rowIndex: number;
                /** @enum {string} */
                status: "inserted" | "updated" | "skipped_existing" | "failed";
                /** Format: uuid */
                clueCardId: string | null;
                error: string | null;
            }[];
        };
        PlayerClueCardDetail: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            football_player_id: string;
            transfermarkt_id: number | null;
            locale: string;
            clue_1: string;
            clue_2: string;
            clue_3: string;
            difficulty: string;
            status: string;
            source: string;
            generation_provider: string | null;
            generation_model: string | null;
            prompt_version: string;
            evidence: {
                [key: string]: unknown;
            };
            source_payload: {
                [key: string]: unknown;
            };
            review_notes: string | null;
            rejection_reason: string | null;
            created_at: string;
            updated_at: string;
            playerName: string;
            playerImageUrl: string | null;
            playerPositionGroup: string | null;
            playerNationality: string | null;
            playerCurrentClub: string | null;
        };
        AuctionPipelineStatsResponse: {
            generated_at: string;
            totals: {
                total_tasks: number;
                terminal_families: number;
                published_families: number;
                rejected_families: number;
                failed_families: number;
                pass_rate: number | null;
                recent_pass_rates: {
                    hours: number;
                    published: number;
                    terminal: number;
                    pass_rate: number | null;
                }[];
                eligible_players: number;
                players_done: number;
                players_remaining: number;
                completion_rate: number | null;
            };
            stages: {
                stage: string;
                count: number;
            }[];
            variants: {
                variant_key: string;
                count: number;
                published: number;
            }[];
            cards: {
                published: number;
                needs_review: number;
                superseded: number;
                rejected: number;
                published_families: number;
            };
            attempts_24h: {
                total: number;
                success: number;
                rejected: number;
                failed: number;
                by_error_class: {
                    error_class: string;
                    count: number;
                }[];
            };
            recent_failures: {
                /** Format: uuid */
                id: string;
                /** Format: uuid */
                task_id: string;
                task_stage: string;
                status: string;
                error_class: string | null;
                error_message: string | null;
                external_call: string | null;
                created_at: string;
            }[];
            latest_snapshot: {
                /** Format: uuid */
                id: string;
                source: string;
                status: string;
                player_row_count: number;
                valuation_row_count: number;
                created_at: string;
                promoted_at: string | null;
            } | null;
        };
        AuctionPipelineWorkersResponse: {
            workers: {
                worker_id: string;
                hostname: string;
                /** Format: uuid */
                task_id: string | null;
                player_name: string | null;
                variant_key: string | null;
                stage: string | null;
                started_at: string;
                updated_at: string;
                seconds_since_heartbeat: number;
                is_stale: boolean;
            }[];
            live: number;
            stale: number;
        };
        AuctionPipelinePromptsResponse: {
            items: {
                key: string;
                text: string;
                /** @enum {string} */
                mode: "append" | "replace";
                updated_at: string;
                updated_by: string | null;
            }[];
            effective: {
                [key: string]: {
                    key: string;
                    text: string;
                    /** @enum {string} */
                    mode: "append" | "replace";
                    updated_at: string;
                    updated_by: string | null;
                };
            };
        };
        AuctionPipelinePrompt: {
            key: string;
            text: string;
            /** @enum {string} */
            mode: "append" | "replace";
            updated_at: string;
            updated_by: string | null;
        };
        AuctionPipelineRequeueResponse: {
            requeued: number;
        };
        AuctionPipelinePromptResetResponse: {
            reset: boolean;
        };
        WlRewardsResponse: {
            rewards: {
                /** Format: uuid */
                id: string;
                /** Format: uuid */
                tournamentId: string;
                weekKey: string | null;
                /** @enum {string} */
                band: "participant" | "finalist" | "top10" | "third" | "second" | "winner";
                finalRank: number | null;
                coins: number;
                items: {
                    slug: string;
                    avatarPartId: string;
                    slot: string;
                    alreadyOwned: boolean;
                }[];
                grantedAt: string;
                seen: boolean;
            }[];
        };
        WlRewardSeenResponse: {
            acknowledged: boolean;
        };
        WlAdminCreateTestResponse: {
            /** Format: uuid */
            tournament_id: string;
        };
        WlAdminPauseResponse: {
            paused: boolean;
        };
        WlAdminResumeResponse: {
            resumed: boolean;
        };
        WlAdminCancelResponse: {
            cancelled: boolean;
        };
        WlAdminFillBotsResponse: {
            filled: number;
        };
        WlAdminStockResponse: {
            stock: {
                type: string;
                visibility: string;
                n: number;
            }[];
        };
        WlContentBatchesResponse: {
            batches: components["schemas"]["WlContentBatch"][];
        };
        WlContentUndoResponse: {
            deleted: number;
            kept: number;
            kept_ids: string[];
            staging_deleted: number | null;
            /** @description Stored photos removed by this undo; null while the cleanup waits behind a running import */
            photos: {
                deleted: number;
                shared: number;
                error: string | null;
            } | null;
        };
        WlContentNextEventResponse: Record<string, never>;
        WlLineupEventsResponse: {
            events: {
                /** Format: uuid */
                id: string;
                week_key: string;
                status: string;
                answers: number;
                editable: boolean;
                reason: string | null;
                games: {
                    game_index: number;
                    rows: number;
                    complete: boolean;
                }[];
            }[];
        };
        WlLineupPreviewResponse: {
            /** Format: uuid */
            preview_id: string | null;
            expires_at: string | null;
            event: {
                /** Format: uuid */
                id: string;
                week_key: string;
                status: string;
            };
            scope: string;
            games: number[];
            kept_games: number[];
            slots: {
                game_index: number;
                round_index: number | null;
                question_index: number | null;
                reserve_ordinal: number;
                kind: string;
                /** @enum {string} */
                origin: "upload" | "pool";
                row_index: number | null;
                view: Record<string, never> | null;
            }[];
            replaced: {
                game_index: number;
                rows: Record<string, never>[];
            }[];
            checks: {
                rows: {
                    index: number;
                    type: string;
                    /** @enum {string} */
                    status: "ready" | "warning" | "duplicate" | "played" | "error";
                    issues: {
                        code: string;
                        message: string;
                        /** @enum {string} */
                        severity: "error" | "warning";
                    }[];
                    duplicate_of: {
                        /** Format: uuid */
                        question_id: string | null;
                        /** @enum {string} */
                        where: "pool" | "public" | "history" | "batch";
                        played: boolean;
                        week_key: string | null;
                        status: string | null;
                    } | null;
                    similar_to: {
                        /** Format: uuid */
                        question_id: string | null;
                        /** @enum {string} */
                        where: "pool" | "public" | "history" | "batch";
                        week_key: string | null;
                    } | null;
                    crests: {
                        club: string;
                        club_id: string | null;
                        logo_url: string | null;
                    }[];
                    image: {
                        ok: boolean;
                        url: string;
                        width: number | null;
                        height: number | null;
                        bytes: number | null;
                        content_type: string | null;
                        reason: string | null;
                    } | null;
                }[];
                staging_configured: boolean;
                summary: {
                    ready: number;
                    warning: number;
                    duplicate: number;
                    played: number;
                    error: number;
                };
            };
            problems: {
                where: string;
                message: string;
                row_index: number | null;
            }[];
            undecided: number[];
        };
        WlLineupSaveResponse: {
            /** Format: uuid */
            batch_id: string;
            accepted: number;
            already_started: boolean;
        };
        WlAdminDeleteTestResponse: {
            deleted: boolean;
        };
        WlAdminForceTickResponse: {
            ticked: boolean;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export type operations = Record<string, never>;
