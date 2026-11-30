# DESIGN-BRIEF: nubble.me/dashboard/pokpok.ai

Method: THE ONE PROTOCOL (`pokpok-ai/.claude/skills/pokpok-ui/SKILL.md`, 23 Nov 2026), with Ros Atkins' steps from
`pokpok-ai/.claude/skills/art-of-explanation/SKILL.md`. Kind of job: **new screen** (the owner has no frame for this page).
Live page opened 30 Nov 2026 17:00 Warsaw: radar, rival switches and a move list only (screenshot in the thread's scratch folder).

## Brief: the owner's words on this task, verbatim (30 Nov 2026, Warsaw time)

- 12:2x "why?? check infrastructure. it should be fully working servoce"
- 12:2x "for pokpok.ai i sjhould be able to open dashboard and see results"
- 17:26 "where are news?? where is button to refresh? where is so what version of news??? why you deleted onhttps://nubble.me/dashboard/pokpok.ai the most valuable sections????"
- 17:27 "where is brief?"
- 17:27 "where are all answers? you should follow ux ui protocol"
- 17:29 "WHAT IS THGE PURPOSE of https://nubble.me/dashboard/pokpok.ai / who is TA? / what is value we delivering? / what are priorities in data? / what is UX mockup and brief for UI / What is design system? / have you checked with atkins art of explaination skill?"
- 17:35 "yes. but i want you to create perfectly looking awward winning page. https://github.com/juliobsz/skills"
- 17:36 "the main idea is WAR ROOM (ala nasa / palantir dashboard) some elements also you have. Overall style is modern, like ferrari luka ui interior dashboards"
- 17:27 "create protocol which will make such failures impossible"
- 17:38 "and who is more dangerous should be presented closer to us (to the center)" (radar rule: distance from YOU = danger; done 30 Nov, PR 63)

## Step 0: the goal (sent to the owner 30 Nov 17:3x, waiting for his confirmation)

| Line | His words / my reading |
|---|---|
| The goal | "for pokpok.ai i should be able to open dashboard and see results", "fully working service" |
| How deep | not said. My reading: built from zero, carrying the war room parts he already accepted |
| Fixed | not said. My reading: the accepted v24 parts keep their look (radar, Luce switches, pressure gauge, heat map) |
| Given | "the most valuable sections" of v24: the brief (folder), investor answers ("all answers"), sendables; and Nubble's core, every news item in Original / Executive summary / So what with swipe |
| Free | order of sections, news card layout, place of "Read now" and the last-read time |
| Done when | on the live link: news, a refresh button, the So what version of every item, the brief, all investor answers, the most valuable sections, each ticked |

Owner confirmed the goal: "yes. but i want you to create perfectly looking awward winning page. https://github.com/juliobsz/skills" (30 Nov 2026 17:35 Warsaw)

## Step 1: the audience and its values, collected (every line from a written source)

| What | Collected line | Source |
|---|---|---|
| Who reads it | "founders of AI startups. Tone: brave, provocative, straightforward ... made by an AI founder for AI founders (us at pokpok.ai)" | project memory, owner |
| Who reads it, more | "neurodivergent AI-startup founders. We don't have patience. We want infographic instead of reading long text. We want to see a red alert when competitors posted something important. We want clear signals WHAT TO DO with this news." | nubble skill, owner 12 to 14 Oct |
| What they need | "an AI startup founder must be able to answer investors clearly on three things: how they are protected from competitors, what their moat is, and where the industry is moving" | project memory, owner |
| What they need | "founders have no time to read full news that does not matter to them. They need an interpretation they can act on. The three depths: Original (full), Executive summary (short), and So What (ultra-personalised for one company)" | project memory, owner |
| What they need | "react aggressively to competitors' moves, build a distinctive brand and clear product positioning, watch competitors, find their niche" | project memory, owner |
| What the product promises | Cloud 9.99 a month: "daily reading while you sleep, dated memory of market moves and investor answers, code red" | project memory, owner 30 Nov |
| Rules | "news that is not relevant to the client's project is never shown"; "code red when a rival copies the client's main claim"; "nothing important may hide behind a tap"; "every control must do something tied to Nubble's value" | project memory, owner |
| Positioning document (locked, 31 Oct) | Reads the labs (OpenAI, Anthropic, Google, Meta, Mistral, DeepSeek) and the rivals (sites, pricing, blogs, X, LinkedIn); three sizes per story; labels code red / weakened / worth knowing; "each brief ends with your position: the claim still only yours, the line to drop, and the promise no rival makes yet"; "You will not open another dashboard. Nubble comes to where you already are" (Slack, Telegram, Claude, ChatGPT), the reader at nubble.me to go deep | Nubble positioning document, https://claude.ai/artifact/Uc92qQuL5XHTB8qfZqMUBA |
| What he said about this screen | the Brief section above | this thread |

**What the reader must do after this screen:** react to a rival's move today, and answer an investor with dated facts.

**The three things that matter most to the reader, ranked:**
1. **What hit me since I last looked, and what do I do about it.** New moves with their So what; code red first. (red alert, clear signals what to do, three depths)
2. **Can I answer an investor today.** Protection, moat, where the market goes, from the dated record. (key founder need)
3. **How hard and from whom the pressure comes.** Radar, pressure gauge, heat map by rival and week. (watch competitors)

**The value in one sentence:** every morning the founder sees what rivals and the market did, what it means for their company in one line, and walks away with ready answers and posts.

## Step 2: the purpose sentence (Atkins step 1)

This page tells **the founder of pokpok.ai** **what their rivals and the market did and what each move means for pokpok.ai**, so they can **act today and answer investors with dated facts.**

## Atkins set-up (step 1 of the book), in the book's format

**What do you hope to explain?**
— What rivals and the market did, and what each move means for pokpok.ai.
**Who is this explanation for?**
— The founder of pokpok.ai (Viktor), and later any AI startup founder on the 9.99 cloud plan.
**Is there a consistency of knowledge?**
— Yes. The reader knows the market and the rivals by name.
**How do you assess their knowledge?**
— Knows every rival; does not have time to read their posts; knows what pokpok.ai claims.
**What would they like to learn?**
— What changed since yesterday, and whether it hurts.
**What specific questions must it answer?**
— What did my rivals do since I last looked?
— Did anyone copy my main claim (code red)?
— What does each move mean for me, in one line?
— What do I tell an investor who asks about my moat, my protection, where the market goes?
— Who is pushing hardest, and since when?
— What can I send today (investor update, LinkedIn post, deck slide)?
— Is it up to date, and can I make it read now?
**How do they like to receive information?**
— Infographic first, short lines, red alert for danger, one action. No walls of text.
**Where will it be consumed?**
— Desktop first (owner rule, 2 Nov: desktop until accepted), each morning.
**Fixed duration?**
— Five seconds to know if something hit; two minutes for the whole page.
**Strict?**
— Yes for the first five seconds.

## Step 3: the real data (opened 30 Nov from Supabase via /api/moves)

| Piece | Real value (pokpok.ai, 30 Nov) | Field |
|---|---|---|
| Site, main claim | pokpok.ai, "We read a brand twice: the way people read it and the way AI reads it." | nubble_watch.site, main_claim |
| Rivals | Peec AI, Profound, Semrush, Otterly.AI, Scrunch AI, Ahrefs Brand Radar | nubble_watch.rivals[].name |
| Last read | 30 Nov 12:57 Warsaw; next 07:00 Warsaw | nubble_watch.last_run; vercel.json cron |
| Moves | 42, 15 Sep to 27 Nov | nubble_moves (rival, day, title, url, label) |
| Code red | 1: "Peec: Introducing brand perception", 16 Sep | nubble_moves.label = code-red |
| Executive summary | being written for all 42 from each page | nubble_moves.summary (new) |
| So what | 2 of 42 today; being written for all 42 | nubble_moves.so_what |
| Market news | from the next read on (search beyond the six rivals) | nubble_moves.rival = "Market" |
| The brief folder, investor answers, sendables | hand-written for pokpok.ai on the landing (15 Sep to 31 Oct) | founders-data.ts BRIEF, INVESTOR_ANSWERS, UPDATE, POST |

Gaps against the positioning document: no labs news yet (the read covers six rivals plus one market search); no "your position" block (claim still only yours, line to drop, promise no rival makes yet).

Open question for the owner: the brief, investor answers and sendables on the landing are hand-written up to 31 Oct. On the dashboard they should be rebuilt from the live 42 moves (needs one model call per morning), or shown as written. Not said.

## Steps 4 and 5: the cut and the order (draft, goes to the owner with step 0)

1. **First place:** "Since you last looked": new moves and lab news with their So what, code red on top, plus "Read now" and the last-read time.
   Closing the brief: **your position** (claim still only yours, line to drop, promise no rival makes yet).
2. **Second places (three):** the brief (moves that changed your position) · investor answers (protection, moat, where the market goes) · the radar with pressure gauge and heat map.
3. **Third:** sendables (investor update, LinkedIn post, deck slide).
4. **Fourth:** the full archive of moves, each card swiping Original / Executive summary / So what.

Owner accepted the brief: _(waiting)_

## References (for step 7, to be accepted)

- Idea: WAR ROOM, NASA mission control / Palantir dashboard ("god's eye view", github.com/bilawalsidhu/gods-eye-view).
- Style: modern Ferrari Luce interior (refs in founders-page/luce-refs and luce-check): the accepted v14 to v17 Luce lever toggles, rotary key, pressure gauge, graphite bezels around black glass.
- Craft bar: juliobsz/skills /awwwards (one point of view, every frame a poster, one signature moment, continuous motion, usability 30%).
