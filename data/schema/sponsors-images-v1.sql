ALTER TABLE public.items
  ADD COLUMN icon_file text,
  ADD COLUMN illustration_file text,
  ADD CONSTRAINT items_icon_file_check CHECK (icon_file COLLATE "C" ~ '^[a-z0-9_-]+[.](png|webp)$' AND char_length(icon_file) <= 200 AND icon_file COLLATE "C" !~ '^(con|prn|aux|nul|com[0-9]|lpt[0-9])[.]'),
  ADD CONSTRAINT items_illustration_file_check CHECK (illustration_file COLLATE "C" ~ '^[a-z0-9_-]+[.](png|webp)$' AND char_length(illustration_file) <= 200 AND illustration_file COLLATE "C" !~ '^(con|prn|aux|nul|com[0-9]|lpt[0-9])[.]');

ALTER TABLE public.sponsors
  ADD COLUMN description_key text,
  ADD COLUMN slogan_key text,
  ADD COLUMN logo_file text,
  ADD COLUMN origin_destination_id text,
  ADD COLUMN reach text,
  ADD CONSTRAINT sponsors_logo_file_check CHECK (logo_file COLLATE "C" ~ '^[a-z0-9_-]+[.](png|webp)$' AND char_length(logo_file) <= 200 AND logo_file COLLATE "C" !~ '^(con|prn|aux|nul|com[0-9]|lpt[0-9])[.]'),
  ADD CONSTRAINT sponsors_reach_check CHECK (reach COLLATE "C" ~ '^(local|territorial|regional|interregional|global)$');
