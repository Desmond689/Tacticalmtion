import { useState, useRef, useEffect } from "react";
import { useListConversations, useListChatMessages, useSendChatMessage, useUploadFile } from "@workspace/api-client-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Send, User, ArrowLeft, Paperclip, X, Download, ZoomIn } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { fileToBase64, downloadImage } from "@/lib/file-utils";
import { useToast } from "@/hooks/use-toast";

export default function AdminChat() {
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [filePreview, setFilePreview] = useState<{ url: string; name: string; type: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: conversations, isLoading: loadingConvos } = useListConversations({
    query: { refetchInterval: 4000, queryKey: ["/api/chat/conversations"] },
  });

  const { data: messages } = useListChatMessages(
    { userId: selectedUserId || undefined },
    { query: { enabled: !!selectedUserId, refetchInterval: 2000, queryKey: ["/api/chat", selectedUserId] } }
  );

  const sendMessage = useSendChatMessage();
  const uploadFile = useUploadFile();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const activeConvo = conversations?.find((c) => c.userId === selectedUserId);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const base64 = await fileToBase64(file);
      const result = await uploadFile.mutateAsync({ data: { data: base64, folder: "chat" } });
      setFilePreview({ url: result.url, name: file.name, type: file.type });
    } catch {
      toast({ title: "File upload failed", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if ((!message.trim() && !filePreview) || !selectedUserId) return;

    sendMessage.mutate(
      { data: { message: message.trim() || " ", receiverId: selectedUserId, fileUrl: filePreview?.url } },
      {
        onSuccess: () => {
          setMessage("");
          setFilePreview(null);
          queryClient.invalidateQueries({ queryKey: ["/api/chat", selectedUserId] });
          queryClient.invalidateQueries({ queryKey: ["/api/chat/conversations"] });
        },
        onError: () => toast({ title: "Failed to send message", variant: "destructive" }),
      }
    );
  };

  const isImage = (url: string) => /\.(jpg|jpeg|png|gif|webp)$/i.test(url);
  const isPdf = (url: string) => /\.pdf$/i.test(url);

  // Conversation list view
  if (!selectedUserId) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Support Chat</h1>
          <p className="text-muted-foreground text-sm">Manage customer conversations.</p>
        </div>

        <div className="bg-card border border-border/50 rounded-xl overflow-hidden">
          {loadingConvos ? (
            <div className="p-8 text-center text-muted-foreground">Loading conversations...</div>
          ) : !conversations || conversations.length === 0 ? (
            <div className="p-12 text-center">
              <div className="h-14 w-14 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4">
                <User className="h-7 w-7 text-muted-foreground" />
              </div>
              <p className="font-semibold text-muted-foreground">No conversations yet</p>
              <p className="text-sm text-muted-foreground mt-1">When customers message you, they'll appear here.</p>
            </div>
          ) : (
            <div className="divide-y divide-border/40">
              {conversations.map((convo) => (
                <button
                  key={convo.userId}
                  className="w-full text-left p-4 hover:bg-secondary/40 transition-colors flex items-center gap-4"
                  onClick={() => setSelectedUserId(convo.userId)}
                >
                  <div className="h-12 w-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                    <User className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className="font-bold text-sm truncate">{convo.userName || convo.userEmail}</p>
                      {convo.lastMessageAt && (
                        <span className="text-xs text-muted-foreground shrink-0 ml-2">
                          {format(new Date(convo.lastMessageAt), "HH:mm")}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{convo.userEmail}</p>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{convo.lastMessage || "No messages yet"}</p>
                  </div>
                  {convo.unreadCount > 0 && (
                    <Badge className="h-5 w-5 p-0 flex items-center justify-center rounded-full bg-primary text-[10px] shrink-0">
                      {convo.unreadCount}
                    </Badge>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Chat view
  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 bg-card border border-border/50 rounded-t-xl border-b-0">
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 shrink-0"
          onClick={() => setSelectedUserId(null)}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="h-10 w-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
          <User className="h-5 w-5 text-primary" />
        </div>
        <div>
          <p className="font-bold text-sm">{activeConvo?.userName || activeConvo?.userEmail || "User"}</p>
          <p className="text-xs text-muted-foreground">{activeConvo?.userEmail}</p>
        </div>
      </div>

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto p-4 space-y-3 bg-card border-x border-border/50"
        ref={scrollRef}
      >
        {messages?.map((msg) => {
          const isMe = msg.isAdmin;
          return (
            <div key={msg.id} className={`flex flex-col max-w-[80%] ${isMe ? "ml-auto items-end" : "mr-auto items-start"}`}>
              <div
                className={`px-4 py-2.5 rounded-2xl ${
                  isMe
                    ? "bg-primary text-primary-foreground rounded-tr-sm"
                    : "bg-secondary rounded-tl-sm"
                }`}
              >
                {msg.fileUrl && (
                  <div className="mb-2">
                    {isImage(msg.fileUrl) ? (
                      <div className="relative group cursor-pointer" onClick={() => setLightboxUrl(msg.fileUrl!)}>
                        <img src={msg.fileUrl} alt="attachment" className="max-w-48 max-h-48 rounded-lg object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                          <ZoomIn className="h-6 w-6 text-white" />
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => downloadImage(msg.fileUrl!, "file")}
                        className="flex items-center gap-2 text-xs underline"
                      >
                        <Download className="h-3 w-3" /> Download file
                      </button>
                    )}
                  </div>
                )}
                {msg.message && msg.message.trim() && (
                  <p className="text-sm whitespace-pre-wrap break-words">{msg.message}</p>
                )}
              </div>
              <p className="text-[10px] text-muted-foreground mt-1 font-mono">
                {format(new Date(msg.createdAt), "HH:mm")}
              </p>
            </div>
          );
        })}
        {messages?.length === 0 && (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            No messages yet. Send the first message!
          </div>
        )}
      </div>

      {/* File preview */}
      {filePreview && (
        <div className="bg-secondary/50 border-x border-border/50 px-4 py-2 flex items-center gap-3">
          {isImage(filePreview.url) ? (
            <img src={filePreview.url} alt="" className="h-12 w-12 rounded object-cover" />
          ) : (
            <div className="h-12 w-12 rounded bg-secondary flex items-center justify-center">
              <Paperclip className="h-5 w-5 text-muted-foreground" />
            </div>
          )}
          <span className="text-sm truncate flex-1">{filePreview.name}</span>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setFilePreview(null)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Input */}
      <div className="p-4 bg-card border border-border/50 rounded-b-xl border-t border-t-border/50">
        <form onSubmit={handleSend} className="flex gap-2">
          <label className="cursor-pointer shrink-0">
            <div className={`h-12 w-12 flex items-center justify-center rounded-lg border border-border hover:bg-secondary transition-colors ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
              <Paperclip className="h-5 w-5 text-muted-foreground" />
            </div>
            <input type="file" accept="image/*,.pdf,.doc,.docx" onChange={handleFileSelect} className="hidden" disabled={uploading} />
          </label>
          <Input
            placeholder={uploading ? "Uploading file..." : "Type a message..."}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="flex-1 h-12 bg-background"
            disabled={uploading}
          />
          <Button
            type="submit"
            size="icon"
            className="h-12 w-12 shrink-0"
            disabled={sendMessage.isPending || uploading || (!message.trim() && !filePreview)}
          >
            <Send className="h-5 w-5" />
          </Button>
        </form>
      </div>

      {/* Image Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            className="absolute top-4 right-4 text-white hover:text-gray-300 z-10"
            onClick={() => setLightboxUrl(null)}
          >
            <X className="h-8 w-8" />
          </button>
          <div className="flex flex-col items-center gap-4" onClick={(e) => e.stopPropagation()}>
            <img
              src={lightboxUrl}
              alt="Full size"
              className="max-w-full max-h-[80vh] rounded-xl object-contain shadow-2xl"
            />
            <button
              onClick={() => downloadImage(lightboxUrl, "chat-image.jpg")}
              className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors"
            >
              <Download className="h-4 w-4" /> Download Image
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
