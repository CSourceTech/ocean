CREATE OR REPLACE FUNCTION public.save_reviewed_document(p_user_id uuid,p_expected_version integer,p_path text,p_name text,p_parsed jsonb,p_raw text,p_certificate jsonb DEFAULT NULL) RETURNS integer LANGUAGE plpgsql SET search_path=public AS $$ DECLARE current_version integer; next_version integer; BEGIN
PERFORM 1 FROM public.profiles WHERE id=p_user_id FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Complete your profile first'; END IF;
SELECT version INTO current_version FROM public.resumes WHERE user_id=p_user_id;
IF coalesce(current_version,0) <> p_expected_version THEN RAISE EXCEPTION 'Your resume changed during this upload. Please try again.'; END IF;
IF p_path NOT LIKE p_user_id::text || '/%' THEN RAISE EXCEPTION 'Invalid resume path'; END IF;
next_version := coalesce(current_version,0)+1;
IF p_certificate IS NOT NULL THEN
IF p_certificate->>'file_path' NOT LIKE p_user_id::text || '/%' THEN RAISE EXCEPTION 'Invalid certificate path'; END IF;
IF p_certificate->>'course_id' IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.recommendations WHERE user_id=p_user_id AND course_id=(p_certificate->>'course_id')::uuid AND status='completed') THEN RAISE EXCEPTION 'Mark the course as done before uploading its certificate'; END IF;
INSERT INTO public.certificates(user_id,course_id,title,issuer,file_path,content_hash,credential_key,review_status,review_notes) VALUES(p_user_id,(p_certificate->>'course_id')::uuid,p_certificate->>'title',p_certificate->>'issuer',p_certificate->>'file_path',p_certificate->>'content_hash',p_certificate->>'credential_key','checked',p_certificate->>'review_notes');
END IF;
INSERT INTO public.resumes(user_id,file_path,file_name,parsed,raw_text,version,updated_at) VALUES(p_user_id,p_path,p_name,p_parsed,nullif(p_raw,''),next_version,now()) ON CONFLICT(user_id) DO UPDATE SET file_path=excluded.file_path,file_name=excluded.file_name,parsed=excluded.parsed,raw_text=coalesce(excluded.raw_text,resumes.raw_text),version=excluded.version,updated_at=excluded.updated_at;
RETURN next_version;
END; $$;
REVOKE ALL ON FUNCTION public.save_reviewed_document(uuid,integer,text,text,jsonb,text,jsonb) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_reviewed_document(uuid,integer,text,text,jsonb,text,jsonb) TO service_role;
ALTER POLICY "own files update" ON storage.objects USING(false) WITH CHECK(false);
ALTER POLICY "own files delete" ON storage.objects USING(false);