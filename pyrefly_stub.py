# pyrefly_stub.py – minimal stubs to silence IDE "unresolved name" warnings

# Default greeting line used by the voice agent (also defined in backend_config.py)
DEFAULT_FIRST_LINE = "Hello! This is Aria from CKT Agency - we help businesses automate with AI voice agents. Hmm, may I ask what kind of business you run?"

# No‑op placeholders for functions that the IDE cannot resolve in isolation
def prefetch_gemini_tts(*args, **kwargs):
    """Placeholder – real implementation lives in agent_backend.py."""
    return None

def get_opening_greeting(config: dict | None = None, first_line: str | None = None, lead_name: str = "") -> str:
    """Placeholder – real implementation lives in agent_backend.py."""
    return first_line or ""

# Export symbols so that static analysis tools can find them
__all__ = [
    "DEFAULT_FIRST_LINE",
    "prefetch_gemini_tts",
    "get_opening_greeting",
]
