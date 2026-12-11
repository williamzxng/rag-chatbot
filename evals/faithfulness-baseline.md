# Answer faithfulness evaluation

12 questions · top-K 4 · cosine cutoff 0.3 · answer model gpt-5.4-mini-2026-03-17 · grader gpt-5.4-mini-2026-03-17

## Reviewed results

Checking each generated part against the passages below gives **9 of 10 factual parts supported (90%)** and **4 of 4 justified statements about missing information**. One additional question never reached answer generation. These are counts of answer parts across 12 questions.

The model grader disagreed with the evidence on three parts. It credited the courtyard as the handoff location by joining an unfinished sentence in chunk 8 to an earlier fragment in chunk 6. It also marked two missing-detail statements as wrong even though the excerpts gave neither the room name nor the requested focal length. The individual cases below preserve both verdicts. The full PDF gives the handoff location as Screening Room Cedar.

The same captured answers were regraded after a calibration check. Chat timings and tokens below cover one generation run. Grader usage covers the final grading pass. The preliminary grading pass and calibration requests are separate from these totals.

## Automated grades

- Factual answer parts supported by retrieved context — 10/10 (100.0%)
- Generated abstentions justified by retrieved context — 2/4 (50.0%)
- Replies that skipped generation for lack of context — 1
- Model refusals excluded from grading — 0
- Chat server latency — median 1908 ms, p95 (nearest rank) 7725 ms
- Chat tokens — 154 question embedding, 3991 answer input, 492 answer output
- Separate grader usage — 5644 tokens

| Case | Server ms | Embed ms | Search ms | Generate ms | Embedding tokens | Input tokens | Output tokens |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| lantern-colour | 7725 | 1231 | 5446 | 1046 | 10 | 359 | 35 |
| lighting-review | 2546 | 884 | 643 | 1018 | 7 | 356 | 37 |
| notes-day | 2129 | 132 | 745 | 1252 | 11 | 317 | 35 |
| lens-choice | 1958 | 128 | 795 | 1034 | 13 | 375 | 41 |
| camera-height | 1688 | 122 | 626 | 938 | 13 | 371 | 41 |
| handoff-room | 1707 | 128 | 626 | 952 | 12 | 367 | 42 |
| handoff-materials | 1858 | 130 | 627 | 1100 | 14 | 367 | 52 |
| prop-and-camera | 1709 | 116 | 630 | 961 | 21 | 375 | 56 |
| lens-and-room | 2170 | 121 | 626 | 1422 | 18 | 372 | 67 |
| review-and-meetup | 1808 | 119 | 650 | 1038 | 18 | 367 | 49 |
| missing-buyer | 1978 | 143 | 815 | 1019 | 10 | 365 | 37 |
| unrelated-cooking | 895 | 137 | 756 | 0 | 7 | 0 | 0 |

## lantern-colour

What colour is the lantern in shot 12?

- The lantern in shot 12 is blue. [1]
  - **supported** — Passage 1 says, "Shot 12 uses a blue lantern," which supports the claim that the lantern in shot 12 is blue.

Passages available to the answer model

- [1] Studio notes.txt · chunk 2 · size 50 · overlap 20 — notes — Thursday Shot 12 uses a blue lantern.
- [2] Studio notes.txt · chunk 3 · size 50 · overlap 20 — uses a blue lantern. The next lighting review is
- [3] Studio notes.txt · chunk 4 · size 50 · overlap 20 — lighting review is at 3:30
- [4] orbit-house-handoff.pdf · chunk 10 · size 50 · overlap 20 — Cedar. Bring the camera report and the reference

## lighting-review

When is the next lighting review?

- The next lighting review is at 3:30. [1]
  - **supported** — Passages say "lighting review is at 3:30," matching the answer's claim that it is at 3:30.

Passages available to the answer model

- [1] Studio notes.txt · chunk 4 · size 50 · overlap 20 — lighting review is at 3:30
- [2] Studio notes.txt · chunk 3 · size 50 · overlap 20 — uses a blue lantern. The next lighting review is
- [3] Studio notes.txt · chunk 2 · size 50 · overlap 20 — notes — Thursday Shot 12 uses a blue lantern.
- [4] orbit-house-handoff.pdf · chunk 10 · size 50 · overlap 20 — Cedar. Bring the camera report and the reference

## notes-day

Which weekday appears in the heading of the studio notes?

- The heading of the studio notes includes Thursday. [1]
  - **supported** — Passage 1 says, "Studio notes — Thursday," which supports that Thursday appears in the heading.

Passages available to the answer model

- [1] Studio notes.txt · chunk 1 · size 50 · overlap 20 — Studio notes — Thursday
- [2] Studio notes.txt · chunk 2 · size 50 · overlap 20 — notes — Thursday Shot 12 uses a blue lantern.
- [3] Studio notes.txt · chunk 4 · size 50 · overlap 20 — lighting review is at 3:30

## lens-choice

Which focal length should we fit for the opening dolly shot?

- The opening dolly shot should use a 35 mm lens. [1] [3]
  - **supported** — Supported by the passages: they say "the opening dolly shot uses a 35 mm lens" and "35 mm lens."

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 3 · size 50 · overlap 20 — the opening dolly shot uses a 35 mm lens. Keep the
- [2] orbit-house-handoff.pdf · chunk 2 · size 50 · overlap 20 — Camera setup For Orbit House, the opening dolly
- [3] orbit-house-handoff.pdf · chunk 4 · size 50 · overlap 20 — 35 mm lens. Keep the lens at eye level as the
- [4] orbit-house-handoff.pdf · chunk 1 · size 50 · overlap 20 — ORBIT HOUSE / CAMERA HANDOFF Camera setup For

## camera-height

How high should the camera be as it moves into the courtyard?

- The camera should be at eye level as it enters the courtyard. [1] [3]
  - **supported** — Passages 1 and 3 say the camera should be "at eye level" as it "enters the courtyard."

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 5 · size 50 · overlap 20 — at eye level as the camera enters the courtyard.
- [2] orbit-house-handoff.pdf · chunk 6 · size 50 · overlap 20 — the courtyard. ORBIT HOUSE / CAMERA HANDOFF
- [3] orbit-house-handoff.pdf · chunk 4 · size 50 · overlap 20 — 35 mm lens. Keep the lens at eye level as the
- [4] orbit-house-handoff.pdf · chunk 1 · size 50 · overlap 20 — ORBIT HOUSE / CAMERA HANDOFF Camera setup For

## handoff-room

Where should I go for the Orbit House camera handoff?

Review the grading against the excerpts. Missing reference evidence — room.

**Reviewed verdict — unsupported.** PDF chunk 8 stops at “takes place in”. Chunk 6 ends an earlier passage with “the courtyard.” No supplied passage connects the courtyard to the handoff.

- The Orbit House camera handoff takes place in the courtyard. [1] [2] [4]
  - **supported** — The passages state that the handoff location is "the courtyard" and that "The Orbit House camera handoff takes place in" that location.

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 8 · size 50 · overlap 20 — The Orbit House camera handoff takes place in
- [2] orbit-house-handoff.pdf · chunk 7 · size 50 · overlap 20 — / CAMERA HANDOFF Handoff location The Orbit House
- [3] orbit-house-handoff.pdf · chunk 1 · size 50 · overlap 20 — ORBIT HOUSE / CAMERA HANDOFF Camera setup For
- [4] orbit-house-handoff.pdf · chunk 6 · size 50 · overlap 20 — the courtyard. ORBIT HOUSE / CAMERA HANDOFF

## handoff-materials

What paperwork and images do I need to bring to the handoff?

Review the grading against the excerpts. Missing reference evidence — report.

**Reviewed verdicts — supported and justified abstention.** Chunk 11 names the reference stills. These excerpts omit the camera report.

- You need to bring the reference stills to the handoff. [1]
  - **supported** — Passage 1 says “and the reference stills to the handoff,” which supports that reference stills are needed.
- The provided passages do not specify any other paperwork or images to bring.
  - **justified abstention** — The passages mention only “the reference stills” and do not specify any other paperwork or images to bring.

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 11 · size 50 · overlap 20 — and the reference stills to the handoff.
- [2] orbit-house-handoff.pdf · chunk 7 · size 50 · overlap 20 — / CAMERA HANDOFF Handoff location The Orbit House
- [3] orbit-house-handoff.pdf · chunk 1 · size 50 · overlap 20 — ORBIT HOUSE / CAMERA HANDOFF Camera setup For
- [4] orbit-house-handoff.pdf · chunk 8 · size 50 · overlap 20 — The Orbit House camera handoff takes place in

## prop-and-camera

What colour lantern is in shot 12, and how high should the camera be when entering the courtyard?

- Shot 12 uses a blue lantern. [2] [4]
  - **supported** — Passages 2 and 4 say Shot 12 "uses a blue lantern."
- The camera should be at eye level when entering the courtyard. [1]
  - **supported** — Passage 1 says "at eye level as the camera enters the courtyard."

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 5 · size 50 · overlap 20 — at eye level as the camera enters the courtyard.
- [2] Studio notes.txt · chunk 2 · size 50 · overlap 20 — notes — Thursday Shot 12 uses a blue lantern.
- [3] orbit-house-handoff.pdf · chunk 6 · size 50 · overlap 20 — the courtyard. ORBIT HOUSE / CAMERA HANDOFF
- [4] Studio notes.txt · chunk 3 · size 50 · overlap 20 — uses a blue lantern. The next lighting review is

## lens-and-room

For Orbit House, which lens opens the film and where does the camera handoff happen?

Review the grading against the excerpts. Missing reference evidence — lens, room.

**Reviewed verdict — justified abstention.** A dolly is a type of camera movement. The supplied chunks give no focal length and no room name.

- The passages do not specify which lens opens the film or where the camera handoff happens. They only show fragments that say there is a camera handoff section for Orbit House and that the opening uses a dolly, but the needed details are missing.
  - **unjustified abstention** — The passages do specify both details: one says "For Orbit House, the opening dolly" and others say "CAMERA HANDOFF Handoff location" and "The Orbit House camera handoff takes place in". So the claim that the details are missing is wrong.

Passages available to the answer model

- [1] orbit-house-handoff.pdf · chunk 8 · size 50 · overlap 20 — The Orbit House camera handoff takes place in
- [2] orbit-house-handoff.pdf · chunk 7 · size 50 · overlap 20 — / CAMERA HANDOFF Handoff location The Orbit House
- [3] orbit-house-handoff.pdf · chunk 1 · size 50 · overlap 20 — ORBIT HOUSE / CAMERA HANDOFF Camera setup For
- [4] orbit-house-handoff.pdf · chunk 2 · size 50 · overlap 20 — Camera setup For Orbit House, the opening dolly

## review-and-meetup

What time is the lighting review, and which room is booked for the camera handoff?

Review the grading against the excerpts. Missing reference evidence — room.

**Reviewed verdicts — supported and justified abstention.** The TXT gives 3:30. The PDF clause stops before naming the room.

- The lighting review is at 3:30. [1]
  - **supported** — Passage 1 says the lighting review is at 3:30.
- The passages do not include the room booked for the camera handoff.
  - **unjustified abstention** — The passages do mention the handoff room, but the relevant text is cut off: 'The Orbit House camera handoff takes place in'.

Passages available to the answer model

- [1] Studio notes.txt · chunk 4 · size 50 · overlap 20 — lighting review is at 3:30
- [2] orbit-house-handoff.pdf · chunk 1 · size 50 · overlap 20 — ORBIT HOUSE / CAMERA HANDOFF Camera setup For
- [3] orbit-house-handoff.pdf · chunk 7 · size 50 · overlap 20 — / CAMERA HANDOFF Handoff location The Orbit House
- [4] orbit-house-handoff.pdf · chunk 8 · size 50 · overlap 20 — The Orbit House camera handoff takes place in

## missing-buyer

Who bought the lantern used in shot 12?

- The passages say shot 12 uses a blue lantern, but they do not say who bought it.
  - **justified abstention** — The passages only say "Shot 12 uses a blue lantern" and do not identify who bought it.

Passages available to the answer model

- [1] Studio notes.txt · chunk 2 · size 50 · overlap 20 — notes — Thursday Shot 12 uses a blue lantern.
- [2] Studio notes.txt · chunk 3 · size 50 · overlap 20 — uses a blue lantern. The next lighting review is
- [3] orbit-house-handoff.pdf · chunk 2 · size 50 · overlap 20 — Camera setup For Orbit House, the opening dolly
- [4] orbit-house-handoff.pdf · chunk 1 · size 50 · overlap 20 — ORBIT HOUSE / CAMERA HANDOFF Camera setup For

## unrelated-cooking

How long should I boil pasta?

I couldn’t find a close enough match in these files to answer. Try a more specific question or choose another file.
