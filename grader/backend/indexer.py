"""Index the course book into a Chroma vector store with LangChain.

Loads every file in book/ (PDF or markdown/text), splits into small chunks
(preserving source metadata), embeds them, and persists a Chroma store.
Only builds once; reuses the persisted store on later runs.
"""
import os
import glob
import logging

from langchain_community.document_loaders import PyPDFLoader, TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma

from llm import get_embeddings

log = logging.getLogger("grader")

BOOK_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "book")
CHROMA_DIR = os.path.join(os.path.dirname(__file__), "chroma_db")

_vectorstore = None  # module-level cache


def _load_documents():
    """Load every file in book/ as LangChain Documents with source metadata."""
    docs = []
    paths = sorted(glob.glob(os.path.join(BOOK_DIR, "*")))
    for path in paths:
        ext = os.path.splitext(path)[1].lower()
        if ext == ".pdf":
            loader = PyPDFLoader(path)
        elif ext in (".md", ".txt"):
            loader = TextLoader(path, encoding="utf-8")
        else:
            continue
        loaded = loader.load()
        # normalize source to just the filename for clean citations
        for d in loaded:
            d.metadata["source"] = os.path.basename(path)
        docs.extend(loaded)
    return docs


def _has_data(store) -> bool:
    try:
        return store._collection.count() > 0
    except Exception:
        return False


def build_index(force: bool = False):
    """Build the Chroma vector store once, or load the existing one."""
    global _vectorstore
    embeddings = get_embeddings()

    if not force and os.path.isdir(CHROMA_DIR):
        store = Chroma(persist_directory=CHROMA_DIR, embedding_function=embeddings)
        if _has_data(store):
            log.info("Loaded existing Chroma store (%d chunks)", store._collection.count())
            _vectorstore = store
            return store

    log.info("Building Chroma index from book/ ...")
    docs = _load_documents()
    if not docs:
        raise RuntimeError(f"No documents found in {BOOK_DIR}")

    splitter = RecursiveCharacterTextSplitter(chunk_size=600, chunk_overlap=100)
    chunks = splitter.split_documents(docs)
    log.info("Split %d documents into %d chunks", len(docs), len(chunks))

    store = Chroma.from_documents(chunks, embeddings, persist_directory=CHROMA_DIR)
    log.info("Built Chroma index (%d chunks)", len(chunks))
    _vectorstore = store
    return store


def get_vectorstore():
    """Return the (cached) vector store, building/loading it if needed."""
    global _vectorstore
    if _vectorstore is None:
        build_index()
    return _vectorstore


def index_is_built() -> bool:
    if _vectorstore is not None:
        return True
    if os.path.isdir(CHROMA_DIR):
        try:
            store = Chroma(persist_directory=CHROMA_DIR, embedding_function=get_embeddings())
            return _has_data(store)
        except Exception:
            return False
    return False


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    store = build_index()
    r = store.as_retriever(search_kwargs={"k": 3})
    hits = r.invoke("What is linear regression?")
    print(f"\nRetrieved {len(hits)} chunks for 'What is linear regression?':\n")
    for h in hits:
        print("SOURCE:", h.metadata.get("source"), "page:", h.metadata.get("page"))
        print(h.page_content[:200].replace("\n", " "), "...\n")
