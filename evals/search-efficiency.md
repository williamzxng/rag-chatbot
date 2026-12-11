# Supabase search speed and answer quality

11 December 2026. The same 12 questions ran against the same saved TXT and PDF from the local Next.js app. Both runs used 50-character chunks, 20-character overlap, top-K 4, neighbouring chunks, a 0.30 cosine cutoff, and GPT-5.4-mini for answers and grading. The baseline was measured immediately before the changes. [Questions and reference answers](questions.json)

| Measure | Before | Final |
| --- | ---: | ---: |
| Median database search | 649.5 ms | 301.5 ms |
| Slowest database search | 789 ms | 305 ms |
| Median whole chat request | 2,049.5 ms | 1,500 ms |
| Slowest whole chat request | 2,674 ms | 2,257 ms |
| All required evidence available to chat | 10/10 answerable questions | 10/10 |
| Expected facts retrieved | 14/14 | 14/14 |
| Expected facts present in the answers, checked against the references | 14/14 | 14/14 |
| Factual answer parts supported by the sources, automated grade | 14/14 | 14/14 |
| Unsupported questions handled correctly | 2/2 | 2/2 |
| Question embedding tokens | 154 | 154 |
| Answer input tokens | 8,453 | 8,453 |
| Answer output tokens | 828 | 859 |
| Estimated OpenAI chat cost for all 12 questions | $0.01006883 | $0.01020833 |
| Separate estimated grader cost | $0.00906600 | $0.00908475 |

The final answers contained all the reference details, including both items to bring to the handoff. On the lens question, chat gave the correct 35 mm answer and added an unnecessary message that another part could not be verified. The buyer was unknown and the cooking question skipped answer generation in both runs. Two smaller prompt formats tried during development each omitted the reference stills, so the final implementation uses the original prompt and passage format.

Database search was 54% faster at the median. Whole-chat time fell 27% in these runs. Answer-generation times also varied between runs. Costs are in USD and cover metered OpenAI tokens. The separate retrieval eval used an estimated $0.00000308 per run. The two retrieval runs and four answer-evaluation runs together cost an estimated $0.074 including the graders. Supabase infrastructure charges are outside these estimates.

## Where the five seconds went

In a separate read-only test, the first search on two freshly opened database pools took **5.18 and 5.47 seconds** with the original code. With the changes it took **2.55 and 2.68 seconds**. This reproduces a five-second wait on a fresh connection. The earlier five-second request had no connection trace, so its exact cause is unknown. [Earlier measurements](neighbour-search.md)

Across four connections, the old and new queries also ran in alternating order on a warm connection using the same real question vector. Over 12 measurements each, the medians were **642 ms before** and **329 ms after**. A simple database round trip took **314 ms** at the median. PostgreSQL reported **1.05 ms** median execution time for the search with `EXPLAIN ANALYZE`. The shorter vector representation used 21,082 bytes for the sample query, down from 29,402. The returned rows, ranks, full-precision scores and inclusion flags matched under multi-file, single-file, whole-library and empty selections.

The app shares a connection pool across routes, skips custom-type discovery and declares the search parameter types up front. It also transfers embeddings using the SDK's compact encoding and preserves each component's float32 precision when sending it to pgvector. The full retrieval reports matched across all 12 questions, including the ranked chunks and displayed scores. Both reports found all required evidence directly in the top four for 6/10 answerable questions, rising to 10/10 when their neighbours were included. [Search implementation](../lib/search-chunks.ts) · [Database connection](../lib/database.ts)

## Per-question timings

The server timer starts when chat receives the request and ends when it prepares the response. It includes embedding, database search and answer generation. The separate grader runs afterward. With 12 observations, nearest-rank p95 is the slowest observed request. These timings describe this local app, network and document library.

| Question | Search before (ms) | Search final (ms) | Whole chat before (ms) | Whole chat final (ms) |
| --- | ---: | ---: | ---: | ---: |
| lantern-colour | 638 | 305 | 2070 | 1925 |
| lighting-review | 644 | 304 | 2282 | 1452 |
| notes-day | 641 | 300 | 2044 | 1687 |
| lens-choice | 635 | 301 | 1881 | 1400 |
| camera-height | 698 | 305 | 2049 | 1427 |
| handoff-room | 636 | 301 | 2028 | 1548 |
| handoff-materials | 655 | 301 | 2207 | 2130 |
| prop-and-camera | 711 | 303 | 2349 | 1712 |
| lens-and-room | 721 | 303 | 2050 | 1347 |
| review-and-meetup | 716 | 301 | 2674 | 2257 |
| missing-buyer | 642 | 302 | 1644 | 1137 |
| unrelated-cooking | 789 | 301 | 916 | 416 |

To repeat the tests, keep the app running and both bundled files saved with the settings above. Run `npm run eval:retrieval` followed by `npm run eval:faithfulness` in another terminal. Each command makes metered API calls. For a single question, expand **Request details** under the chatbot's answer.
