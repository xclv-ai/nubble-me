#!/usr/bin/env bash
# Tiny Firecrawl helper for agents with a shell. Needs FIRECRAWL_API_KEY (your own key, firecrawl.dev).
# Read a page:       scripts/firecrawl.sh scrape https://example.com
# Search the web:    scripts/firecrawl.sh search "best AI note taker tools" 6
# Search this week's news: scripts/firecrawl.sh news '"Rival Name"' 6
# License: AGPL-3.0-only. Part of Nubble, nubble.me.
set -euo pipefail
: "${FIRECRAWL_API_KEY:?Set FIRECRAWL_API_KEY to your own Firecrawl key}"
API="https://api.firecrawl.dev/v2"
cmd="${1:-}"; arg="${2:-}"; limit="${3:-6}"
json() { python3 -c 'import json,sys; print(json.dumps(sys.argv[1]))' "$1"; }
post() { curl -sS -X POST "$API/$1" -H "Authorization: Bearer $FIRECRAWL_API_KEY" -H "Content-Type: application/json" -d "$2"; }
case "$cmd" in
  scrape) post scrape "{\"url\":$(json "$arg"),\"formats\":[\"markdown\"],\"onlyMainContent\":true}" ;;
  search) post search "{\"query\":$(json "$arg"),\"limit\":$limit}" ;;
  news)   post search "{\"query\":$(json "$arg"),\"limit\":$limit,\"tbs\":\"qdr:w\",\"sources\":[\"news\"]}" ;;
  *) echo "usage: firecrawl.sh scrape <url> | search <query> [limit] | news <query> [limit]" >&2; exit 1 ;;
esac
