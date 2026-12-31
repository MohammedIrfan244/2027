"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ChatMessage,
  DesktopSidebarTab,
  MediaType,
  PresenceUser,
  UserProfile,
} from "@/types";
import { getDmRoomId, MAX_FILE_SIZE_LABEL } from "@/lib/constants";
import { uploadMediaFile, validateFileSize } from "@/lib/storage";
import { formatMessageTime } from "@/lib/time";
import VoiceRecorder from "./VoiceRecorder";
import {
  ArrowLeft,
  Download,
  FileIcon,
  MessageCircle,
  Paperclip,
  Send,
  Users,
  X,
} from "lucide-react";

export interface DmThreadSummary {
  partnerId: string;
  partnerName: string;
  partnerAvatar: string;
  roomId: string;
  unreadCount: number;
  lastMessage?: string;
}

interface ChatPanelProps {
  currentUser: UserProfile;
  activeTab: DesktopSidebarTab;
  onChangeTab: (tab: DesktopSidebarTab) => void;
  activeDmPartner: PresenceUser | null;
  onSelectDmPartner: (partner: PresenceUser | null) => void;
  onlineUsers: PresenceUser[];
  dmThreads: DmThreadSummary[];
  messages: ChatMessage[];
  loadingMessages: boolean;
  onSendMessage: (payload: {
    roomId: string;
    content: string | null;
    mediaUrl: string | null;
    mediaType: MediaType | null;
  }) => Promise<void>;
}

export default function ChatPanel({
  currentUser,
  activeTab,
  onChangeTab,
  activeDmPartner,
  onSelectDmPartner,
  onlineUsers,
  dmThreads,
  messages,
  loadingMessages,
  onSendMessage,
}: ChatPanelProps) {
  const [text, setText] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const currentRoomId =
    activeTab === "global"
      ? "global"
      : activeDmPartner
      ? getDmRoomId(currentUser.userId, activeDmPartner.userId)
      : null;

  const roomMessages = currentRoomId
    ? messages.filter((m) => m.room_id === currentRoomId)
    : [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [roomMessages.length, currentRoomId]);

  const totalDmUnread = dmThreads.reduce((acc, t) => acc + t.unreadCount, 0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeErr = validateFileSize(file);
    if (sizeErr) {
      setError(sizeErr);
      e.target.value = "";
      return;
    }
    setPendingFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentRoomId) return;
    const trimmed = text.trim();
    if (!trimmed && !pendingFile) return;

    setSending(true);
    setError(null);
    try {
      let mediaUrl: string | null = null;
      let mediaType: MediaType | null = null;

      if (pendingFile) {
        const uploaded = await uploadMediaFile(pendingFile);
        mediaUrl = uploaded.url;
        mediaType = uploaded.mediaType;
      }

      await onSendMessage({
        roomId: currentRoomId,
        content: trimmed || null,
        mediaUrl,
        mediaType,
      });

      setText("");
      setPendingFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  const handleSendVoice = async (mediaUrl: string) => {
    if (!currentRoomId) return;
    await onSendMessage({
      roomId: currentRoomId,
      content: null,
      mediaUrl,
      mediaType: "audio",
    });
  };

  const otherOnlineUsers = onlineUsers.filter(
    (u) => u.userId !== currentUser.userId
  );

  return (
    <aside className="cardstock flex h-full min-h-[460px] flex-col overflow-hidden">
      {/* Tabs Header */}
      <div className="grid grid-cols-2 border-b-[3px] border-[#1C1917] bg-[#E6D5B8]">
        <button
          type="button"
          onClick={() => onChangeTab("global")}
          className={`flex items-center justify-center gap-1.5 border-r-[3px] border-[#1C1917] px-3 py-2.5 font-display text-sm font-black transition-colors ${
            activeTab === "global"
              ? "bg-[#F5EFE6] text-[#1C1917]"
              : "bg-[#E6D5B8] text-[#1C1917]/70 hover:bg-[#F5EFE6]/60"
          }`}
        >
          <Users className="h-4 w-4 text-[#C83E37]" />
          Global Chat
        </button>

        <button
          type="button"
          onClick={() => onChangeTab("dms")}
          className={`flex items-center justify-center gap-1.5 px-3 py-2.5 font-display text-sm font-black transition-colors ${
            activeTab === "dms"
              ? "bg-[#F5EFE6] text-[#1C1917]"
              : "bg-[#E6D5B8] text-[#1C1917]/70 hover:bg-[#F5EFE6]/60"
          }`}
        >
          <MessageCircle className="h-4 w-4 text-[#2D5A27]" />
          DMs
          {totalDmUnread > 0 && (
            <span className="border border-[#1C1917] bg-[#C83E37] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#F5EFE6]">
              {totalDmUnread}
            </span>
          )}
        </button>
      </div>

      {/* DM Thread List (when DMs tab is active and no partner selected) */}
      {activeTab === "dms" && !activeDmPartner ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {dmThreads.length > 0 && (
            <div>
              <h3 className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1C1917]/70">
                Active Conversations
              </h3>
              <div className="space-y-2">
                {dmThreads.map((thread) => (
                  <button
                    key={thread.roomId}
                    type="button"
                    onClick={() =>
                      onSelectDmPartner({
                        userId: thread.partnerId,
                        name: thread.partnerName,
                        avatar: thread.partnerAvatar,
                        onlineAt: "",
                      })
                    }
                    className="tactile-btn-sm flex w-full items-center justify-between bg-[#E6D5B8] p-2.5 text-left hover:bg-[#F5EFE6]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#1C1917] bg-[#F5EFE6] text-lg">
                        {thread.partnerAvatar}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-sans text-sm font-bold text-[#1C1917]">
                          {thread.partnerName}
                        </p>
                        {thread.lastMessage && (
                          <p className="truncate font-mono text-[11px] text-[#1C1917]/70">
                            {thread.lastMessage}
                          </p>
                        )}
                      </div>
                    </div>
                    {thread.unreadCount > 0 && (
                      <span className="ml-2 shrink-0 border-2 border-[#1C1917] bg-[#C83E37] px-2 py-0.5 font-mono text-[10px] font-bold text-[#F5EFE6]">
                        {thread.unreadCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1C1917]/70">
              Start a DM with Online Guests
            </h3>
            {otherOnlineUsers.length === 0 ? (
              <p className="border-2 border-dashed border-[#1C1917]/25 bg-[#E6D5B8]/50 p-4 text-center font-mono text-xs text-[#1C1917]/70">
                No other guests online yet.
              </p>
            ) : (
              <div className="space-y-2">
                {otherOnlineUsers.map((user) => (
                  <button
                    key={user.userId}
                    type="button"
                    onClick={() => onSelectDmPartner(user)}
                    className="tactile-btn-sm flex w-full items-center gap-2.5 bg-[#F5EFE6] p-2 text-left hover:bg-[#EAB308]/40"
                  >
                    <span className="flex h-8 w-8 items-center justify-center border-2 border-[#1C1917] bg-[#E6D5B8] text-base">
                      {user.avatar}
                    </span>
                    <span className="truncate font-sans text-sm font-bold text-[#1C1917]">
                      {user.name}
                    </span>
                    <span className="ml-auto font-mono text-[10px] font-bold text-[#2D5A27]">
                      Chat →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* DM Sub-header when inside a 1-on-1 DM */}
          {activeTab === "dms" && activeDmPartner && (
            <div className="flex items-center gap-2 border-b-2 border-[#1C1917] bg-[#EAB308]/35 px-3 py-2">
              <button
                type="button"
                onClick={() => onSelectDmPartner(null)}
                className="tactile-btn-sm flex h-7 w-7 items-center justify-center bg-[#F5EFE6]"
                aria-label="Back to DM list"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <span className="text-lg">{activeDmPartner.avatar}</span>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-[#1C1917]">
                  {activeDmPartner.name}
                </p>
                <p className="font-mono text-[10px] text-[#1C1917]/70">
                  Private 1-on-1 Chat
                </p>
              </div>
            </div>
          )}

          {/* Message Feed */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#F5EFE6] p-3">
            {loadingMessages ? (
              <p className="py-6 text-center font-mono text-xs text-[#1C1917]/60">
                Loading notes...
              </p>
            ) : roomMessages.length === 0 ? (
              <div className="border-2 border-dashed border-[#1C1917]/25 bg-[#E6D5B8]/40 p-6 text-center">
                <p className="font-display text-sm font-bold text-[#1C1917]">
                  No messages yet
                </p>
                <p className="mt-1 font-mono text-[11px] text-[#1C1917]/70">
                  Say hello, drop a photo, or send a voice note!
                </p>
              </div>
            ) : (
              roomMessages.map((msg) => {
                const isSelf = msg.sender_id === currentUser.userId;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isSelf ? "items-end" : "items-start"
                    }`}
                  >
                    <div className="mb-1 flex items-center gap-1.5">
                      {!isSelf && (
                        <span className="text-sm leading-none">
                          {msg.sender_avatar}
                        </span>
                      )}
                      <span className="font-mono text-[10px] font-bold text-[#1C1917]/80">
                        {isSelf ? "You" : msg.sender_name}
                      </span>
                      <span className="font-mono text-[10px] text-[#1C1917]/50">
                        {formatMessageTime(msg.created_at)}
                      </span>
                    </div>

                    <div
                      className={`max-w-[85%] border-2 border-[#1C1917] p-2.5 shadow-[3px_3px_0px_#1C1917] ${
                        isSelf ? "bg-[#EAB308]/45" : "bg-[#E6D5B8]"
                      }`}
                    >
                      {msg.media_url && (
                        <div className="mb-1.5 last:mb-0">
                          {msg.media_type === "image" && (
                            <img
                              src={msg.media_url}
                              alt="Shared attachment"
                              className="max-h-56 w-auto border-2 border-[#1C1917] object-cover"
                            />
                          )}
                          {msg.media_type === "video" && (
                            <video
                              controls
                              src={msg.media_url}
                              className="max-h-56 w-full border-2 border-[#1C1917]"
                            />
                          )}
                          {msg.media_type === "audio" && (
                            <audio
                              controls
                              src={msg.media_url}
                              className="h-9 max-w-[230px]"
                            />
                          )}
                          {msg.media_type === "file" && (
                            <a
                              href={msg.media_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 border-2 border-[#1C1917] bg-[#F5EFE6] px-2.5 py-1.5 font-mono text-xs font-bold text-[#1C1917] hover:bg-[#EAB308]"
                            >
                              <FileIcon className="h-3.5 w-3.5" />
                              Download File
                              <Download className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      )}

                      {msg.content && (
                        <p className="whitespace-pre-wrap break-words font-sans text-sm leading-snug text-[#1C1917]">
                          {msg.content}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Composer */}
          <div className="border-t-[3px] border-[#1C1917] bg-[#E6D5B8] p-2.5">
            {error && (
              <p className="mb-1.5 font-mono text-[11px] font-bold text-[#C83E37]">
                {error}
              </p>
            )}

            {pendingFile && (
              <div className="mb-2 flex items-center justify-between border-2 border-[#1C1917] bg-[#F5EFE6] px-2.5 py-1.5">
                <span className="truncate font-mono text-xs font-bold text-[#1C1917]">
                  📎 {pendingFile.name} (
                  {(pendingFile.size / (1024 * 1024)).toFixed(2)} MB)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPendingFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="ml-2 text-[#C83E37]"
                  aria-label="Remove attachment"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*,audio/*,.pdf,.txt,.zip"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={sending}
                title={`Attach media (max ${MAX_FILE_SIZE_LABEL})`}
                className="tactile-btn-sm flex h-10 w-10 shrink-0 items-center justify-center bg-[#F5EFE6] text-[#1C1917] hover:bg-[#EAB308]"
              >
                <Paperclip className="h-4 w-4" />
              </button>

              <VoiceRecorder
                onSendVoice={handleSendVoice}
                disabled={sending}
              />

              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write a note..."
                disabled={sending}
                className="h-10 min-w-0 flex-1 border-2 border-[#1C1917] bg-[#F5EFE6] px-3 font-sans text-sm text-[#1C1917] placeholder:text-[#1C1917]/50 focus:outline-none"
              />

              <button
                type="submit"
                disabled={sending || (!text.trim() && !pendingFile)}
                className="tactile-btn-sm flex h-10 shrink-0 items-center justify-center gap-1 bg-[#2D5A27] px-3 font-mono text-xs font-bold text-[#F5EFE6]"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </>
      )}
    </aside>
  );
}
