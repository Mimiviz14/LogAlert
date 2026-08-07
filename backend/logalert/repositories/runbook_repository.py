"""Repozytorium runbooków przechowywanych w ChromaDB."""

import chromadb
from chromadb.utils import embedding_functions


class RunbookRepository:
    def __init__(self, config):
        embedding_function = embedding_functions.SentenceTransformerEmbeddingFunction(
            model_name=config["EMBEDDING_MODEL"]
        )
        client = chromadb.PersistentClient(path=str(config["CHROMA_PATH"]))
        self.collection = client.get_or_create_collection(
            name=config["CHROMA_COLLECTION"], embedding_function=embedding_function
        )

    def find_best_match(self, query):
        if self.collection.count() == 0:
            return None
        results = self.collection.query(query_texts=[query], n_results=1)
        if not results.get("documents") or not results["documents"][0]:
            return None
        return {
            "id": results["ids"][0][0],
            "content": results["documents"][0][0],
            "distance": results["distances"][0][0],
        }

    def upsert(self, runbooks):
        self.collection.upsert(
            ids=[runbook["id"] for runbook in runbooks],
            documents=[runbook["content"] for runbook in runbooks],
        )

    def replace_all(self, runbooks):
        """Synchronizuje bazę dokładnie ze źródłowym plikiem JSON."""
        existing_ids = self.collection.get(include=[])["ids"]
        if existing_ids:
            self.collection.delete(ids=existing_ids)
        self.upsert(runbooks)
