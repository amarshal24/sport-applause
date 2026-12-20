CREATE OR REPLACE FUNCTION public.mirror_message_to_chat()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.chat_messages (sender_id, recipient_id, content, read, created_at)
  VALUES (
    NEW.sender_id,
    NEW.recipient_id,
    CASE WHEN btrim(coalesce(NEW.subject, '')) <> '' THEN btrim(NEW.subject) || E'\n\n' || NEW.content ELSE NEW.content END,
    NEW.read,
    NEW.created_at
  );
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.mirror_message_to_chat() FROM PUBLIC, anon, authenticated;

INSERT INTO public.chat_messages (sender_id, recipient_id, content, read, created_at)
SELECT m.sender_id, m.recipient_id,
  CASE WHEN btrim(coalesce(m.subject, '')) <> '' THEN btrim(m.subject) || E'\n\n' || m.content ELSE m.content END,
  m.read, m.created_at
FROM public.messages m;

CREATE TRIGGER mirror_message_to_chat
AFTER INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.mirror_message_to_chat();

COMMENT ON TABLE public.messages IS 'DEPRECATED: replaced by chat_messages. New rows are mirrored into chat_messages by trigger; the app no longer reads or writes this table.';