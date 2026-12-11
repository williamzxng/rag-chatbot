# RAG Chatbot

Ask a question across TXT files and PDFs, then click a citation to read the source. This learning project uses Next.js, React, TypeScript, Tailwind CSS, the OpenAI Responses and Embeddings APIs, and Supabase Postgres with pgvector.

**[Open the GitHub Pages demo](https://williamzxng.github.io/rag-chatbot/)** · [Run it locally](#run-it-locally) · [Evaluation results](evals/search-efficiency.md) · [Checklist learning notes](#checklist-learning-notes)

The public demo lets you explore 12 recorded questions about two sample documents. Try the lighting review and camera handoff question. Its answer pulls the time from the studio notes and the room from the camera handoff PDF. Open either citation to see the passage, or expand the ranked chunks to inspect similarity scores. The demo makes zero API calls.

## What the full app does

- Upload one or more TXT files or PDFs with selectable text, up to 5 MiB each. Inspect the extracted text and change the chunk size and overlap before saving.
- Save passages and embeddings in Supabase. Ask across files after a refresh, filter by file type or upload date, and delete saved documents.
- Choose how many matches to retrieve. Chat uses qualifying matches and their neighbours, checks quoted excerpts, and tells you when the files lack an answer.
- Open **Request details** to see database search time, generation time, tokens and estimated OpenAI cost per question.

On the two bundled files, the latest 12-question evaluation retrieved all 14 expected facts, answered both unsupported questions appropriately and measured a median server response of 1.50 seconds. You can inspect the questions, per-case timings and limitations. [Dataset](evals/questions.json) · [Benchmark](evals/search-efficiency.md)

## Run it locally

Use Node.js 22.13 or newer, an OpenAI API project key, and a Supabase database you control. Clone the repository and install its pinned dependencies.

```sh
git clone https://github.com/williamzxng/rag-chatbot.git
cd rag-chatbot
npm ci
cp -n .env.example .env.local
```

### Set up a fresh database

In Supabase, enable the `vector` extension in the `extensions` schema. Run these SQL files once in the SQL Editor, in order. If this database already runs the chatbot, go straight to the local settings.

1. [Create the document and chunk tables](scripts/create-document-tables.sql).
2. [Create the restricted server login](scripts/configure-document-writer.sql) and set a strong password for `rag_document_writer` privately.
3. [Install the initial search function](scripts/configure-chunk-search.sql).
4. [Enable document deletion](scripts/configure-document-deletion.sql).
5. [Grant access to upload dates](scripts/configure-document-metadata.sql).
6. [Enable retrieval settings and re-indexing](scripts/configure-retrieval-settings.sql).
7. [Install the neighbouring-chunk search used by chat](scripts/configure-neighbour-search.sql).

### Add local settings and start

Edit `.env.local`. Git ignores this file. The server reads the OpenAI key and verifies TLS when connecting to Supabase.

| Setting | What to enter |
| --- | --- |
| `OPENAI_API_KEY` | A project key with permission to create responses and embeddings. The live app uses metered API calls. |
| `SUPABASE_DATABASE_URL` | The transaction pooler URL from Supabase **Connect**, with the restricted login and its URL-encoded password. |
| `OPENAI_MODEL` | Optional answer model. The example uses `gpt-5.4-mini`. |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Used only by the optional `npm run check:supabase` connection check. |

```sh
npm run dev
```

Open [localhost:3000](http://127.0.0.1:3000). Under **Document search**, choose [Studio notes.txt](<Studio notes.txt>) and [orbit-house-handoff.pdf](orbit-house-handoff.pdf), then click **Generate embeddings**. Once both show **Ready to chat**, ask “What colour is the lantern in shot 12?” Expect **blue** with a source citation. Refresh and ask again to try retrieval from the saved library.

### Check the results

Run `npm run typecheck`, `npm run test:citations` and `npm run build` to check the code. With the sample files saved at 50 characters and 20 overlap, run `npm run eval:retrieval` to check which evidence chat receives. With the local server running, `npm run eval:faithfulness` checks whether the answers are supported. Both evals use metered OpenAI requests.

## Deployment and data access

GitHub Pages serves the sample demo from **Settings → Pages → Deploy from a branch → main → /docs**. That directory contains static HTML and CSS. The public site has no upload, deletion or paid chat endpoint. Visitors can read the two sample documents and their recorded answers. [Pages publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

The full app is designed for one trusted user. It binds to the loopback interface when started with `npm run dev` or `npm start`. Anyone with access to its live server can query the shared library, add or delete files, and generate billable requests. Keep a hosted instance behind access control covering the page and every `/api/*` route. Document text and questions go to OpenAI for embeddings, retrieved text goes to OpenAI for answers, and saved chunks live in your Supabase database.

## Follow one question

1. **React** sends your question to `POST /api/chat`. With active library filters it sends the matching saved IDs. With clear filters it sends the ready uploads selected in this chat, or omits the IDs to search the whole library.
2. **The Next.js route** embeds the question, ranks the top-K passages in the search scope, and checks the relevance cutoff. Empty or weak results get a direct response explaining the missing context.
3. **The OpenAI SDK** reads the private key and calls `openai.responses.create()` with the current question, qualifying matches and their neighbours in document order. The request sets `store: false` and caps each reply at 1,600 output tokens.
4. **The route** checks each quoted excerpt against its source and returns verified citations with the passages. **React** links each cited claim to its chunk and displays each chunk’s cosine similarity.

Earlier replies stay on screen. The server builds each model call from the current question and its retrieved passages.

## Folder guide

| File | What it does |
| --- | --- |
| `app/page.tsx` | The chat screen. Handles typing, sending, waiting, showing a reply and retrying after an error. |
| `app/text-upload.tsx` | Reads selected TXT files and PDFs, manages the batch and sends each document for embedding and saving. |
| `lib/read-pdf.ts` | Loads PDF.js when you choose a PDF and extracts its text in page order. |
| `lib/chunk-text.ts` | Splits the extracted text into ordered passages for the chunk preview. |
| `app/chunk-preview.tsx` | Displays the full text, chunks and embedding previews for one document. |
| `lib/search-chunks.ts` | Calls pgvector to rank saved chunks and return the surrounding passages used for an answer. |
| `evals/` and `scripts/eval-*.mts` | Hold the sample questions, measured results and evaluation runners. |
| `docs/` | Holds the public HTML and CSS for the GitHub Pages demo. |
| `app/api/embeddings/route.ts` | Sends validated chunks to the embedding model and returns their vectors in input order. |
| `lib/embeddings.ts` and `lib/create-embeddings.ts` | Share the model settings and produce consistently sized embeddings for questions and chunks. |
| `lib/database.ts` | Opens the server’s verified TLS connection to Supabase for saves and searches. |
| `app/api/chat/route.ts` | The server endpoint. Validates the input, holds the document-answering instructions and calls OpenAI. |
| `app/layout.tsx` | Supplies the shared HTML, page title and stylesheet. |
| `app/globals.css` | Loads Tailwind and defines the app's colors and fonts. |
| `scripts/check-supabase.mjs` | Makes a read-only request to check the Supabase project URL and publishable key. |
| `.env.example` and `.gitignore` | Document the settings and keep real environment files out of Git. |
| `package.json` and `package-lock.json` | Define the commands and pin the installed dependency versions. |
| `tsconfig.json` and `postcss.config.mjs` | Configure TypeScript and Tailwind's CSS processing. |

## Try it

- With the studio notes saved, ask **“What colour is the lantern in shot 12?”** Watch the waiting message change into the complete answer. Sending a question makes a real, metered OpenAI API call.
- Open your browser's **Network** panel and select the `chat` request. Inspect the request body and the JSON reply. This shows the boundary between the browser and server.
- Refresh the page. The transcript clears. Try sending a blank question and check that **Send** stays disabled.
- To test the backend directly, leave the server running and use a second terminal:

```sh
curl -i http://127.0.0.1:3000/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"message":"What colour is the lantern in shot 12?"}'
```

A valid question returns HTTP 200 and a `reply`. Change the body to `{"message":""}` to get HTTP 400 without a model call. If the server reports a missing key, check `.env.local`. For an OpenAI usage-limit error, check your project's API billing and limits. [OpenAI Platform usage](https://platform.openai.com/analytics/usage)

Run `npm run typecheck` to check the TypeScript and `npm run build` to build the production app.

## Supabase

`npm run check:supabase` uses `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` from `.env.local` to read the project's public settings. A successful check prints the project hostname. To verify retrieval, use the refresh test in the Phase 2 learning notes above.

## What you're learning

- **Inference** means sending input to a trained model and receiving a generated answer.
- **Prompt design** means deciding which instructions the server adds to guide each answer. Edit the document-answering instructions in the route and ask the same question again to see their effect.
- **Context** is the information the model receives for one call. Your app controls which messages it includes.
- **Tokens and usage** are how the model measures input and output. The output cap bounds the size of an individual answer. The server key's OpenAI Platform project determines where API usage appears.
- **The client/server boundary** lets the browser request an answer while the API credential stays private.

## Checklist learning notes

These notes follow the build in order. The early stages introduce single-chunk search. The current app uses ranked matches and their neighbours.

### Phase 1 · Initialise the project and dependencies

Next.js runs the React page and the backend route in one app. TypeScript checks the code, Tailwind styles the page, and the OpenAI SDK lets the server call the model. The packages and commands are listed in [package.json](package.json). Run `npm run dev` and open the printed URL. Seeing **RAG Chatbot** confirms the local app started.

### Phase 1 · Create the basic chat interface

Pressing **Send** passes your question from the React form to `/api/chat`. The server returns the answer to the page and keeps its OpenAI key private. To see the exchange, ask “What is a token?” and inspect the `chat` request and reply in your browser’s Network panel. [Chat screen](app/page.tsx) · [Server route](app/api/chat/route.ts)

### Phase 1 · Upload and extract TXT files

A text file stores characters as bytes. When you choose a file, `readDocument` checks the `.txt` extension and the 5 MiB limit. The browser reads the bytes with `file.arrayBuffer()` and converts them to characters with `TextDecoder("utf-8")`. React holds the result in memory and displays it under **Full text**. Uploading and previewing happen locally. [TXT upload component](app/text-upload.tsx)

**Try it.** Choose [studio-notes.txt](examples/studio-notes.txt). Look for “Shot 12 uses a blue lantern.” and the blank line above it. Change “blue” to “green” in a local copy, save it, and select that copy. The preview should now say “green.”

### Phase 1 · Implement text chunking

A chunk is a short passage that the chatbot can later search on its own. New TXT and PDF uploads default to **50 characters per chunk** and **20 characters of overlap**, the settings used in the passing retrieval eval. The browser’s preview and the server’s save route share these defaults. The splitter prefers whole words, so the repeated text can be shorter than 20 characters. You can change both values under **Chunk settings**. [Chunking function](lib/chunk-text.ts) · [Preview](app/text-upload.tsx)

**Try it.** Upload [studio-notes.txt](examples/studio-notes.txt). Expect **4 chunks** with the default settings. Look for “a blue lantern.” in both chunks 2 and 3 to see the overlap.

### Phase 1 · Generate document embeddings

An embedding is a list of numbers representing a passage. Click **Generate embeddings** to send the chunks to the server in batches of up to 32. The server uses its project key to call OpenAI’s embeddings API with `text-embedding-3-small`. Each result has an index that links its vector back to the matching chunk. This is a metered API call. [Server route](app/api/embeddings/route.ts) · [OpenAI embeddings guide](https://developers.openai.com/api/docs/guides/embeddings)

**Try it.** Select [studio-notes.txt](examples/studio-notes.txt) and click **Generate embeddings**. Expect **4 of 4 chunks embedded** and **1,536 dimensions** on each chunk card. The four numbers shown are a preview. The browser keeps the full vectors in memory until you refresh. To inspect a full vector, open your browser’s Network panel before clicking and look at the `vectors` field in the `embeddings` response. [Chunk preview](app/chunk-preview.tsx)

### Phase 1 · Implement cosine similarity search

Cosine similarity measures how closely two vectors point in the same direction. Its score runs from −1 to 1. In Phase 1 the browser compared the question vector with the chunk vectors. Phase 2 uses the same idea in Supabase. Searching again needs just one new question embedding. [Original cosine calculation](lib/cosine-search.ts) · [Database search](scripts/configure-chunk-search.sql)

**Try it.** Upload [studio-notes.txt](examples/studio-notes.txt), generate its embeddings, then ask “What colour is the lantern in shot 12?” in **Chat**. Expect **blue**. Expand **Retrieved chunks** below the reply to see chunk 2 and its score.

### Phase 1 · Inject retrieved context into the LLM

Pressing **Send** starts a search for a passage that can answer your question. The chat route passes your question and the winning chunk’s text to the OpenAI Responses API with instructions to answer from that passage and say when a detail is missing. Each new question reuses existing document vectors. [Chat form](app/page.tsx) · [Chat route](app/api/chat/route.ts)

**Try it.** Upload [studio-notes.txt](examples/studio-notes.txt), click **Generate embeddings**, then ask “When is the next lighting review?” in **Chat**. Expect **3:30**. In the browser’s Network panel, inspect the `chat` response to see the exact text in `passage.text`.

### Phase 2 · Connect Supabase

The project URL tells the connection check which Supabase project to contact. The publishable key lets it request that project’s public settings. Both values come from `.env.local`. Run `npm run check:supabase` and look for your project hostname in the success message. This checks the connection before we start storing documents. [Connection check](scripts/check-supabase.mjs)

### Phase 2 · Enable pgvector

The hosted RAG chatbot database has the `vector` extension enabled in the `extensions` schema. It gives Postgres a type for storing embeddings and operators for comparing them. [Supabase pgvector guide](https://supabase.com/docs/guides/database/extensions/pgvector)

**Try it.** In Supabase, open **Database → Extensions** and search for `vector` to see its enabled switch. For a working test, paste the [pgvector check](scripts/check-pgvector.sql) into the SQL Editor and click **Run**. It compares two pairs of tiny vectors and returns one row with the installed version, `same_direction = 1`, and `right_angle = 0`.

### Phase 2 · Create document and chunk tables

The `public.documents` table holds one row per file, with a generated ID, filename and creation time. The `public.chunks` table holds one row per passage, with its own ID, its parent’s `document_id`, a chunk number starting at 1, the passage text and an optional 1,536-number embedding. A foreign key links `chunks.document_id` to `documents.id`. For example, a three-chunk TXT gets one document row and three chunk rows sharing that document’s ID. Each chunk number can occur once per document. Deleting a document also deletes its chunks. [Table definitions](scripts/create-document-tables.sql)

**Try it.** Open **Database → Tables** in the RAG chatbot project, select the `public` schema and look for `documents` and `chunks`. Run this read-only query in the SQL Editor to see the link, even when the tables are empty.

```sql
select pg_get_constraintdef(oid) as relationship
from pg_constraint
where conrelid = 'public.chunks'::regclass and contype = 'f';
```

Expect one foreign key referencing `documents(id)` from `document_id`, with `ON DELETE CASCADE`. Row-level security is enabled on both tables.

### Phase 2 · Store embeddings persistently

Choose a TXT and press **Generate embeddings**. Once OpenAI returns all the vectors, the browser sends the extracted TXT and its vectors to the Next.js server. The server uses the same chunking function to line up each passage with its vector. In one database transaction, it saves the filename in `documents` and the numbered passages and vectors in `chunks`, linked by document ID. The database commits the whole upload together. [Upload flow](app/text-upload.tsx) · [Save route](app/api/documents/route.ts)

If the save fails, **Retry unsaved files** uses the embeddings already in the tab. The filename, extracted text and embedding model determine the document ID, so saving the same input again uses the existing document.

**Try it.** Choose [studio-notes.txt](examples/studio-notes.txt), click **Generate embeddings** and wait for **Ready to chat**. Refresh the chatbot. In the project's Supabase SQL Editor, run the [saved-document check](scripts/check-saved-document.sql). With the default split, expect four rows sharing one document ID, numbered 1 through 4, each with `1536` dimensions. To inspect a different upload, change the filename in the query.

### Phase 2 · Implement database similarity search

Each question gets an embedding from the same model used for the TXT chunks. The server passes that vector to `rag_private.best_chunk` in Supabase. Its pgvector query sorts saved passages by cosine distance and returns the closest one. Chat uses that passage as context and shows its filename, chunk number, text and similarity score under **Retrieved chunks**. The existing server login can execute this one-match function. The browser holds no database credentials. [Search function](scripts/configure-chunk-search.sql) · [Chat route](app/api/chat/route.ts)

**Try it.** After saving [studio-notes.txt](examples/studio-notes.txt), refresh the page and leave the file picker empty. Ask “When is the next lighting review?” Expect **3:30**. Expand the retrieved passages and check that the stored note contains that time. After a refresh the search includes every saved document, so a different file can win if it contains an even closer passage. With an empty database, the current chat asks you to add a searchable document.

### Phase 3 · Add PDF support

Choose a PDF with selectable text, up to 5 MiB. Mozilla’s PDF.js reads each page in your browser and puts a blank line between pages. You can inspect **Full text** and **Chunks** before making an API call. From here the PDF follows the TXT path. **Generate embeddings** sends the passages to OpenAI through the server. Supabase saves the filename, passages and embeddings, and Chat retrieves the closest passage for each question. The original PDF stays in your browser. For a scan, run optical character recognition (OCR) first to give the pages a text layer. For a password-protected PDF, use an unlocked copy. [PDF extraction](lib/read-pdf.ts) · [File picker](app/text-upload.tsx) · [Save route](app/api/documents/route.ts)

**Try it.** Choose the [two-page camera handoff PDF](orbit-house-handoff.pdf) and look for **Screening Room Cedar** in the chunk preview. Click **Generate embeddings** and wait for **Ready to chat**. Ask “Where is the Orbit House camera handoff taking place?” Expect **Screening Room Cedar**. Open **Retrieved chunks** to check which chunk contains the room name. Refresh and ask again with the picker empty to retrieve the saved passage.

### Phase 3 · Support multiple documents

Choose several files together, or use **Add files** to build the set in batches. Each file keeps its own preview, chunks and saved ID. One click on **Generate embeddings** prepares the unsaved files in order. If one fails, the others can still finish. Chat searches the files marked **Ready to chat**. For each question the server makes one embedding, ranks chunks across the eligible documents and sends the qualifying passages to the model. This gives the model evidence from different files for a single answer. [File picker and batch processing](app/text-upload.tsx) · [Chat form](app/page.tsx) · [Retrieval and prompt](app/api/chat/route.ts)

**Try it.** In the project folder, select [Studio notes.txt](<Studio notes.txt>) and [orbit-house-handoff.pdf](orbit-house-handoff.pdf) together. Click **Generate embeddings** and wait for both rows to say **Ready to chat**. Ask “What colour is the lantern in shot 12, and where does the Orbit House camera handoff take place?” Expect **blue** from the TXT and **Screening Room Cedar** from the PDF. Expand **Retrieved chunks** to read the excerpts. You can continue asking about either file in the same chat.

### Phase 3 · Display document processing status

Each selected file gets a row immediately. The row shows **Queued** while another file has its turn, **Reading text** during extraction, and **Waiting for embeddings** when its preview is ready. Click **Generate embeddings** to start the next stages. Each row shows **Generating embeddings** and then **Saving to Supabase**. The server returns the document ID after the save commits. Only then does the row show **Ready to chat**, and you can ask about it while other files finish. **Failed** keeps the reason beside the affected filename. For an embedding or save failure, **Retry unsaved files** reuses completed batches. For an unreadable upload, dismiss the row and choose a corrected file. Upload progress is local to the tab. [Upload statuses](app/text-upload.tsx) · [Chat availability](app/page.tsx)

**Try it.** Select a readable TXT, the [sample PDF](orbit-house-handoff.pdf) and an empty TXT. The empty TXT should show **Failed** with a reason. Click **Generate embeddings**. The readable files should reach **Ready to chat**. Small files can pass through the intermediate stages quickly.

### Phase 3 · Delete a document

Open **Saved documents** to see files already in Supabase, including uploads from previous sessions. **Delete** asks you to confirm the filename. The server uses the document ID to remove exactly that record. The database also removes its chunks and embeddings through the existing foreign key. Later questions search the remaining documents. Earlier replies stay in the chat transcript. [Saved document list](app/saved-documents.tsx) · [List and delete endpoint](app/api/documents/route.ts) · [Database setup](scripts/configure-document-deletion.sql)

**Try it.** Create a TXT named `delete-me.txt` with a short sentence, upload it and generate embeddings. Open **Saved documents**, choose **Delete** beside that filename, and click **Cancel** to check it stays in the list. Repeat and click **Delete permanently**. Refresh and reopen **Saved documents**. The test file should be gone and your other files should still be listed.

### Phase 3 · Add document metadata and filtering

Open **Saved documents** to see each file’s type and upload date. The type comes from its filename extension. The upload date comes from the time Supabase first saved the document, displayed in your browser’s time zone. Saving an identical file again keeps its original date. Existing files already have both pieces of metadata. [Library endpoint](app/api/documents/route.ts)

Choose **File type**, **Upload date**, or both. The list and Chat use the same matches across the saved library. The browser sends those document IDs with your question, and Supabase searches only their chunks. Closing the panel keeps the filters active. With zero matches, **Send** is disabled. **Clear filters** returns Chat to the ready files selected in this chat, or to the full saved library when the picker is empty. [Filter logic](lib/document-filters.ts) · [Chat scope](app/page.tsx) · [Database search](app/api/chat/route.ts)

**Try it.** Save [Studio notes.txt](<Studio notes.txt>) and [orbit-house-handoff.pdf](orbit-house-handoff.pdf). Choose **PDF** and the upload date shown beside the PDF. Ask “Where is the Orbit House camera handoff?” Expect **Screening Room Cedar**. Expand the retrieved passage and check the PDF filename. Switch to **TXT**, clear the date, and ask “What colour is the lantern in shot 12?” Expect **blue** from a TXT passage. Pick a date with no uploads to see the empty list and disabled **Send**.

### Phase 4 · Add source citations

A citation tells you which file and chunk support a particular claim. The server numbers the retrieved chunks for each question and asks the model to attach those numbers to the facts it uses. The server also checks each supporting quote against its source. React then uses the saved filenames and chunk numbers to make clickable citations. When the excerpts lack a requested detail, the model can say what is missing without attaching a source. [Chat route](app/api/chat/route.ts) · [Citation format and validation](lib/citations.ts) · [Clickable citations](app/chat-reply.tsx)

**Try it.** With [Studio notes.txt](<Studio notes.txt>) and [orbit-house-handoff.pdf](orbit-house-handoff.pdf) ready, ask “What colour is the lantern in shot 12, and where does the Orbit House camera handoff take place?” Click the citation beside **blue** to open the TXT and the one beside **Screening Room Cedar** to open the PDF. Chunk numbers depend on the saved split.

### Phase 4 · Display retrieved chunks and similarity scores

Open **Retrieved chunks** below an answer to see the direct matches and their neighbouring excerpts in document order, followed by excluded candidates. Each row shows its text and score. The panel marks any excerpts excluded by the relevance cutoff. Cosine similarity measures how closely the question and chunk match in meaning. The inline citations show which of those chunks the model used for each claim. [Supabase scoring](scripts/configure-chunk-search.sql) · [Retrieval](app/api/chat/route.ts) · [Chunk display](app/chat-reply.tsx)

**Try it.** With just those two files selected, ask “What colour is the lantern in shot 12?” Expect the answer to cite the TXT. Expand **Retrieved chunks** to see the ranked excerpts and their similarity scores.

### Phase 4 · Experiment with chunk size and overlap

Open **Chunk settings** under **Document search** and choose **Apply to preview**. Size sets the maximum number of Unicode characters per chunk. Overlap carries up to that many trailing characters into the next chunk, preferring whole words. Smaller chunks isolate details. Overlap can keep a fact together across a cut, but neighbouring matches may repeat text. Editing the preview is local. **Generate embeddings** embeds the new chunks and replaces the file’s saved split in one transaction, keeping its ID and upload date. After a refresh, choose the original file again to edit its split. [Chunking](lib/chunk-text.ts) · [Preview](app/text-upload.tsx) · [Save route](app/api/documents/route.ts)

**Try it.** Choose [studio-notes.txt](examples/studio-notes.txt). At size **500** and overlap **0** there are **2 chunks**. Apply **32 / 0** to see **4 chunks**, then **32 / 12** to see **5**. The last two now share “review is at”. To compare answers, generate embeddings and ask the same question after each split. Each answer keeps the excerpts and settings it used.

### Phase 4 · Configure top-K retrieval

**Top-K** under **Search settings** sets how many direct matches Supabase looks for. Neighbouring chunks can add more context. The default is 4 and the range is 1–8. Supabase ranks all chunks in the active file selection or library filter by cosine similarity. Several can come from one file. Changing K reuses the saved embeddings. [Chat control](app/page.tsx) · [Ranked search](scripts/configure-retrieval-settings.sql)

**Try it.** With just the sample TXT selected at **32 / 12**, generate embeddings. Ask “When is the lighting review?” at **K = 1**, then **K = 4**. Expand **Retrieved chunks** below each answer. Expect one numbered search match on the first answer and up to four on the second. Neighbouring chunks appear as additional rows. Compare the scores, chunk numbers and citations.

### Phase 4 · Handle insufficient or irrelevant context

The server checks each candidate’s cosine similarity against a starting cutoff of **0.30**. If none qualifies, chat says it couldn’t find a match and skips answer generation. When candidates qualify, the model checks whether their text answers each part of the question. It cites supported facts and says which details are missing. The cutoff is a setting to tune with real questions. [Retrieval settings](lib/retrieval.ts) · [Answer instructions and relevance check](app/api/chat/route.ts)

**Try it.** With the sample TXT selected and **K = 4**, ask “What colour is the lantern, and who bought it?” Expect **blue** with a citation and an explanation that the buyer is missing. Ask “How long should I boil pasta?” Expect no cooking advice or citations. Open **Retrieved chunks** to inspect what the search found.

### Phase 5 · Create a test dataset of questions and answers

The [test dataset](evals/questions.json) has 12 questions about the bundled [studio TXT](<Studio notes.txt>) and [camera handoff PDF](orbit-house-handoff.pdf). Each case includes a reference answer and a list of facts the search should find. Each fact names its source file and a short quote. This lets the same label work when changing overlap moves a fact to a different chunk. Ten questions are answerable, including four that need two facts. Two questions ask for information absent from both files.

**Try it.** Open the case `prop-and-camera`. Its answer needs both “blue lantern” from the TXT and “eye level” from the PDF. Finding just one gives partial evidence. For `missing-buyer`, the list is empty because neither file names the buyer.

### Phase 5 · Evaluate retrieval accuracy

The [eval runner](scripts/eval-retrieval.mts) embeds the questions in a batch and calls the [same pgvector search and cutoff as chat](lib/search-chunks.ts). It searches only the two bundled files using their current saved splits. In a fresh library, upload both and click **Generate embeddings** first. The command reads Supabase and makes a metered OpenAI embeddings request. Reference answers stay local. You can run it from this folder with the usual `.env.local` settings even when the web server is stopped.

```sh
npm run eval:retrieval
```

**How to read it.** The main score counts answerable questions for which chat receives **all** the required evidence. Evidence recall gives partial credit for each labelled fact found. A fact counts when one returned chunk from its source file contains the labelled quote, ignoring case and whitespace. A quote cut between chunks can be missed by this check. The two unsupported cases have a separate count showing how often the cutoff leaves chat with empty context.

**Try it.** Compare the default run with `npm run eval:retrieval -- 1`. Inspect the chunk IDs beside `handoff-room`. In the [recorded baseline](evals/baseline.md), size **50**, overlap **20** and top-K **4** gave complete evidence for **6 of 10** answerable questions. The handoff search ranked PDF chunk 8 first. That chunk ends at “takes place in”, while the room name is in chunk 9, outside the top four. Scores can change when you change K or re-index the sample files.

### Phase 5 · Evaluate answer faithfulness

Faithfulness asks whether the retrieved passages support what the chatbot actually said. The runner sends the 12 sample questions through the live chat endpoint. For each generated answer, a separate model call reads the question, the answer parts and the exact passages available to the answering model. It judges every factual part as supported or unsupported and explains why. It also checks whether “the files don’t say” is justified. Abstentions have their own score. A reply that skipped generation has no generated claims to grade. You can inspect every judgement against its evidence. [Runner](scripts/eval-faithfulness.mts) · [Grading instructions](scripts/faithfulness-judge.mts) · [Recorded answers and evidence](evals/faithfulness-baseline.md)

**Try it.** With the two sample files saved, start `npm run dev` and run `npm run eval:faithfulness` in a second terminal. If Next is on port 3001, use `PORT=3001 npm run eval:faithfulness`. Open the `missing-buyer` result. The passages can describe the lantern while leaving its buyer unknown. Expect a reply that reports the missing buyer to earn a justified abstention. Each run uses metered embeddings, answer generation and grading. Cases missing labelled evidence are flagged for review. In the recorded run, checking the sources caught a grading mistake: the chatbot placed the handoff in the courtyard. The reviewed score was 9 of 10 factual parts supported.

### Phase 5 · Track latency and token usage

Open **Request details** below a reply for the total server time and a breakdown of question embedding, database search and answer generation. The embedding and answer token counts come from OpenAI. A skipped answer call has zero input and output tokens, and a missing usage count displays as unreported. The measurements live with each reply in the current tab. The document preview also shows embedding time and tokens for the completed batches of its current split. The faithfulness report records each question’s measurements, the median and 95th-percentile server latency, and separate grader usage. [Chat measurements](app/api/chat/route.ts) · [Request details](app/chat-reply.tsx) · [Embedding measurements](lib/create-embeddings.ts)

**Try it.** With the studio notes selected, ask “What colour is the lantern in shot 12?” and expand **Request details**. Expect nonzero answer input and output counts. Ask “How long should I boil pasta?” With all chunks below the cutoff, expect **Skipped · 0 tokens** for generation. Embedding and database search still take time.

### Phase 5 · Estimate OpenAI API cost

Open **Request details** under a reply to see its estimated cost in USD. The app multiplies the question embedding, uncached input, cached input and output token counts by their standard OpenAI rates. Cached input is part of the input total and is charged once. If chat skips answer generation, only the question embedding contributes. An unrecognised model, unsupported service tier or missing usage makes the affected estimate unavailable. The upload preview totals the completed embedding batches for that file. The retrieval eval reports embedding cost and the faithfulness eval reports chat and grading costs separately. These estimates cover OpenAI tokens at published rates. [Calculation](lib/api-cost.ts) · [OpenAI pricing](https://developers.openai.com/api/docs/pricing)

**Try it.** With the studio notes saved, ask “What colour is the lantern in shot 12?” Expand **Request details** and compare the total with the embedding and answer amounts. Ask an unrelated question that falls below the similarity cutoff and expect $0.00 for answer generation.

### Phase 5 · Improve the evidence behind answers

The database ranks the top-K matches, takes the preceding and following chunk of each qualifying match from the same document, and removes duplicates. It sends those chunks in reading order. This can recover the end of a sentence cut in two. The model supplies a short quote for each factual claim. The server checks the text against the cited chunk and requires consecutive chunks from one file if a single claim needs more than one source. If the check fails, chat withholds that claim and tells you. For missing information, the server uses a standard reply and can repeat the unanswered part of your question. An exact quote can still be misinterpreted, so the faithfulness eval also checks meaning. [Neighbour search](scripts/configure-neighbour-search.sql) · [Quote checks](lib/citations.ts) · [Recorded results](evals/neighbour-search.md)

**Try it.** With the bundled PDF saved, ask “Where should I go for the Orbit House camera handoff?” Expect **Screening Room Cedar**. Click the citation to see the words used as evidence. Ask who bought the lantern and expect chat to report the missing buyer. Run the quote regression tests locally with `npm run test:citations`.

### Phase 5 · Polish the interface

Document search sits above a single chat. Uploads, saved-file filters and chunk settings stay together. The chat composer keeps top-K under **Search settings**. Clicking a citation opens its source, shows the excerpt and tells you whether the chunk was a ranked match or a neighbour. Expand **Request details** to see timing and tokens. [Chat page](app/page.tsx) · [Citation display](app/chat-reply.tsx)

**Try it.** Ask about the handoff room. Click its file-and-chunk citation, then open **Request details**. On a narrow screen, both panels stack and the question field and Send button stay on one line.

### Phase 5 · Speed up a question and measure the trade-off

The app reuses a database connection across routes. When chat sends the question embedding to Supabase, it tells Postgres the types of the search inputs. This saves a network round trip. It sends each vector number with enough digits to preserve its stored precision. The model receives the same text and citations as before. Network efficiency can make chat faster at the same token rates. [Database connection](lib/database.ts) · [Search](lib/search-chunks.ts) · [Answer prompt](app/api/chat/route.ts)

**Try it.** Select the two bundled files, ask “What time is the next lighting review and where is the Orbit House camera handoff?” and open **Request details**. Expect **3:30** and **Screening Room Cedar**, with a citation for each. Compare **Database search** with **Answer generation**. With the app running, use `npm run eval:retrieval` and `npm run eval:faithfulness` for the full comparison. [Measured results](evals/search-efficiency.md)

### Phase 5 · Write the README and deploy securely

GitHub Pages publishes the contents of `docs/` from the `main` branch. The page contains recorded answers, source excerpts and similarity scores from the two sample files. Opening a question expands HTML that is already in the browser. The local Next.js app runs the live document and chat endpoints. [Demo page](docs/index.html) · [Recorded source data](evals/neighbour-search.md)

**Try it.** Open the public demo and expand the lighting review and handoff question. Click its file-and-chunk citations to find **3:30** in the TXT and **Screening Room Cedar** in the PDF. Both work without an API key.
