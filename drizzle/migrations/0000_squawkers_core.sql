CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY,
  display_name text,
  show_name boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid,
  category text NOT NULL CHECK (category IN ('literature','mathematics','gaming')),
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  pdf_path text,
  source_url text,
  source text NOT NULL DEFAULT 'squawkers' CHECK (source IN ('squawkers','reddit')),
  reddit_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX posts_created_idx ON public.posts (created_at DESC, id);
CREATE INDEX posts_category_idx ON public.posts (category, created_at DESC);
CREATE INDEX posts_author_idx ON public.posts (author_id, created_at DESC);
CREATE INDEX posts_source_url_idx ON public.posts (source_url);

CREATE TABLE public.squawks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id uuid NOT NULL,
  parent_id uuid REFERENCES public.squawks(id) ON DELETE CASCADE,
  body text NOT NULL,
  quote text,
  start_offset integer,
  end_offset integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX squawks_post_idx ON public.squawks (post_id, created_at);
CREATE INDEX squawks_author_idx ON public.squawks (author_id, created_at DESC);
CREATE INDEX squawks_parent_idx ON public.squawks (parent_id);

CREATE TABLE public.post_commenters (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  number integer NOT NULL,
  PRIMARY KEY (post_id, user_id),
  UNIQUE (post_id, number)
);

CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  squawk_id uuid NOT NULL REFERENCES public.squawks(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL,
  reason text NOT NULL CHECK (reason IN ('harassment','hate','off_topic')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (squawk_id, reporter_id)
);

CREATE TABLE public.read_markers (
  user_id uuid NOT NULL,
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  last_read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, post_id)
);

CREATE TABLE public.post_readers (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  viewer_id text NOT NULL,
  last_seen timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, viewer_id)
);
CREATE INDEX post_readers_seen_idx ON public.post_readers (last_seen);

CREATE TABLE public.reddit_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  reddit_comment_id text NOT NULL UNIQUE,
  parent_reddit_id text,
  depth integer NOT NULL DEFAULT 0,
  position integer NOT NULL DEFAULT 0,
  body text NOT NULL,
  score integer NOT NULL DEFAULT 0,
  created_utc timestamptz,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reddit_comments_post_idx ON public.reddit_comments (post_id, position);

CREATE TABLE public.extension_tokens (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX extension_tokens_user_idx ON public.extension_tokens (user_id);

GRANT ALL ON public.profiles, public.posts, public.squawks, public.post_commenters, public.reports,
  public.read_markers, public.post_readers, public.reddit_comments, public.extension_tokens TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.squawks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_commenters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.read_markers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_readers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reddit_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extension_tokens ENABLE ROW LEVEL SECURITY;

-- Commenters are numbered per post in order of their first squawk.
CREATE FUNCTION public.commenter_number(p_post uuid, p_user uuid) RETURNS integer
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE n integer;
BEGIN
  SELECT number INTO n FROM public.post_commenters WHERE post_id = p_post AND user_id = p_user;
  IF n IS NOT NULL THEN RETURN n; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(p_post::text));
  SELECT number INTO n FROM public.post_commenters WHERE post_id = p_post AND user_id = p_user;
  IF n IS NOT NULL THEN RETURN n; END IF;
  SELECT coalesce(max(number), 0) + 1 INTO n FROM public.post_commenters WHERE post_id = p_post;
  INSERT INTO public.post_commenters (post_id, user_id, number) VALUES (p_post, p_user, n);
  RETURN n;
END $$;
REVOKE EXECUTE ON FUNCTION public.commenter_number(uuid, uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.commenter_number(uuid, uuid) TO service_role;

INSERT INTO public.posts (id, category, title, body, created_at) VALUES
('10000000-0000-4000-8000-000000000001','literature','Is Odysseus actually a hero, or just the best liar in the Mediterranean?',
$b$My thesis: The Odyssey rewards cunning over virtue, and Homer knows it. Odysseus wins not because he is good, but because he is the most convincing storyteller in every room he enters.

Consider the Phaeacian court. For four whole books Odysseus narrates his own adventures, and nobody can check a word of it. The Cyclops, Circe, the Sirens: every monster conveniently makes him look clever and his crew look foolish. Homer hands the microphone to a man whose defining trait is deception.

When he finally reaches Ithaca, he lies to Athena, to Eumaeus, to his own son, and even to Penelope. The poem treats each lie as a small victory. Therefore, the Odyssey is not a story about returning home. It is a story about who gets to tell the story.

In conclusion, Odysseus is a hero only in the sense that heroes are whoever survives to narrate.$b$, now() - interval '5 hours'),
('10000000-0000-4000-8000-000000000002','literature','Penelope''s weaving is the real epic (essay draft, be brutal)',
$b$Everyone talks about the bow. I want to argue that the loom is the more important object in the Odyssey.

Penelope weaves a shroud for Laertes by day and unpicks it by night for three years. This is not passive waiting. It is a military strategy carried out with thread: she controls time itself, holding 108 suitors in a stalemate with nothing but a domestic chore.

Her trick mirrors Odysseus's own. He tells false stories; she makes false progress. The poem quietly suggests they are the only two people in Ithaca clever enough to deserve each other.

I think the bed test in Book 23 proves this, because Penelope is the one character who successfully tricks Odysseus.$b$, now() - interval '9 hours'),
('10000000-0000-4000-8000-000000000003','literature','Telemachus has no character arc and I can prove it',
$b$The first four books are called the Telemachy, and we are told they show a boy becoming a man. I disagree.

Telemachus begins the poem complaining about the suitors and ends the poem being told by his father what to do about the suitors. In between he takes a boat trip, listens to two old men talk about his dad, and comes home.

Growth requires a choice with a cost. Telemachus never pays one. Even his big moment, almost stringing the bow, is stopped by a nod from Odysseus.

So the Telemachy is not a coming-of-age story. It is a waiting room.$b$, now() - interval '1 day'),
('10000000-0000-4000-8000-000000000004','mathematics','Proof that the derivative of x^2 is 2x from first principles (check my limits)',
$b$Claim: if $f(x) = x^2$ then $f'(x) = 2x$.

Proof. By definition,
$$f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}.$$

Substituting, we get
$$\frac{(x+h)^2 - x^2}{h} = \frac{x^2 + 2xh + h^2 - x^2}{h} = \frac{2xh + h^2}{h}.$$

Now we cancel $h$ from the top and bottom, which is fine because $h = 0$ in the limit. This leaves $2x + h$.

Finally, setting $h = 0$ gives $f'(x) = 2x$. QED.$b$, now() - interval '2 hours'),
('10000000-0000-4000-8000-000000000005','mathematics','Squeeze theorem proof that sin(x)/x goes to 1. Is my geometry step legal?',
$b$Claim: $\lim_{x \to 0} \frac{\sin x}{x} = 1$.

Proof. Take $0 < x < \frac{\pi}{2}$ on the unit circle. Comparing the areas of the inner triangle, the circular sector, and the outer triangle gives
$$\frac{1}{2}\sin x \le \frac{1}{2}x \le \frac{1}{2}\tan x.$$

Dividing through by $\frac{1}{2}\sin x$, which is positive, gives $1 \le \frac{x}{\sin x} \le \frac{1}{\cos x}$.

Taking reciprocals flips the inequalities: $\cos x \le \frac{\sin x}{x} \le 1$.

Since $\cos x \to 1$ as $x \to 0$, the squeeze theorem gives the result. The case $x < 0$ follows because everything is obvious by symmetry.$b$, now() - interval '14 hours'),
('10000000-0000-4000-8000-000000000006','mathematics','Induction proof: 1 + 2 + ... + n = n(n+1)/2',
$b$Claim: for all $n \ge 1$, $\sum_{k=1}^{n} k = \frac{n(n+1)}{2}$.

Base case. For $n = 1$ the left side is $1$ and the right side is $\frac{1 \cdot 2}{2} = 1$.

Inductive step. Assume the claim holds for all $n$. Then
$$\sum_{k=1}^{n+1} k = \frac{n(n+1)}{2} + (n+1) = \frac{(n+1)(n+2)}{2}.$$

This is the formula with $n+1$ in place of $n$, so the claim holds for every $n$ by induction.$b$, now() - interval '2 days'),
('10000000-0000-4000-8000-000000000007','gaming','Hot take: the best boss fights teach you one rule and then break it',
$b$I have been trying to write down why some boss fights stay with you for years and others feel like a health bar with legs.

My theory: a great boss teaches you exactly one rule in phase one, and then phase two breaks that rule on purpose. You learn to dodge toward the swing, and then the swing gets delayed. You learn to stay close, and then the floor catches fire.

Bad bosses just add more damage. More damage is not a new idea, it is the same idea shouted louder.

This is why difficulty sliders do not fix boring fights. A boring fight on easy mode is still boring.$b$, now() - interval '7 hours');

INSERT INTO public.post_commenters (post_id, user_id, number) VALUES
('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001',1),
('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002',2),
('10000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000003',1),
('10000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000001',2),
('10000000-0000-4000-8000-000000000006','20000000-0000-4000-8000-000000000002',1),
('10000000-0000-4000-8000-000000000007','20000000-0000-4000-8000-000000000003',1);

INSERT INTO public.squawks (post_id, author_id, body, quote, start_offset, end_offset, created_at)
SELECT p.id, s.author_id::uuid, s.body, s.quote,
       CASE WHEN s.quote IS NULL THEN NULL ELSE position(s.quote in p.body) - 1 END,
       CASE WHEN s.quote IS NULL THEN NULL ELSE position(s.quote in p.body) - 1 + char_length(s.quote) END,
       now() - s.age::interval
FROM (VALUES
 ('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001',
  'THIS is your actual thesis and you buried it in paragraph three. Move it to the top and delete the first sentence.',
  'It is a story about who gets to tell the story.','4 hours'),
 ('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002',
  'Nobody can check it? Demodocus sings about Troy in Book 8 and Odysseus weeps. The poem gives us outside confirmation. Deal with that or the argument falls over.',
  'nobody can check a word of it','3 hours'),
 ('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001',
  'Overall: great energy, weak ending. "In conclusion" is doing no work. End on the Penelope lie, it is your strongest evidence.',
  NULL,'2 hours'),
 ('10000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000003',
  'NO. h is never equal to 0. You cancel because h is NOT zero, that is the entire point of a limit. This one sentence would cost you the mark.',
  'which is fine because $h = 0$ in the limit','90 minutes'),
 ('10000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000001',
  'Algebra is clean. Say "taking the limit as h goes to 0" instead of "setting h = 0" and this is a solid proof.',
  NULL,'50 minutes'),
 ('10000000-0000-4000-8000-000000000006','20000000-0000-4000-8000-000000000002',
  'You assumed the thing you are trying to prove! Assume it for ONE fixed n, not for all n.',
  'Assume the claim holds for all $n$.','1 day'),
 ('10000000-0000-4000-8000-000000000007','20000000-0000-4000-8000-000000000003',
  'Love this line but give me ONE named example per claim or it is just vibes.',
  'it is the same idea shouted louder','5 hours')
) AS s(post_id, author_id, body, quote, age)
JOIN public.posts p ON p.id = s.post_id::uuid;