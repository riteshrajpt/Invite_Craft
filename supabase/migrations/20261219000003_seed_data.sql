-- ============================================================
-- InviteCraft — Seed Data (Categories, Plans, Settings, 12 Templates)
-- ============================================================

-- 15 Categories
insert into public.categories (slug, name, description, icon, accent_color, sort_order) values
  ('wedding', 'Wedding', 'Timeless wedding cards & royal Indian shaadi invites', 'Heart', '#233C34', 1),
  ('engagement', 'Engagement', 'Ring ceremony & roka invitations', 'Gem', '#C29D68', 2),
  ('birthday', 'Birthday', 'Milestone dinners, soirées & brunch celebrations', 'Cake', '#B68480', 3),
  ('kids-birthday', 'Kids Birthday', 'Playful illustrated themes for little dreamers', 'Sparkles', '#3B6E8C', 4),
  ('anniversary', 'Anniversary', 'Honoring years of love & shared milestones', 'CalendarHeart', '#517F70', 5),
  ('griha-pravesh', 'Griha Pravesh', 'Sacred housewarming blessings & auspicious invites', 'Home', '#A67F4B', 6),
  ('baby-shower', 'Baby Shower', 'Soft pastel invites for godh bharai & showers', 'Baby', '#C99B97', 7),
  ('naming-ceremony', 'Naming Ceremony', 'Warm naamkaran cards celebrating new beginnings', 'Feather', '#7CA395', 8),
  ('retirement', 'Retirement', 'Distinguished farewells for inspiring careers', 'Award', '#3D3D3D', 9),
  ('corporate', 'Corporate', 'Editorial keynote, summit & launch invitations', 'Briefcase', '#233C34', 10),
  ('religious-events', 'Religious Events', 'Satyanarayan puja, path & spiritual gatherings', 'Flame', '#8C3B2B', 11),
  ('festival-greetings', 'Festival Greetings', 'Diwali, Eid, Holi & seasonal celebration cards', 'Sun', '#C29D68', 12),
  ('reception', 'Reception', 'Black-tie evening receptions & cocktail nights', 'Wine', '#1B2E28', 13),
  ('haldi-mehndi', 'Haldi & Mehndi', 'Sunlit marigold & botanical pre-wedding festivities', 'Flower2', '#B5892E', 14),
  ('party-invitations', 'Party Invitations', 'Dinner parties, house gatherings & garden toasts', 'PartyPopper', '#5D5A55', 15)
on conflict (slug) do update
set name = excluded.name,
    description = excluded.description,
    sort_order = excluded.sort_order;

-- 3 Configurable Plans
insert into public.plans (
  code, name, tagline, price_paise, currency, features, entitlements,
  is_active, is_future, is_featured, sort_order
) values
  (
    'basic',
    'Basic',
    'Crisp HD invitation image for instant sharing',
    9900,
    'INR',
    '["1 personalized digital invitation", "HD PNG & JPG export (1080×1920 / 1080×1350)", "Watermark-free high-resolution download", "WhatsApp, Instagram & Facebook share text", "English & Hindi Devanagari font support"]'::jsonb,
    '{"can_export_hd": true, "can_remove_watermark": true, "can_publish_website": false, "can_use_rsvp": false, "can_use_gallery": false, "can_use_countdown": false, "can_use_maps": false, "can_export_video": false}'::jsonb,
    true, false, false, 1
  ),
  (
    'premium',
    'Premium',
    'HD card plus a mobile-first invitation website & RSVP',
    29900,
    'INR',
    '["Everything in Basic", "Personalized invitation website (/i/slug)", "Photo gallery & event schedule timeline", "Live event countdown timer", "Google Maps directions button", "Complete guest RSVP management dashboard", "Optional password protection & publish toggle"]'::jsonb,
    '{"can_export_hd": true, "can_remove_watermark": true, "can_publish_website": true, "can_use_rsvp": true, "can_use_gallery": true, "can_use_countdown": true, "can_use_maps": true, "can_export_video": false}'::jsonb,
    true, false, true, 2
  ),
  (
    'ultimate',
    'Ultimate',
    'Animated & personalized video invitations (coming soon)',
    49900,
    'INR',
    '["Everything in Premium", "Animated invitation reveal export", "Personalized MP4 video invitation", "Custom soundtrack licensing"]'::jsonb,
    '{"can_export_hd": true, "can_remove_watermark": true, "can_publish_website": true, "can_use_rsvp": true, "can_use_gallery": true, "can_use_countdown": true, "can_use_maps": true, "can_export_video": true}'::jsonb,
    false, true, false, 3
  )
on conflict (code) do update
set name = excluded.name,
    tagline = excluded.tagline,
    price_paise = excluded.price_paise,
    features = excluded.features,
    entitlements = excluded.entitlements,
    is_active = excluded.is_active,
    is_future = excluded.is_future;

-- Application settings
insert into public.application_settings (key, value, description, is_public) values
  ('brand', '{"name":"InviteCraft","support_email":"support@invitecraft.app","default_currency":"INR"}'::jsonb, 'Public brand metadata', true),
  ('payments', '{"mode":"test","provider":"razorpay","allow_coupons":false}'::jsonb, 'Payment gateway settings', false),
  ('features', '{"google_oauth_enabled":false,"ultimate_plan_enabled":false,"watermark_text":"INVITECRAFT PREVIEW"}'::jsonb, 'Feature flags', true)
on conflict (key) do nothing;

-- 12 Original Templates (summary rows; full versioned JSON definitions live in app + admin updates)
insert into public.templates (
  slug, name, subtitle, category_id, style, supported_languages,
  default_plan_code, base_price_paise, editable_features, tags, is_featured, is_published
)
select
  t.slug, t.name, t.subtitle, c.id, t.style, t.langs,
  'basic', t.price_paise, t.features, t.tags, t.featured, true
from (
  values
    ('royal-emerald-haveli', 'Royal Emerald Haveli', 'Scalloped arch frame with gold filigree and Hindi calligraphy support', 'wedding', 'traditional_indian', array['en','hi','en-hi'], 9900, '["Names","Event Date","Time & Venue","Family Hosts","Hindi Support","Photo Optional","Maps Link"]'::jsonb, array['wedding','royal','hindi','emerald'], true),
    ('ivory-botanical-vows', 'Ivory Botanical Vows', 'Editorial serif vows framed by hand-drawn olive & eucalyptus sprays', 'wedding', 'floral', array['en'], 9900, '["Couple Portrait","Wedding Date","Ceremony & Reception","RSVP Line","Custom Palette"]'::jsonb, array['wedding','floral','minimal','editorial'], true),
    ('jaipur-palace-courtyard', 'Jaipur Palace Courtyard', 'Warm sandstone jharokha silhouette with festive dual-event schedule', 'wedding', 'royal', array['en','hi','en-hi'], 9900, '["Dual Event Times","Parent Names","Hindi Shloka","Venue Address","Color Themes"]'::jsonb, array['wedding','jaipur','indian','luxury'], true),
    ('champagne-soiree', 'Champagne Soirée', 'Midnight forest poster with brushed gold accents and portrait frame', 'birthday', 'luxury', array['en'], 9900, '["Portrait Photo","Milestone Age","Dress Code","Venue & Time","Custom Accent"]'::jsonb, array['birthday','luxury','evening','modern'], true),
    ('blush-garden-brunch', 'Blush Garden Brunch', 'Dusty rose watercolor arch with delicate meadow blooms', 'birthday', 'floral', array['en'], 9900, '["Host Details","Brunch Menu Note","Date & Venue","Portrait Frame","Soft Palettes"]'::jsonb, array['birthday','brunch','floral','rose'], false),
    ('starlight-safari-parade', 'Starlight Safari Parade', 'Joyful storybook sky with balloons, stars, and a rounded badge photo', 'kids-birthday', 'cartoon', array['en'], 9900, '["Child Photo","Age Badge","Party Games Note","RSVP Phone","Bright Themes"]'::jsonb, array['kids','birthday','cartoon','festive'], true),
    ('written-in-gold', 'Written in Gold', 'Interlocking gold rings inside a romantic dusty rose arch frame', 'engagement', 'modern', array['en','hi','en-hi'], 9900, '["Circle Couple Photo","Ring Ceremony Date","Family Blessing","Maps Link","Hindi Ready"]'::jsonb, array['engagement','roka','gold','modern'], true),
    ('silver-sage-milestones', 'Silver & Sage Milestones', 'Timeless pressed-leaf crest honoring decades of companionship', 'anniversary', 'minimal', array['en'], 9900, '["Milestone Years","Couple Photo","Toast Time","Family Hosts","Classic Serif"]'::jsonb, array['anniversary','minimal','sage','rustic'], false),
    ('shubh-griha-pravesh', 'Shubh Griha Pravesh', 'Sacred kalash emblem framed by marigold & mango-leaf toran motifs', 'griha-pravesh', 'traditional_indian', array['en','hi','en-hi'], 9900, '["Puja Muhurat","Lunch Time","Home Address","Hindi Blessing","Maps Link"]'::jsonb, array['housewarming','griha-pravesh','hindi','traditional'], true),
    ('meadow-cloud-welcome', 'Meadow Cloud Welcome', 'Serene clouds, twinkling stars, and soft botanical garland', 'baby-shower', 'floral', array['en'], 9900, '["Parents Names","Shower Date","Theme Note","RSVP Details","Pastel Themes"]'::jsonb, array['baby-shower','godh-bharai','pastel','soft'], false),
    ('summit-editorial-keynote', 'Summit Editorial Keynote', 'Architectural Swiss grid built for leadership forums and launches', 'corporate', 'modern', array['en'], 9900, '["Event Title","Keynote Speaker","Agenda Highlights","Venue & Registration","Brand Colors"]'::jsonb, array['corporate','summit','modern','minimal'], false),
    ('sacred-lotus-satyanarayan', 'Sacred Lotus Satyanarayan', 'Ornate lotus border and glowing diya accent for auspicious prayers', 'religious-events', 'festive', array['en','hi','en-hi'], 9900, '["Puja Title","Hindi Shloka","Prasad Timing","Host Family","Venue & Maps"]'::jsonb, array['religious','puja','hindi','lotus'], false)
) as t(slug, name, subtitle, cat_slug, style, langs, price_paise, features, tags, featured)
join public.categories c on c.slug = t.cat_slug
on conflict (slug) do update
set name = excluded.name,
    subtitle = excluded.subtitle,
    is_featured = excluded.is_featured;
