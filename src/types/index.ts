export interface UserProfile {
  userId: string;
  name: string;
  avatar: string;
}

export interface PresenceUser extends UserProfile {
  onlineAt: string;
}

export interface WishPayload {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  recipientId: string;
  recipientName: string;
  createdAt: string;
}

export type MediaType = "image" | "video" | "audio" | "file" | "link";

export interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  sender_name: string;
  sender_avatar: string;
  content: string | null;
  media_url: string | null;
  media_type: MediaType | string | null;
  created_at: string;
}

export type WrapStyleId =
  | "kraft"
  | "crimson-stripes"
  | "starry-night"
  | "polka-cream"
  | "pine-plaid"
  | "marigold-check";

export type RibbonStyleId = "crimson" | "marigold" | "pine" | "ink" | "cream";

export type SignatureFontId = "caveat" | "dancing" | "reenie";

export type GiftStatus = "stashed" | "sent" | "opened";

export interface GiftItem {
  id: string;
  sender_id: string;
  sender_name: string;
  recipient_id: string | null;
  recipient_name: string | null;
  label: string;
  wrap_style: WrapStyleId | string;
  ribbon_style: RibbonStyleId | string;
  stickers: string[];
  signature: string;
  signature_font: SignatureFontId | string;
  message_text: string | null;
  media_url: string | null;
  media_type: MediaType | string | null;
  status: GiftStatus;
  created_at: string;
  sent_at: string | null;
}

export type MobileTab = "stage" | "global" | "dms" | "gifts";
export type DesktopSidebarTab = "global" | "dms";
export type GiftPanelTab = "stash" | "received" | "boxes";

export interface GiftBoxPage {
  id: string;
  kind: "gift_wrap" | "note" | "media" | "link";
  title?: string;
  message_text?: string | null;
  media_url?: string | null;
  media_type?: MediaType | string | null;
  link_url?: string | null;
  wrap_style?: string;
  ribbon_style?: string;
  stickers?: string[];
  signature?: string;
  signature_font?: string;
}

export interface GiftBoxItem {
  id: string;
  creator_id: string;
  creator_name: string;
  recipient_name: string;
  title: string;
  wrap_style: string;
  ribbon_style: string;
  stamps: string[];
  signature: string;
  signature_font: string;
  pages: GiftBoxPage[];
  created_at: string;
}
