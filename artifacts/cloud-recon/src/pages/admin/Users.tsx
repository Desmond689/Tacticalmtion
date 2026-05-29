import { useListUsers, useToggleUserBan, useDeleteUser } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Ban, Trash2, ShieldCheck, Users } from "lucide-react";

export default function AdminUsers() {
  const { data: users, isLoading } = useListUsers({ query: { queryKey: ["/api/admin/users"] } });
  const toggleBan = useToggleUserBan();
  const deleteUser = useDeleteUser();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleToggleBan = (id: number, isBanned: boolean, name: string) => {
    toggleBan.mutate(
      { id, data: { isBanned: !isBanned } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
          toast({ title: isBanned ? `${name} unbanned` : `${name} banned` });
        },
        onError: () => toast({ title: "Action failed", variant: "destructive" }),
      }
    );
  };

  const handleDelete = (id: number, name: string) => {
    if (confirm(`Permanently delete ${name}? This cannot be undone.`)) {
      deleteUser.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
            toast({ title: "User deleted" });
          },
          onError: () => toast({ title: "Delete failed", variant: "destructive" }),
        }
      );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Users</h1>
        <p className="text-muted-foreground text-sm">Manage customer accounts and access.</p>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading users...</div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block bg-card border border-border/50 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead className="bg-secondary/30 border-b border-border/50">
                <tr>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Name</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Email</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Role</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Status</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Joined</th>
                  <th className="text-right p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {users?.map((user) => (
                  <tr key={user.id} className={`hover:bg-secondary/20 transition-colors ${user.isBanned ? "opacity-60" : ""}`}>
                    <td className="p-4 font-semibold">{user.name}</td>
                    <td className="p-4 text-sm text-muted-foreground">{user.email}</td>
                    <td className="p-4">
                      <Badge variant={user.role === "admin" ? "default" : "secondary"} className="text-xs">
                        {user.role}
                      </Badge>
                    </td>
                    <td className="p-4">
                      {user.isBanned ? (
                        <Badge variant="destructive" className="text-xs">Banned</Badge>
                      ) : (
                        <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-xs">Active</Badge>
                      )}
                    </td>
                    <td className="p-4 text-sm font-mono text-muted-foreground">
                      {format(new Date(user.createdAt), "MMM dd, yyyy")}
                    </td>
                    <td className="p-4 text-right">
                      {user.role !== "admin" && (
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleToggleBan(user.id, user.isBanned, user.name)}
                            title={user.isBanned ? "Unban" : "Ban"}
                            className="h-8 w-8"
                          >
                            {user.isBanned ? (
                              <ShieldCheck className="h-4 w-4 text-green-500" />
                            ) : (
                              <Ban className="h-4 w-4 text-orange-500" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => handleDelete(user.id, user.name)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {users?.map((user) => (
              <div key={user.id} className={`bg-card border border-border/50 rounded-xl p-4 ${user.isBanned ? "opacity-70" : ""}`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-bold">{user.name}</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {user.isBanned ? (
                      <Badge variant="destructive" className="text-xs">Banned</Badge>
                    ) : (
                      <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-xs">Active</Badge>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/40">
                  <div className="flex items-center gap-2">
                    <Badge variant={user.role === "admin" ? "default" : "secondary"} className="text-xs">
                      {user.role}
                    </Badge>
                    <span className="text-xs text-muted-foreground font-mono">
                      {format(new Date(user.createdAt), "MMM dd, yyyy")}
                    </span>
                  </div>

                  {user.role !== "admin" && (
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleToggleBan(user.id, user.isBanned, user.name)}
                      >
                        {user.isBanned ? (
                          <ShieldCheck className="h-4 w-4 text-green-500" />
                        ) : (
                          <Ban className="h-4 w-4 text-orange-500" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => handleDelete(user.id, user.name)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
