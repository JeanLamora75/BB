-- Preserve referenced illustrations even when archived.
ALTER TABLE public.events
 ADD CONSTRAINT events_opening_illustration_fk FOREIGN KEY(opening_illustration_code) REFERENCES public.event_illustrations(code) ON DELETE RESTRICT ON UPDATE RESTRICT,
 ADD CONSTRAINT events_closing_illustration_fk FOREIGN KEY(closing_illustration_code) REFERENCES public.event_illustrations(code) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE public.outcomes
 ADD CONSTRAINT outcomes_illustration_fk FOREIGN KEY(illustration_code) REFERENCES public.event_illustrations(code) ON DELETE RESTRICT ON UPDATE RESTRICT;
CREATE INDEX events_opening_illustration_idx ON public.events(opening_illustration_code);
CREATE INDEX events_closing_illustration_idx ON public.events(closing_illustration_code);
CREATE INDEX outcomes_illustration_idx ON public.outcomes(illustration_code);
