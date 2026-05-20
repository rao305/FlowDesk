"""Knowledge base module for RAG-based ticket response generation."""

import shutil
from pathlib import Path
from typing import Any, Dict, List, Tuple

from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter

EMBEDDING_MODEL = "all-MiniLM-L6-v2"
COLLECTION_NAME = "flowdesk_knowledge"
CHUNK_SIZE = 500
CHUNK_OVERLAP = 50


def _load_txt_directory(directory: Path, doc_type: str) -> List[Document]:
    """
    Load all .txt files from a directory into LangChain Document objects.

    Args:
        directory: Folder containing plain-text knowledge files.
        doc_type: Metadata label, either "product" or "policy".

    Returns:
        List[Document]: Loaded documents with source metadata.
    """
    documents: List[Document] = []

    for txt_file in directory.glob("*.txt"):
        if txt_file.name == ".gitkeep":
            continue
        try:
            content = txt_file.read_text(encoding="utf-8")
            documents.append(
                Document(
                    page_content=content,
                    metadata={
                        "source": txt_file.name,
                        "type": doc_type,
                        "path": str(txt_file),
                    },
                )
            )
        except OSError:
            # Skip unreadable files; setup will fail if nothing loads successfully
            continue

    return documents


def setup_knowledge_base(data_dir: str = "data") -> Chroma:
    """
    Build the knowledge base vector store from product and policy documents.

    Loads all .txt files from data/products/ and data/policies/, chunks them,
    and persists embeddings in ChromaDB using HuggingFace MiniLM-L6-v2.

    Args:
        data_dir: Base directory containing products/ and policies/ subfolders.

    Returns:
        Chroma: Initialized vector store with all documents indexed.

    Raises:
        Exception: If directories are missing, empty, or indexing fails.
    """
    try:
        base_path = Path(data_dir)
        products_path = base_path / "products"
        policies_path = base_path / "policies"

        if not products_path.exists():
            raise FileNotFoundError(f"Products directory not found: {products_path}")
        if not policies_path.exists():
            raise FileNotFoundError(f"Policies directory not found: {policies_path}")

        documents = _load_txt_directory(products_path, "product")
        documents.extend(_load_txt_directory(policies_path, "policy"))

        if not documents:
            raise ValueError(
                "No documents found to index in products/ or policies/ directories"
            )

        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=CHUNK_SIZE,
            chunk_overlap=CHUNK_OVERLAP,
            length_function=len,
            separators=["\n\n", "\n", ". ", " ", ""],
        )
        chunks = text_splitter.split_documents(documents)

        # Wipe stale index so repeated setup calls do not append duplicate chunks
        persist_path = Path("./chroma_db")
        if persist_path.exists():
            shutil.rmtree(persist_path)

        embeddings = HuggingFaceEmbeddings(
            model_name=EMBEDDING_MODEL,
            model_kwargs={"device": "cpu"},
            encode_kwargs={"normalize_embeddings": True},
        )

        return Chroma.from_documents(
            documents=chunks,
            embedding=embeddings,
            collection_name=COLLECTION_NAME,
            persist_directory=str(persist_path),
        )

    except FileNotFoundError as exc:
        raise Exception(
            f"❌ Data files not found: {exc}\n"
            "Make sure data/products/ and data/policies/ directories exist"
        ) from exc
    except ValueError as exc:
        raise Exception(f"❌ {exc}") from exc
    except ImportError as exc:
        raise Exception(
            f"❌ Missing required package: {exc}\nRun: pip install -r requirements.txt"
        ) from exc
    except Exception as exc:
        if str(exc).startswith("❌"):
            raise
        raise Exception(f"❌ Failed to setup knowledge base: {exc}") from exc


def _deduplicate_search_results(
    results: List[Tuple[Any, float]],
    k: int,
) -> List[Tuple[Any, float]]:
    """
    Collapse duplicate Chroma hits to one best chunk per source file.

    The index can contain overlapping chunks from the same .txt; without
    deduplication the UI shows the same document repeated with identical scores.
    """
    best_by_source: Dict[str, Tuple[Any, float]] = {}
    seen_content: set[str] = set()

    for doc, score in results:
        source = doc.metadata.get("source", "unknown")
        content_key = doc.page_content.strip()[:300]
        if content_key in seen_content:
            continue

        current = best_by_source.get(source)
        if current is None or score < current[1]:
            best_by_source[source] = (doc, score)

    ranked = sorted(best_by_source.values(), key=lambda item: item[1])
    deduped: List[Tuple[Any, float]] = []
    seen_content.clear()

    for doc, score in ranked:
        content_key = doc.page_content.strip()[:300]
        if content_key in seen_content:
            continue
        seen_content.add(content_key)
        deduped.append((doc, score))
        if len(deduped) >= k:
            break

    return deduped


def search_knowledge(
    query: str,
    vectorstore: Chroma,
    k: int = 5,
) -> List[Dict[str, Any]]:
    """
    Search the knowledge base for chunks relevant to a ticket query.

    Args:
        query: Customer message or search text.
        vectorstore: ChromaDB vector store from setup or load.
        k: Maximum number of chunks to return.

    Returns:
        List[dict]: Ranked chunks with content, source, type, score, and metadata.

    Raises:
        Exception: If similarity search fails.
    """
    try:
        fetch_k = min(max(k * 10, k), 50)
        raw_results = vectorstore.similarity_search_with_score(query, k=fetch_k)
        results = _deduplicate_search_results(raw_results, k)

        formatted_results: List[Dict[str, Any]] = []
        for doc, score in results:
            formatted_results.append(
                {
                    "content": doc.page_content,
                    "source": doc.metadata.get("source", "unknown"),
                    "type": doc.metadata.get("type", "unknown"),
                    "score": float(score),
                    "metadata": doc.metadata,
                }
            )

        return formatted_results

    except Exception as exc:
        raise Exception(f"❌ Knowledge base search failed: {exc}") from exc


def load_existing_vectorstore(persist_directory: str = "./chroma_db") -> Chroma:
    """
    Load a persisted ChromaDB vector store from disk.

    Args:
        persist_directory: Directory where the index was saved.

    Returns:
        Chroma: Loaded vector store ready for search_knowledge().

    Raises:
        Exception: If the index is missing or dependencies are unavailable.
    """
    try:
        if not Path(persist_directory).exists():
            raise ValueError(
                f"Vector store not found at {persist_directory}. "
                "Run setup_knowledge_base() first."
            )

        embeddings = HuggingFaceEmbeddings(
            model_name=EMBEDDING_MODEL,
            model_kwargs={"device": "cpu"},
            encode_kwargs={"normalize_embeddings": True},
        )

        return Chroma(
            collection_name=COLLECTION_NAME,
            embedding_function=embeddings,
            persist_directory=persist_directory,
        )

    except ValueError as exc:
        raise Exception(f"❌ {exc}") from exc
    except ImportError as exc:
        raise Exception(
            f"❌ Missing required package: {exc}\nRun: pip install -r requirements.txt"
        ) from exc
    except Exception as exc:
        if str(exc).startswith("❌"):
            raise
        raise Exception(f"❌ Failed to load knowledge base: {exc}") from exc
