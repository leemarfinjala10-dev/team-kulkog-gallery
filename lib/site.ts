export const SITE_NAME = "TEAM KULKOG";
export const TAGLINE = "OLD LANDFILL FIGHTERS";
export const FULL_NAME = `${SITE_NAME} - ${TAGLINE}`;
export const SITE_DESCRIPTION =
  "Ang gallery ng mga alaala ng TEAM KULKOG - OLD LANDFILL FIGHTERS. Skanin ang QR code, tingnan ang mga larawan, mag-komento at mag-chat.";

export const PAGE_SIZE = 24;
export const COMMENTS_PAGE_SIZE = 30;
export const CHAT_PAGE_SIZE = 50;
export const MAX_COMMENT_LENGTH = 300;
export const MAX_CHAT_LENGTH = 300;
export const MAX_NICKNAME_LENGTH = 24;
export const COMMENT_COOLDOWN_MS = 5000;

export const REACTIONS = ["❤️", "👏", "🔥", "😂"] as const;
export type ReactionEmoji = (typeof REACTIONS)[number];

/** Font names used by the canvas poster builder. */
export const FONT_LOGO = "Saira Stencil One";
export const FONT_HEAD = "Barlow Condensed";
