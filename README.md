# RAG Chatbot

[Try the free demo](https://williamzxng.github.io/rag-chatbot/)

Ask questions about your TXT files and PDFs. Each answer links to the file and passage it came from. The demo lets you explore 12 recorded questions without an account or API key. Try the lighting review and camera handoff question to see one answer use both files.

## How it works

1. **Upload a file.** The app splits its text into short, overlapping passages. OpenAI turns each passage into a list of numbers called an *embedding*, which the app saves in Supabase.
2. **Ask a question.** The app embeds your question too. Supabase uses pgvector to find passages with a similar meaning.
3. **Check the answer.** The model answers from those passages and their neighbours. Click a citation to read the original words. If the files don’t contain the answer, the chatbot says so.

## What you can do in the full app

### Phase 1 · Ask a document a question

- Upload a TXT file and preview the extracted text, the chunks it was split into, and the embedding for each chunk.
- Ask “What colour is the lantern in shot 12?” The app uses cosine similarity to find relevant chunks and passes them to the model. With the sample notes, the answer is **blue**. [Studio notes.txt](<Studio notes.txt>)

### Phase 2 · Search saved documents

- Save a file once. Supabase stores the document and links it to its chunks and embeddings. After a refresh, ask the same question and pgvector searches the saved passages.

### Phase 3 · Manage a library

- Add several TXT files and PDFs with selectable text. Follow each file as it processes, see when it’s ready to chat with, and retry a failed upload.
- Ask across files in one chat, or filter by file type or upload date. For example, select **PDF** to search only the camera handoff notes. Deleting a file also removes its saved chunks.

### Phase 4 · See why a passage matched

- Click a citation to see the filename, chunk number and quoted words. Open **Retrieved chunks** to compare similarity scores and see which neighbouring passages supplied context.
- Change the chunk size and overlap, preview the split, then regenerate embeddings. Ask the same question with **top-K** set to 1 and then 4 to compare the matches.
- Try “Who bought the lantern?” The notes describe its colour but leave out the buyer, so chat reports the missing detail.

### Phase 5 · Measure quality, speed and cost

- Run the 12 sample questions to check whether search found the expected facts and whether the cited passages support the answers. The recorded run retrieved all 14 expected facts. [Evaluation results](evals/search-efficiency.md)
- Open **Request details** under a reply to see time spent embedding, searching and generating, plus token usage and estimated OpenAI cost.

## Run it locally

Use Node.js 22.13 or newer, an OpenAI API key and a Supabase project. In the project folder, run `npm ci`, copy `.env.example` to `.env.local`, and follow the [database and key setup](LEARNING.md#run-it-locally). Run `npm run dev` and open [localhost:3000](http://127.0.0.1:3000). Live questions and uploads that generate embeddings use your OpenAI credits.
