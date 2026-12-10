"use client";

import { Button } from "@/components/ui/button";

import { removeMember } from "../actions";

/** Remove a colleague (or leave), after a confirmation. */
export function RemoveMemberButton({ userId, label, confirm }: { userId: string; label: string; confirm: string }) {
  return (
    <form
      action={removeMember}
      onSubmit={(e) => {
        if (!window.confirm(confirm)) e.preventDefault();
      }}
    >
      <input type="hidden" name="user_id" value={userId} />
      <Button type="submit" variant="ghost" size="sm" className="text-red-700 hover:bg-red-50 hover:text-red-800">
        {label}
      </Button>
    </form>
  );
}
