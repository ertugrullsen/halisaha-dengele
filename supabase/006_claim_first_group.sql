-- Halı Saha Dengele — gruplar (2/3: İLK GRUBU SAHİPLENME)
-- Sitede kayıt olduktan SONRA çalıştırılır.
--
-- Aşağıdaki 'EPOSTA@ORNEK.COM' yerine sitede kayıt olurken kullandığın e-postayı yaz.
-- Mevcut oyuncuların ve maçların bulunduğu "İlk Grup"un organizatörü olursun.
-- Tekrar çalıştırılması güvenlidir.

insert into public.group_members (group_id, user_id, role)
select g.id, u.id, 'organizer'
from (select id from public.groups order by created_at limit 1) g,
     auth.users u
where lower(u.email) = lower('EPOSTA@ORNEK.COM')
on conflict (group_id, user_id) do update set role = 'organizer';

-- Kontrol: bir satır dönmeli.
select g.name as grup, u.email, m.role
from public.group_members m
join public.groups g on g.id = m.group_id
join auth.users u on u.id = m.user_id;
