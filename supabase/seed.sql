-- THE CRAVE CLUB — Repeatable Idempotent Database Seed
-- Exact colors sampled from reference image:
--   Primary bright red: #D51519
--   Warm ivory cream:   #FFF9E7
--   Deep black:         #000000
--
-- Pre-launch mode: No fabricated address, phone, reviews, or delivery URLs.

-- 1. Brand Settings
insert into public.brand_settings (
  singleton_key, brand_name, tagline, primary_red, warm_cream, deep_black, display_font, body_font
) values (
  'default', 'THE CRAVE CLUB', 'YOUR CRAVINGS. OUR OBSESSION.', '#D51519', '#FFF9E7', '#000000', 'Anton', 'DM Sans'
) on conflict (singleton_key) do nothing;

-- 2. Store Settings (Pre-launch)
insert into public.store_settings (
  singleton_key, cafe_name, launch_status, city, state, announcement_text
) values (
  'default',
  'THE CRAVE CLUB',
  'pre_launch',
  'Gurugram',
  'Haryana',
  'COMING SOON TO GURUGRAM — BIG BITES. BOLD FLAVOURS. ZERO BORING FOOD.'
) on conflict (singleton_key) do nothing;

-- 3. Ordering Platforms (Disabled until owner configures real URLs)
insert into public.ordering_platforms (platform_key, display_name, button_label, message_template, is_enabled, display_order)
values
  ('swiggy', 'Swiggy', 'ORDER ON SWIGGY', null, false, 1),
  ('zomato', 'Zomato', 'ORDER ON ZOMATO', null, false, 2),
  ('whatsapp', 'WhatsApp', 'ORDER ON WHATSAPP', 'Hi The Crave Club! I''d like to place an order.', false, 3)
on conflict (platform_key) do nothing;

-- 4. PDF Menu Settings
insert into public.pdf_menu_settings (singleton_key, title, filename, page_headings)
values (
  'default',
  'THE CRAVE CLUB MENU',
  'The-Crave-Club-Menu.pdf',
  '{
    "page1": "FEED YOUR CRAVINGS",
    "page2": "SLICE & SPICE",
    "page3": "BITE INTO HAPPINESS",
    "page4": "SIP HAPPENS",
    "page5": "CHILL & INDULGE",
    "page6": "JOIN THE CLUB"
  }'::jsonb
) on conflict (singleton_key) do nothing;

-- 5. Categories (all 12)
insert into public.categories (name, slug, tagline, description, image_url, display_order, is_enabled, is_signature_collection, status)
values
  ('The Bun Club', 'the-bun-club', 'BIG. SMASHED. CRISPY.', 'Toasted brioche buns stacked high with crispy patties, molten cheese and bold house sauces.', '/images/crave-monster-burger.jpg', 1, true, false, 'published'),
  ('The Slice Club', 'the-slice-club', 'MELTY. CRUSTY. CHEESY.', 'Stone-baked pizzas available in 7-inch solo and 10-inch shareable sizes.', '/images/category-pizza.jpg', 2, true, false, 'published'),
  ('The Momo Club', 'the-momo-club', 'STEAMED. FRIED. TANDOORI.', 'Plump dumplings served with fiery red chilli-garlic chutney. Veg, Paneer & Chicken.', '/images/category-momos.jpg', 3, true, false, 'published'),
  ('The Fry Club', 'the-fry-club', 'GOLDEN. CRUNCHY. LOADED.', 'Crispy fries dusted with bold spices or drowned in molten cheese sauce & jalapenos.', '/images/crave-loaded-fries.jpg', 4, true, false, 'published'),
  ('The Pasta Club', 'the-pasta-club', 'CREAMY. SAUCY. COMFORT.', 'Slow-simmered sauces tossed with penne, roasted garlic, olives and parmesan.', '/images/category-pizza.jpg', 5, true, false, 'published'),
  ('The Snack Club', 'the-snack-club', 'GRILLED. WRAPPED. TOASTED.', 'Crunchy club sandwiches, stuffed wraps and grab-and-go bites for every mood.', '/images/crave-monster-burger.jpg', 6, true, false, 'published'),
  ('The Brew Club', 'the-brew-club', 'HOT. ICED. CAFFEINATED.', 'Bold espresso brews, creamy lattes and frosty cold coffees.', '/images/crave-monster-shake.jpg', 7, true, false, 'published'),
  ('The Shake Club', 'the-shake-club', 'THICK. DRIPPING. INDULGENT.', 'Spoon-thick diner shakes blended with real ice cream, fudge and crushed cookies.', '/images/crave-monster-shake.jpg', 8, true, false, 'published'),
  ('The Chill Club', 'the-chill-club', 'FIZZY. CITRUS. REFRESHING.', 'Vibrant mocktails and ice-cold coolers made to cut through the heat.', '/images/crave-sunset-cooler.jpg', 9, true, false, 'published'),
  ('The Sweet Club', 'the-sweet-club', 'WARM. GOOEY. SWEET.', 'Rich chocolate brownies, lava cakes and indulgent desserts.', '/images/crave-monster-shake.jpg', 10, true, false, 'published'),
  ('The Crave Box', 'the-crave-box', 'MORE FOOD. MORE MOOD.', 'Value-packed combo boxes built for solo binges, date nights and squad feasts.', '/images/crave-monster-burger.jpg', 11, true, false, 'published'),
  ('The Club Exclusives', 'the-club-exclusives', 'SIGNATURE OBSESSIONS.', 'Our four house legends — crafted big, bold and unmistakably The Crave Club.', '/images/crave-monster-burger.jpg', 12, true, true, 'published')
on conflict (slug) do nothing;

-- 6. Add-on Groups & Add-ons
insert into public.addon_groups (name, description, is_required, max_selections, display_order)
values
  ('Make It A Meal', 'Upgrade any burger with crispy fries and a chilled soft drink.', false, 2, 1),
  ('Pasta Protein Add-ons', 'Load up your pasta bowl with extra goodness.', false, 2, 2)
on conflict (name) do nothing;

insert into public.addons (addon_group_id, name, price_paise, dietary, is_available, display_order)
select id, 'Fries & Soft Drink Upgrade', 9900, 'veg', true, 1
from public.addon_groups where name = 'Make It A Meal'
on conflict do nothing;

insert into public.addons (addon_group_id, name, price_paise, dietary, is_available, display_order)
select id, 'Extra Cheddar Slice', 3000, 'veg', true, 2
from public.addon_groups where name = 'Make It A Meal'
on conflict do nothing;

insert into public.addons (addon_group_id, name, price_paise, dietary, is_available, display_order)
select id, 'Grilled Paneer', 5000, 'veg', true, 1
from public.addon_groups where name = 'Pasta Protein Add-ons'
on conflict do nothing;

insert into public.addons (addon_group_id, name, price_paise, dietary, is_available, display_order)
select id, 'Roasted Chicken', 7000, 'non_veg', true, 2
from public.addon_groups where name = 'Pasta Protein Add-ons'
on conflict do nothing;

-- 7. Menu Items (Sampled from prompt + 4 exact signature products)
insert into public.menu_items (category_id, name, slug, short_description, description, price_paise, dietary, image_url, allergens, portion_size, is_available, is_featured, is_signature, display_order, status, published_at)
select c.id, v.name, v.slug, v.short_desc, v.full_desc, v.price_paise, v.dietary::public.dietary_type, v.image_url, v.allergens, v.portion_size, true, v.is_featured, v.is_signature, v.display_order, 'published', now()
from (values
  ('the-bun-club', 'Crave Monster Burger', 'crave-monster-burger', 'Double stacked crispy patty, double melted cheddar, house crave sauce & pickles.', 'Our signature towering burger with double golden crispy patties, dripping cheddar cheese, caramelized onions, crisp lettuce, tangy pickles and smoky Crave sauce on a toasted sesame brioche bun.', 24900, 'veg', '/images/crave-monster-burger.jpg', array['Gluten','Dairy'], '1 Double Burger', true, true, 1),
  ('the-bun-club', 'Classic Crispy Crunch Burger', 'classic-crispy-crunch-burger', 'Spiced herb potato patty, crisp iceberg, red onion and creamy mayo.', 'Everyday comfort done right with a super-crunchy golden herb patty, cool lettuce, juicy tomato and house tangy mayo.', 9900, 'veg', '/images/crave-monster-burger.jpg', array['Gluten','Dairy'], '1 Regular Burger', false, false, 2),
  ('the-bun-club', 'Peri Peri Paneer Crunch', 'peri-peri-paneer-crunch', 'Crispy peri-peri paneer slab, jalapeno slaw and smoky chipotle drizzle.', 'Thick cottage cheese steak coated in crunchy cornflakes, dusted in fiery peri-peri and stacked with cool slaw.', 17900, 'veg', '/images/crave-monster-burger.jpg', array['Gluten','Dairy'], '1 Regular Burger', false, false, 3),
  ('the-bun-club', 'Nashville Fire Chicken Burger', 'nashville-fire-chicken-burger', 'Crispy buttermilk chicken glazed in hot chilli oil with dill pickles.', 'Juicy fried chicken fillet dipped in bold cayenne butter glaze, balanced with crunchy pickles and cool garlic aioli.', 21900, 'non_veg', '/images/crave-monster-burger.jpg', array['Gluten','Dairy','Egg'], '1 Regular Burger', true, false, 4),
  ('the-slice-club', 'OG Margherita', 'og-margherita', 'Slow-cooked tomato sauce, mozzarella & fresh basil.', 'Simple, bold and blistered golden with extra stretchy mozzarella and fragrant sweet basil.', 17900, 'veg', '/images/category-pizza.jpg', array['Gluten','Dairy'], '7-inch / 10-inch', false, false, 1),
  ('the-slice-club', 'Crave Loaded Farmhouse', 'crave-loaded-farmhouse', 'Bell peppers, onions, sweet corn, mushrooms, olives & jalapenos.', 'Every crunchy veggie favourite piled over rich tomato sauce and a generous layer of bubbling cheese.', 22900, 'veg', '/images/category-pizza.jpg', array['Gluten','Dairy'], '7-inch / 10-inch', true, false, 2),
  ('the-slice-club', 'Smoky Tandoori Paneer Pizza', 'smoky-tandoori-paneer-pizza', 'Char-grilled paneer cubes, red paprika, spiced onions & mint drizzle.', 'Gurugram favourite: smoky marinated paneer over cheesy crust with fiery red paprika.', 24900, 'veg', '/images/category-pizza.jpg', array['Gluten','Dairy'], '7-inch / 10-inch', false, false, 3),
  ('the-slice-club', 'BBQ Chicken Overdose', 'bbq-chicken-overdose', 'Hickory BBQ chicken, caramelized onion, jalapenos & mozzarella.', 'Sweet, smoky and savory chicken chunks with a molten cheese pull on every slice.', 27900, 'non_veg', '/images/category-pizza.jpg', array['Gluten','Dairy'], '7-inch / 10-inch', false, false, 4),
  ('the-momo-club', 'Classic Steamed Momos', 'classic-steamed-momos', 'Soft pleated dumplings served piping hot with spicy red chutney.', '6 pieces of juicy hand-pleated momos served alongside our house fiery tomato-garlic chutney.', 10900, 'veg', '/images/category-momos.jpg', array['Gluten'], '6 pcs', false, false, 1),
  ('the-momo-club', 'Kurkure Crispy Momos', 'kurkure-crispy-momos', 'Ultra-crunchy golden coating with chaat masala & fiery dip.', '6 pieces dipped in seasoned batter and crunch-fried golden brown.', 13900, 'veg', '/images/category-momos.jpg', array['Gluten','Dairy'], '6 pcs', true, false, 2),
  ('the-momo-club', 'Smoky Tandoori Momos', 'smoky-tandoori-momos', 'Char-grilled in spiced yogurt marinade, tossed in butter & herbs.', '6 smoky, buttery momos finished with lime, sesame and fiery chutney.', 14900, 'veg', '/images/category-momos.jpg', array['Gluten','Dairy'], '6 pcs', false, false, 3),
  ('the-fry-club', 'Crave Loaded Fries', 'crave-loaded-fries', 'Golden crispy fries drowned in molten cheddar, jalapenos & chilli drizzle.', 'Our legendary fry boat piled high with crisp golden fries, warm cheddar cheese sauce, sliced jalapenos, crispy garlic crunch, spicy red drizzle and fresh spring onions.', 15900, 'veg', '/images/crave-loaded-fries.jpg', array['Dairy'], 'Shareable Boat', true, true, 1),
  ('the-fry-club', 'Classic Salted Fries', 'classic-salted-fries', 'Crisp double-fried golden batons with flaky sea salt.', 'Always hot, always crunchy. Served with tomato ketchup.', 9900, 'veg', '/images/crave-loaded-fries.jpg', array[]::text[], 'Regular', false, false, 2),
  ('the-fry-club', 'Peri Peri Shake-Shake Fries', 'peri-peri-shake-shake-fries', 'Crispy fries tossed generously in tangy peri-peri spice.', 'Bold, punchy, addictive heat with a side of cool cheese dip.', 11900, 'veg', '/images/crave-loaded-fries.jpg', array[]::text[], 'Regular', false, false, 3),
  ('the-pasta-club', 'Fiery Red Arrabiata', 'fiery-red-arrabiata', 'Spicy garlic tomato sauce, olives, herbs & toasted garlic bread.', 'Penne tossed in vibrant chili-garlic tomato sauce with sweet basil and parmesan.', 18900, 'veg', '/images/category-pizza.jpg', array['Gluten','Dairy'], 'Full Bowl', false, false, 1),
  ('the-pasta-club', 'Silky White Alfredo', 'silky-white-alfredo', 'Velvety butter-cream sauce, roasted garlic, sweet corn & herbs.', 'Rich, dreamy white sauce penne topped with melted cheese and oregano.', 19900, 'veg', '/images/category-pizza.jpg', array['Gluten','Dairy'], 'Full Bowl', false, false, 2),
  ('the-pasta-club', 'Signature Pink Sauce Pasta', 'signature-pink-sauce-pasta', 'Best of both worlds: tangy tomato meets silky cream with parmesan.', 'Balanced, creamy and irresistible. Add grilled paneer or roasted chicken.', 21900, 'veg', '/images/category-pizza.jpg', array['Gluten','Dairy'], 'Full Bowl', true, false, 3),
  ('the-snack-club', 'Triple Decker Club Sandwich', 'triple-decker-club-sandwich', 'Grilled layers of veggies, cheddar, herb mayo & crunchy slaw.', 'Crispy golden toasted bread stacked three tiers high for serious hunger.', 14900, 'veg', '/images/crave-monster-burger.jpg', array['Gluten','Dairy'], '4 Triangles', false, false, 1),
  ('the-snack-club', 'Smoky Paneer Tikka Wrap', 'smoky-paneer-tikka-wrap', 'Spiced paneer tikka, crunchy onions, mint chutney & grilled tortilla.', 'Warm, flaky grilled wrap packed tight with bold north-Indian cafe flavours.', 16900, 'veg', '/images/crave-monster-burger.jpg', array['Gluten','Dairy'], '1 Large Wrap', false, false, 2),
  ('the-brew-club', 'Crave Classic Cold Coffee', 'crave-classic-cold-coffee', 'Bold espresso blended creamy with chilled milk & dark cocoa dusting.', 'Smooth, frothy and refreshing — your afternoon pick-me-up.', 12900, 'veg', '/images/crave-monster-shake.jpg', array['Dairy'], '350 ml', false, false, 1),
  ('the-brew-club', 'Hot Hazelnut Latte', 'hot-hazelnut-latte', 'Double shot espresso, velvety steamed milk & roasted hazelnut.', 'Comforting, nutty and aromatic in every sip.', 13900, 'veg', '/images/crave-monster-shake.jpg', array['Dairy'], '250 ml', false, false, 2),
  ('the-shake-club', 'Crave Monster Shake', 'crave-monster-shake', 'Thick Belgian chocolate freakshake with brownie chunk & fudge drip.', 'Our signature dessert-in-a-glass: ultra-thick dark chocolate cookie shake crowned with whipped cream, warm brownie bite and fudge ganache.', 22900, 'veg', '/images/crave-monster-shake.jpg', array['Gluten','Dairy'], '400 ml Tall Glass', true, true, 1),
  ('the-shake-club', 'Crunchy Oreo Fudge Shake', 'crunchy-oreo-fudge-shake', 'Crushed cookies spun with thick vanilla gelato & chocolate swirl.', 'Rich, nostalgic and packed with crunchy cookie bits.', 17900, 'veg', '/images/crave-monster-shake.jpg', array['Gluten','Dairy'], '350 ml', false, false, 2),
  ('the-chill-club', 'Crave Sunset Cooler', 'crave-sunset-cooler', 'Layered ruby grenadine, sparkling citrus, orange wheel & fresh mint.', 'Our signature glowing sunset mocktail: crisp fizz, tangy orange citrus, deep berry sweetness and crushed ice.', 14900, 'veg', '/images/crave-sunset-cooler.jpg', array[]::text[], '350 ml Tall Glass', true, true, 1),
  ('the-chill-club', 'Fresh Mint Lime Mojito', 'fresh-mint-lime-mojito', 'Muddled fresh mint, zesty lime wedges & sparkling soda.', 'Crisp, icy and effortlessly refreshing.', 11900, 'veg', '/images/crave-sunset-cooler.jpg', array[]::text[], '350 ml', false, false, 2),
  ('the-sweet-club', 'Warm Brownie & Ice Cream', 'warm-brownie-ice-cream', 'Fudgy chocolate walnut brownie topped with cold vanilla scoop.', 'Served warm with bubbling hot chocolate ganache drizzle.', 16900, 'veg', '/images/crave-monster-shake.jpg', array['Gluten','Dairy','Nuts'], '1 Bowl', true, false, 1),
  ('the-sweet-club', 'Molten Choco Lava Cake', 'molten-choco-lava-cake', 'Crisp dark cocoa sponge hiding a rich molten chocolate center.', 'Baked fresh so every spoonful oozes warm chocolate.', 12900, 'veg', '/images/crave-monster-shake.jpg', array['Gluten','Dairy'], '1 Piece', false, false, 2)
) as v(cat_slug, name, slug, short_desc, full_desc, price_paise, dietary, image_url, allergens, portion_size, is_featured, is_signature, display_order)
join public.categories c on c.slug = v.cat_slug
on conflict (slug) do nothing;

-- 8. Combos (6 Crave Boxes)
insert into public.combos (name, slug, description, price_paise, dietary, image_url, badge_text, is_available, is_featured, display_order, status)
values
  ('Solo Crave Box', 'solo-crave-box', 'Classic Crispy Crunch Burger + Classic Salted Fries + Mint Lime Mojito', 24900, 'veg', '/images/crave-monster-burger.jpg', 'BEST FOR ONE', true, true, 1, 'published'),
  ('Monster Obsession Box', 'monster-obsession-box', 'Crave Monster Burger + Crave Loaded Fries + Crave Sunset Cooler', 44900, 'veg', '/images/crave-loaded-fries.jpg', 'SIGNATURE BOX', true, true, 2, 'published'),
  ('Slice & Spice Duo', 'slice-and-spice-duo', '7-inch Farmhouse Pizza + Kurkure Crispy Momos (Veg) + Cold Coffee', 41900, 'veg', '/images/category-pizza.jpg', 'FAN FAVOURITE', true, false, 3, 'published'),
  ('Date Night Crave Box', 'date-night-crave-box', '2x Burgers + 1x Crave Loaded Fries + 2x Crave Sunset Coolers', 59900, 'veg', '/images/crave-sunset-cooler.jpg', 'FOR TWO', true, true, 4, 'published'),
  ('Pasta & Shake Comfort Box', 'pasta-and-shake-comfort-box', 'Signature Pink Sauce Pasta + Peri Peri Fries + Oreo Fudge Shake', 42900, 'veg', '/images/category-pizza.jpg', 'MOOD BOOSTER', true, false, 5, 'published'),
  ('Squad Feast Party Box', 'squad-feast-party-box', '10-inch Pizza + 2x Burgers + Tandoori Momos + Loaded Fries + 4 Drinks', 109900, 'veg', '/images/category-momos.jpg', 'FEED THE SQUAD', true, true, 6, 'published')
on conflict (slug) do nothing;

-- 9. Homepage Page & Sections
insert into public.website_pages (slug, title, description, status, published_at)
values ('home', 'The Crave Club — Gurugram', 'Your Cravings. Our Obsession.', 'published', now())
on conflict (slug) do nothing;

insert into public.website_sections (page_id, section_key, section_type, label, is_visible, display_order, draft_content, published_content, published_at)
select p.id, s.section_key, s.section_type, s.label, true, s.display_order, s.content::jsonb, s.content::jsonb, now()
from public.website_pages p,
(values
  ('hero', 'hero', 'Hero Storefront', 1, '{"title_top":"THE","title_main":"CRAVE CLUB","tagline":"YOUR CRAVINGS. OUR OBSESSION.","primary_cta":"EXPLORE MENU","secondary_cta":"ORDER NOW"}'),
  ('marquee', 'marquee', 'Scrolling Marquee', 2, '{"text":"BIG BITES. BOLD FLAVOURS. ZERO BORING FOOD."}'),
  ('categories', 'categories', 'Food Category Showcase', 3, '{"heading":"READY FOR A FLAVOR ADVENTURE?","subheading":"Dive into bold tastes and playful bites crafted just for you."}'),
  ('signatures', 'signatures', 'Signature Products', 4, '{"heading":"NOT JUST FOOD. AN OBSESSION."}'),
  ('collage', 'collage', 'Lifestyle Collage', 5, '{"phrase":"CRAVINGS WELCOME HERE."}'),
  ('combos', 'combos', 'The Crave Box Combos', 6, '{"heading":"MORE FOOD. MORE MOOD."}'),
  ('about', 'about', 'About The Brand', 7, '{"heading":"LIFE''S TOO SHORT FOR BORING FOOD.","body":"The Crave Club is built for people who take their cravings seriously. From crispy burgers and cheesy pizzas to loaded fries, refreshing coolers and indulgent shakes, we''re here to make every bite worth coming back for."}'),
  ('reviews', 'reviews', 'Customer Reviews', 8, '{"heading":"REAL TALK FROM REAL FOODIES","empty_message":"THE CLUB IS JUST GETTING STARTED."}'),
  ('ordering', 'ordering', 'Online Ordering', 9, '{"heading":"HUNGRY YET?"}'),
  ('location', 'location', 'Find Us', 10, '{"heading":"COMING SOON TO GURUGRAM."}')
) as s(section_key, section_type, label, display_order, content)
where p.slug = 'home'
on conflict (page_id, section_key) do nothing;

-- 10. Navigation Links
insert into public.navigation_links (location, label, href, badge_text, is_external, is_visible, display_order)
select v.location, v.label, v.href, v.badge_text, false, true, v.display_order
from (values
  ('overlay', 'Home', '/', null, 1),
  ('overlay', 'Explore Menu', '/menu', 'FULL MENU', 2),
  ('overlay', 'Club Exclusives', '/menu?category=the-club-exclusives', 'HOT', 3),
  ('overlay', 'Crave Box', '/#crave-box', 'COMBOS', 4),
  ('overlay', 'About Us', '/#about', null, 5),
  ('overlay', 'Find Us', '/#find-us', 'GURUGRAM', 6),
  ('overlay', 'Order Online', '/#order', null, 7)
) as v(location, label, href, badge_text, display_order)
where not exists (select 1 from public.navigation_links limit 1);

-- 11. SEO Defaults
insert into public.seo_settings (page_slug, meta_title, meta_description, og_title, og_description)
values
  ('home', 'THE CRAVE CLUB — Gurugram | Your Cravings. Our Obsession.', 'Affordable-premium fast-food café in Gurugram. Burgers, stone-baked pizzas, loaded fries, momos, thick shakes & coolers.', 'THE CRAVE CLUB — Gurugram', 'Big bites. Bold flavours. Zero boring food.'),
  ('menu', 'Menu — THE CRAVE CLUB | What Are You Craving?', 'Browse the complete menu of The Crave Club Gurugram with INR prices, sizes, variants, combos and downloadable PDF menu.', 'Menu — THE CRAVE CLUB', 'Explore burgers, pizzas, momos, fries, shakes & Crave Box combos.')
on conflict (page_slug) do nothing;
