"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChatMessage,
  DesktopSidebarTab,
  GiftBoxItem,
  GiftBoxPage,
  GiftItem,
  GiftPanelTab,
  MediaType,
  MobileTab,
  PresenceUser,
  RibbonStyleId,
  SignatureFontId,
  UserProfile,
  WishPayload,
  WrapStyleId,
} from "@/types";
import { getDmRoomId, USER_STORAGE_KEY } from "@/lib/constants";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { computeCountdown, getTargetMidnightMs } from "@/lib/time";
import OnboardingModal from "./OnboardingModal";
import CountdownHeader from "./CountdownHeader";
import PresenceStage from "./PresenceStage";
import WishOverlay from "./WishOverlay";
import ChatPanel, { DmThreadSummary } from "./ChatPanel";
import GiftPanel from "./GiftPanel";
import GiftCreatorModal from "./GiftCreatorModal";
import GiftBoxCreatorModal from "./GiftBoxCreatorModal";
import GiftUnwrapModal from "./GiftUnwrapModal";
import DevTestBar from "./DevTestBar";
import WoodenDoorScreen from "./WoodenDoorScreen";
import KeepsakeCardModal from "./KeepsakeCardModal";
import {
  MusicMuteButton,
  SystemMusicPlayer,
} from "./MusicController";
import {
  Camera,
  Gift,
  MessageCircle,
  Sparkles,
  Users,
  X,
} from "lucide-react";

interface ToastItem {
  id: string;
  text: string;
}

export default function NyeApp() {
  const [hydrated, setHydrated] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [entered, setEntered] = useState(false);
  const [muted, setMuted] = useState(false);
  const [playingSpecial, setPlayingSpecial] = useState(false);
  const [isTestMode, setIsTestMode] = useState(false);
  const [simOffsetMs, setSimOffsetMs] = useState<number | null>(null);

  // Time & Countdown
  const targetMidnightMs = useMemo(() => getTargetMidnightMs(), []);
  const [nowMs, setNowMs] = useState<number>(0);

  // Realtime Presence & Wishes
  const [onlineUsers, setOnlineUsers] = useState<PresenceUser[]>([]);
  const [wishes, setWishes] = useState<WishPayload[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Chat & DMs
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [desktopChatTab, setDesktopChatTab] =
    useState<DesktopSidebarTab>("global");
  const [activeDmPartner, setActiveDmPartner] =
    useState<PresenceUser | null>(null);
  const [unreadByRoom, setUnreadByRoom] = useState<Record<string, number>>({});

  // Mobile Nav
  const [mobileTab, setMobileTab] = useState<MobileTab>("stage");

  // Gifts
  const [stashedGifts, setStashedGifts] = useState<GiftItem[]>([]);
  const [receivedGifts, setReceivedGifts] = useState<GiftItem[]>([]);
  const [giftBoxes, setGiftBoxes] = useState<GiftBoxItem[]>([]);
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [giftPanelTab, setGiftPanelTab] = useState<GiftPanelTab>("stash");
  const [sendTarget, setSendTarget] = useState<PresenceUser | null>(null);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [boxCreatorOpen, setBoxCreatorOpen] = useState(false);
  const [creatorDirectTarget, setCreatorDirectTarget] =
    useState<PresenceUser | null>(null);
  const [unwrapGift, setUnwrapGift] = useState<GiftItem | null>(null);
  const [keepsakePromptVisible, setKeepsakePromptVisible] = useState(false);
  const [keepsakeModalOpen, setKeepsakeModalOpen] = useState(false);

  const channelRef = useRef<ReturnType<
    ReturnType<typeof getSupabaseClient>["channel"]
  > | null>(null);
  const activeDmRoomRef = useRef<string | null>(null);

  const supabaseReady = isSupabaseConfigured();

  const pushToast = useCallback((text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  // Hydrate identity & ?test=true flag
  useEffect(() => {
    setHydrated(true);
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as UserProfile;
        if (parsed?.userId && parsed?.name && parsed?.avatar) {
          setCurrentUser(parsed);
        }
      }
    } catch {
      // Ignore malformed storage
    }

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("test") === "true") {
        setIsTestMode(true);
      }
    }
  }, []);

  // 250ms clock tick for sub-second precision on audio cues
  useEffect(() => {
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  const effectiveNowMs =
    simOffsetMs !== null ? nowMs + simOffsetMs : nowMs;

  const countdown = useMemo(
    () => computeCountdown(effectiveNowMs, targetMidnightMs),
    [effectiveNowMs, targetMidnightMs]
  );

  // 3 seconds after midnight hits, prompt everyone to screenshot / download 2027 PEOPLE card
  useEffect(() => {
    if (!countdown.isMidnight) {
      setKeepsakePromptVisible(false);
      return;
    }
    const timer = setTimeout(() => {
      setKeepsakePromptVisible(true);
    }, 3000);
    return () => clearTimeout(timer);
  }, [countdown.isMidnight]);

  // Track which DM room is currently open & clear unread for it
  useEffect(() => {
    if (!currentUser || !activeDmPartner) {
      activeDmRoomRef.current = null;
      return;
    }

    const isDesktop =
      typeof window !== "undefined" && window.innerWidth >= 768;
    const isDmVisible = isDesktop
      ? desktopChatTab === "dms"
      : mobileTab === "dms";

    const roomId = getDmRoomId(currentUser.userId, activeDmPartner.userId);
    activeDmRoomRef.current = isDmVisible ? roomId : null;

    if (!isDmVisible) return;
    setUnreadByRoom((prev) => {
      if (!prev[roomId]) return prev;
      const next = { ...prev };
      delete next[roomId];
      return next;
    });
  }, [currentUser, activeDmPartner, desktopChatTab, mobileTab]);

  // Load initial messages & gifts + subscribe to Supabase Realtime
  useEffect(() => {
    if (!currentUser || !supabaseReady) {
      setLoadingMessages(false);
      return;
    }

    const supabase = getSupabaseClient();
    let cancelled = false;

    const loadInitial = async () => {
      setLoadingMessages(true);
      try {
        const { data: msgData } = await supabase
          .from("messages")
          .select("*")
          .order("created_at", { ascending: true })
          .limit(300);

        if (!cancelled && msgData) {
          const relevant = (msgData as ChatMessage[]).filter(
            (m) =>
              m.room_id === "global" ||
              m.room_id.includes(currentUser.userId)
          );
          setMessages(relevant);
        }

        const { data: stashData } = await supabase
          .from("gifts")
          .select("*")
          .eq("sender_id", currentUser.userId)
          .eq("status", "stashed")
          .order("created_at", { ascending: false });

        if (!cancelled && stashData) {
          setStashedGifts(stashData as GiftItem[]);
        }

        const { data: recvData } = await supabase
          .from("gifts")
          .select("*")
          .eq("recipient_id", currentUser.userId)
          .in("status", ["sent", "opened"])
          .order("sent_at", { ascending: false });

        if (!cancelled && recvData) {
          setReceivedGifts(recvData as GiftItem[]);
        }

        const { data: boxData } = await supabase
          .from("gift_boxes")
          .select("*")
          .eq("creator_id", currentUser.userId)
          .order("created_at", { ascending: false });

        if (!cancelled && boxData) {
          setGiftBoxes(boxData as GiftBoxItem[]);
        }
      } finally {
        if (!cancelled) setLoadingMessages(false);
      }
    };

    loadInitial();

    // Presence & Broadcast Channel
    const stageChannel = supabase.channel("nye-2027-stage", {
      config: {
        presence: { key: currentUser.userId },
      },
    });

    stageChannel
      .on("presence", { event: "sync" }, () => {
        const state = stageChannel.presenceState<PresenceUser>();
        const users: PresenceUser[] = [];
        Object.values(state).forEach((entries) => {
          if (entries && entries.length > 0) {
            users.push(entries[0]);
          }
        });
        setOnlineUsers(users);
      })
      .on("broadcast", { event: "wish" }, ({ payload }) => {
        const wish = payload as WishPayload;
        if (wish.recipientId === currentUser.userId) {
          setWishes((prev) => [...prev, wish]);
          setTimeout(() => {
            setWishes((prev) => prev.filter((w) => w.id !== wish.id));
          }, 5500);
        }
      })
      .on("broadcast", { event: "gift_sent" }, ({ payload }) => {
        const info = payload as {
          recipientId: string;
          senderName: string;
        };
        if (info.recipientId === currentUser.userId) {
          pushToast(`🎁 ${info.senderName} just sent you a wrapped gift!`);
        }
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await stageChannel.track({
            userId: currentUser.userId,
            name: currentUser.name,
            avatar: currentUser.avatar,
            onlineAt: new Date().toISOString(),
          });
        }
      });

    channelRef.current = stageChannel;

    // Postgres Changes for Messages & Gifts
    const dbChannel = supabase
      .channel("nye-2027-db")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const newMsg = payload.new as ChatMessage;
          const isRelevant =
            newMsg.room_id === "global" ||
            newMsg.room_id.includes(currentUser.userId);
          if (!isRelevant) return;

          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });

          if (
            newMsg.room_id !== "global" &&
            newMsg.sender_id !== currentUser.userId &&
            activeDmRoomRef.current !== newMsg.room_id
          ) {
            setUnreadByRoom((prev) => ({
              ...prev,
              [newMsg.room_id]: (prev[newMsg.room_id] || 0) + 1,
            }));
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "gifts" },
        (payload) => {
          const row = (payload.new || payload.old) as GiftItem;
          if (!row) return;

          if (row.sender_id === currentUser.userId) {
            if (row.status === "stashed") {
              setStashedGifts((prev) => {
                const exists = prev.some((g) => g.id === row.id);
                return exists
                  ? prev.map((g) => (g.id === row.id ? row : g))
                  : [row, ...prev];
              });
            } else {
              setStashedGifts((prev) => prev.filter((g) => g.id !== row.id));
            }
          }

          if (
            row.recipient_id === currentUser.userId &&
            (row.status === "sent" || row.status === "opened")
          ) {
            setReceivedGifts((prev) => {
              const exists = prev.some((g) => g.id === row.id);
              return exists
                ? prev.map((g) => (g.id === row.id ? row : g))
                : [row, ...prev];
            });
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(stageChannel);
      supabase.removeChannel(dbChannel);
      channelRef.current = null;
    };
  }, [currentUser, supabaseReady, pushToast]);

  const handleOnboardingComplete = (profile: UserProfile) => {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
    setCurrentUser(profile);
  };

  const handleSendWish = async (target: PresenceUser) => {
    if (!currentUser) return;
    const wish: WishPayload = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      senderId: currentUser.userId,
      senderName: currentUser.name,
      senderAvatar: currentUser.avatar,
      recipientId: target.userId,
      recipientName: target.name,
      createdAt: new Date().toISOString(),
    };

    if (channelRef.current) {
      await channelRef.current.send({
        type: "broadcast",
        event: "wish",
        payload: wish,
      });
    }
    pushToast(`✨ Sent a New Year wish to ${target.name}!`);
  };

  const handleOpenDm = (target: PresenceUser) => {
    setActiveDmPartner(target);
    setDesktopChatTab("dms");
    setMobileTab("dms");
  };

  const handleOpenGiftFlow = (target: PresenceUser) => {
    if (!countdown.isGiftingUnlocked) {
      pushToast(
        "🔒 Gifting is only available from 11:45 PM onwards — wrap some gifts for your friends!"
      );
      setSendTarget(null);
      setGiftPanelTab("stash");
      setGiftModalOpen(true);
      setMobileTab("gifts");
      return;
    }

    setSendTarget(target);
    setGiftPanelTab("stash");
    setGiftModalOpen(true);
    setMobileTab("gifts");
  };

  const handleSendMessage = async (payload: {
    roomId: string;
    content: string | null;
    mediaUrl: string | null;
    mediaType: MediaType | null;
  }) => {
    if (!currentUser || !supabaseReady) {
      throw new Error("Supabase is not configured.");
    }
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("messages")
      .insert({
        room_id: payload.roomId,
        sender_id: currentUser.userId,
        sender_name: currentUser.name,
        sender_avatar: currentUser.avatar,
        content: payload.content,
        media_url: payload.mediaUrl,
        media_type: payload.mediaType,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    if (data) {
      setMessages((prev) =>
        prev.some((m) => m.id === data.id) ? prev : [...prev, data as ChatMessage]
      );
    }
  };

  const handleSaveGift = async (payload: {
    label: string;
    wrap_style: WrapStyleId;
    ribbon_style: RibbonStyleId;
    stickers: string[];
    signature: string;
    signature_font: SignatureFontId;
    message_text: string | null;
    media_url: string | null;
    media_type: MediaType | null;
    recipient?: PresenceUser | null;
  }) => {
    if (!currentUser || !supabaseReady) {
      throw new Error("Supabase is not configured.");
    }
    const supabase = getSupabaseClient();
    const isDirectSend = Boolean(
      payload.recipient && countdown.isGiftingUnlocked
    );

    const { data, error } = await supabase
      .from("gifts")
      .insert({
        sender_id: currentUser.userId,
        sender_name: currentUser.name,
        recipient_id: isDirectSend ? payload.recipient!.userId : null,
        recipient_name: isDirectSend ? payload.recipient!.name : null,
        label: payload.label,
        wrap_style: payload.wrap_style,
        ribbon_style: payload.ribbon_style,
        stickers: payload.stickers,
        signature: payload.signature,
        signature_font: payload.signature_font,
        message_text: payload.message_text,
        media_url: payload.media_url,
        media_type: payload.media_type,
        status: isDirectSend ? "sent" : "stashed",
        sent_at: isDirectSend ? new Date().toISOString() : null,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    if (isDirectSend && payload.recipient) {
      if (channelRef.current) {
        await channelRef.current.send({
          type: "broadcast",
          event: "gift_sent",
          payload: {
            recipientId: payload.recipient.userId,
            senderName: currentUser.name,
          },
        });
      }
      setSendTarget(null);
      setGiftModalOpen(false);
      pushToast(`🎁 Sent gift to ${payload.recipient.name}!`);
    } else if (data) {
      setStashedGifts((prev) =>
        prev.some((g) => g.id === data.id) ? prev : [data as GiftItem, ...prev]
      );
      pushToast(`🎀 Saved "${payload.label}" to your Gift Stash!`);
    }
  };

  const handleSendStashedGift = async (
    gift: GiftItem,
    target: PresenceUser
  ) => {
    if (!currentUser || !supabaseReady) return;
    const supabase = getSupabaseClient();
    const sentAt = new Date().toISOString();

    // Insert a new sent copy so the stashed gift stays reusable for other friends
    const { error } = await supabase.from("gifts").insert({
      sender_id: currentUser.userId,
      sender_name: currentUser.name,
      recipient_id: target.userId,
      recipient_name: target.name,
      label: gift.label,
      wrap_style: gift.wrap_style,
      ribbon_style: gift.ribbon_style,
      stickers: gift.stickers,
      signature: gift.signature,
      signature_font: gift.signature_font,
      message_text: gift.message_text,
      media_url: gift.media_url,
      media_type: gift.media_type,
      status: "sent",
      sent_at: sentAt,
    });

    if (error) {
      pushToast(`Failed to send gift: ${error.message}`);
      return;
    }

    if (channelRef.current) {
      await channelRef.current.send({
        type: "broadcast",
        event: "gift_sent",
        payload: {
          recipientId: target.userId,
          senderName: currentUser.name,
        },
      });
    }
    setSendTarget(null);
    setGiftModalOpen(false);
    pushToast(`🎁 Sent "${gift.label}" to ${target.name}!`);
  };

  const handleDeleteStashedGift = async (giftId: string) => {
    if (!supabaseReady) return;
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("gifts").delete().eq("id", giftId);
    if (error) {
      pushToast(`Could not delete gift: ${error.message}`);
      return;
    }
    setStashedGifts((prev) => prev.filter((g) => g.id !== giftId));
  };

  const handleCreateGiftBox = async (payload: {
    recipient_name: string;
    title: string;
    wrap_style: WrapStyleId;
    ribbon_style: RibbonStyleId;
    stamps: string[];
    signature: string;
    signature_font: SignatureFontId;
    pages: GiftBoxPage[];
  }) => {
    if (!currentUser || !supabaseReady) {
      throw new Error("Supabase is not configured.");
    }
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("gift_boxes")
      .insert({
        creator_id: currentUser.userId,
        creator_name: currentUser.name,
        recipient_name: payload.recipient_name,
        title: payload.title,
        wrap_style: payload.wrap_style,
        ribbon_style: payload.ribbon_style,
        stamps: payload.stamps,
        signature: payload.signature,
        signature_font: payload.signature_font,
        pages: payload.pages,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    if (data) {
      setGiftBoxes((prev) => [data as GiftBoxItem, ...prev]);
      const shareUrl = `${window.location.origin}/box/${data.id}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        pushToast(`📦 Gift Box created & link copied!`);
      } catch {
        pushToast(`📦 Gift Box "${payload.title}" created!`);
      }
    }
  };

  const handleDeleteGiftBox = async (boxId: string) => {
    if (!supabaseReady) return;
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("gift_boxes")
      .delete()
      .eq("id", boxId);
    if (error) {
      pushToast(`Could not delete Gift Box: ${error.message}`);
      return;
    }
    setGiftBoxes((prev) => prev.filter((b) => b.id !== boxId));
  };

  const handleClearAllDatabase = async () => {
    if (!supabaseReady) return;
    const supabase = getSupabaseClient();
    const zeroUuid = "00000000-0000-0000-0000-000000000000";

    const [{ error: msgErr }, { error: giftErr }, { error: boxErr }] =
      await Promise.all([
        supabase.from("messages").delete().neq("id", zeroUuid),
        supabase.from("gifts").delete().neq("id", zeroUuid),
        supabase.from("gift_boxes").delete().neq("id", zeroUuid),
      ]);

    if (msgErr || giftErr || boxErr) {
      pushToast(
        `Clear error: ${
          msgErr?.message || giftErr?.message || boxErr?.message || "Unknown"
        }`
      );
      return;
    }

    setMessages([]);
    setStashedGifts([]);
    setReceivedGifts([]);
    setGiftBoxes([]);
    setUnreadByRoom({});
    pushToast("🧹 Cleared all messages, gifts & boxes! Ready for production.");
  };

  const handleMarkGiftOpened = async (giftId: string) => {
    if (!supabaseReady) return;
    const supabase = getSupabaseClient();
    await supabase.from("gifts").update({ status: "opened" }).eq("id", giftId);
    setReceivedGifts((prev) =>
      prev.map((g) => (g.id === giftId ? { ...g, status: "opened" } : g))
    );
  };

  // Build DM thread summaries
  const dmThreads: DmThreadSummary[] = useMemo(() => {
    if (!currentUser) return [];
    const map = new Map<string, DmThreadSummary>();

    messages.forEach((m) => {
      if (m.room_id === "global") return;
      const parts = m.room_id.replace("dm_", "").split("_");
      const partnerId =
        parts[0] === currentUser.userId ? parts[1] : parts[0];
      if (!partnerId) return;

      const onlineMatch = onlineUsers.find((u) => u.userId === partnerId);
      const existing = map.get(m.room_id);
      const partnerName =
        onlineMatch?.name ||
        (m.sender_id === partnerId ? m.sender_name : existing?.partnerName) ||
        "Guest";
      const partnerAvatar =
        onlineMatch?.avatar ||
        (m.sender_id === partnerId
          ? m.sender_avatar
          : existing?.partnerAvatar) ||
        "🥂";

      map.set(m.room_id, {
        partnerId,
        partnerName,
        partnerAvatar,
        roomId: m.room_id,
        unreadCount: unreadByRoom[m.room_id] || 0,
        lastMessage:
          m.content || (m.media_type ? `[${m.media_type}]` : "Attachment"),
      });
    });

    return Array.from(map.values());
  }, [currentUser, messages, onlineUsers, unreadByRoom]);

  const unopenedGiftsCount = receivedGifts.filter(
    (g) => g.status === "sent"
  ).length;
  const totalDmUnread = Object.values(unreadByRoom).reduce(
    (acc, n) => acc + n,
    0
  );

  if (!hydrated) {
    return (
      <div className="bg-chalkboard-grain flex min-h-screen items-center justify-center p-6">
        <div className="cardstock px-6 py-4 font-display text-lg font-bold">
          Setting the Midnight Table...
        </div>
      </div>
    );
  }

  return (
    <div className="bg-chalkboard-grain min-h-screen pb-24 md:pb-8">
      {/* Zero-Auth Onboarding */}
      {!currentUser && <OnboardingModal onComplete={handleOnboardingComplete} />}

      {/* Cartoony 2027 Wooden Door Entry (unlocks system music on tap) */}
      {currentUser && !entered && (
        <WoodenDoorScreen
          guestName={currentUser.name}
          onEnter={() => setEntered(true)}
        />
      )}

      {/* Single System Music Player + 11:55 PM Whimsical Unmute Reminder */}
      {currentUser && (
        <SystemMusicPlayer
          entered={entered}
          muted={muted}
          onUnmute={() => setMuted(false)}
          effectiveNowMs={effectiveNowMs}
          targetMidnightMs={targetMidnightMs}
          onPlayingSpecialChange={setPlayingSpecial}
        />
      )}

      {/* Live Wishes Broadcast Overlay */}
      <WishOverlay
        wishes={wishes}
        onDismiss={(id) =>
          setWishes((prev) => prev.filter((w) => w.id !== id))
        }
      />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed left-1/2 top-4 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 flex-col gap-2">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between border-[3px] border-[#1C1917] bg-[#EAB308] px-4 py-2.5 font-sans text-sm font-bold text-[#1C1917] shadow-[4px_4px_0px_#000]"
            >
              <span>{t.text}</span>
              <button
                type="button"
                onClick={() =>
                  setToasts((prev) => prev.filter((item) => item.id !== t.id))
                }
                className="ml-3 text-[#1C1917]"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Main App Shell */}
      <div className="mx-auto max-w-7xl px-3 pt-4 sm:px-6 sm:pt-6">
        {!supabaseReady && (
          <div className="mb-4 border-[3px] border-[#1C1917] bg-[#C83E37] p-3 text-[#F5EFE6] shadow-[4px_4px_0px_#000]">
            <p className="font-mono text-xs font-bold">
              SETUP REQUIRED: Add NEXT_PUBLIC_SUPABASE_URL and
              NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local and run
              supabase_schema.sql in your Supabase SQL Editor.
            </p>
          </div>
        )}

        {/* Desktop Layout (Sidebar Left + Stage Center) */}
        <div className="hidden gap-6 md:grid md:grid-cols-[340px_1fr] lg:grid-cols-[380px_1fr]">
          {/* Left Sidebar: Global Chat & DMs */}
          <div className="h-[calc(100vh-3rem)] sticky top-6">
            {currentUser && (
              <ChatPanel
                currentUser={currentUser}
                activeTab={desktopChatTab}
                onChangeTab={setDesktopChatTab}
                activeDmPartner={activeDmPartner}
                onSelectDmPartner={setActiveDmPartner}
                onlineUsers={onlineUsers}
                dmThreads={dmThreads}
                messages={messages}
                loadingMessages={loadingMessages}
                onSendMessage={handleSendMessage}
              />
            )}
          </div>

          {/* Center Stage: Countdown + Live Avatars */}
          <main className="space-y-5">
            <CountdownHeader
              countdown={countdown}
              currentUser={currentUser}
              stashCount={stashedGifts.length}
              unopenedCount={unopenedGiftsCount}
              musicSlot={
                <MusicMuteButton
                  muted={muted}
                  playingSpecial={playingSpecial}
                  onToggleMute={() => setMuted((m) => !m)}
                />
              }
              onOpenGiftCreator={() => {
                setCreatorDirectTarget(null);
                setCreatorOpen(true);
              }}
              onOpenStash={() => {
                setSendTarget(null);
                setGiftPanelTab("stash");
                setGiftModalOpen(true);
              }}
              onOpenReceived={() => {
                setSendTarget(null);
                setGiftPanelTab("received");
                setGiftModalOpen(true);
              }}
            />

            {currentUser && (
              <PresenceStage
                onlineUsers={onlineUsers}
                currentUserId={currentUser.userId}
                isGiftingUnlocked={countdown.isGiftingUnlocked}
                onSendWish={handleSendWish}
                onOpenDm={handleOpenDm}
                onOpenGiftFlow={handleOpenGiftFlow}
              />
            )}
          </main>
        </div>

        {/* Mobile Layout */}
        <div className="space-y-4 md:hidden">
          {mobileTab === "stage" && (
            <>
              <CountdownHeader
                countdown={countdown}
                currentUser={currentUser}
                stashCount={stashedGifts.length}
                unopenedCount={unopenedGiftsCount}
                musicSlot={
                  <MusicMuteButton
                    muted={muted}
                    playingSpecial={playingSpecial}
                    onToggleMute={() => setMuted((m) => !m)}
                  />
                }
                onOpenGiftCreator={() => {
                  setCreatorDirectTarget(null);
                  setCreatorOpen(true);
                }}
                onOpenStash={() => {
                  setSendTarget(null);
                  setGiftPanelTab("stash");
                  setMobileTab("gifts");
                }}
                onOpenReceived={() => {
                  setSendTarget(null);
                  setGiftPanelTab("received");
                  setMobileTab("gifts");
                }}
              />
              {currentUser && (
                <PresenceStage
                  onlineUsers={onlineUsers}
                  currentUserId={currentUser.userId}
                  isGiftingUnlocked={countdown.isGiftingUnlocked}
                  onSendWish={handleSendWish}
                  onOpenDm={handleOpenDm}
                  onOpenGiftFlow={handleOpenGiftFlow}
                />
              )}
            </>
          )}

          {(mobileTab === "global" || mobileTab === "dms") && currentUser && (
            <div className="h-[calc(100vh-7.5rem)]">
              <ChatPanel
                currentUser={currentUser}
                activeTab={mobileTab === "global" ? "global" : "dms"}
                onChangeTab={(t) =>
                  setMobileTab(t === "global" ? "global" : "dms")
                }
                activeDmPartner={activeDmPartner}
                onSelectDmPartner={setActiveDmPartner}
                onlineUsers={onlineUsers}
                dmThreads={dmThreads}
                messages={messages}
                loadingMessages={loadingMessages}
                onSendMessage={handleSendMessage}
              />
            </div>
          )}

          {mobileTab === "gifts" && (
            <GiftPanel
              activeTab={giftPanelTab}
              onChangeTab={setGiftPanelTab}
              isGiftingUnlocked={countdown.isGiftingUnlocked}
              stashedGifts={stashedGifts}
              receivedGifts={receivedGifts}
              giftBoxes={giftBoxes}
              sendTarget={sendTarget}
              onClearSendTarget={() => setSendTarget(null)}
              onOpenCreator={(direct) => {
                setCreatorDirectTarget(direct ?? null);
                setCreatorOpen(true);
              }}
              onOpenBoxCreator={() => setBoxCreatorOpen(true)}
              onSendStashedGift={handleSendStashedGift}
              onDeleteStashedGift={handleDeleteStashedGift}
              onDeleteGiftBox={handleDeleteGiftBox}
              onSelectReceivedGift={(g) => setUnwrapGift(g)}
            />
          )}
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t-[3px] border-[#1C1917] bg-[#E6D5B8] md:hidden">
        {[
          { id: "stage" as MobileTab, label: "Stage", icon: Sparkles, badge: 0 },
          { id: "global" as MobileTab, label: "Global", icon: Users, badge: 0 },
          {
            id: "dms" as MobileTab,
            label: "DMs",
            icon: MessageCircle,
            badge: totalDmUnread,
          },
          {
            id: "gifts" as MobileTab,
            label: "Gifts",
            icon: Gift,
            badge: unopenedGiftsCount,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = mobileTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setMobileTab(item.id)}
              className={`relative flex flex-col items-center justify-center border-r-2 border-[#1C1917] py-2.5 last:border-r-0 ${
                active
                  ? "bg-[#EAB308] text-[#1C1917]"
                  : "bg-[#E6D5B8] text-[#1C1917]/80"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="mt-0.5 font-mono text-[10px] font-bold uppercase">
                {item.label}
              </span>
              {item.badge > 0 && (
                <span className="absolute right-2 top-1.5 border border-[#1C1917] bg-[#C83E37] px-1 font-mono text-[9px] font-bold text-[#F5EFE6]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Desktop Gift Panel Modal */}
      {giftModalOpen && (
        <div
          className="fixed inset-0 z-40 hidden items-center justify-center bg-[#1C1917]/80 p-6 md:flex"
          onClick={() => {
            setGiftModalOpen(false);
            setSendTarget(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full max-w-2xl overflow-y-auto"
          >
            <GiftPanel
              activeTab={giftPanelTab}
              onChangeTab={setGiftPanelTab}
              isGiftingUnlocked={countdown.isGiftingUnlocked}
              stashedGifts={stashedGifts}
              receivedGifts={receivedGifts}
              giftBoxes={giftBoxes}
              sendTarget={sendTarget}
              onClearSendTarget={() => setSendTarget(null)}
              onOpenCreator={(direct) => {
                setCreatorDirectTarget(direct ?? null);
                setCreatorOpen(true);
              }}
              onOpenBoxCreator={() => setBoxCreatorOpen(true)}
              onSendStashedGift={handleSendStashedGift}
              onDeleteStashedGift={handleDeleteStashedGift}
              onDeleteGiftBox={handleDeleteGiftBox}
              onSelectReceivedGift={(g) => setUnwrapGift(g)}
              onClose={() => {
                setGiftModalOpen(false);
                setSendTarget(null);
              }}
            />
          </div>
        </div>
      )}

      {/* Gift Creator Modal */}
      {creatorOpen && currentUser && (
        <GiftCreatorModal
          currentUser={currentUser}
          directRecipient={creatorDirectTarget}
          onClose={() => {
            setCreatorOpen(false);
            setCreatorDirectTarget(null);
          }}
          onSaveGift={handleSaveGift}
        />
      )}

      {/* Gift Box Creator Modal */}
      {boxCreatorOpen && currentUser && (
        <GiftBoxCreatorModal
          currentUser={currentUser}
          stashedGifts={stashedGifts}
          onClose={() => setBoxCreatorOpen(false)}
          onCreateBox={handleCreateGiftBox}
        />
      )}

      {/* Gift Unwrap Modal */}
      {unwrapGift && (
        <GiftUnwrapModal
          gift={unwrapGift}
          onClose={() => setUnwrapGift(null)}
          onMarkOpened={handleMarkGiftOpened}
        />
      )}

      {/* Last 10 Seconds Full-White Screen Countdown */}
      {currentUser &&
        entered &&
        !countdown.isMidnight &&
        countdown.totalMs > 0 &&
        countdown.totalMs <= 10000 && (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white text-[#1C1917] select-none">
            <span className="mb-3 font-mono text-xs font-bold uppercase tracking-[0.25em] text-[#C83E37]">
              Midnight Countdown
            </span>
            <span className="font-display text-[9rem] font-black leading-none tabular-nums sm:text-[14rem]">
              {Math.ceil(countdown.totalMs / 1000)}
            </span>
          </div>
        )}

      {/* 3-Second Post-Midnight Keepsake / Screenshot Prompt */}
      {currentUser && keepsakePromptVisible && !keepsakeModalOpen && (
        <div className="fixed bottom-20 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 md:bottom-6">
          <div className="cardstock relative bg-[#F5EFE6] p-4">
            <button
              type="button"
              onClick={() => setKeepsakePromptVisible(false)}
              className="absolute right-2.5 top-2.5 p-1 text-[#1C1917]/70 hover:text-[#1C1917]"
              aria-label="Dismiss keepsake prompt"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 pr-6">
              <span className="border-2 border-[#1C1917] bg-[#C83E37] px-2 py-0.5 font-display text-xs font-black text-[#F5EFE6]">
                2027 PEOPLE
              </span>
              <span className="font-display text-sm font-black text-[#1C1917]">
                Capture the Moment!
              </span>
            </div>
            <p className="mt-1 font-sans text-xs font-semibold text-[#1C1917]/80">
              Grab a screenshot or download your 2027 PEOPLE card with all your
              received gifts.
            </p>
            <button
              type="button"
              onClick={() => setKeepsakeModalOpen(true)}
              className="tactile-btn-sm mt-3 inline-flex items-center gap-1.5 bg-[#EAB308] px-3.5 py-2 font-display text-xs font-black text-[#1C1917]"
            >
              <Camera className="h-4 w-4" />
              Open &amp; Download 2027 Card
            </button>
          </div>
        </div>
      )}

      {/* Keepsake Card Modal (Screenshot & PNG Download) */}
      {currentUser && keepsakeModalOpen && (
        <KeepsakeCardModal
          currentUser={currentUser}
          receivedGifts={receivedGifts}
          onClose={() => setKeepsakeModalOpen(false)}
        />
      )}

      {/* Floating ?test=true Dev Bar */}
      {isTestMode && (
        <DevTestBar
          targetMidnightMs={targetMidnightMs}
          effectiveNowMs={effectiveNowMs}
          isSimulated={simOffsetMs !== null}
          onSetSimulatedTime={(simulatedMs) =>
            setSimOffsetMs(simulatedMs - Date.now())
          }
          onResetRealTime={() => setSimOffsetMs(null)}
          onClearAllDatabase={handleClearAllDatabase}
        />
      )}
    </div>
  );
}
