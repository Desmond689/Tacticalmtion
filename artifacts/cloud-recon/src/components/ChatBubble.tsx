import { useState, useRef, useEffect } from "react";
import { useListChatMessages, useSendChatMessage, useUploadFile } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageCircle, X, Send, Paperclip, Download } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { fileToBase64 } from "@/lib/file-utils";
import { useLocation } from "wouter";

export function ChatBubble() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [filePreview, setFilePreview] = useState<{ url: string; name: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [adminTyping, setAdminTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [location, setLocation] = useLocation();

  const { data: messages, refetch } = useListChatMessages(
    {},
    {
      query: {
        enabled: isAuthenticated && isOpen,
        refetchInterval: isOpen ? 2500 : false,
        queryKey: ["/api/chat/user-messages"],
      },
    }
  );

  const sendMessage = useSendChatMessage();
  const uploadFile = useUploadFile();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  // Simulate admin typing detection (last message was admin, recent)
  useEffect(() => {
    if (!messages || messages.length === 0) return undefined;
    const lastMsg = messages[messages.length - 1];
    if (!lastMsg || !lastMsg.isAdmin) return undefined;

    const msgAge = Date.now() - new Date(lastMsg.createdAt).getTime();
    if (msgAge >= 30000) return undefined;

    const timer = setTimeout(() => setAdminTyping(false), 1500);
    return () => clearTimeout(timer);
  }, [messages?.length]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const base64 = await fileToBase64(file);
      const result = await uploadFile.mutateAsync({ data: { data: base64, folder: "chat" } });
      setFilePreview({ url: result.url, name: file.name });
    } catch {
      toast({ title: "File upload failed", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() && !filePreview) return;

    sendMessage.mutate(
      { data: { message: message.trim() || " ", fileUrl: filePreview?.url } },
      {
        onSuccess: () => {
          setMessage("");
          setFilePreview(null);
          queryClient.invalidateQueries({ queryKey: ["/api/chat/user-messages"] });
        },
        onError: () => toast({ title: "Failed to send", variant: "destructive" }),
      }
    );
  };

  const isImage = (url: string) => /\.(jpg|jpeg|png|gif|webp)$/i.test(url);

  if (!isAuthenticated) {
    return (
      <div className="fixed bottom-6 right-6 z-50">
        <Button
          size="icon"
          className="h-14 w-14 rounded-full shadow-lg shadow-primary/30"
          onClick={() => setLocation("/login")}
          title="Sign in to chat with support"
        >
          <MessageCircle className="h-6 w-6" />
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {/* Chat popup */}
      {isOpen && (
        <div className="w-80 sm:w-96 bg-card border border-border/60 rounded-2xl shadow-2xl shadow-black/40 flex flex-col overflow-hidden"
             style={{ maxHeight: "min(520px, calc(100vh - 120px))" }}>
          {/* Header */}
          <div className="flex items-center justify-between p-4 bg-primary text-primary-foreground">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-primary-foreground/20 flex items-center justify-center">
                <MessageCircle className="h-4 w-4" />
              </div>
              <div>
                <p className="font-bold text-sm">Cloud Recon Support</p>
                <p className="text-[10px] opacity-80">We typically reply within an hour</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/20"
              onClick={() => setIsOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0" ref={scrollRef}>
            {!messages || messages.length === 0 ? (
              <div className="text-center py-6">
                <MessageCircle className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground font-medium">Start a conversation</p>
                <p className="text-xs text-muted-foreground mt-1">Our team is here to help you!</p>
              </div>
            ) : (
              messages.map((msg) => {
                const isAdmin = msg.isAdmin;
                return (
                  <div key={msg.id} className={`flex flex-col max-w-[85%] ${isAdmin ? "mr-auto items-start" : "ml-auto items-end"}`}>
                    <div className={`px-3 py-2.5 rounded-2xl text-sm ${
                      isAdmin
                        ? "bg-secondary rounded-tl-sm"
                        : "bg-primary text-primary-foreground rounded-tr-sm"
                    }`}>
                      {msg.fileUrl && (
                        <div className="mb-2">
                          {isImage(msg.fileUrl) ? (
                            <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer">
                              <img src={msg.fileUrl} alt="attachment" className="max-w-40 max-h-40 rounded-lg object-cover" />
                            </a>
                          ) : (
                            <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer"
                               className="flex items-center gap-1.5 text-xs underline">
                              <Download className="h-3 w-3" /> Download file
                            </a>
                          )}
                        </div>
                      )}
                      {msg.message && msg.message.trim() && (
                        <p className="whitespace-pre-wrap break-words">{msg.message}</p>
                      )}
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1 font-mono">
                      {format(new Date(msg.createdAt), "HH:mm")}
                    </p>
                  </div>
                );
              })
            )}

            {/* Typing indicator */}
            {adminTyping && (
              <div className="flex items-start">
                <div className="bg-secondary px-4 py-3 rounded-2xl rounded-tl-sm">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* File preview */}
          {filePreview && (
            <div className="px-4 py-2 bg-secondary/40 border-t border-border/40 flex items-center gap-2">
              {isImage(filePreview.url) ? (
                <img src={filePreview.url} alt="" className="h-8 w-8 rounded object-cover" />
              ) : (
                <Paperclip className="h-4 w-4 text-muted-foreground" />
              )}
              <span className="text-xs text-muted-foreground truncate flex-1">{filePreview.name}</span>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setFilePreview(null)}>
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}

          {/* Input */}
          <div className="p-3 border-t border-border/40 bg-background/50">
            <form onSubmit={handleSend} className="flex gap-2">
              <label className="cursor-pointer shrink-0">
                <div className={`h-10 w-10 flex items-center justify-center rounded-lg border border-border hover:bg-secondary transition-colors ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
                  <Paperclip className="h-4 w-4 text-muted-foreground" />
                </div>
                <input type="file" accept="image/*,.pdf,.doc,.docx" onChange={handleFileSelect} className="hidden" disabled={uploading} />
              </label>
              <Input
                placeholder={uploading ? "Uploading..." : "Message support..."}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="flex-1 h-10 text-sm bg-background"
                disabled={uploading}
              />
              <Button
                type="submit"
                size="icon"
                className="h-10 w-10 shrink-0"
                disabled={sendMessage.isPending || uploading || (!message.trim() && !filePreview)}
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* Bubble button */}
      <Button
        size="icon"
        className="h-14 w-14 rounded-full shadow-lg shadow-primary/30 relative"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        {!isOpen && messages && messages.some((m) => m.isAdmin) && (
          <span className="absolute top-0 right-0 h-3.5 w-3.5 bg-green-500 rounded-full border-2 border-background" />
        )}
      </Button>
    </div>
  );
}
