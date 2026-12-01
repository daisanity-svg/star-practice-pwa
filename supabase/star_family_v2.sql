-- The owner's authenticated identity scopes every new game record.
create table public.star_homes (
  owner uuid primary key references auth.users(id) on delete cascade,
  difficulty jsonb not null default '{}',
  game jsonb not null default '{"stateVersion":6,"energy":0,"stars":0,"growthLevel":1,"feedCount":0,"playCount":0,"intimacyLevel":1,"bossWins":0}',
  stops int not null default 0,
  next_card uuid, favorite uuid
);
create table public.star_cards (
  id uuid primary key, owner uuid not null references public.star_homes(owner) on delete cascade,
  name text not null check(length(name) between 1 and 180), series text not null,
  active boolean not null default true, created timestamptz not null default now(), obtained date,
  unique(owner, obtained)
);
create table public.star_rounds (
  owner uuid not null references public.star_homes(owner) on delete cascade,
  id uuid not null, day date not null default ((now() at time zone 'Asia/Taipei')::date),
  hints text[] not null default '{}', traces int not null default 0, primary key(owner,id)
);
create index star_rounds_day on public.star_rounds(owner,day);
create table public.star_actions (
  owner uuid not null references public.star_homes(owner) on delete cascade, receipt text not null,
  primary key(owner,receipt)
);
alter table public.star_homes enable row level security;
alter table public.star_cards enable row level security;
alter table public.star_rounds enable row level security;
alter table public.star_actions enable row level security;
revoke all on public.star_homes,public.star_cards,public.star_rounds,public.star_actions from public,anon,authenticated;
grant select on public.star_homes,public.star_cards,public.star_rounds to authenticated;
create policy star_homes_read on public.star_homes for select to authenticated using(owner=(select auth.uid()));
create policy star_cards_read on public.star_cards for select to authenticated using(owner=(select auth.uid()));
create policy star_rounds_read on public.star_rounds for select to authenticated using(owner=(select auth.uid()));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
('star-family-cards','star-family-cards',false,12582912,array['image/png','image/jpeg','image/webp']);
create policy star_photo_read on storage.objects for select to authenticated
using(bucket_id='star-family-cards' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy star_photo_add on storage.objects for insert to authenticated
with check(bucket_id='star-family-cards' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy star_photo_remove on storage.objects for delete to authenticated
using(bucket_id='star-family-cards' and (storage.foldername(name))[1]=(select auth.uid())::text
and not exists(select 1 from public.star_cards c where c.owner=(select auth.uid()) and c.id::text=storage.filename(name)));

create function public.star_family_action(op text, payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 u uuid := auth.uid(); h public.star_homes; c uuid; item jsonb;
 d date := (now() at time zone 'Asia/Taipei')::date;
 g jsonb; e int; s int; l int; f int; p int; b int; n int; receipt text; done boolean;
begin
 if u is null then raise exception 'Sign in required'; end if;
 insert into public.star_homes(owner) values(u) on conflict do nothing;
 select * into strict h from public.star_homes where owner=u for update;
 if op='home' then return to_jsonb(h);
 elsif op='difficulty' then update public.star_homes set difficulty=payload where owner=u;
 elsif op='upload' then
  for item in select value from jsonb_array_elements(payload->'cards') loop
   c:=(item->>'id')::uuid;
   if not exists(select 1 from storage.objects where bucket_id='star-family-cards' and name=u::text||'/'||c::text) then raise exception '圖片尚未上傳';end if;
   insert into public.star_cards(id,owner,name,series) values(c,u,trim(item->>'name'),left(item->>'series',180)) on conflict(id) do nothing;
  end loop;
 elsif op in ('next','favorite','toggle') then
  c:=(payload->>'id')::uuid;
  if op='next' then
   if not exists(select 1 from public.star_cards where owner=u and id=c and active and obtained is null) then raise exception '卡片不可領';end if;
   update public.star_homes set next_card=c where owner=u;
  elsif op='favorite' then
   if not exists(select 1 from public.star_cards where owner=u and id=c and obtained is not null) then raise exception '卡片尚未收藏';end if;
   update public.star_homes set favorite=c where owner=u;
  else
   update public.star_cards set active=not active where id=c and owner=u and obtained is null;
   update public.star_homes set next_card=null where owner=u and next_card=c;
  end if;
 elsif op='round' then
  insert into public.star_rounds(owner,id,hints,traces) values(u,(payload->>'id')::uuid,
    array(select jsonb_array_elements_text(payload->'hints')), coalesce((payload->>'traces')::int,0)) on conflict do nothing;
 elsif op='claim' then
  select id into c from public.star_cards where owner=u and obtained=d;
  if c is not null then return to_jsonb(c); end if;
  if not exists(select 1 from public.star_rounds where owner=u and day=d) then raise exception '先陪小光獸完成一輪練習';end if;
  select id into c from public.star_cards where owner=u and active and obtained is null order by (id=h.next_card) desc nulls last, random() limit 1;
  if c is null then raise exception '今天的練習已記下，補卡後就能領';end if;
  update public.star_cards set obtained=d where owner=u and id=c;
  update public.star_homes set next_card=null where owner=u and next_card=c;
  return to_jsonb(c);
 elsif op in ('credit','feed','play','stop') then
  receipt:=op||':'||coalesce(payload->>'receipt','');
  if length(receipt)<9 or length(receipt)>120 then raise exception '無效的進度紀錄';end if;
  insert into public.star_actions(owner,receipt) values(u,receipt) on conflict do nothing;
  if not found then return to_jsonb(h);end if;
  g:=h.game;e:=(g->>'energy')::int;s:=(g->>'stars')::int;l:=(g->>'growthLevel')::int;
  f:=(g->>'feedCount')::int;p:=(g->>'playCount')::int;b:=(g->>'intimacyLevel')::int;
  if op='credit' then
   e:=e+1;
   if (payload->>'final')::boolean then s:=s+2;end if;
  elsif op='feed' then
   if e<2 then raise exception '能量不足';end if;
   if l<25 then
    e:=e-2;f:=f+1;
    if f>=(case l when 1 then 2 when 2 then 3 when 3 then 5 else 10 end) then l:=l+1;f:=0;end if;
   end if;
   g:=g||'{"petMood":"happy"}';
  elsif op='play' then
   if s<1 then raise exception '星星幣不足';end if;
   s:=s-1;p:=p+1;if p>=10 then b:=b+1;p:=0;end if;
   g:=g||'{"petMood":"excited"}';
  elsif op='stop' then
   n:=(payload->>'index')::int;
   if n=h.stops and n between 0 and 9 then
    update public.star_homes set stops=stops+1 where owner=u;
    if n in (2,5,8) then s:=s+2;g:=g||jsonb_build_object('bossWins',(g->>'bossWins')::int+1);end if;
   end if;
  end if;
  update public.star_homes set game=g||jsonb_build_object('energy',e,'stars',s,'growthLevel',l,'feedCount',f,'playCount',p,'intimacyLevel',b) where owner=u;
 else raise exception '未知的操作';end if;
 select * into h from public.star_homes where owner=u;
 return to_jsonb(h);
end;
$$;
revoke all on function public.star_family_action(text,jsonb) from public,anon;
grant execute on function public.star_family_action(text,jsonb) to authenticated;
