# Nubble skill: your market, read for you

Give your AI agent a web address, or a few words about your business and your rivals.
It comes back with only the news that touches your company this week. Each story in three depths:

- **So What**: what changes for you, in one or two sentences.
- **Executive summary**: what happened, in two or three.
- **Original**: the source's own words, quoted, with the link.

Switch between them right in the chat. Irrelevant news is thrown away. Nothing is invented. Every rival comes with the link where it was found.

Free and open source. It runs on your own Claude or ChatGPT plan, with the assistant's own web search. No key from anybody. It costs us nothing and you nothing extra.
Want it every morning while you sleep, with memory of what changed? That is nubble.me.

## Install

You need nothing but an assistant that can search the web.

**Claude (app or web):** download this `nubble` folder as a zip, then Settings, Capabilities, Skills, upload. Ask: "What are my rivals doing? Our site is example.com".

**Claude Code:** copy this folder to `~/.claude/skills/nubble`.

**ChatGPT:** put the text of `SKILL.md` into a Project's instructions (or a custom GPT), and switch web search on.

**See a real run:** [examples/pokpok-2026-12-01.md](examples/pokpok-2026-12-01.md).

**Any other agent:** `SKILL.md` is plain instructions. If your agent cannot search the web by itself, `scripts/firecrawl.sh` does the web reading with a key you supply.

## License

AGPL 3.0 only (see LICENSE). Want to use it in a closed product? Ask for written permission: ceo@pokpok.ai.

nubble.me, made by Viktor Konovalov, PokPok.ai CEO.
