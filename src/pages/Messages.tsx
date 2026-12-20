import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Sidebar from "@/components/Sidebar";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Mail, MessageCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";
import { useChat } from "@/hooks/useChat";
import ListingChatDialog from "@/components/marketplace/ListingChatDialog";

/**
 * One message system: every conversation lives in chat. `?chat=<id>` and the older
 * `?to=<id>` (optionally with `listing=<title>`) both open the chat with that member.
 */
const Messages = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const { conversations, fetchConversations } = useChat();
  const [chatWith, setChatWith] = useState<string | null>(null);

  const linkedMember = searchParams.get("chat") || searchParams.get("to");
  const listingTitle = searchParams.get("listing") || undefined;
  const openMember = chatWith || (linkedMember && linkedMember !== user?.id ? linkedMember : null);

  useEffect(() => {
    if (user) void fetchConversations();
  }, [user, fetchConversations]);

  const closeChat = () => {
    setChatWith(null);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("chat");
      next.delete("to");
      next.delete("listing");
      return next;
    }, { replace: true });
    void fetchConversations();
  };

  const unreadCount = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <Sidebar />

      <main className="pt-20 pb-20 lg:pb-6 lg:pl-64">
        <div className="px-4 lg:px-6 py-6">
          <div className="mb-6">
            <h1 className="text-3xl font-display font-bold flex items-center gap-2">
              <Mail className="w-8 h-8 text-primary" />
              Messages
              {unreadCount > 0 && (
                <Badge variant="destructive" className="ml-2">{unreadCount} new</Badge>
              )}
            </h1>
            <p className="text-muted-foreground mt-1">All your conversations in one place</p>
          </div>

          <div className="space-y-2">
            {conversations.length === 0 ? (
              <Card className="glass-effect">
                <CardContent className="p-12 text-center">
                  <MessageCircle className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
                  <h2 className="text-xl font-semibold mb-2">No messages yet</h2>
                  <p className="text-muted-foreground">
                    Message an athlete from their profile or a seller from the marketplace to start a conversation.
                  </p>
                </CardContent>
              </Card>
            ) : (
              conversations.map((c) => (
                <Card key={c.oderId} className={`glass-effect transition-all hover:shadow-glow ${c.unreadCount > 0 ? "border-primary/50 bg-primary/5" : ""}`}>
                  <CardContent className="p-0">
                    <button type="button" className="flex w-full items-center gap-3 p-4 text-left" onClick={() => setChatWith(c.oderId)}>
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={c.oderAvatar || undefined} alt="" />
                        <AvatarFallback>{c.odername[0]?.toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium truncate">{c.odername}</p>
                          {c.unreadCount > 0 && <Badge variant="default" className="text-xs">{c.unreadCount} new</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground truncate">{c.lastMessage}</p>
                      </div>
                      <div className="text-xs text-muted-foreground">{format(new Date(c.lastMessageTime), "MMM d")}</div>
                    </button>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </main>

      {openMember && (
        <ListingChatDialog
          open
          onOpenChange={(open) => !open && closeChat()}
          sellerId={openMember}
          listingTitle={openMember === linkedMember ? listingTitle : undefined}
        />
      )}
    </div>
  );
};

export default Messages;
