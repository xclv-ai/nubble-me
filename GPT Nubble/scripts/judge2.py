# SPDX-License-Identifier: AGPL-3.0-only
"""judge2.py <run-name> <model> -- one call to the rival judge (z.ai GLM-5.3 or GLM-5.3-FlashX).
Copy of the script used for section 6.3 (run on the author's machine, 30 Nov 2026). It scores the 12 first-pass
items of the example run for pressure on pokpok.ai and writes out-<run-name>.json. Inputs it expects beside it:
r01.txt ... r12.txt (item texts) and ../src/pokpok.txt (homepage text). The API key is read from ~/dev/secrets/.env."""
import json, os, sys, time, urllib.request, urllib.error
D = os.path.dirname(os.path.abspath(__file__))
key = next(l.split('=', 1)[1].strip() for l in open(os.path.expanduser('~/dev/secrets/.env')) if l.startswith('ZAI_API_KEY='))
about = ' '.join(open(f'{D}/../src/pokpok.txt').read().split()[:1500])
MOVES = [
 ('r01', '15 Sep', 'Profound raises $180M Series D'), ('r12', '15 Sep', 'Profound and Estée Lauder partnership'),
 ('r03', '16 Sep', 'Peec: Introducing brand perception'), ('r02', '23 Sep', "Peec supports Meta's Muse Spark"),
 ('r04', '29 Sep', 'Peec: The key to prompt tracking'), ('r05', '1 Oct', 'Profound Partner Kickoff'),
 ('r06', '13 Oct', 'Peec opens a New York office'), ('r07', '14 Oct', 'Peec: Introducing Views dashboards'),
 ('r08', '14 Oct', 'Semrush 2026 AI Visibility Index (MarTech article)'), ('r09', '20 Oct', 'Profound and Bazaarvoice partnership'),
 ('r10', '22 Oct', 'Peec launches Peec Agent and Actions'), ('r11', '30 Oct', 'Peec completes SOC 2 Type II'),
]
items = '\n\n'.join(f"=== {i} · {d} · {t}\n" + ' '.join(open(f'{D}/{i}.txt').read().split()[:900]) for i, d, t in MOVES)
system = "You are Nubble's rival judge for one company. You apply the same rules every time. Use only the texts given."
user = f"""ABOUT POKPOK.AI (its own homepage):\n{about}\n\nRIVAL MOVES:\n{items}

Score each move for PRESSURE on pokpok.ai, 0-100, with this rule and no other:
- 80-100 CODE RED: the rival now claims pokpok.ai's main claim (how people and AI read a brand / brand perception) or ships a product that does what pokpok.ai sells.
- 20-79 WEAKENED: one specific claim on pokpok.ai's homepage is now less true. Name the claim.
- 1-19 WORTH KNOWING: relevant to pokpok.ai's market, nothing to change.
- 0: not relevant.
Answer as JSON: {{"moves": [{{"id": "", "score": 0, "label": "Code red|Weakened|Worth knowing|Not relevant", "reason": "one sentence, naming the pokpok.ai claim it touches"}}]}}"""
MODEL = sys.argv[2]; PRICE = {'glm-5.3': (1.40, 4.40), 'glm-5.3-flashx': (0.37, 1.25)}[MODEL]
body = {'model': MODEL, 'temperature': 0.2, 'response_format': {'type': 'json_object'},
        'messages': [{'role': 'system', 'content': system}, {'role': 'user', 'content': user}]}
req = urllib.request.Request('https://api.z.ai/api/paas/v4/chat/completions', data=json.dumps(body).encode(),
                             headers={'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'})
t = time.time()
try:
    with urllib.request.urlopen(req, timeout=1500) as r: status, raw = r.status, r.read().decode()
except urllib.error.HTTPError as e: status, raw = e.code, e.read().decode()
sec = round(time.time() - t, 1); resp = json.loads(raw); u = resp.get('usage', {})
content = (resp.get('choices') or [{}])[0].get('message', {}).get('content', '')
json.dump({'status': status, 'seconds': sec, 'usage': u, 'content': content}, open(f'{D}/out-{sys.argv[1]}.json', 'w'), ensure_ascii=False, indent=1)
print(sys.argv[1], 'HTTP', status, sec, 's', f"${u.get('prompt_tokens',0)*PRICE[0]/1e6+u.get('completion_tokens',0)*PRICE[1]/1e6:.4f}")
