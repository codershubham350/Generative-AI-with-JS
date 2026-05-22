import dotenv from "dotenv";
import { loadDocuments } from "./loadDocuments";
import { splitDocuments } from "./splitDocuments";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { Pinecone } from "@pinecone-database/pinecone";
import { PineconeStore } from "@langchain/pinecone";
import cliProgress from "cli-progress";

dotenv.config();

const rawDocuments = await loadDocuments();
const chunkedDocuments = await splitDocuments(rawDocuments);
const embeddingLLM = new GoogleGenerativeAIEmbeddings({
  model: "gemini-embedding-2",
});

const pinecone = new Pinecone();
const pineconeIndex = pinecone.index("langchain-docs");

console.log("Starting Vectorization...");
const progressBar = new cliProgress.SingleBar({});
progressBar.start(chunkedDocuments.length, 0);

for (let i = 0; i < chunkedDocuments.length; i = i + 100) {
  const batch = chunkedDocuments.slice(i, i + 100);
  if (i > 0) {
    await new Promise((resolve) => setTimeout(resolve, 90000));
  }

  await PineconeStore.fromDocuments(batch, embeddingLLM, {
    pineconeIndex,
  });

  progressBar.increment(batch.length);
}

progressBar.stop();
console.log("Chunked documents stored in pinecone.");
