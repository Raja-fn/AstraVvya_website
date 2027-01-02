-- Hides the test content from the website and the app. Nothing is deleted:
-- to undo, run it again with true / true / 'live'.

-- The pandit "Raj" (₹1/min); their services hide with them.
update public.astrologers set is_verified = false, status = 'offline'
  where id = 'b0afc41c-0940-40aa-b164-83491d92a055';

-- Their pooja "Home" (₹5,000).
update public.pooja_packages set is_active = false
  where id = '766c6276-aaf5-4634-8dc9-4ad1cb9a79bc';

-- Their community posts, "Brst time" and "Good vibe".
update public.community_posts set status = 'hidden'
  where id in ('2cc6a8c6-9582-4a85-82c4-3e07f2611392', '51100e17-7ff7-440c-8b59-f51c20dce308');
