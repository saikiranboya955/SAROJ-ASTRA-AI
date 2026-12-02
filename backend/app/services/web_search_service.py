import logging
import re
import socket
import time
import urllib.parse
from typing import Any

import httpx

logger = logging.getLogger(__name__)

_last_internet_check_time: float = 0
_last_internet_status: bool = True

LIVE_QUERY_PATTERNS = [
    r"\b(current|present|latest|recent|new|today|this year|2026|who is the current|who currently|right now)\b",
    r"\b(chief minister|prime minister|president|governor|ceo|director|mayor|minister)\b",
    r"\b(weather|temperature|forecast|stock price|election|score|match result|news)\b",
    r"\b(who is winning|who won|latest update|current status)\b",
]


def is_live_factual_query(query: str) -> bool:
    """Detect whether user query asks for current, live, or real-time factual information."""
    lower = query.lower().strip()
    return any(re.search(pat, lower) for pat in LIVE_QUERY_PATTERNS)


def check_internet_connection(timeout: float = 1.0, force_refresh: bool = False) -> bool:
    """Check whether the host machine has an active internet connection with caching to prevent latency."""
    global _last_internet_check_time, _last_internet_status

    now = time.time()
    if not force_refresh and (now - _last_internet_check_time) < 4.0:
        return _last_internet_status

    status = False
    try:
        # Check TCP socket connectivity to Cloudflare DNS
        socket.create_connection(("1.1.1.1", 53), timeout=timeout)
        status = True
    except OSError:
        try:
            # Fallback check to Google DNS
            socket.create_connection(("8.8.8.8", 53), timeout=timeout)
            status = True
        except OSError:
            status = False

    _last_internet_check_time = now
    _last_internet_status = status
    return status


class WebSearchService:
    """Real-time Web Search Service providing factual grounding without ugly Wikipedia-style artifacts."""

    def __init__(self, timeout: float = 5.0) -> None:
        self.timeout = timeout

    def search(self, query: str, max_results: int = 4) -> list[dict[str, str]]:
        if not check_internet_connection():
            return []

        clean_query = query.strip()
        if not clean_query:
            return []

        results: list[dict[str, str]] = []

        # 1. Try DuckDuckGo Instant Answer API
        try:
            params = {"q": clean_query, "format": "json", "no_html": 1, "skip_disambig": 1}
            with httpx.Client(timeout=self.timeout) as client:
                res = client.get("https://api.duckduckgo.com/", params=params)

            if res.status_code == 200:
                data: dict[str, Any] = res.json()

                if data.get("AbstractText") and data.get("AbstractURL"):
                    results.append({
                        "title": data.get("Heading") or clean_query,
                        "snippet": data.get("AbstractText"),
                        "url": data.get("AbstractURL"),
                        "source_name": data.get("AbstractSource") or "Authoritative Knowledge",
                    })

                for topic in data.get("RelatedTopics", []):
                    if len(results) >= max_results:
                        break
                    if isinstance(topic, dict) and topic.get("Text") and topic.get("FirstURL"):
                        results.append({
                            "title": topic.get("Text")[:60] + "...",
                            "snippet": topic.get("Text"),
                            "url": topic.get("FirstURL"),
                            "source_name": "Verified Web Result",
                        })
        except Exception as exc:
            logger.warning(f"DuckDuckGo API search error: {exc}")

        # 2. Supplementary DuckDuckGo HTML Search Scraper if results < max_results
        if len(results) < max_results:
            try:
                headers = {
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
                }
                with httpx.Client(timeout=self.timeout, headers=headers, follow_redirects=True) as client:
                    html_res = client.get(f"https://html.duckduckgo.com/html/?q={urllib.parse.quote(clean_query)}")

                if html_res.status_code == 200:
                    from bs4 import BeautifulSoup
                    soup = BeautifulSoup(html_res.text, "html.parser")
                    links = soup.find_all("a", class_="result__snippet", limit=max_results + 2)
                    for a in links:
                        if len(results) >= max_results:
                            break
                        parent = a.find_parent("div", class_="result")
                        title_el = parent.find("a", class_="result__a") if parent else None
                        title = title_el.text.strip() if title_el else "Search Result"
                        url = title_el.get("href", "") if title_el else ""
                        snippet = a.text.strip()

                        if url and snippet and not any(r["url"] == url for r in results):
                            if "uddg=" in url:
                                parsed = urllib.parse.parse_qs(urllib.parse.urlparse(url).query)
                                if "uddg" in parsed and parsed["uddg"]:
                                    url = parsed["uddg"][0]
                            elif url.startswith("//"):
                                url = "https:" + url

                            results.append({
                                "title": title,
                                "snippet": snippet,
                                "url": url,
                                "source_name": "Web Source",
                            })
            except Exception as exc:
                logger.warning(f"DuckDuckGo HTML search error: {exc}")

        return results[:max_results]

    def format_search_context(self, results: list[dict[str, str]]) -> str:
        if not results:
            return ""

        context_lines = ["\n=== REAL-TIME WEB SEARCH VERIFIED SOURCES & GROUNDING ==="]
        for idx, item in enumerate(results, 1):
            context_lines.append(f"Source [{idx}]: {item['title']}\nURL: {item['url']}\nSnippet: {item['snippet']}\n")

        context_lines.append(
            "INSTRUCTIONS: Answer the user's inquiry naturally using the verified facts above. "
            "Display clean source references as footer links at the end of your answer (e.g., [Source: Example.com](url)). "
            "Do NOT output raw Wikipedia-style markdown pipe tables or ugly bracket citations. Respond in clean, polished prose."
        )
        return "\n".join(context_lines)



web_search_service = WebSearchService()

