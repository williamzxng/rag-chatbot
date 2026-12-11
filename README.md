# RAG Chatbot

[Try the free demo](https://williamzxng.github.io/rag-chatbot/)

Ask questions about your TXT files and PDFs. Each answer links to the file and passage it came from. The demo lets you explore 12 recorded questions without an account or API key. Try the lighting review and camera handoff question to see one answer use both files.

## How it works

1. **Upload a file.** The app splits its text into short, overlapping passages. OpenAI turns each passage into a list of numbers called an *embedding*, which the app saves in Supabase.
2. **Ask a question.** The app embeds your question too. Supabase uses pgvector to find passages with a similar meaning.
3. **Check the answer.** The model answers from those passages and their neighbours. Click a citation to read the original words. If the files don’t contain the answer, the chatbot says so.

## What you can do

- Chat across saved files, filter by type or upload date, and delete documents.
- Change the chunk size, overlap and number of search results. Inspect which passages matched and their similarity scores.
- See response time, token use and estimated cost per question. [View the evaluation results](evals/search-efficiency.md)

## Run it locally

Use Node.js 22.13 or newer, an OpenAI API key and a Supabase project. In the project folder, run `npm ci`, copy `.env.example` to `.env.local`, and follow the [database and key setup](LEARNING.md#run-it-locally). Run `npm run dev` and open [localhost:3000](http://127.0.0.1:3000). Live questions and uploads that generate embeddings use your OpenAI credits.
