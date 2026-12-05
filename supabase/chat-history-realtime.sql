begin;

drop policy if exists "Receive chat history change notices" on realtime.messages;
create policy "Receive chat history change notices"
  on realtime.messages
  for select
  to authenticated
  using (
    extension = 'broadcast'
    and (
      (select realtime.topic()) = 'chat-history:' || (select auth.uid())::text
      or (
        (select realtime.topic()) = 'chat-history:admin'
        and (select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin'
      )
    )
  );

create or replace function public.notify_chat_history_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_id uuid;
begin
  account_id := case when tg_op = 'DELETE' then old.user_id else new.user_id end;
  perform realtime.send('{}'::jsonb, 'chat-history-changed', 'chat-history:' || account_id::text, true);
  if tg_op = 'UPDATE' and old.user_id is distinct from new.user_id then
    perform realtime.send('{}'::jsonb, 'chat-history-changed', 'chat-history:' || old.user_id::text, true);
  end if;
  perform realtime.send('{}'::jsonb, 'chat-history-changed', 'chat-history:admin', true);
  return null;
end;
$$;

revoke execute on function public.notify_chat_history_change() from public, anon, authenticated;

drop trigger if exists notify_chat_history_change on public.chat_history;
create trigger notify_chat_history_change
  after insert or update or delete on public.chat_history
  for each row execute function public.notify_chat_history_change();

commit;
