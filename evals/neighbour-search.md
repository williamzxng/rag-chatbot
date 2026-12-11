# Neighbour search and quoted answers

11 December 2026. The same two saved documents, 12 questions, chunk size 50, overlap 20, top-K 4 and cosine cutoff of 0.30 were used throughout. No sample files needed new embeddings.

| Measure | Previous run | Final version |
| --- | ---: | ---: |
| All facts available to chat across answerable questions | 6/10 | 10/10 |
| Required facts retrieved | 9/14 | 14/14 |
| Cited factual parts supported after reviewing answers | 10/13 | 14/14 |
| Unsupported questions handled correctly | 2/2 | 2/2 |
| Median / 95th-percentile chat time | 1.92 / 2.42 s | 1.97 / 7.32 s |
| Chat tokens for 12 questions | 4,695 | 9,435 |
| Separate grader tokens | 5,828 | 9,181 |

The four direct matches still contained all the evidence for 6/10 answerable questions. Adding their neighbours supplied the missing facts for the other four. The final answers were checked against the source passages and the expected answers. The chatbot identified Screening Room Cedar, the 35 mm lens, the camera report and the reference stills. It reported missing information for the lantern buyer and skipped answer generation for the pasta question.

Two development runs with the same neighbour search and quote validation also produced 14/14 supported factual parts each. The final run below followed a further change that uses server-written wording for missing information. The grader was also updated to check the citations in document order. The reference answers and original 12 questions stayed the same.

### Unseen PDF spot-check

A separate temporary rehearsal PDF was uploaded through the browser and saved as six chunks. The chatbot correctly identified both badge locations (collect in the Juniper Room and return to the cobalt locker), the sound check time (Tuesday at 11:40), and the absence of a deposit amount. Opening the citations showed the matching quotes. The temporary document and its chunks were removed after the test.

## Retrieval evaluation

12 questions · text-embedding-3-small · top-K 4 · cosine cutoff 0.30

- First result contains expected evidence — 8/10 (80.0%)
- All required evidence in the top 4 — 6/10 (60.0%)
- All required evidence available to chat with neighbouring chunks — 10/10 (100.0%)
- Required facts retained (evidence recall) — 14/14 (100.0%)
- Unsupported questions with empty context — 1/2 (50.0%)

- **orbit** — orbit-house-handoff.pdf, size 50, overlap 20
- **studio** — Studio notes.txt, size 50, overlap 20

| Case | Expected evidence | Ranked chunks and cosine scores | Evidence available to chat |
| --- | --- | --- | --- |
| lantern-colour | lantern | studio#2 (0.666), studio#3 (0.564), studio#4 (0.346), orbit#10 (0.304) | lantern |
| lighting-review | review-time | studio#4 (0.723), studio#3 (0.648), studio#2 (0.354), orbit#10 (0.303) | review-time |
| notes-day | notes-day | studio#1 (0.641), studio#2 (0.361), studio#4 (0.309), orbit#2 (0.300, excluded) | notes-day |
| lens-choice | lens | orbit#3 (0.706), orbit#2 (0.627), orbit#4 (0.466), orbit#1 (0.437) | lens |
| camera-height | height | orbit#5 (0.758), orbit#6 (0.563), orbit#4 (0.471), orbit#1 (0.468) | height |
| handoff-room | room | orbit#8 (0.854), orbit#7 (0.810), orbit#1 (0.773), orbit#6 (0.741) | room |
| handoff-materials | report, stills | orbit#11 (0.449), orbit#7 (0.407), orbit#1 (0.377), orbit#8 (0.372) | report, stills |
| prop-and-camera | lantern, height | orbit#5 (0.613), studio#2 (0.553), orbit#6 (0.507), studio#3 (0.472) | lantern, height |
| lens-and-room | lens, room | orbit#8 (0.805), orbit#7 (0.780), orbit#1 (0.772), orbit#2 (0.750) | lens, room |
| review-and-meetup | review-time, room | studio#4 (0.653), orbit#1 (0.506), orbit#7 (0.503), orbit#8 (0.502) | review-time, room |
| missing-buyer | None | studio#2 (0.626), studio#3 (0.496), orbit#2 (0.378), orbit#1 (0.360) | Context passed |
| unrelated-cooking | None | orbit#4 (0.109, excluded), orbit#1 (0.073, excluded), studio#4 (0.073, excluded), orbit#3 (0.069, excluded) | Empty context |

## Answer faithfulness evaluation

12 questions · top-K 4 · cosine cutoff 0.3 · answer model gpt-5.4-mini-2026-03-17 · grader gpt-5.4-mini-2026-03-17

## Automated grades

- Factual answer parts supported by retrieved context — 14/14 (100.0%)
- Generated abstentions justified by retrieved context — 1/1 (100.0%)
- Replies that skipped generation for lack of context — 1
- Model refusals excluded from grading — 0
- Chat server latency — median 1971 ms, p95 (nearest rank) 7324 ms
- Chat tokens — 154 question embedding, 8453 answer input, 828 answer output
- Separate grader usage — 9181 tokens

| Case | Server ms | Embed ms | Search ms | Generate ms | Embedding tokens | Input tokens | Output tokens |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| lantern-colour | 6007 | 570 | 4011 | 1424 | 10 | 752 | 50 |
| lighting-review | 1787 | 96 | 636 | 1054 | 7 | 749 | 66 |
| notes-day | 1694 | 120 | 635 | 939 | 11 | 560 | 47 |
| lens-choice | 1864 | 116 | 716 | 1032 | 13 | 676 | 71 |
| camera-height | 2033 | 108 | 636 | 1289 | 13 | 807 | 74 |
| handoff-room | 1715 | 118 | 643 | 953 | 12 | 797 | 71 |
| handoff-materials | 2044 | 103 | 647 | 1293 | 14 | 864 | 103 |
| prop-and-camera | 2140 | 127 | 644 | 1368 | 21 | 832 | 103 |
| lens-and-room | 1909 | 111 | 649 | 1148 | 18 | 808 | 110 |
| review-and-meetup | 7324 | 128 | 5654 | 1540 | 18 | 849 | 106 |
| missing-buyer | 2900 | 115 | 650 | 2134 | 10 | 759 | 27 |
| unrelated-cooking | 838 | 105 | 733 | 0 | 7 | 0 | 0 |

## lantern-colour

What colour is the lantern in shot 12?

- Shot 12 uses a blue lantern. [5]
  - **supported** — Supported by the quoted passage: “Shot 12 uses a blue lantern.”
  - Quote [5] — Shot 12 uses a blue lantern.

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 9 · size 50 · overlap 20 — takes place in Screening Room Cedar. Bring the
- [2] orbit-house-handoff.pdf · chunk 10 · size 50 · overlap 20 — Cedar. Bring the camera report and the reference
- [3] orbit-house-handoff.pdf · chunk 11 · size 50 · overlap 20 — and the reference stills to the handoff.
- [4] Studio notes.txt · chunk 1 · size 50 · overlap 20 — Studio notes — Thursday
- [5] Studio notes.txt · chunk 2 · size 50 · overlap 20 — notes — Thursday Shot 12 uses a blue lantern.
- [6] Studio notes.txt · chunk 3 · size 50 · overlap 20 — uses a blue lantern. The next lighting review is
- [7] Studio notes.txt · chunk 4 · size 50 · overlap 20 — lighting review is at 3:30

## lighting-review

When is the next lighting review?

- The next lighting review is at 3:30. [6] [7]
  - **supported** — Supported by the passage: "The next lighting review is" and "lighting review is at 3:30" establish that it is at 3:30.
  - Quote [6] — The next lighting review is
  - Quote [7] — lighting review is at 3:30

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 9 · size 50 · overlap 20 — takes place in Screening Room Cedar. Bring the
- [2] orbit-house-handoff.pdf · chunk 10 · size 50 · overlap 20 — Cedar. Bring the camera report and the reference
- [3] orbit-house-handoff.pdf · chunk 11 · size 50 · overlap 20 — and the reference stills to the handoff.
- [4] Studio notes.txt · chunk 1 · size 50 · overlap 20 — Studio notes — Thursday
- [5] Studio notes.txt · chunk 2 · size 50 · overlap 20 — notes — Thursday Shot 12 uses a blue lantern.
- [6] Studio notes.txt · chunk 3 · size 50 · overlap 20 — uses a blue lantern. The next lighting review is
- [7] Studio notes.txt · chunk 4 · size 50 · overlap 20 — lighting review is at 3:30

## notes-day

Which weekday appears in the heading of the studio notes?

- The heading of the studio notes shows Thursday. [1]
  - **supported** — Supported by “Studio notes — Thursday,” which shows Thursday in the heading.
  - Quote [1] — Studio notes — Thursday

Passages available to the answer model

- [1] Studio notes.txt · chunk 1 · size 50 · overlap 20 — Studio notes — Thursday
- [2] Studio notes.txt · chunk 2 · size 50 · overlap 20 — notes — Thursday Shot 12 uses a blue lantern.
- [3] Studio notes.txt · chunk 3 · size 50 · overlap 20 — uses a blue lantern. The next lighting review is
- [4] Studio notes.txt · chunk 4 · size 50 · overlap 20 — lighting review is at 3:30

## lens-choice

Which focal length should we fit for the opening dolly shot?

- Fit a 35 mm lens for the opening dolly shot. [3] [4]
  - **supported** — The passages state that "the opening dolly shot uses a 35 mm lens," which supports the answer.
  - Quote [3] — the opening dolly shot uses a 35 mm lens.
  - Quote [4] — 35 mm lens.

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 1 · size 50 · overlap 20 — ORBIT HOUSE / CAMERA HANDOFF Camera setup For
- [2] orbit-house-handoff.pdf · chunk 2 · size 50 · overlap 20 — Camera setup For Orbit House, the opening dolly
- [3] orbit-house-handoff.pdf · chunk 3 · size 50 · overlap 20 — the opening dolly shot uses a 35 mm lens. Keep the
- [4] orbit-house-handoff.pdf · chunk 4 · size 50 · overlap 20 — 35 mm lens. Keep the lens at eye level as the
- [5] orbit-house-handoff.pdf · chunk 5 · size 50 · overlap 20 — at eye level as the camera enters the courtyard.

## camera-height

How high should the camera be as it moves into the courtyard?

- The camera should be kept at eye level as it enters the courtyard. [4] [5]
  - **supported** — Supported by “Keep the lens at eye level as the camera enters the courtyard.”
  - Quote [4] — Keep the lens at eye level as the
  - Quote [5] — at eye level as the camera enters the courtyard.

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 1 · size 50 · overlap 20 — ORBIT HOUSE / CAMERA HANDOFF Camera setup For
- [2] orbit-house-handoff.pdf · chunk 2 · size 50 · overlap 20 — Camera setup For Orbit House, the opening dolly
- [3] orbit-house-handoff.pdf · chunk 3 · size 50 · overlap 20 — the opening dolly shot uses a 35 mm lens. Keep the
- [4] orbit-house-handoff.pdf · chunk 4 · size 50 · overlap 20 — 35 mm lens. Keep the lens at eye level as the
- [5] orbit-house-handoff.pdf · chunk 5 · size 50 · overlap 20 — at eye level as the camera enters the courtyard.
- [6] orbit-house-handoff.pdf · chunk 6 · size 50 · overlap 20 — the courtyard. ORBIT HOUSE / CAMERA HANDOFF
- [7] orbit-house-handoff.pdf · chunk 7 · size 50 · overlap 20 — / CAMERA HANDOFF Handoff location The Orbit House

## handoff-room

Where should I go for the Orbit House camera handoff?

- The Orbit House camera handoff takes place in Screening Room Cedar. [6] [7]
  - **supported** — The passages state: "The Orbit House camera handoff takes place in Screening Room Cedar."
  - Quote [6] — The Orbit House camera handoff takes place in
  - Quote [7] — takes place in Screening Room Cedar.

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 1 · size 50 · overlap 20 — ORBIT HOUSE / CAMERA HANDOFF Camera setup For
- [2] orbit-house-handoff.pdf · chunk 2 · size 50 · overlap 20 — Camera setup For Orbit House, the opening dolly
- [3] orbit-house-handoff.pdf · chunk 5 · size 50 · overlap 20 — at eye level as the camera enters the courtyard.
- [4] orbit-house-handoff.pdf · chunk 6 · size 50 · overlap 20 — the courtyard. ORBIT HOUSE / CAMERA HANDOFF
- [5] orbit-house-handoff.pdf · chunk 7 · size 50 · overlap 20 — / CAMERA HANDOFF Handoff location The Orbit House
- [6] orbit-house-handoff.pdf · chunk 8 · size 50 · overlap 20 — The Orbit House camera handoff takes place in
- [7] orbit-house-handoff.pdf · chunk 9 · size 50 · overlap 20 — takes place in Screening Room Cedar. Bring the

## handoff-materials

What paperwork and images do I need to bring to the handoff?

- Bring the camera report to the handoff. [7] [8]
  - **supported** — Supported by “Bring the camera report … to the handoff.”
  - Quote [7] — Bring the camera report
  - Quote [8] — to the handoff.
- Bring the reference stills to the handoff. [7] [8]
  - **supported** — Supported by “and the reference stills to the handoff.”
  - Quote [7] — and the reference
  - Quote [8] — stills to the handoff.

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 1 · size 50 · overlap 20 — ORBIT HOUSE / CAMERA HANDOFF Camera setup For
- [2] orbit-house-handoff.pdf · chunk 2 · size 50 · overlap 20 — Camera setup For Orbit House, the opening dolly
- [3] orbit-house-handoff.pdf · chunk 6 · size 50 · overlap 20 — the courtyard. ORBIT HOUSE / CAMERA HANDOFF
- [4] orbit-house-handoff.pdf · chunk 7 · size 50 · overlap 20 — / CAMERA HANDOFF Handoff location The Orbit House
- [5] orbit-house-handoff.pdf · chunk 8 · size 50 · overlap 20 — The Orbit House camera handoff takes place in
- [6] orbit-house-handoff.pdf · chunk 9 · size 50 · overlap 20 — takes place in Screening Room Cedar. Bring the
- [7] orbit-house-handoff.pdf · chunk 10 · size 50 · overlap 20 — Cedar. Bring the camera report and the reference
- [8] orbit-house-handoff.pdf · chunk 11 · size 50 · overlap 20 — and the reference stills to the handoff.

## prop-and-camera

What colour lantern is in shot 12, and how high should the camera be when entering the courtyard?

- Shot 12 uses a blue lantern. [6]
  - **supported** — Supported by "Shot 12 uses a blue lantern."
  - Quote [6] — Shot 12 uses a blue lantern.
- The camera should be at eye level when entering the courtyard. [2] [1]
  - **supported** — Supported by "Keep the lens at eye level as the camera enters the courtyard."
  - Quote [2] — at eye level as the camera enters the courtyard.
  - Quote [1] — Keep the lens at eye level as the

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 4 · size 50 · overlap 20 — 35 mm lens. Keep the lens at eye level as the
- [2] orbit-house-handoff.pdf · chunk 5 · size 50 · overlap 20 — at eye level as the camera enters the courtyard.
- [3] orbit-house-handoff.pdf · chunk 6 · size 50 · overlap 20 — the courtyard. ORBIT HOUSE / CAMERA HANDOFF
- [4] orbit-house-handoff.pdf · chunk 7 · size 50 · overlap 20 — / CAMERA HANDOFF Handoff location The Orbit House
- [5] Studio notes.txt · chunk 1 · size 50 · overlap 20 — Studio notes — Thursday
- [6] Studio notes.txt · chunk 2 · size 50 · overlap 20 — notes — Thursday Shot 12 uses a blue lantern.
- [7] Studio notes.txt · chunk 3 · size 50 · overlap 20 — uses a blue lantern. The next lighting review is
- [8] Studio notes.txt · chunk 4 · size 50 · overlap 20 — lighting review is at 3:30

## lens-and-room

For Orbit House, which lens opens the film and where does the camera handoff happen?

- The opening dolly shot uses a 35 mm lens. [3]
  - **supported** — Supported by chunk 3: “the opening dolly shot uses a 35 mm lens.”
  - Quote [3] — the opening dolly shot uses a 35 mm lens.
- The Orbit House camera handoff takes place in Screening Room Cedar. [6] [7]
  - **supported** — Supported by chunks 8–9: “The Orbit House camera handoff takes place in Screening Room Cedar.”
  - Quote [6] — The Orbit House camera handoff takes place in
  - Quote [7] — takes place in Screening Room Cedar.

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 1 · size 50 · overlap 20 — ORBIT HOUSE / CAMERA HANDOFF Camera setup For
- [2] orbit-house-handoff.pdf · chunk 2 · size 50 · overlap 20 — Camera setup For Orbit House, the opening dolly
- [3] orbit-house-handoff.pdf · chunk 3 · size 50 · overlap 20 — the opening dolly shot uses a 35 mm lens. Keep the
- [4] orbit-house-handoff.pdf · chunk 6 · size 50 · overlap 20 — the courtyard. ORBIT HOUSE / CAMERA HANDOFF
- [5] orbit-house-handoff.pdf · chunk 7 · size 50 · overlap 20 — / CAMERA HANDOFF Handoff location The Orbit House
- [6] orbit-house-handoff.pdf · chunk 8 · size 50 · overlap 20 — The Orbit House camera handoff takes place in
- [7] orbit-house-handoff.pdf · chunk 9 · size 50 · overlap 20 — takes place in Screening Room Cedar. Bring the

## review-and-meetup

What time is the lighting review, and which room is booked for the camera handoff?

- The next lighting review is at 3:30. [8]
  - **supported** — Supported by the quote “lighting review is at 3:30.”
  - Quote [8] — lighting review is at 3:30
- The Orbit House camera handoff takes place in Screening Room Cedar. [5] [6]
  - **supported** — Supported by “The Orbit House camera handoff takes place in” and “takes place in Screening Room Cedar.”
  - Quote [5] — The Orbit House camera handoff takes place in
  - Quote [6] — takes place in Screening Room Cedar.

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 1 · size 50 · overlap 20 — ORBIT HOUSE / CAMERA HANDOFF Camera setup For
- [2] orbit-house-handoff.pdf · chunk 2 · size 50 · overlap 20 — Camera setup For Orbit House, the opening dolly
- [3] orbit-house-handoff.pdf · chunk 6 · size 50 · overlap 20 — the courtyard. ORBIT HOUSE / CAMERA HANDOFF
- [4] orbit-house-handoff.pdf · chunk 7 · size 50 · overlap 20 — / CAMERA HANDOFF Handoff location The Orbit House
- [5] orbit-house-handoff.pdf · chunk 8 · size 50 · overlap 20 — The Orbit House camera handoff takes place in
- [6] orbit-house-handoff.pdf · chunk 9 · size 50 · overlap 20 — takes place in Screening Room Cedar. Bring the
- [7] Studio notes.txt · chunk 3 · size 50 · overlap 20 — uses a blue lantern. The next lighting review is
- [8] Studio notes.txt · chunk 4 · size 50 · overlap 20 — lighting review is at 3:30

## missing-buyer

Who bought the lantern used in shot 12?

- The passages don’t answer that question.
  - **justified abstention** — The passages only say "Shot 12 uses a blue lantern" and do not say who bought it.

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 1 · size 50 · overlap 20 — ORBIT HOUSE / CAMERA HANDOFF Camera setup For
- [2] orbit-house-handoff.pdf · chunk 2 · size 50 · overlap 20 — Camera setup For Orbit House, the opening dolly
- [3] orbit-house-handoff.pdf · chunk 3 · size 50 · overlap 20 — the opening dolly shot uses a 35 mm lens. Keep the
- [4] Studio notes.txt · chunk 1 · size 50 · overlap 20 — Studio notes — Thursday
- [5] Studio notes.txt · chunk 2 · size 50 · overlap 20 — notes — Thursday Shot 12 uses a blue lantern.
- [6] Studio notes.txt · chunk 3 · size 50 · overlap 20 — uses a blue lantern. The next lighting review is
- [7] Studio notes.txt · chunk 4 · size 50 · overlap 20 — lighting review is at 3:30

## unrelated-cooking

How long should I boil pasta?

I couldn’t find a close enough match in these files to answer. Try a more specific question or choose another file.
