import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";

export function SignOutButton({ label = "Sign out" }: { label?: string }) {
  return (
    <form action={signOut}>
      <Button type="submit" variant="ghost" size="lg" className="text-muted-foreground">
        <LogOut data-icon="inline-start" />
        {label}
      </Button>
    </form>
  );
}
