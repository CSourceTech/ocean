ALTER TABLE public.subscriptions ADD COLUMN plan text NOT NULL DEFAULT 'lite' CHECK (plan IN ('lite','pro','pro_max'));
UPDATE public.subscriptions SET plan = 'pro_max' WHERE status = 'active';
ALTER TABLE public.hr_contacts ADD COLUMN track text CHECK (track IN ('technical','non-technical','any'));
ALTER TABLE public.resumes ADD COLUMN ats_score integer CHECK (ats_score BETWEEN 0 AND 100);
ALTER TABLE public.resumes ADD COLUMN ats_tips jsonb;