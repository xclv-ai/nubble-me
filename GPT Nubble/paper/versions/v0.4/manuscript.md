# Reading the Market for One Company: Nubble

## Type your website. Get your market's news, told for your company.

**Methods manuscript with pilot measurements - November 30, 2026**

## Abstract

Founders of small technology companies get plenty of market news but little help deciding what it means for their own company. Nubble is a reading system built for that gap. The reader types one website address. The system drafts a profile of the company and a list of rivals, each backed by a source link, and the reader corrects both. It is then designed to read rival blogs, posts and industry news, drop items that do not touch the company, and show each kept item at three depths: the Original, an Executive summary, and a So-what reading for this one company, labeled from Code red to Worth knowing. We describe each step and prove two simple facts about what a summary, and an interpretation, can and cannot add. Our main contributions are two small measurement methods, with first results. A link-and-date audit of a hand-assembled example run for one company found that all 24 linked items and all 3 rival source pages (covering 6 rivals) still returned a page a month later, and all 20 readable publication dates matched the recorded ones. A repeat test sent the same 12 items five times each to two language models that assign the pressure label; within each model, 5 of the 12 items changed label between runs, and one item went from Worth knowing to Code red. Two further checks: 50 archived records of an earlier prototype had every text depth but no usable source link, and Apple's on-device model on a Mac wrote the So-what sections for a story in under 7 seconds but failed two of five website-reading requests until answers were capped, and named partners as rivals. All results come from one company, the author's own. They are not evidence that Nubble improves decisions; we give the study design that would test that.

**Keywords:** personalized news; competitor monitoring; decision-focused summarization; source traceability; reliability of language-model judges; human-AI decision support.

## 1. Introduction

A founder of a small AI company reads the same market news as everyone else: lab releases, rival launches, funding rounds, posts by other founders. The news says what happened. It does not say whether the founder's own plan just changed. That second step is left to the reader, every day, for every item.

Here is a real case from the example run used in this paper. On 16 September 2026 Peec AI published a post titled "Introducing brand perception". For most readers it is one more product launch. For PokPok.ai, the author's own company, whose homepage says "Every brand is now read twice. By people and by AI", the author judged it a rival moving onto that main claim. The useful output is not a shorter version of the post. It is a sentence like: a rival now claims your main idea, here is the source, here is what to say. The same post may need no action at all for a company in another market.

Simon described attention as the scarce resource in a world rich in information, and Horvitz and Barry tied the value of showing a piece of information to the decision it supports and the time it costs to review [@simon1971attention; @horvitz1995display]. Nubble starts from that view. The goal is not more reading. The goal is a decision the reader can defend, inside the time the reading takes, with the source one tap away.

**What Nubble does.** The reader types the company's website address. The system reads the site and drafts a profile: what the company sells, to whom, and its main claim. It searches the live web for rivals and attaches a source link to each one. The reader corrects the profile and the rival list; they never fill in a form. From then on the system reads what rivals and the wider market publish, drops items that do not touch the company, and shows each kept item at three depths. **Original** is the item as published, with its link. **Executive summary** is meant to be a short, faithful account of it. **So what** is the reading for this one company: what changed for it, and whether a move is needed. Each kept item also carries a pressure label: **Code red** when a rival copies the company's main claim or ships what it sells, **Weakened** when one of the company's claims becomes less true, and **Worth knowing** when nothing needs to change. Items that are not relevant are not shown at all.

**What this paper contributes.** Two measurement methods that other builders of such systems can reuse, each with a first result. (1) A repeat test of the language model that assigns the pressure label: the same request, sent several times, and how often the label changes (Section 6.3). (2) A link-and-date audit: does every item still lead to its source a month later, and does the date match (Section 6.2). Around them we give a stage-by-stage description of the flow with the reader's corrections made explicit (Section 3), the rule that keeps source statements apart from guesses (Section 4), two simple facts about what a summary and an interpretation can add (Section 5), two smaller checks (Sections 6.1 and 6.4), and a study design for the claims we cannot yet make (Section 7).

We do not claim that personalized summaries or competitor monitoring are new; both have substantial prior work and commercial products (Section 2). We do not report that Nubble improves any decision. The example company is the author's own, the example run was assembled by hand, and the hand labels are the author's. These limits are stated where each result appears.

![Nubble product flow](../figures/nubble-product-flow.png)

**Figure 1.** The Nubble flow. One typed input, two drafts the reader corrects, then a daily loop that filters, writes three depths and labels pressure. The diagram describes the design; Section 6 states which stages were measured and how.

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

This section describes each stage: what goes in, what comes out, and what the reader does. Section 6 says which stages were measured.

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

The two facts below are simple. We state them because they set the limits of what the three depths can promise.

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

All four measurements are small and descriptive. Each uses real material and states its own limits. None measures whether readers decide better. No human participants took part; the only judgments of people in this paper are the author's own labels.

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

## 7. Study design for the open claims

The pilots leave the main question open: do founders make better calls with Nubble, inside the time it costs them? We propose three studies, each answerable on its own.

**Study A: finding rivals and the profile.** Recruit founders of early-stage AI companies. Before they see any output, each writes their own list of direct rivals. Then run the first steps on their website. Measure how many of the founder's rivals the system found, how many of the system's rivals the founder accepts, how many rivals have a source page that loads and names them, and how many profile fields the founder changed. Report each company separately, since one company's market can dominate a pooled number.

**Study B: filter and label.** For each company, collect every item its rivals published over a fixed window. The founder, without seeing the system's output, marks each item as drop, Worth knowing, Weakened or Code red. Count what the filter dropped that the founder kept (the costly error) and what it kept that the founder dropped. Measure label agreement after removing the agreement expected by luck. Run the judge several times per item (we choose five; Yagubyan reports about 90 percent agreement with the 50-run majority at three runs and 95 percent at eleven [@yagubyan2026coinflip; @haldar2025roulette]) and report how stable each item is next to how accurate it is. Count every shown item the founder marks as wrong as a trust failure.

**Study C: decisions.** Use the four-arm design from version 0.3: the Original only, a generic summary, a company-specific Executive summary, and that summary plus So what. All arms get the same items, the same access to sources and the same time budget, and time spent checking sources counts inside it. The main comparison is between the last two arms. Where a case has a known right answer, score the founder's chosen move against it. Otherwise, raters who don't know which version a founder saw score the choice with a fixed checklist. Also count statements without support, missed evidence against the move, false comfort ("no change needed" when a change was needed), missed Code reds, and time. Also let the AI decide alone on the same cases, so we can tell whether founder plus AI beats each on its own [@bansal2021].

![Controlled evaluation design](../figures/nubble-study-design.png)

**Figure 5.** The decision study design from version 0.3, used here as Study C. It is a plan, not a result.

## 8. Limitations, ethics and conflicts

**One company, the author's own.** The example run, its rivals and its hand labels come from PokPok.ai, a company the author leads. The labels are one person's judgment and may favor the author's view of their own market. The stability result in Section 6.3 does not depend on that judgment; its comparison with the hand labels does.

**Small numbers.** Twelve items, five runs per model on two models from one company, three on-device stories and 50 archived records cannot estimate error rates for other companies or models. Model behavior also changes between versions; results are tied to the model names and dates given.

**What links prove.** A link that loads shows that a page exists, not that its claims are true or that the system's summary of it is faithful. A list article shows that a rival exists in a category, not that it competes for the same buyers.

**Risks of the design.** A filter that hides items can hide the one that mattered, and readers cannot see what they were not shown. A confident So-what text may make readers trust it more than the evidence supports. A gauge that reads differently on two runs teaches readers to ignore it. A page we fetch could contain text that tries to give the system orders; the system treats it as text to read, never as an order. If a founder shares private plans, they need to control who sees them, how long they are kept, and how to delete them.

**Human participants.** No human participants were involved. The only human judgments reported are the author's own labels on the example run.

**Competing interests.** The sole author is CEO of PokPok.ai and is developing Nubble as a product with an open-source core and a paid hosted version. This manuscript makes no claim about commercial performance.

**Use of generative AI.** Generative AI tools (OpenAI Codex for version 0.3; Anthropic Claude for version 0.4) were used substantially for drafting, literature search, code, figures and running the measurements, and a model from the company z.ai is the system under test in Section 6.3. Every cited paper was opened before it was cited, in full or in the parts listed; the public reading ledgers record what was read for each. AI is not an author; the author is responsible for the contents.

**Data and code.** All data, scripts, prompts and figures are public in the repository [github.com/xclv-ai/nubble-me](https://github.com/xclv-ai/nubble-me), folder `GPT Nubble`. The commit that matches this manuscript is named in the arXiv comments field. Appendix A lists the files.

## 9. Conclusion

Nubble turns one website address into a corrected picture of a company and its rivals, then reads the market for that company alone, at three depths, with a pressure label. Two simple facts set its limits. A summary is safe only when every story it could stand for calls for the same move. And an interpretation adds nothing for a reader who already has everything and unlimited time. So whatever value Nubble has lies in saved attention and in evidence found.

The pilots show what that takes in practice: a link back to every source, a rival list the reader corrects, and a label that reads the same on every run. The earlier prototype lacked the first. The on-device test showed why the second needs the reader, not only a link: the model listed the company's own partners as rivals. And the repeat test shows the third is not met by a single run: half the items changed label on the same text, so the label must come from several runs, with its spread shown. Whether founders decide better with Nubble is the next study, not a result of this one.

## Appendix A. Reproducibility

The public research toolkit in the repository folder `GPT Nubble` holds:

- the manuscript, and version 0.3 unchanged in `paper/versions/v0.3`;
- the schema, examples and checker for the rule in Section 4, and the version 0.3 analysis (`analyze_paper.py`);
- `scripts/audit_example_links.py`: the link-and-date audit;
- `paper/analysis/firecrawl_recheck.json`: the stored Firecrawl recheck;
- `paper/analysis/example_run_links.json`: the audit results;
- `scripts/analyze_judge_repeats.py`: the judge repeat analysis;
- `paper/analysis/judge_runs_2026-11-30/`: the score, label and token count of every run, and `judge_repeats.json`, the results;
- the figure scripts and the reading ledgers in `research/`.

Software is AGPL-3.0-only; original text and figures are CC BY 4.0.

## Appendix B. The judge prompt

Each run sent two messages, with the answer forced to be JSON.

System message: "You are Nubble's rival judge for one company. You apply the same rules every time. Use only the texts given."

User message, with the three inserted texts shown in angle brackets:

"ABOUT POKPOK.AI (its own homepage): <first 1,500 words of the homepage>. RIVAL MOVES: <for each item: its id, date and title, then up to 900 words of its text>. Score each move for PRESSURE on pokpok.ai, 0-100, with this rule and no other: 80-100 CODE RED: the rival now claims pokpok.ai's main claim (how people and AI read a brand / brand perception) or ships a product that does what pokpok.ai sells. 20-79 WEAKENED: one specific claim on pokpok.ai's homepage is now less true. Name the claim. 1-19 WORTH KNOWING: relevant to pokpok.ai's market, nothing to change. 0: not relevant. Answer as JSON: {"moves": [{"id": "", "score": 0, "label": "Code red|Weakened|Worth knowing|Not relevant", "reason": "one sentence, naming the pokpok.ai claim it touches"}]}"

The script that sent it (`judge2.py`) and the per-run scores, labels and token counts are in the toolkit.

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
