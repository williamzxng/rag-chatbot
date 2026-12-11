# Retrieval evaluation

12 questions · text-embedding-3-small · top-K 4 · cosine cutoff 0.30

- First result contains expected evidence — 8/10 (80.0%)
- All required evidence in the top 4 — 6/10 (60.0%)
- All required evidence available to chat after the cutoff — 6/10 (60.0%)
- Required facts retained (evidence recall) — 9/14 (64.3%)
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
| handoff-room | room | orbit#8 (0.854), orbit#7 (0.810), orbit#1 (0.773), orbit#6 (0.741) | Missing |
| handoff-materials | report, stills | orbit#11 (0.449), orbit#7 (0.407), orbit#1 (0.377), orbit#8 (0.372) | stills |
| prop-and-camera | lantern, height | orbit#5 (0.613), studio#2 (0.553), orbit#6 (0.507), studio#3 (0.472) | lantern, height |
| lens-and-room | lens, room | orbit#8 (0.805), orbit#7 (0.780), orbit#1 (0.772), orbit#2 (0.750) | Missing |
| review-and-meetup | review-time, room | studio#4 (0.653), orbit#1 (0.506), orbit#7 (0.503), orbit#8 (0.502) | review-time |
| missing-buyer | None | studio#2 (0.626), studio#3 (0.496), orbit#2 (0.378), orbit#1 (0.360) | Context passed |
| unrelated-cooking | None | orbit#4 (0.109, excluded), orbit#1 (0.073, excluded), studio#4 (0.073, excluded), orbit#3 (0.069, excluded) | Empty context |
