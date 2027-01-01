import type { ListCategoriesQuery } from "@/lib/repositories/categories.repo";
import type { ListQuestionsQuery } from "@/lib/repositories/questions.repo";
import type { LeaderboardType } from "@/lib/domain/leaderboard";

export const queryKeys = {
  categories: {
    all: ["categories"] as const,
    list: (filters?: ListCategoriesQuery) =>
      [...queryKeys.categories.all, "list", filters ?? {}] as const,
    detail: (id: string) =>
      [...queryKeys.categories.all, "detail", id] as const,
    dependencies: (id: string) =>
      [...queryKeys.categories.all, "dependencies", id] as const,
  },
  featuredCategories: {
    all: ["featuredCategories"] as const,
    list: () =>
      [...queryKeys.featuredCategories.all, "list"] as const,
  },
  questions: {
    all: ["questions"] as const,
    list: (filters?: ListQuestionsQuery) =>
      [...queryKeys.questions.all, "list", filters ?? {}] as const,
    detail: (id: string) =>
      [...queryKeys.questions.all, "detail", id] as const,
  },
  seasonRecap: {
    all: ["seasonRecap"] as const,
    mine: () => [...queryKeys.seasonRecap.all, "mine"] as const,
    honours: (userId: string) => [...queryKeys.seasonRecap.all, "honours", userId] as const,
    team: (season: number) => [...queryKeys.seasonRecap.all, "team", season] as const,
  },
  eventAwards: {
    all: ["eventAwards"] as const,
    mine: () => [...queryKeys.eventAwards.all, "mine"] as const,
    user: (userId: string) => [...queryKeys.eventAwards.all, "user", userId] as const,
  },
  leaderboard: {
    all: ["leaderboard"] as const,
    list: (type: LeaderboardType, season?: string, viewer?: string) =>
      [...queryKeys.leaderboard.all, "list", type, season ?? "current", viewer ?? "guest"] as const,
    user: (userId: string, type?: LeaderboardType, season?: string) =>
      [...queryKeys.leaderboard.all, "user", userId, type ?? "global", season ?? "current"] as const,
    seasons: () => [...queryKeys.leaderboard.all, "seasons"] as const,
    auctionList: (type: LeaderboardType, viewer?: string) =>
      [...queryKeys.leaderboard.all, "auction", "list", type, viewer ?? "guest"] as const,
    auctionUser: (userId: string, type: LeaderboardType) =>
      [...queryKeys.leaderboard.all, "auction", "user", userId, type] as const,
    ticTacToeList: (type: LeaderboardType, viewer?: string) =>
      [...queryKeys.leaderboard.all, "tic-tac-toe", "list", type, viewer ?? "guest"] as const,
    ticTacToeUser: (userId: string, type: LeaderboardType) =>
      [...queryKeys.leaderboard.all, "tic-tac-toe", "user", userId, type] as const,
    board: (mode: string, board: string, season?: string, viewer?: string) =>
      [...queryKeys.leaderboard.all, "board", mode, board, season ?? "current", viewer ?? "guest"] as const,
    boardRank: (mode: string, board: string, userId: string, season?: string) =>
      [...queryKeys.leaderboard.all, "board-rank", mode, board, userId, season ?? "current"] as const,
    standings: (mode: string, kind: string, viewer?: string) =>
      [...queryKeys.leaderboard.all, "standings", mode, kind, viewer ?? "guest"] as const,
  },
  ranked: {
    all: ["ranked"] as const,
    profile: () => [...queryKeys.ranked.all, "profile"] as const,
    ranks: () => [...queryKeys.ranked.all, "ranks"] as const,
  },
  users: {
    all: ["users"] as const,
    publicProfile: (userId: string) =>
      [...queryKeys.users.all, "publicProfile", userId] as const,
    resolveNickname: (nickname: string) =>
      [...queryKeys.users.all, "resolveNickname", nickname.toLowerCase()] as const,
    achievements: (userId?: string) =>
      [...queryKeys.users.all, "achievements", userId ?? "me"] as const,
  },
  social: {
    all: ["social"] as const,
    friends: () => [...queryKeys.social.all, "friends"] as const,
    requests: () => [...queryKeys.social.all, "requests"] as const,
    search: (query: string) => [...queryKeys.social.all, "search", query] as const,
  },
  stats: {
    all: ["stats"] as const,
    summary: () => [...queryKeys.stats.all, "summary"] as const,
    headToHead: (userAId: string, userBId: string) => {
      const [first, second] = [userAId, userBId].sort();
      return [...queryKeys.stats.all, "headToHead", first, second] as const;
    },
    recentMatches: (limit: number, userId?: string) =>
      [...queryKeys.stats.all, "recentMatches", limit, userId ?? "me"] as const,
  },
  store: {
    all: ["store"] as const,
    products: () => [...queryKeys.store.all, "products"] as const,
    wallet: () => [...queryKeys.store.all, "wallet"] as const,
    inventory: () => [...queryKeys.store.all, "inventory"] as const,
  },
  dailyChallenges: {
    all: ["dailyChallenges"] as const,
    list: (locale?: string) => [...queryKeys.dailyChallenges.all, "list", locale ?? "en"] as const,
    comeback: () => [...queryKeys.dailyChallenges.all, "comeback"] as const,
    session: (challengeType: string) =>
      [...queryKeys.dailyChallenges.all, "session", challengeType] as const,
  },
  objectives: {
    all: ["objectives"] as const,
    current: () => [...queryKeys.objectives.all, "current"] as const,
  },
  notifications: {
    all: ["notifications"] as const,
    list: () => [...queryKeys.notifications.all, "list"] as const,
    unreadCount: () => [...queryKeys.notifications.all, "unreadCount"] as const,
  },
  // Read by the phone app, which copies this file (its home screen lists the news posts).
  announcements: {
    all: ["announcements"] as const,
    active: () => [...queryKeys.announcements.all, "active"] as const,
  },
  podcastQuiz: {
    all: ["podcastQuiz"] as const,
    overview: (slug: string, userId: string | null) => [...queryKeys.podcastQuiz.all, "overview", slug, userId] as const,
    board: (slug: string, userId: string | null) => [...queryKeys.podcastQuiz.all, "board", slug, userId] as const,
  },
  weekendLeague: {
    all: ["weekendLeague"] as const,
    current: () => [...queryKeys.weekendLeague.all, "current"] as const,
    qp: () => [...queryKeys.weekendLeague.all, "qp"] as const,
    hallOfFame: () => [...queryKeys.weekendLeague.all, "hallOfFame"] as const,
    orshabatobaHistory: () => [...queryKeys.weekendLeague.all, "orshabatobaHistory"] as const,
    orshabatobaBoard: (episode: number, userId: string | null) =>
      [...queryKeys.weekendLeague.all, "orshabatobaBoard", episode, userId] as const,
    rewards: (userId: string) => [...queryKeys.weekendLeague.all, "rewards", userId] as const,
  },
};
