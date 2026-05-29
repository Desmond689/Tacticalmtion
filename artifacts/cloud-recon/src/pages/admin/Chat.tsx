import { useState, useRef, useEffect } from "react";
import { useListConversations, useListChatMessages, useSendChatMessage } from "@workspace/api-client-react";
import { Conversation } from "@workspace/api-client-react/api.schemas";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Send, User, Search } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";

export default function AdminChat() {
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  // Poll conversations every 5s
  const { data: conversations, isLoading: loadingConvos } = useListConversations({
    query: { refetchInterval: 5000, queryKey: ["/api/chat/conversations"] }
  });

  // Poll messages every 2s for selected user
  const { data: messages } = useListChatMessages(
    { userId: selectedUserId || undefined },
    { query: { enabled: !!selectedUserId, refetchInterval: 2000, queryKey: ["/api/chat", selectedUserId] } }
  );

  const sendMessage = useSendChatMessage();

  // Auto scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !selectedUserId) return;

    sendMessage.mutate(
      { data: { message, receiverId: selectedUserId } },
      {
        onSuccess: () => {
          setMessage("");
          queryClient.invalidateQueries({ queryKey: ["/api/chat", selectedUserId] });
          queryClient.invalidateQueries({ queryKey: ["/api/chat/conversations"] });
        }
      }
    );
  };

  const filteredConvos = conversations?.filter(c => 
    c.userName?.toLowerCase().includes(search.toLowerCase()) || 
    c.userEmail?.toLowerCase().includes(search.toLowerCase())
  );

  const activeConvo = conversations?.find(c => c.userId === selectedUserId);

  return (
    <div className="h-[calc(100vh-8rem)] min-h-[600px] flex flex-col md:flex-row gap-6">
      
      {/* Left Panel: Conversations */}
      <div className="w-full md:w-80 flex flex-col bg-card rounded-2xl border border-border/50 overflow-hidden shrink-0">
        <div className="p-4 border-b border-border/50 space-y-4">
          <h2 className="font-bold uppercase tracking-widest">Active Comm Links</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-background/50 h-10 text-xs" 
            />
          </div>
        </div>
        
        <ScrollArea className="flex-1">
          <div className="divide-y divide-border/50">
            {loadingConvos ? (
              <div className="p-4 text-center text-muted-foreground text-sm uppercase tracking-widest">Scanning...</div>
            ) : filteredConvos?.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-sm">No active links</div>
            ) : (
              filteredConvos?.map((convo) => (
                <div 
                  key={convo.userId}
                  className={`p-4 cursor-pointer transition-colors hover:bg-secondary/50 flex gap-3 ${selectedUserId === convo.userId ? "bg-secondary" : ""}`}
                  onClick={() => setSelectedUserId(convo.userId)}
                >
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-1">
                      <p className="font-bold text-sm truncate">{convo.userName || convo.userEmail}</p>
                      {convo.lastMessageAt && (
                        <p className="text-[10px] text-muted-foreground shrink-0 ml-2">
                          {format(new Date(convo.lastMessageAt), "HH:mm")}
                        </p>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{convo.lastMessage || "No messages yet"}</p>
                  </div>
                  {convo.unreadCount > 0 && (
                    <Badge className="h-5 w-5 p-0 flex items-center justify-center rounded-full bg-primary text-[10px] shrink-0">
                      {convo.unreadCount}
                    </Badge>
                  )}
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Right Panel: Chat Window */}
      <div className="flex-1 flex flex-col bg-card rounded-2xl border border-border/50 overflow-hidden relative">
        {!selectedUserId ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground z-10 bg-card/80 backdrop-blur-sm">
            <div className="h-16 w-16 rounded-full bg-secondary flex items-center justify-center mb-4">
              <Search className="h-8 w-8 opacity-50" />
            </div>
            <p className="uppercase tracking-widest font-bold">Select a Comm Link</p>
          </div>
        ) : null}

        <div className="p-4 border-b border-border/50 flex items-center gap-4 bg-secondary/10">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
            <User className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-bold">{activeConvo?.userName || activeConvo?.userEmail || "User"}</h3>
            <p className="text-xs text-muted-foreground uppercase tracking-widest">Encrypted Channel</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
          {messages?.map((msg) => {
            const isMe = msg.isAdmin;
            return (
              <div key={msg.id} className={`flex flex-col max-w-[70%] ${isMe ? "ml-auto items-end" : "mr-auto items-start"}`}>
                <div className={`p-3 rounded-2xl ${
                  isMe 
                    ? "bg-primary text-primary-foreground rounded-tr-sm" 
                    : "bg-secondary rounded-tl-sm"
                }`}>
                  <p className="text-sm whitespace-pre-wrap break-words">{msg.message}</p>
                </div>
                <p className="text-[10px] text-muted-foreground mt-1 uppercase tracking-widest font-mono">
                  {format(new Date(msg.createdAt), "HH:mm")}
                </p>
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-border/50 bg-secondary/10">
          <form onSubmit={handleSend} className="flex gap-2">
            <Input 
              placeholder="Type message..." 
              value={message}
              onChange={e => setMessage(e.target.value)}
              className="flex-1 bg-background h-12"
            />
            <Button type="submit" size="icon" className="h-12 w-12 shrink-0" disabled={sendMessage.isPending || !message.trim()}>
              <Send className="h-5 w-5" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
