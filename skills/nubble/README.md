# Nubble skill: your market, read for you

Give your AI agent a web address, or a few words about your business and your rivals.
It comes back with only the news that touches your company this week. Each story in three depths:

- **So What**: what changes for you, in one or two sentences.
- **Executive summary**: what happened, in two or three.
- **Original**: the source's own words, quoted, with the link.

Switch between them right in the chat. Irrelevant news is thrown away. Nothing is invented. Every rival comes with the link where it was found.

Free and open source. It runs on your own Claude or ChatGPT plan and your own Firecrawl key, so it costs us nothing and you nothing extra.
Want it every morning while you sleep, with memory of what changed? That is nubble.me.

## Install

You need a Firecrawl key (free tier at firecrawl.dev).

**Claude (app or web):** download this `nubble` folder as a zip, then Settings, Capabilities, Skills, upload. Add the Firecrawl connector with your key. Ask: "What are my rivals doing? Our site is example.com".

**Claude Code:** copy this folder to `~/.claude/skills/nubble`, and set `FIRECRAWL_API_KEY` in your shell (or add the Firecrawl MCP server).

**ChatGPT:** put the text of `SKILL.md` into a Project's instructions (or a custom GPT), and connect Firecrawl as a connector with your key.

**See a real run:** [examples/pokpok-2026-12-01.md](examples/pokpok-2026-12-01.md).

**Any other agent:** `SKILL.md` is plain instructions. `scripts/firecrawl.sh` does the web reading if your agent has a shell.

## License

AGPL 3.0 only (see LICENSE). Want to use it in a closed product? Ask for written permission: ceo@pokpok.ai.

nubble.me, made by Viktor Konovalov, PokPok.ai CEO.
