import { useListUsers, useToggleUserBan, useDeleteUser } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Ban, Trash2, ShieldCheck } from "lucide-react";

export default function AdminUsers() {
  const { data: users, isLoading } = useListUsers({ query: { queryKey: ["/api/users"] } });
  const toggleBan = useToggleUserBan();
  const deleteUser = useDeleteUser();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleToggleBan = (id: number, isBanned: boolean) => {
    toggleBan.mutate(
      { id, data: { isBanned: !isBanned } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/users"] });
          toast({ title: isBanned ? "User unbanned" : "User banned", variant: isBanned ? "default" : "destructive" });
        }
      }
    );
  };

  const handleDelete = (id: number) => {
    if (confirm("Permanently delete this user? This cannot be undone.")) {
      deleteUser.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/users"] });
            toast({ title: "User deleted" });
          }
        }
      );
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold uppercase tracking-tight">Users</h1>
        <p className="text-muted-foreground">Manage customer accounts and access.</p>
      </div>

      <div className="bg-card border border-border/50 rounded-xl overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/20">
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8">Loading...</TableCell></TableRow>
            ) : users?.map(user => (
              <TableRow key={user.id} className={user.isBanned ? "opacity-60" : ""}>
                <TableCell className="font-bold">{user.name}</TableCell>
                <TableCell className="text-muted-foreground">{user.email}</TableCell>
                <TableCell>
                  <Badge variant={user.role === "admin" ? "default" : "secondary"} className="uppercase tracking-widest text-[10px]">
                    {user.role}
                  </Badge>
                </TableCell>
                <TableCell>
                  {user.isBanned ? (
                    <Badge variant="destructive" className="uppercase tracking-widest text-[10px]">Banned</Badge>
                  ) : (
                    <Badge className="bg-green-500/20 text-green-500 uppercase tracking-widest text-[10px]">Active</Badge>
                  )}
                </TableCell>
                <TableCell className="text-sm font-mono text-muted-foreground">
                  {format(new Date(user.createdAt), "MMM dd, yyyy")}
                </TableCell>
                <TableCell className="text-right">
                  {user.role !== "admin" && (
                    <div className="flex justify-end gap-2">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => handleToggleBan(user.id, user.isBanned)}
                        title={user.isBanned ? "Unban User" : "Ban User"}
                      >
                        {user.isBanned ? <ShieldCheck className="h-4 w-4 text-green-500" /> : <Ban className="h-4 w-4 text-orange-500" />}
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="text-destructive hover:text-destructive hover:bg-destructive/10" 
                        onClick={() => handleDelete(user.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
