-- Training links are personal: whoever holds the token can take the training
-- and sign as that employee. Only owners and admins (who create and send the
-- links) may read assignments; a plain member could otherwise copy a
-- colleague's link and sign in their name.
drop policy if exists "Members read their clinic's training assignments" on public.training_assignments;

create policy "Owners and admins read their clinic's training assignments"
  on public.training_assignments for select to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));
