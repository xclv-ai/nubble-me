# Reading the Market for One Company: Nubble

## Type your website. Get your rivals' news, told for your company.

**Methods manuscript with pilot measurements. Version 0.5, 14 December 2026.** Not peer reviewed. Not submitted anywhere.

Viktor Konovalov, Independent Researcher.

## How to read this paper

Every number in this paper carries one of five marks, so you always know how much weight it holds.

| Mark | What it means |
|---|---|
| **measured** | We ran it and read the result. Where the record is kept, we say where. Where it was not kept, we say that too. |
| **sourced** | Someone else published it. The source is cited. |
| **calculated** | Arithmetic on measured or sourced numbers. |
| **designed** | What the system is built to do, or a choice the maker made. Not proof that it works. |
| **not measured** | A number we need and do not have. We say so instead of guessing. |

Two words come up often. A **language model** is the kind of AI that reads and writes text, such as the one behind ChatGPT. A **token** is a piece of a word, about three quarters of a word on average; model suppliers charge by the token. Appendix C lists the numbers that carry the argument, each with its mark.

## Abstract

Founders of small companies get plenty of market news and little help deciding what it means for their own company. Nubble is a reading system built for that gap. The reader types one website address. Nubble finds the company's rivals in this week's news, keeps at most three stories that may change something for this one company, and gives each a label (Code red, Weakened or Worth knowing), one move, and a link to its source. It is built in two forms: a free open-source look that runs once, on the reader's own machine or inside their own AI assistant, and a hosted daily watch. We report six small measurements. Three look at the quality of what the system shows, all on one company, the author's own. A link-and-date audit found that all 24 linked items of a hand-assembled example run still returned a page a month later, and all 20 readable publication dates matched. A repeat test sent the same 12 items five times to each of two language models: within each model, 5 of the 12 items changed label between runs, and one went from Worth knowing to Code red. An on-device model named a company's partners as its rivals. One more measurement audits an earlier prototype: its 50 archived records had every text depth and no usable source link. The last two test the new free look. On 13 December 2026 it ran once on each of ten company websites, the author's and nine others: all ten finished, in 34 to 79 seconds, at 2.18 cents a look as the system's own cost record counts it (1.70 to 2.91). Of the 28 stories it picked, 20 carry a quote that the code found on the story's own page. Its 44 automatic tests pass. So the free look runs, cheaply, on companies other than the author's. Whether it reads those companies' markets correctly has not been measured. Nothing here shows that Nubble improves a decision; we give the study design that would test it, starting with the cheapest.

## What exists today, 14 December 2026

| Part | State |
|---|---|
| The free look: code, rule checker, 44 tests, the skill for AI assistants | Built and tested. In the repository `pokpok-ai/nubble`, which is private until the maker releases it. |
| The hosted free look, run on the maker's servers for strangers | Built, **not switched on**. It waits for a search supplier the maker has an agreement with, and for a lasting place to keep its spending counts (Section 8). The ten looks of Section 6.5 ran on the maker's own machine with the same settings. |
| The hosted daily watch | Built in the service's own code (repository `xclv-ai/nubble-me`), with a reader-corrected profile and connectors for Claude and ChatGPT. Today only the maker can start a watch. It is not open to buyers yet and is not measured in this paper. |
| The example run of Section 6.2 | Assembled by hand with an AI assistant, not produced by the hosted watch. |

## 1. Introduction

A founder of a small AI company reads the same market news as everyone else: lab releases, rival launches, funding rounds, posts by other founders. The news says what happened. It does not say whether the founder's own plan just changed. That second step is left to the reader, every day, for every item.

Here is a real case from the example run used in this paper. On 16 September 2026 Peec AI published a post titled "Introducing brand perception". For most readers it is one more product launch. For PokPok.ai, the author's own company, whose homepage says "Every brand is now read twice. By people and by AI", the author judged it a rival moving onto that main claim. The useful output is not a shorter version of the post. It is a sentence like: a rival now claims your main idea, here is the source, here is what to say. The same post may need no action at all for a company in another market.

**Why this matters now.** The working paper *Branding 2030*, by the same author, argues that five forces (society, economy, media, rules and technology, with AI the fastest) push competing brands toward the same safe answer, and tells a brand to "watch your rivals continuously, not once a year" (rule 4 of its seven rules) [@konovalov2026branding2030]. That paper is a hypothesis and a draft, not a result. Nubble is one of the tools POKPOK builds to carry out that vision, one step at a time. Section 9 says exactly which part it carries out, which part it does not, and how it sits beside the other tools.

Simon described attention as the scarce resource in a world rich in information, and Horvitz and Barry tied the value of showing a piece of information to the decision it supports and the time it costs to review [@simon1971attention; @horvitz1995display]. Nubble starts from that view. The goal is not more reading. The goal is a decision the reader can defend, inside the time the reading takes, with the source one tap away.

**What Nubble does.** The reader types the company's website address. Nubble reads the site and learns what the company sells and what it claims. It finds the company's rivals and searches this week's news for each of them. It keeps only stories that may touch the company's products, buyers or claims, and gives each a pressure label: **Code red** when a rival now claims the company's main claim or ships what it sells, **Weakened** when one of the company's claims becomes less true, and **Worth knowing** when nothing needs to change. Each kept story comes with one move and the link to its source. In the hosted daily watch, the reader also corrects the company profile and the rival list, and every story can be read at three depths (Section 3).

**What this paper contributes.** Two measurement methods that other builders of such systems can reuse, each with a first result: a repeat test of the language model that assigns the label (Section 6.3), and a link-and-date audit (Section 6.2). New in this version: the first runs of the free open-source look on ten companies, with their cost and time (Section 6.5); an honest account of what its rule checker does and does not check (Section 6.6); what it costs to run and who pays (Section 8); and where Nubble sits in the *Branding 2030* vision and beside POKPOK's other tools (Section 9). Around them we describe the flow (Section 3), the rule that keeps source statements apart from guesses (Section 4), two simple facts about what a summary and an interpretation can add (Section 5), and a study design for the claims we cannot yet make (Section 7).

We do not claim that personalized summaries or competitor monitoring are new; both have substantial prior work and commercial products (Section 2). We do not report that Nubble improves any decision. The quality measurements come from one company, the author's own; the example run was assembled by hand; the hand labels are the author's. These limits are stated where each result appears.

![Nubble product flow](../figures/nubble-product-flow.png)

**Figure 1.** The Nubble flow of the hosted daily watch. One typed input, two drafts the reader corrects, then a daily loop that filters, writes three depths and labels pressure. The free look (Section 3.8) runs the same idea once, without the correction step. The diagram describes the design; Section 6 states which stages were measured and how.

## 2. Related work

### 2.1 Summaries judged by the decision they support

Hsu and Tan define decision-focused summarization: choose the sentences that leave a model's downstream decision unchanged [@hsu_tan_2021_decsum]. It is the closest precedent for judging a summary by what it lets a reader decide. But keeping a model's prediction is not the same as keeping a claim true or a business move sound, so Study C (Section 7) measures these separately.

Several systems tailor a summary to one reader. PersonalSum links personalized news summaries to reader profiles and to the source sentences behind them [@zhang_etal_2024_personalsum]. SumRecom learns what a reader wants from their feedback [@ghodratnama_zakershahrak_2024_sumrecom]. Li and Chaturvedi learn a reader from documents that reader wrote [@li_chaturvedi_2025_compsum]. Spinoso-Di Piano and Cheung model what a reader will take away from a summary [@spinoso_cheung_2024_rsa]. FRAME and SCOPE ask the reader about their knowledge, goals and urgency, and Information Satisfaction scores a summary against the reader's own needs [@kirstein_etal_2025_frame_scope; @cachola_etal_2026_information_satisfaction]. Nubble's profile plays the part of these reader models, with two differences: it describes a company, not a person, and it is drafted from a public website and then corrected by the reader.

The nearest system aimed at action is Zhang and Chen's staged pipeline for financial news, which goes from news to personalized summaries, then to implications, then to investment advice [@zhang_chen_2025_financial_cot]. Nubble has the same shape for a different reader. It differs in two ways. It marks which statements come from the source and which are guesses. And it may answer "no change needed" or "not enough evidence", answers a system built to recommend tends to skip.

### 2.2 Language models in news recommendation

Sun and colleagues ran a five-week study with 120 real news readers on the POPROX platform. Article previews written by a large language model (LLM) that tied an article to a specific event the reader had read about raised click odds by about 43 percent, an effect the authors call marginally significant; rewrites aimed at the reader's general topics mostly reinforced interests the reader already had [@sun2026poprox]. This shows that small real-reader studies of LLM personalization can be run. It hints, but does not show, that a specific "why this matters to you" framing behaves differently from generic topic matching. And clicks are not decisions; Nubble's So-what layer must be judged on decisions.

### 2.3 Company profiles, peers and competitors

Finding similar companies from text is an established task. Company2Vec builds company representations from the text of corporate websites and uses them to find peer firms; its author reports that about 8 percent of target websites could not be collected because they block automated readers [@gerling2023company2vec]. Vamvourellis and colleagues learn company representations from business descriptions in regulatory filings and recover industry classes from them [@vamvourellis2023similarity]. Similar, though, is not the same as rival. Two companies can read alike and not compete, and a rival can describe itself in other words.

Closer to Nubble, Vinogradov and colleagues built and tested an agent that finds competitors for drug-asset due diligence. It found 83 percent of the competitors on expert lists drawn from five years of a fund's diligence memos, more than two general deep-research products, and a second model rejects false competitors. Their system checks that each cited address loads and that the cited passage can be found on it [@vinogradov2025competitors]. Hadifar and colleagues show that naming business aspects explicitly in the prompt improves an LLM's competitor analysis [@hadifar2025mac]. Nubble's profile is such a set of aspects, drafted from the website. We found no public test set for finding the rivals of early-stage AI companies; Study A (Section 7) proposes one.

Commercial products already watch competitors for companies. Crayon describes itself as a platform that monitors competitors and supplies sales teams with intelligence ([crayon.co](https://www.crayon.co/), read 30 November 2026). Klue offers an agent that tracks competitors and builds sales battlecards ([klue.com](https://klue.com/), read 30 November 2026). These products are built for sales and marketing teams in larger companies and center on battlecards. Nubble's reader is a founder, and its unit is a single item read for one company, with a source link and a label. We have not compared Nubble with these products; any claim of advantage would need that comparison.

### 2.4 Filtering news for one company

Harris built a test with professional equity analysts in which agents must decide whether a news item is new, how important it is, and in which direction it moves a company. The strongest of 14 agents matched all three expert labels in 52.4 percent of cases. On ordinary live articles, false alarms ranged from about 1 to 32 percent across agents, and accuracy on the target events did not predict the false-alarm rate [@harris2026ffj]. Nubble's relevance filter and pressure label are a similar task for a different reader: one startup instead of one listed stock. The lesson carries over: the filter's misses and its false alarms must be measured separately.

DealsFlow, deployed at an early-stage venture fund to screen startup decks, keeps the language model away from the final score. The model cites evidence and rates categories, while ordinary code caps any score that lacks outside evidence, and a second "sceptic" call may only lower scores. Its authors state that they did not measure how much scores vary across repeated runs [@tang2026dealsflow]. Section 6.3 measures exactly that for Nubble's label.

### 2.5 Can a reader get back to the source?

ALCE and a study of generative search engines separate two questions: does a cited source support a statement, and is the statement useful [@gao2023alce; @liu2023verifiability]. Rao and colleagues checked the links cited by ten models and research agents: 3 to 13 percent were invented and 5 to 18 percent did not load. They count a 403 reply ("forbidden", which many sites send to automated readers) as a likely block of the reader, not a dead page [@rao2026urls]. We follow that rule in Section 6.2.

### 2.6 Can a language model judge reliably?

Nubble's pressure label is a language model's judgment, so research on language models used as judges applies directly. Haldar and Hockenmaier find that a judge often disagrees with itself across identical runs. They recommend measuring agreement after removing the agreement you would get by luck, and find that a majority vote over several runs helps [@haldar2025roulette]. Yagubyan asked the same judging question 50 times. When asked which of two answers is better, the judge changed its mind 13.6 percent of the time on average; one run matched the 50-run majority 86.6 percent of the time, three runs about 90 percent, and eleven runs 95 percent [@yagubyan2026coinflip]. Kumar and colleagues found 7 to 17 percent of verdicts changing across identical repeats, even with the randomness setting at zero, and found that stability depends more on the item than on the model [@kumar2026verdicts]. These studies use general test sets. Section 6.3 asks the same question for one product decision: does a Code red stay a Code red?

### 2.7 How people lean on AI advice

Explanations can make people accept AI advice more often without making their joint decisions better [@bansal2021]. Making people stop and think before they see the advice cuts blind trust, but people find it annoying, and they check an explanation only when checking is cheap [@bucinca2021; @vasconcelos2023]. A summary should be judged by whether it helps with a real task [@pu_etal_2024_extrinsic], and readers choose where to look next by following the cues that promise the most for the least effort [@pirollifu2003snifact]. AI systems may also say "I don't know" or hand a case to a person, and that has a cost too [@geifman2019selectivenet; @mozannar2020defer]. Nubble's "no change needed" and "not enough evidence" answers come from this idea.

## 3. The Nubble flow

This section describes each stage: what goes in, what comes out, and what the reader does. Sections 3.1 to 3.7 describe the hosted daily watch, and Section 3.8 the free open-source look. Section 6 says which stages were measured.

### 3.1 Website address in

The reader types one address. Nothing else is required. A public website states what a company says about itself; it cannot reveal private plans, money in the bank or decisions under way. Those fields stay marked unknown unless the reader adds them.

### 3.2 Company profile

The system reads the site and drafts four fields: what the company sells (with prices where stated), who buys, the market it says it is in, and its main claim in its own words. Each field quotes or points to the page text it came from. The reader corrects the draft. The main claim matters most, because the Code red rule is defined against it.

### 3.3 Rivals, each with a source

The system searches the live web for direct rivals and major players and attaches a source link to each name: the page where the rival was found. A rival without a link is not shown. The reader adds rivals the search missed and deletes ones that do not matter.

The link guards against one failure: a rival named from a language model's memory, which can be out of date or invented. It does not guard against another, which Section 6.4 shows. There, the model read the company's own page and listed the partners and tools named on it as rivals. A link would not catch that, because the names really are on the linked page. Only the reader's correction step catches it, which is why that step is part of the flow and not an option.

### 3.4 Daily reading and the relevance filter

The system reads what the rivals publish (blogs, changelogs, press releases, posts on X, founders' public posts) and wider market news. A relevance step drops every item that does not touch the company's products, buyers or claims. Dropped items are never shown, and "nothing relevant today" is not shown either. A kept item need not require action.

### 3.5 Three depths

Each kept item exists at three depths. **Original** is the item as published, with its link, its date, and how much of it we actually fetched; generated text never fills this field. **Executive summary** is meant to be a short, faithful account of what the source says. **So what** is the reading for this company in three parts: which product, claim or buyer is touched; what changed for the company; and what, if anything, to do. The reader moves between depths with a swipe. The depth is a reading choice, not a filter.

### 3.6 Pressure label

Each kept item receives a score from 0 to 100 and a label. The rule used in this paper is:

| Score | Label | Rule |
|---|---|---|
| 80-100 | Code red | A rival now claims the company's main claim, or ships a product that does what the company sells. |
| 20-79 | Weakened | One specific claim on the company's homepage is now less true; the claim is named. |
| 1-19 | Worth knowing | Relevant to the company's market; nothing to change. |
| 0 | Not relevant | Dropped before the reader sees it. |

The label is meant to be a gauge the reader can trust: the same item and the same company should give the same label. Section 6.3 tests exactly that.

### 3.7 Texts the reader can send

A So-what text is written so that the reader can reuse it: a paragraph for an investor update, a line on a slide, a post. This paper does not evaluate those texts.

### 3.8 The free look: the same idea, run once

The open-source part of Nubble (repository `pokpok-ai/nubble`) runs the idea once, when asked, with no account. Its code is under the AGPL-3.0-only licence: anyone may use and change it, and whoever runs a changed version for others must share the changes. It can run three ways: inside the reader's own AI assistant as a skill, on the reader's own machine with the reader's own model key, or on the maker's servers as a capped free look (built, not switched on). Each step below is **designed**: it is what the code does. Which steps were measured is said in Sections 6.5 and 6.6.

1. **Read the site.** One page is read. A model call names what the company sells, up to three of its claims, and up to six rivals.
2. **Find this week's news for each rival.** A search runs for each rival's name over the past seven days. A story counts if its title names the rival as a whole word (the first word of the name that is a real name: short scraps, "The" and words like "AI" are skipped), if the publisher is the rival, or if the story's web address is the rival's own.
3. **Pick at most three stories.** A second model call sees the numbered list of found stories and may only point at numbers on that list. The code then takes each story's web address from the search, never from the model. For each pick the model gives a label, one sentence on what changes, and one move. It also gives each rival a pressure number from 0 to 100.
4. **Three depths per story.** Each picked story's page is read. A third model call writes a two-sentence summary and copies a quote. The quote is kept only if the first 2,500 characters of the page hold it, after curly quote marks and runs of spaces are evened out. If the page cannot be read, or this call fails, the story keeps its headline and its move, and the result says the page could not be read.
5. **Check the shape before showing.** A rule checker runs on every result and refuses it if its shape breaks a rule: a rival on the radar with no story, a story about someone not on the radar, a story dated more than eight days before the result, a story with no move, more than three stories, a headline whose count does not match the stories, or a pressure number outside 0 to 100.

The shape check alone does not prove the sources. Two more steps do. When the code builds the look, it takes each story from the search's own finds by number, so its address cannot come from the model, and it keeps a quote only if the page holds it (steps 3 and 4). When an AI assistant writes the result through the skill, nobody watched it being made, so before the result is drawn the code opens every story's address and refuses the result if a page does not open or does not name the rival. That proof can be skipped only on purpose, and the result then says it was drawn without proof. Neither step checks that the quote supports the move built on it.

Two weak points remain open, and one was fixed after the measurements of Section 6.5.

**The rival match was loose, and is now fixed.** Until 14 December 2026, step 2 matched the first word of a rival's name as plain letters inside a title, so a name starting with "The" matched almost any title and "Cal" matched "local". It now matches a whole word and skips such words, with tests for both cases (**measured**: the tests pass). The ten looks of Section 6.5 ran on 13 December, with the old match.

**There is no correction step.** The reader does not correct the rival list before the look runs. Section 6.4 shows the risk: a model read a company's own page and named its partners as rivals. That was a different model and a different prompt, so it does not measure the free look; it shows what can go wrong. Step 2 narrows the damage, because a wrongly named rival is shown only if it appears in this week's news, but a partner in the news would still be shown as a rival.

**The label comes from one run.** Section 6.3 found that one run of a label judge did not give the same label every time. That test used a different prompt and scoring from the free look's own label call, and the free look's label has never been run twice on the same stories (**not measured**). So 6.3 is a warning about the free look, not a measurement of it. The free look shows the source and the reason beside every label, so the reader can see why; it does not yet take the majority of three runs.

## 4. Keeping sources apart from guesses

An earlier draft of this paper (version 0.3, kept in the repository) set a rule for the So-what layer, with a schema, examples and a checker in the public toolkit. We keep the rule and shorten it here.

A So-what text has five kinds of parts, kept apart.

| Part | Meaning |
|---|---|
| What the source says | A statement from an identified source, with the exact passage. That the source says it does not make it true. |
| What we know about your company | A fact from the corrected profile, or a guess from the website marked as unchecked. |
| What we are assuming | A premise the reading needs that the inputs do not establish. |
| What might follow, and what would change it | A possible consequence, why it follows, and what would reverse it. |
| What we suggest | Act, Check first, Watch, No change needed, or Not enough evidence. |

"No change needed" and "Not enough evidence" are different answers. The first says the evidence supports keeping the plan. The second says the evidence or the company context is too thin to recommend anything. Either can be wrong, and both are allowed. Checking and watching are moves with costs, not free defaults. Nothing becomes a commitment until the reader accepts it. A fact the model brings from outside the source must be sourced separately or marked unchecked, never credited to the original item.

![Typed evidence and decision graph](../figures/nubble-evidence-graph.png)

**Figure 2.** The parts behind one So-what text. Laying them out makes each step checkable; it does not make a step correct.

## 5. What a summary and an interpretation can and cannot add

The two facts below are simple. We state them because they set the limits of what the three depths can promise. Each is said first in plain words. The formal statement and proof after it are for researchers and say the same thing.

**When a summary is safe, in plain words.** A summary is safe when every version of the story it could stand for calls for the same move. Here is a way to break it. "Available to all customers" and "pilot for a few existing customers" can both become the same short sentence, "Rival launches X". That sentence reads well, but the right move differs between the two stories. This is why the Original stays one swipe away and why the time spent opening it counts in the reading budget.

Formally, let $D$ be the sources available for an item, $c$ the company context, and $A(c)$ a finite set of possible moves. Let $Q_c(a,D)$ be the expected value of move $a$ given $D$, and $O(D,c)$ the set of best moves. A summary $S(D,c)$ maps many possible source sets to the same text. For a summary text $s$, let $F(s,c)$ be all the source sets that produce it.

::: proposition When a summary is safe

Anyone who reads only the summary $s$ and knows $c$ can pick a best move for every source set behind $s$ if and only if those source sets share at least one best move:

```math
\bigcap_{D\in F(s,c)} O(D,c)\neq\varnothing.
```

:::

::: proof

If such a reader exists, they return one move for every source set behind $s$, and that move must be best for each of them, so the intersection is not empty. Conversely, any move in a non-empty intersection is best for each of them.

:::

**Interpretation adds no new facts, in plain words.** Give a reader every source and the company context, unlimited time and no cost for reading. A So-what text written from those same inputs cannot help that reader decide better, because they could have worked it out themselves, or simply ignored it.

::: proposition Interpretation adds no new facts

A reader who already has $D$ and $c$, the same way of valuing moves and the same possible moves, unlimited computation and no reading cost cannot do better with an added interpretation $I=f(D,c)$.

:::

::: proof

Such a reader can compute $f$ from what they already have and copy any rule that uses $I$; they can also ignore $I$. The best value they can reach is unchanged.

:::

So the So-what layer cannot create information by relabeling it. Any benefit must come from saving a real reader's limited time and attention, or from new evidence the system finds, such as a rival's post the reader had not seen. A study must separate these two sources of benefit (Section 7).

**When to check before acting.** Version 0.3 worked through a small made-up example. A move gains 6 units if a fact is true and loses 4 if it is false, keeping the plan is worth 0, and a perfect check costs $k$. If the fact is true with probability $p$, acting is worth $10p-4$ and checking first is worth $6p-k$. Checking beats both other choices exactly when $k<\min\{6p,4(1-p)\}$; for $k=0.5$ that is $1/12<p<7/8$. The units are arbitrary and the probabilities are assumed known. The example shows only that "Check first" is a real choice with a cost, not a hedge.

![Illustrative verification model](../figures/nubble-verification-model.png)

**Figure 3.** Values and preferred moves in the made-up check-before-acting example from version 0.3. These are calculations, not measurements of readers or of Nubble.

## 6. Pilot measurements

All six measurements are small and descriptive. Each uses real material and states its own limits. None measures whether readers decide better. No human participants took part; the only judgments of people in this paper are the author's own labels.

The first four (6.1 to 6.4) come from version 0.4 and are unchanged. Section 6.1 audits an earlier prototype's records. Sections 6.2 to 6.4 test the quality of what the system shows, all on one company, the author's own. The last two (6.5 and 6.6) are new: they test whether the free look runs, what it costs and what its rules check, and 6.5 does so on ten companies.

### 6.1 Audit of an earlier prototype feed

Version 0.3 audited the five archived feed snapshots in the public repository at revision [d1a3f84a91c1](https://github.com/xclv-ai/nubble-me/tree/d1a3f84a91c1616f0bdb9935f97b5c7ef7071f7a), ten stories each. A record counted as having four depths if all four text fields were filled, and as having a usable source link if its source field held a full web address.

| Feed | Snapshot date | Records | Four depths | Usable source link |
|---|---|---|---|---|
| a16z-portfolio | 2026-05-11 | 10 | 10 | 0 |
| ai-branding | 2026-05-11 | 10 | 10 | 0 |
| ai-ecommerce | 2026-05-11 | 10 | 10 | 0 |
| ai-news | 2026-05-11 | 10 | 10 | 0 |
| pokpok-personalized | 2026-04-08 | 10 | 10 | 0 |
| Total | | 50 | 50 | 0 |

Every record had all its text and none had a link back to its source. The texts may still be accurate; the point is that a reader could not check them. Depth alone does not give an Original.

### 6.2 Link and date audit of a hand-assembled example run

**What was audited.** The current product page shows a recorded example run for one company, PokPok.ai, covering 15 September to 31 October 2026. The run was assembled by hand with an AI assistant and checked by the author. It was not produced by an automated pipeline. It holds a profile, six rivals each with the page where it was found, and 24 linked items in two passes. The first pass has 12 items: 7 about Peec AI, 4 about Profound, and 1 third-party trade article about Semrush. The second pass has 12 items about Otterly.AI, Scrunch AI and Ahrefs Brand Radar. Not all are the rivals' own posts; some are press releases on a news wire and one is a trade article. Of the 24, the author kept four, with labels: Peec's "Introducing brand perception" as Code red, Peec Agent and Actions and Otterly's Brand Profiling as Weakened, and Profound's 180 million dollar funding round as Worth knowing. The run's data file is in the public repository at revision ef0ef6c.

**How.** On 30 November 2026, about one month after the run, a script fetched every link with a plain web client. Seven links got a 403 reply. Following Rao and colleagues we treated these as likely blocks of automated readers and fetched them again with Firecrawl, a commercial scraping service, which returned each page [@rao2026urls]. For each item the script then read a publication date and recorded where it came from: the date in the fetched page's metadata (11 items), the metadata Firecrawl returned for the 403 pages (7 items), or, for the 2 posts on X, the date built into the post's number. For each rival the script checked that its name appears on its source page, written as a brand; for Profound, which is also an ordinary English word, it required the domain tryprofound.com or the name followed by "AI" or a similar brand context.

| Check | Result |
|---|---|
| Items whose link returned a page | 24 of 24 (7 only on the Firecrawl recheck) |
| Items with a publication date we could read | 20 of 24 |
| Of those, date equal to the recorded date | 20 of 20 |
| Rival source pages that returned a page | 3 of 3 (covering the 6 rivals) |
| Rival name found on its source page | 6 of 6 |

**What a returned page does not prove.** Three Ahrefs items point to dated entries on one changelog page; the page loads, and the script found each entry's date on it, but a reply for the page is not a check of the entry's wording. The two X posts returned a page, but X often returns a page even for a removed post, so for those two a returned page proves little. We have not checked that the text of each item still says what the run says it does.

**What the date check proves.** We do not know how the run's author first read each date. If it was read from the same page metadata, the 18 matches from metadata show the run is consistent with its sources, not that the dates are right on some independent measure. The 2 dates built into the X post numbers are independent of any page text, and both match.

**What this shows.** The run is in the link format the design requires: every item leads back to a source a month later. It is not evidence that the automated flow produces that format; that has to be measured on the flow's own output. All six rivals were found on three third-party list articles ("best AI visibility tools"), which show that a rival exists in the category, not that it competes for the same buyers. The run is one company and was checked by its own author. The script (`audit_example_links.py`), the stored Firecrawl results and the per-link results, including a fingerprint (hash) of each page's text, are in the toolkit.

### 6.3 Does the pressure label stay the same?

**Method.** On 30 November 2026 we sent one identical request ten times: five times to GLM-5.3, a language model from the company z.ai, and five times to its cheaper sibling GLM-5.3-FlashX. Each request held the first 1,500 words of the PokPok.ai homepage, the text of the 12 first-pass items from Section 6.2 (up to 900 words each), and the scoring rule, and asked for a score, a label and a one-sentence reason per item. The randomness setting (temperature) was 0.2, the setting of the earlier one-off test of this judge; we did not run at zero, where Kumar and colleagues still saw verdicts change [@kumar2026verdicts]. The full prompt is in Appendix B. It states the Code red rule of Section 3.6 with the company's main claim spelled out ("how people and AI read a brand / brand perception").

Of the 12 texts, 8 are the pages saved on 14 November. Three are press releases on a news wire that blocks plain downloads; we fetched them with Firecrawl on 30 November, after finding that an earlier version of this test had given the judge short summaries instead. The twelfth (Peec Agent and Actions) is real release text whose fetch was not recorded. Two FlashX replies left out one item; we discarded each and asked again once, and both repeats were complete. All ten kept replies returned within 34 to 229 seconds. The ten kept runs cost 0.46 US dollars; with the two discarded replies, 0.49.

**Result.** The same text, the same rule and the same model did not always give the same label.

| | GLM-5.3 (5 runs) | GLM-5.3-FlashX (5 runs) |
|---|---|---|
| Items with the same label in every run | 7 of 12 | 7 of 12 |
| Agreement beyond luck (0 = luck, 1 = perfect) | 0.59 | 0.64 |
| Widest score spread on one item | 62 points | 43 points |
| Average score spread per item | 20 points | 16 points |
| Single run agrees with the five-run majority | 87 percent | 92 percent |
| Majority of three runs agrees with it | 93 percent | 100 percent |
| Cost per run | about 8 cents | about 1.3 cents |

Across all ten runs, 6 of the 12 items received more than one label. The worst case was Peec's New York office release: GLM-5.3 scored it 18, 35, 40, 78 and 80, so the same text was Worth knowing, Weakened and Code red on different runs. Profound's funding round moved between 12 and 60 across the two models, crossing the Weakened line on both. Peec's "Introducing brand perception" was Code red in 9 of 10 runs; the tenth scored 79, one point under the line. Six items never changed label: five that were always Worth knowing and Peec Agent and Actions, always Weakened.

**Against the hand labels.** The author kept three of these 12 items. FlashX's five-run majority matched all three. GLM-5.3's majority matched two; it called Profound's funding round Weakened (three of five runs), where the author had Worth knowing. This comparison rests on one person's labels and three items.

![Judge repeat runs](../figures/nubble-judge-repeats.png)

**Figure 4.** Pressure scores for the 12 items over five identical runs per model. Each dot is one run. Dashed lines mark the label cut points. On the right, the author's hand label for the three items that were kept.

**What this means.** A single run of this judge is not a gauge the reader can trust. On 5 of 12 items, each model gave a different label to the same text on different runs, and on one item the label went from Worth knowing to Code red. The items that moved were the ambiguous ones, where a rival's growth or partnership touches a claim only indirectly. The clear non-events never moved, and the clear launch moved once, by one point across the Code red line. This fits the finding that stability depends on the item more than on the model [@kumar2026verdicts]. Two cheap repairs follow from the numbers, though neither is tested here. First, take the majority of three runs: on FlashX, for these 12 items, it matched the five-run majority every time, for about four cents. Second, show the reader the spread, so an item that swings across a line is marked uncertain instead of given one confident label. The cheaper model was no less stable than the larger one, at one sixth of the cost; five runs on 12 items cannot say whether that holds in general.

### 6.4 Can it run on the reader's own computer?

To test whether the So-what step can run without a paid cloud model, on 10 November 2026 we ran the iPhone app's own instructions on Apple's on-device model on a Mac with an M1 Max chip (macOS 27.0.1). This model can hold at most 4,096 tokens at once, roughly 3,000 words. We did not test on an iPhone; timings there are unknown. The company was PokPok.ai; the stories were the top three of the 11 May 2026 AI-branding feed.

The app version tested split So-what into four sections: relevance, meaning for the company, impact, and what to do. In the terms of Section 3, relevance is the filter step (3.4), and the other three map to the three parts of So-what (3.5). Writing the four sections for one story took 6.6, 6.9 and 6.7 seconds for the three stories, about 1.2 to 1.9 seconds per request.

Reading the company website was the hard part. The page text was 5,225 tokens, too long for the model, so the app split it into five parts and asked the model to take notes on each. Two of those five requests ran for 64 and 74 seconds and then failed, because the model kept writing until it ran out of room. With each answer capped at 400 tokens, both requests succeeded in one rerun (12.5 and 7.5 seconds). The app at that time stopped at the first such error, so its profile step would have failed on this site.

The content showed two problems no timing can catch. The on-device profile listed Perplexity, n8n, ElevenLabs and Vercel as competitors; none sells what PokPok sells. They appear on PokPok's own page as tools or partners, so the model misread the page, the failure discussed in Section 3.3. And one So-what text said a story had "no impact on PokPok products" in one section and that its main product "may face pressure" in the next. A small model can be fast enough for the depths and still not be trusted with the profile or the label.

### 6.5 Ten companies, one free look each

**What was run.** On 13 December 2026 the free look (Section 3.8) ran once on each of ten company websites: pokpok.ai (the author's own), linear.app, plausible.io, cal.com, posthog.com, supabase.com, resend.com, framer.com, n8n.io and firecrawl.dev. The builder chose them; no rule for the choice was recorded beyond the list. Most are well-known software companies, not small ones. The looks ran on the maker's own machine, with the maker's own search and model keys and the settings the hosted free look would use, not on a public server. The model was the run script's default, GLM-5.3-FlashX, the cheaper model of Section 6.3. Every page read, search and model call was written to the system's own cost record. The run script, `run-hosted-test.sh`, is in the project's working files.

**A first attempt failed, and why.** The same ten looks, run earlier that day, all failed (**measured**: 10 of 10). The model spent its whole reply allowance on thinking before it answered, so every answer came back cut off. The cost record counted 9.95 cents for these ten failures. The fix gives every call extra room to think, and asks once more, with double the room, if an answer still comes back cut. The ten looks below ran with that fix.

**Result.** All counts below are **measured** and recorded in the cost summary of the repository (`docs/money.md`). The per-look results themselves (which stories, which labels) were not kept, so they cannot be re-read now.

| What was counted | Result |
|---|---|
| Looks that finished with a result | 10 of 10 |
| Time per look | 34 to 79 seconds |
| Cost per look, as the cost record counts it | 2.18 cents on average, 1.70 to 2.91 |
| Pages read per look | 1 to 4 |
| Searches per look | 6 |
| Model calls per look | 2 to 5 |
| Tokens per look | 2,500 to 7,300 in, 2,200 to 8,500 out |
| Stories picked, across the ten looks | 28 |
| Of those, with a summary and a quote the code found on the story's page | 20 |
| Of those, with headline and move only, because the page could not be read | 8 |
| An eleventh look by the same person that day | refused by the per-person limit, set to ten for this run |

**How the cost is counted.** The cost record prices every page, search and model call with the price list that ships with the code: the search supplier's 99-dollar plan and the model supplier's public prices, both read on 12 December 2026 (**sourced**). The suppliers' own bills were not read, so 2.18 cents is what the record counts, not what the bills say. Before the run, an estimate put a look at about 2.3 cents; that estimate used guessed token counts. The average came in under it; the dearest look, at 2.91 cents, did not. The part the estimate missed was the model's thinking: it used two to eight times more tokens than the answer needed, and the two dearest looks were the two where an answer came back cut and was asked again.

**One look inside an assistant.** A day earlier, on 12 December 2026, one look on pokpok.ai was run the skill's way, inside an AI assistant, using the maker's paid search as a test: 1 page read and 5 searches over the past week, 9 search credits, 0.9 cent on the 99-dollar plan (**measured** credits, **sourced** price). It picked three stories, about Scrunch and OtterlyAI; the result is kept in the project's working files. The assistant did the thinking, so that part of the cost was not measured.

**What this shows.** The free look finishes on companies other than the author's, every time in this run, in about a minute, for about two cents as its own record counts it.

**What this does not show.** Nobody checked whether the stories picked for each company were the ones that mattered, whether the rivals named were real rivals, or whether the labels would stay the same on a second run. Because the per-look results were not kept, nobody can check now. Those quality questions are still answered for one company only (Sections 6.2 to 6.4). Ten looks are ten readings, not an average for all companies. From the next run on, every result must be kept.

### 6.6 What the tests check

The free look's code ships with 44 automatic tests, all passing on 14 December 2026 (**measured**, by running the repository's test command). On prepared inputs they show that: a rival is matched as a whole word, so "Cal" is not found inside "local"; a story's address is taken from the search, never from the model; a rival with no story is refused; a quote not found on its page is dropped; a result whose shape breaks a rule is refused; a page that cannot be read leaves the story with its headline and move; and each of the three spending limits (one free look a person a day, one hundred a day in total, forty dollars a month) stops spending once reached. A made-up address in the request does not buy a second free look.

These tests prove the floor on prepared inputs, not the reading on real ones. A result can pass every rule and still pick the wrong three stories, name a partner as a rival, or give a story the wrong label. The proof against the pages (Section 3.8) shows that a page opens and names the rival, not that the story matters.

## 7. Study design for the open claims

The pilots leave the main question open: do founders make better calls with Nubble, inside the time it costs them? We propose four studies, each answerable on its own. The first is the cheapest and closes the weakest point of this paper.

**Study 0: the quality checks on more than one company.** Run the free look on at least ten companies that are not the author's, and keep every result. For each company, check every link and date (as in Section 6.2), ask the free look's own label call five times on the same stories (as in Section 6.3), and ask a founder or someone who knows that company to mark which picked stories mattered and which named rivals are real rivals. At the measured 2.18 cents a look, the looks cost about 22 cents; the repeated label calls add a few dollars at most (**calculated** from the costs in Sections 6.3 and 6.5). The real cost is the founders' time. It answers the question this version cannot: does the reading hold up for companies other than the author's?

**Study A: finding rivals and the profile.** Recruit founders of early-stage AI companies. Before they see any output, each writes their own list of direct rivals. Then run the first steps on their website. Measure how many of the founder's rivals the system found, how many of the system's rivals the founder accepts, how many rivals have a source page that loads and names them, and how many profile fields the founder changed. Report each company separately, since one company's market can dominate a pooled number.

**Study B: filter and label.** For each company, collect every item its rivals published over a fixed window. The founder, without seeing the system's output, marks each item as drop, Worth knowing, Weakened or Code red. Count what the filter dropped that the founder kept (the costly error) and what it kept that the founder dropped. Measure label agreement after removing the agreement expected by luck. Run the judge several times per item (we choose five; Yagubyan reports about 90 percent agreement with the 50-run majority at three runs and 95 percent at eleven [@yagubyan2026coinflip; @haldar2025roulette]) and report how stable each item is next to how accurate it is. Count every shown item the founder marks as wrong as a trust failure.

**Study C: decisions.** Use the four-arm design from version 0.3: the Original only, a generic summary, a company-specific Executive summary, and that summary plus So what. All arms get the same items, the same access to sources and the same time budget, and time spent checking sources counts inside it. The main comparison is between the last two arms. Where a case has a known right answer, score the founder's chosen move against it. Otherwise, raters who don't know which version a founder saw score the choice with a fixed checklist. Also count statements without support, missed evidence against the move, false comfort ("no change needed" when a change was needed), missed Code reds, and time. Also let the AI decide alone on the same cases, so we can tell whether founder plus AI beats each on its own [@bansal2021].

![Controlled evaluation design](../figures/nubble-study-design.png)

**Figure 5.** The decision study design from version 0.3, used here as Study C. It is a plan, not a result.

## 8. What it costs, and who pays

A reading tool that is too dear to run gets switched off, so the cost belongs in the method. The rule Nubble follows: what runs on the reader's own machine or own subscription is free forever; what runs on the maker's servers every day is paid (**designed**: the maker's decision of 12 December 2026).

| Way to run | Who pays | Cost of one look | Mark |
|---|---|---|---|
| The skill, inside the reader's own AI assistant | the reader, inside the subscription they already have; the assistant's own search and thinking | nothing for the maker | designed |
| On the reader's own machine, with their own model key | the reader | about 0.4 to 1.3 cents of model use; the search is a free public news feed | calculated from the token counts of Section 6.5 and the model's public prices |
| The capped free look on the maker's servers (not switched on) | the maker | 2.18 cents | measured, as the cost record counts it |
| The daily watch on the maker's servers | the buyer | not measured: the watch reads more each day than one free look does | not measured |

**The paid watch.** The maker set the price at 9.99 a month (**designed**); that it is in dollars is the builder's reading of the service's payment page and is still the maker's to confirm. A payment fee of 5 percent plus 50 cents takes about 1.00 (**sourced**: the payment company's public price page). If a day of the watch cost what one free look costs, a month would cost about 65 cents and leave about 8.50 per payer (**calculated**); the real daily cost is larger and **not measured**. The fixed costs are 119 dollars a month, 99 for the search plan and 20 for hosting (**sourced**: the two suppliers' price pages). On those numbers, 14 payers cover the fixed costs and 19 cover them plus a full month of free looks (**calculated**). All of this is arithmetic on a price that has not yet taken a single payment.

**What caps the maker's risk.** Three limits are in the code: one free look a person a day, one hundred a day in total, and forty dollars a month (**designed**; each closes in the tests of Section 6.6, **measured**). At the measured cost, forty dollars is about 1,830 free looks (**calculated**). Four honest limits on those limits:

- The forty dollars is counted with the price list that ships with the code, not with the supplier's bill. On the search supplier's cheaper 19-dollar plan, with the same list, the lock would close at about 134 real dollars (**calculated**). The host must set the real prices.
- The counts are kept in files on the server's disk. On a host that forgets its disk between calls, the limits do not hold. This is one reason the hosted free look is not switched on.
- "One person" means one connection address. Everyone reaching Nubble through the same AI assistant arrives from that assistant's address and shares one allowance; a person with many addresses can take more than one look. The daily total and the monthly ceiling are what stop that.
- A fourth lock, a spending limit set in the supplier's own account, needs the maker's hands and is not in the code.

**Suppliers.** The default search behind the look on the reader's own machine is a public news feed whose terms allow personal reading only (**sourced**: the feed's own copyright line, read 12 December 2026). So the hosted free look needs a search the maker has an agreement with. The code names no search or model supplier; reading, searching and thinking sit behind functions anyone can replace. This paper does name the suppliers it used (Firecrawl, z.ai), because a measurement others cannot repeat is not worth reporting.

## 9. Where Nubble sits: one family, one vision

*Branding 2030* is a working paper by the same author, still a draft [@konovalov2026branding2030]. Its claim: five forces (society, economy, media, rules and technology, with AI the fastest) push competing brands toward the same safe answer, so a brand's open ground is taken faster than before. It proposes a method, LiveBranding: a core that holds still, an expression that keeps adapting, and a constant check that the brand still sounds like nobody else. Nothing in this paper tests that claim.

POKPOK builds a family of tools, each carrying out one part of that vision, and each also working as a step inside POKPOK's platform, Brand Superintelligence, where steps are chained into one scenario for one brand. Nubble is one member of that family, not a lone product.

| Member | What it does | The part of *Branding 2030* it carries out | State |
|---|---|---|---|
| POKPOK brand reading | Reads a brand's page the way people read it and the way an AI engine reads it, on 17 markers | Rule 6, "one brand, two readers"; it is the instrument the vision paper names, and it measured the paper's skincare case | live, paid; not measured in this paper |
| Nubble | Reads rivals' news for one company and flags a rival moving onto its claim | Rule 4, "watch your rivals continuously, not once a year" | this paper |
| TASTE | Collects picture references and describes them, kept on the user's own machine | "Judgement and taste are the edge" once making is cheap | open source, private until release; not measured here |
| Brand Superintelligence | Chains the tools above into scenarios for one brand | The living system the paper calls for: sense, adapt, keep the core | the platform; the tools are being joined to it as steps |

**How close the fit is, honestly.** Rule 4 in *Branding 2030* asks for one thing done one way: once a month, save each rival's homepage headline and first claim, and mark the month one of them starts using your words. Nubble watches a neighbouring signal: what rivals announce in the news, and whether an announcement now claims your main claim (the Code red label). It does not yet save rivals' homepage claims month by month. The free look runs once when asked; only the daily watch reads every day. And *Branding 2030* does not yet mention Nubble at all; its instrument is the brand reading in the first row. So the link is real but partial: Nubble carries out half of rule 4 today.

**What Nubble could give back to the vision.** *Branding 2030* proposes a measure it calls White Space Velocity: how quickly open ground is being taken. A count of Code red events per company over months would be one input to it. That count does not exist yet (**not measured**), and it would only be worth having once the label is stable (Section 6.3).

## 10. Limitations, ethics and conflicts

**Quality on one company, mechanics on ten.** The example run, its rivals, its hand labels and the quality measurements of Sections 6.2 to 6.4 come from PokPok.ai, a company the author leads. The labels are one person's judgment and may favor the author's view of their own market. The ten-company run of Section 6.5 shows that the free look finishes and what it costs on other companies; it does not show that its reading of them is right, and its results were not kept. Study 0 is the next step.

**Measured on something close, not on the thing itself.** The label test of Section 6.3 and the rival-list error of Section 6.4 used other prompts and, in 6.4, another model. They are warnings about the free look, not measurements of it.

**Small numbers.** Twelve items, five runs per model on two models, ten free looks, three on-device stories and 50 archived records cannot estimate error rates for other companies or models. Model behavior also changes between versions; results are tied to the model names and dates given.

**What links, quotes and tests prove.** A link that loads shows that a page exists, not that its claims are true or that the summary of it is faithful. A quote found on the page shows that the page says those words, not that the move built on them is right. A list article shows that a rival exists in a category, not that it competes for the same buyers. Passing tests shows the floor holds on prepared inputs.

**Weak points in the code that this paper found.** Still open: no step where the reader corrects the rival list, and a label from one model run. Fixed on 14 December 2026, after the ten looks of Section 6.5 had run: a loose rival match, and no proof against the pages for a result written by an assistant (Section 3.8).

**Risks of the design.** A filter that hides items can hide the one that mattered, and readers cannot see what they were not shown. A confident So-what text may make readers trust it more than the evidence supports. A gauge that reads differently on two runs teaches readers to ignore it. A page we fetch could contain text that tries to give the system orders; the system treats it as text to read, never as an order. If a founder shares private plans, they need to control who sees them, how long they are kept, and how to delete them.

**Human participants.** No human participants were involved. The only human judgments reported are the author's own labels on the example run.

**Competing interests.** The sole author is CEO of PokPok.ai and is developing Nubble as a product with a free open-source core and a paid hosted version. *Branding 2030* (Section 9) is his own working paper, and the other tools in Section 9 are his company's. This manuscript makes no claim about commercial performance.

**Use of generative AI.** Generative AI tools (OpenAI Codex for version 0.3; Anthropic Claude for versions 0.4 and 0.5) were used substantially for drafting, literature search, code, figures and running the measurements, and models from the company z.ai are the system under test in Sections 6.3 and 6.5. Every cited paper was opened before it was cited, in full or in the parts listed; the public reading ledgers record what was read for each. AI is not an author; the author is responsible for the contents.

**Data and code.** The data, scripts, prompts and figures for Sections 6.1 to 6.4 are public in the repository [github.com/xclv-ai/nubble-me](https://github.com/xclv-ai/nubble-me), folder `GPT Nubble`. The code of the free look and the cost summary for Section 6.5 are in the repository `pokpok-ai/nubble`, which is private until its release. Appendix A lists the files.

## 11. Conclusion

Nubble turns one website address into this week's rival news, cut to at most three stories that may change something for that one company, each with a label, a move and its source. Two simple facts set its limits. A summary is safe only when every story it could stand for calls for the same move. And an interpretation adds nothing for a reader who already has everything and unlimited time. So whatever value Nubble has lies in saved attention and in evidence found.

The measurements show what that takes, and how far we are. A link back to every source: the example run had it, the earlier prototype did not, and the free look builds every story's address from the search. A rival list the reader corrects: the on-device test showed why, and the free look does not have it yet. A label that reads the same on every run: one run of a similar judge was not enough, and the free look still uses one. And it has to run cheaply, for anyone: on ten companies it finished, in about a minute, for about two cents.

What is shown: the free look runs, on companies other than the author's, cheaply, and its tests pass. What is not shown: that it reads a stranger's market correctly, or that founders decide better with it. Study 0 tests the first for a few dollars and some founders' time. Study C tests the second.

## Appendix A. Reproducibility

In the public repository `xclv-ai/nubble-me`, folder `GPT Nubble`:

- the manuscript; versions 0.3 and 0.4 unchanged in `paper/versions/`;
- the schema, examples and checker for the rule in Section 4, and the version 0.3 analysis (`analyze_paper.py`);
- `scripts/audit_example_links.py`: the link-and-date audit;
- `paper/analysis/firecrawl_recheck.json`: the stored recheck of the pages that refused a plain download;
- `paper/analysis/example_run_links.json`: the audit results;
- `scripts/analyze_judge_repeats.py`: the judge repeat analysis;
- `paper/analysis/judge_runs_2026-11-30/`: the score, label and token count of every run, and `judge_repeats.json`, the results;
- the figure scripts and the reading ledgers in `research/`.

In the repository `pokpok-ai/nubble` (private until release):

- `src/engine.js`: the free look, its rule checker and the proof against the pages (Section 3.8);
- `test/`: the 44 tests of Section 6.6;
- `docs/money.md`: the cost summary of the ten looks of Section 6.5 and the price list used;
- `paper/`: a copy of this manuscript.

In the project's working files: the script that ran the ten looks (`run-hosted-test.sh`) and the one look inside an assistant of 12 December. The per-look results of the ten looks were not kept (Section 6.5).

Code: AGPL-3.0-only. Original text and figures: CC BY 4.0 (anyone may reuse them with credit).

## Appendix B. The judge prompt

Each run sent two messages, with the answer forced to be JSON.

System message: "You are Nubble's rival judge for one company. You apply the same rules every time. Use only the texts given."

User message, with the three inserted texts shown in angle brackets:

"ABOUT POKPOK.AI (its own homepage): <first 1,500 words of the homepage>. RIVAL MOVES: <for each item: its id, date and title, then up to 900 words of its text>. Score each move for PRESSURE on pokpok.ai, 0-100, with this rule and no other: 80-100 CODE RED: the rival now claims pokpok.ai's main claim (how people and AI read a brand / brand perception) or ships a product that does what pokpok.ai sells. 20-79 WEAKENED: one specific claim on pokpok.ai's homepage is now less true. Name the claim. 1-19 WORTH KNOWING: relevant to pokpok.ai's market, nothing to change. 0: not relevant. Answer as JSON: {"moves": [{"id": "", "score": 0, "label": "Code red|Weakened|Worth knowing|Not relevant", "reason": "one sentence, naming the pokpok.ai claim it touches"}]}"

The script that sent it (`judge2.py`) and the per-run scores, labels and token counts are in the toolkit.

## Appendix C. The numbers that carry the argument, with their marks

| Number | Where | Mark |
|---|---|---|
| 50 of 50 archived prototype records with every text depth; 0 with a usable source link | 6.1 | measured |
| 24 of 24 example-run links returned a page a month later (7 only on a recheck) | 6.2 | measured |
| 20 of 20 readable publication dates matched the recorded date | 6.2 | measured |
| 6 of 6 rival names found on their source pages | 6.2 | measured |
| 5 of 12 items changed label across five identical runs, within each of two models | 6.3 | measured, one company, a different prompt from the free look |
| Agreement beyond luck 0.59 and 0.64; one run matches the five-run majority 87 and 92 percent of the time | 6.3 | measured |
| About 8 cents and 1.3 cents per judge run; 0.46 dollars for ten kept runs | 6.3 | measured |
| 6.6, 6.9 and 6.7 seconds for the So-what sections on the on-device model | 6.4 | measured |
| 2 of 5 website-reading requests failed on the on-device model until answers were capped | 6.4 | measured |
| 10 of 10 first free looks failed (the model ran out of room thinking); 9.95 cents counted | 6.5 | measured |
| 10 of 10 free looks finished after the fix, 34 to 79 seconds each | 6.5 | measured |
| 2.18 cents a look, 1.70 to 2.91 | 6.5 | measured by the cost record; not checked against supplier bills |
| 28 stories picked; 20 with a quote found on the page; 8 headline only | 6.5 | measured; per-look results not kept |
| 9 search credits, 0.9 cent, for one look inside an assistant | 6.5 | measured credits, sourced price |
| About 2.3 cents a look, the estimate made before the run | 6.5 | estimate on guessed token counts |
| 44 of 44 tests pass | 6.6 | measured, 14 December 2026 |
| 0.4 to 1.3 cents of model use for a look on the reader's own key | 8 | calculated |
| 9.99 a month for the daily watch | 8 | designed; currency not yet confirmed |
| 119 dollars a month fixed; about 1.00 payment fee per payer | 8 | sourced |
| 14 payers to cover fixed costs; 19 with a month of free looks; about 1,830 free looks in forty dollars; about 134 real dollars before the lock closes on the cheaper plan | 8 | calculated |
| One free look a person a day, one hundred a day, forty dollars a month | 8 | designed; each closes in the tests, measured |
| The daily watch's real cost per month | 8 | not measured |
| 43 percent higher click odds (Sun and colleagues); 52.4 percent (Harris); 83 percent (Vinogradov and colleagues); 13.6 percent and 86.6 to 95 percent (Yagubyan); 7 to 17 percent (Kumar and colleagues); 3 to 13 and 5 to 18 percent (Rao and colleagues); about 8 percent (Gerling) | 2 | sourced |
| How often the free look picks the stories that matter, names real rivals, or keeps its label on a second run, for any company | 3.8, 6.5, 7 | not measured |
| A count of Code red events per company over time | 9 | not measured |
| Whether founders decide better with Nubble | 7 | not measured |

<!-- GENERATED-REFERENCES -->

## References

1. Chao-Chun Hsu, Chenhao Tan. 2021. **Decision-Focused Summarization**. Proceedings of EMNLP 2021. [Canonical record](https://aclanthology.org/2021.emnlp-main.10/).

2. Lemei Zhang, Peng Liu, Marcus Tiedemann Oekland Henriksboe, Even W. Lauvrak, Jon Atle Gulla, Heri Ramampiaro. 2024. **PersonalSum: A User-Subjective Guided Personalized Summarization Dataset for Large Language Models**. Advances in Neural Information Processing Systems 37, Datasets and Benchmarks. [Canonical record](https://proceedings.neurips.cc/paper_files/paper/2024/hash/b3c318cd7ee132d8a6b1895a2d6436c7-Abstract-Datasets_and_Benchmarks_Track.html).

3. Samira Ghodratnama, Mehrdad Zakershahrak. 2024. **SumRecom: A Personalized Summarization Approach by Learning from Users' Feedback**. arXiv. [Canonical record](https://arxiv.org/abs/2408.07294).

4. Cesare Spinoso-Di Piano, Jackie Chi Kit Cheung. 2024. **Does This Summary Answer My Question? Modeling Query-Focused Summary Readers with Rational Speech Acts**. arXiv. [Canonical record](https://arxiv.org/abs/2411.06524).

5. Tianyi Zhang, Mu Chen. 2025. **Personalized Chain-of-Thought Summarization of Financial News for Investor Decision Support**. arXiv; author comments state Proceedings of ICDM Workshops. [Canonical record](https://arxiv.org/abs/2511.05508).

6. Haoyuan Li, Snigdha Chaturvedi. 2025. **Comparative Personalization for Multi-document Summarization**. arXiv. [Canonical record](https://arxiv.org/abs/2509.21562).

7. Xiao Pu, Mingqi Gao, Xiaojun Wan. 2024. **Is Summary Useful or Not? An Extrinsic Human Evaluation of Text Summaries on Downstream Tasks**. LREC-COLING 2024. [Canonical record](https://aclanthology.org/2024.lrec-main.821/).

8. Frederic Kirstein, Sonu Kumar, Terry Ruas, Bela Gipp. 2025. **Re-FRAME the Meeting Summarization SCOPE: Fact-Based Summarization and Personalization via Questions**. Findings of the Association for Computational Linguistics: EMNLP 2025. [Canonical record](https://aclanthology.org/2025.findings-emnlp.1094/).

9. Isabel Cachola, William Walden, Reno Kriz, Mark Dredze. 2026. **Information Satisfaction: A Reader-Centered Axis for Summarization Evaluation**. ACM publication linked by DOI; exact conference name not established from inspected metadata. [Canonical record](https://dl.acm.org/doi/10.1145/3834580.3838749).

10. Gagan Bansal, Tongshuang Wu, Joyce Zhou, Raymond Fok, Besmira Nushi, Ece Kamar, Marco Tulio Ribeiro, Daniel S. Weld. 2021. **Does the Whole Exceed its Parts? The Effect of AI Explanations on Complementary Team Performance**. Proceedings of the 2021 CHI Conference on Human Factors in Computing Systems. [Canonical record](https://doi.org/10.1145/3411764.3445717).

11. Zana Buçinca, Maja Barbara Malaya, Krzysztof Z. Gajos. 2021. **To Trust or to Think: Cognitive Forcing Functions Can Reduce Overreliance on AI in AI-assisted Decision-making**. Proceedings of the ACM on Human-Computer Interaction 5, CSCW1, Article 188. [Canonical record](https://doi.org/10.1145/3449287).

12. Helena Vasconcelos, Matthew Jörke, Madeleine Grunde-McLaughlin, Tobias Gerstenberg, Michael Bernstein, Ranjay Krishna. 2023. **Explanations Can Reduce Overreliance on AI Systems During Decision-Making**. Proceedings of the ACM on Human-Computer Interaction 7, CSCW1, Article 129. [Canonical record](https://doi.org/10.1145/3579605).

13. Tianyu Gao, Howard Yen, Jiatong Yu, Danqi Chen. 2023. **Enabling Large Language Models to Generate Text with Citations**. Proceedings of the 2023 Conference on Empirical Methods in Natural Language Processing. [Canonical record](https://aclanthology.org/2023.emnlp-main.398/).

14. Nelson F. Liu, Tianyi Zhang, Percy Liang. 2023. **Evaluating Verifiability in Generative Search Engines**. Findings of the Association for Computational Linguistics: EMNLP 2023. [Canonical record](https://aclanthology.org/2023.findings-emnlp.467/).

15. Yonatan Geifman, Ran El-Yaniv. 2019. **SelectiveNet: A Deep Neural Network with an Integrated Reject Option**. Proceedings of the 36th International Conference on Machine Learning, PMLR 97. [Canonical record](https://proceedings.mlr.press/v97/geifman19a.html).

16. Hussein Mozannar, David Sontag. 2020. **Consistent Estimators for Learning to Defer to an Expert**. Proceedings of the 37th International Conference on Machine Learning, PMLR 119. [Canonical record](https://proceedings.mlr.press/v119/mozannar20b.html).

17. Peter Pirolli, Wai-Tat Fu. 2003. **SNIF-ACT: A Model of Information Foraging on the World Wide Web**. User Modeling 2003, UM 2003, Lecture Notes in Computer Science 2702. [Canonical record](https://link.springer.com/chapter/10.1007/3-540-44963-9_8).

18. Herbert A. Simon. 1971. **Designing Organizations for an Information-Rich World**. Archival manuscript, Carnegie Mellon University; chapter associated with Computers, Communications, and the Public Interest. [Canonical record](https://iiif.library.cmu.edu/file/Simon_box00055_fld04178_bdl0002_doc0001/Simon_box00055_fld04178_bdl0002_doc0001.pdf).

19. Eric J. Horvitz, Matthew Barry. 1995. **Display of Information for Time-Critical Decision Making**. Proceedings of the Eleventh Conference on Uncertainty in Artificial Intelligence. [Canonical record](https://arxiv.org/abs/1302.4959).

20. Abel Yagubyan. 2026. **The Coin Flip Judge? Reliability and Bias in LLM-as-a-Judge Evaluation**. arXiv preprint arXiv:2606.13685. [Canonical record](https://arxiv.org/abs/2606.13685).

21. Rajarshi Haldar, Julia Hockenmaier. 2025. **Rating Roulette: Self-Inconsistency in LLM-As-A-Judge Frameworks**. arXiv preprint arXiv:2510.27106. [Canonical record](https://arxiv.org/abs/2510.27106).

22. Vineet Kumar, Darshita Rathore, Anindya Moitra. 2026. **All Verdicts are Not Equal: Rethinking LLM Judge Reliability**. Proceedings of AACL 2026 (DOI 10.18653/2026.aacl-long.207 as listed in index metadata); arXiv:2610.12083. [Canonical record](https://arxiv.org/abs/2610.12083).

23. Vlad Vinogradov, Alisa Vinogradova, Dmitrii Radkevich, Ilya Yasny, Dmitry Kobyzev, Ivan Izmailov, Katsiaryna Yanchanka, Roman Doronin, Andrey Doronichev. 2025. **LLM-Based Agents for Competitive Landscape Mapping in Drug Asset Due Diligence**. arXiv preprint arXiv:2508.16571. [Canonical record](https://arxiv.org/abs/2508.16571).

24. Amir Hadifar, Christopher Ochs, Arjan Van Ewijk. 2025. **Language Models Guidance with Multi-Aspect-Cueing: A Case Study for Competitor Analysis**. arXiv preprint arXiv:2504.02984. [Canonical record](https://arxiv.org/abs/2504.02984).

25. Christopher Gerling. 2023. **Company2Vec - German Company Embeddings based on Corporate Websites**. arXiv preprint arXiv:2307.09332. [Canonical record](https://arxiv.org/abs/2307.09332).

26. Dimitrios Vamvourellis, Máté Tóth, Snigdha Bhagat, Dhruv Desai, Dhagash Mehta, Stefano Pasquali. 2023. **Company Similarity using Large Language Models**. arXiv preprint arXiv:2308.08031. [Canonical record](https://arxiv.org/abs/2308.08031).

27. Delip Rao, Eric Wong, Chris Callison-Burch. 2026. **Detecting and Correcting Reference Hallucinations in Commercial LLMs and Deep Research Agents**. arXiv preprint arXiv:2604.03173. [Canonical record](https://arxiv.org/abs/2604.03173).

28. Ruixuan Sun, Matthew Zent, Minzhu Zhao, Thanmayee Boyapati, Xinyi Li, Joseph A. Konstan. 2026. **Balancing Domestic and Global Perspectives: Evaluating Dual-Calibration and LLM-Generated Nudges for Diverse News Recommendation**. arXiv preprint arXiv:2603.05780. [Canonical record](https://arxiv.org/abs/2603.05780).

29. Joshua Harris. 2026. **Frontier Financial Judgement: Can agents tell what might move a stock?**. arXiv preprint arXiv:2607.20645. [Canonical record](https://arxiv.org/abs/2607.20645).

30. Ming Ze Tang, David Cutting, Boyd Carson, Vasiliki Carson. 2026. **DealsFlow: An Evidence-Gated Agentic Harness for Venture Capital Deal Triage**. arXiv preprint arXiv:2610.32380. [Canonical record](https://arxiv.org/abs/2610.32380).

31. Viktor Konovalov. 2026. **Branding 2030: A brand becomes a living signal**. Working paper, draft, December 2026. [Canonical record](https://hq.pokpok.ai/branding2030.html).
