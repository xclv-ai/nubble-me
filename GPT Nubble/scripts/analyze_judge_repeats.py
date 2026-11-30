#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-only
"""Run-to-run stability of the rival judge (version 0.4, section 6.3).

Input: a folder of out-<run>.json files written by judge.py / judge2.py (raw z.ai replies), and a
map of run name -> model. Output: paper/analysis/judge_repeats.json and figures/nubble-judge-repeats.png.
No network. Hand labels are the ones recorded in client/src/pages/founders-data.ts (RUN, 31 Oct 2026).
"""
from pathlib import Path
from itertools import combinations
from collections import Counter
import argparse, json, statistics

ROOT = Path(__file__).resolve().parents[1]
ORDER = ['r01', 'r12', 'r03', 'r02', 'r04', 'r05', 'r06', 'r07', 'r08', 'r09', 'r10', 'r11']
TITLES = {'r01': 'Profound raises $180M Series D', 'r12': 'Profound and Estee Lauder partnership',
          'r03': 'Peec: Introducing brand perception', 'r02': "Peec supports Meta's Muse Spark",
          'r04': 'Peec: The key to prompt tracking', 'r05': 'Profound Partner Kickoff',
          'r06': 'Peec opens a New York office', 'r07': 'Peec: Introducing Views dashboards',
          'r08': 'Semrush 2026 AI Visibility Index', 'r09': 'Profound and Bazaarvoice partnership',
          'r10': 'Peec launches Peec Agent and Actions', 'r11': 'Peec completes SOC 2 Type II'}
HAND = {'r01': 'Worth knowing', 'r03': 'Code red', 'r10': 'Weakened'}  # the other nine were not kept
CATS = ['Code red', 'Weakened', 'Worth knowing', 'Not relevant']
PRICE = {'glm-5.3': (1.40e-6, 4.40e-6), 'glm-5.3-flashx': (0.37e-6, 1.25e-6)}


def label_of(score):
    return 'Code red' if score >= 80 else 'Weakened' if score >= 20 else 'Worth knowing' if score >= 1 else 'Not relevant'


def fleiss(table):
    n = sum(table[0]); N = len(table)
    p_j = [sum(r[j] for r in table) / (N * n) for j in range(len(table[0]))]
    P_i = [(sum(c * c for c in r) - n) / (n * (n - 1)) for r in table]
    Pbar, Pe = sum(P_i) / N, sum(p * p for p in p_j)
    return None if Pe == 1 else (Pbar - Pe) / (1 - Pe)


def majority_fidelity(labels, k):
    """Share of k-run subsets whose majority label equals the all-run modal label (ties count as misses)."""
    mode = Counter(labels).most_common(1)[0][0]; hits = tot = 0
    for sub in combinations(labels, k):
        top = Counter(sub).most_common()
        tot += 1; hits += (top[0][0] == mode and (len(top) == 1 or top[0][1] > top[1][1]))
    return hits / tot


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('folder'); ap.add_argument('--runs', required=True,
        help='comma list run:model, e.g. a:glm-5.3,b:glm-5.3,f1:glm-5.3-flashx')
    args = ap.parse_args(); folder = Path(args.folder)
    runs = [tuple(x.split(':')) for x in args.runs.split(',')]
    result = {'source_folder': str(folder), 'models': {}}
    for model in dict.fromkeys(m for _, m in runs):
        rows, failures, meta = {i: [] for i in ORDER}, [], []
        for name, m in runs:
            if m != model: continue
            raw = json.loads((folder / f'out-{name}.json').read_text())
            try:
                moves = {x['id']: x for x in json.loads(raw['content'])['moves']}
                assert set(moves) == set(ORDER)
            except Exception as e:
                failures.append({'run': name, 'status': raw.get('status'), 'error': str(e)[:120]}); continue
            u = raw.get('usage', {}); pin, pout = PRICE[model]
            meta.append({'run': name, 'seconds': raw.get('seconds'), 'prompt_tokens': u.get('prompt_tokens'),
                         'completion_tokens': u.get('completion_tokens'),
                         'cost_usd': round(u.get('prompt_tokens', 0) * pin + u.get('completion_tokens', 0) * pout, 4)})
            for i in ORDER:
                rows[i].append({'run': name, 'score': int(moves[i]['score']), 'label': moves[i]['label'],
                                'label_from_score': label_of(int(moves[i]['score']))})
        n = len(meta); items = []
        for i in ORDER:
            sc = [r['score'] for r in rows[i]]; lb = [r['label_from_score'] for r in rows[i]]
            mode, cnt = Counter(lb).most_common(1)[0]
            items.append({'id': i, 'title': TITLES[i], 'hand_label': HAND.get(i, 'not kept'), 'scores': sc,
                          'labels': lb, 'min': min(sc), 'max': max(sc), 'range': max(sc) - min(sc),
                          'sd': round(statistics.pstdev(sc), 1), 'modal_label': mode, 'modal_share': round(cnt / n, 2),
                          'unanimous': cnt == n, 'reported_label_mismatches': sum(r['label'] != r['label_from_score'] for r in rows[i]),
                          'fidelity_k1': round(majority_fidelity(lb, 1), 3) if n >= 1 else None,
                          'fidelity_k3': round(majority_fidelity(lb, 3), 3) if n >= 3 else None})
        table = [[it['labels'].count(c) for c in CATS] for it in items]
        result['models'][model] = {
            'runs_ok': n, 'failures': failures, 'run_meta': meta,
            'fleiss_kappa_labels': round(fleiss(table), 3) if n >= 2 else None,
            'items_unanimous': sum(it['unanimous'] for it in items),
            'mean_item_range': round(sum(it['range'] for it in items) / len(items), 1),
            'max_item_range': max(it['range'] for it in items),
            'hand_kept_modal_match': sum(it['modal_label'] == HAND[it['id']] for it in items if it['id'] in HAND),
            'items_ever_not_relevant': sum('Not relevant' in it['labels'] for it in items),
            'mean_fidelity_k1': round(statistics.mean(it['fidelity_k1'] for it in items), 3),
            'mean_fidelity_k3': round(statistics.mean(it['fidelity_k3'] for it in items), 3) if n >= 3 else None,
            'total_cost_usd': round(sum(m['cost_usd'] for m in meta), 3), 'items': items}
    (ROOT / 'paper/analysis/judge_repeats.json').write_text(json.dumps(result, indent=1, ensure_ascii=False))
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    models = list(result['models']); fig, axes = plt.subplots(1, len(models), figsize=(6.2 * len(models), 4.2), dpi=200, sharey=True)
    axes = axes if len(models) > 1 else [axes]
    for ax, model in zip(axes, models):
        its = result['models'][model]['items']
        for y, it in enumerate(its):
            ax.plot([it['min'], it['max']], [y, y], color='#9aa9b8', lw=2, zorder=1)
            ax.scatter(it['scores'], [y] * len(it['scores']), s=18, color='#1f4e79', zorder=2)
            if it['hand_label'] != 'not kept': ax.text(101, y, it['hand_label'], va='center', fontsize=7, color='#8a5a00')
        for x in (20, 80): ax.axvline(x, color='#c0392b' if x == 80 else '#999', ls='--', lw=0.8)
        ax.set_yticks(range(len(its))); ax.set_yticklabels([it['title'] for it in its], fontsize=7)
        ax.set_xlim(0, 120); ax.invert_yaxis(); ax.set_xlabel('pressure score (0-100)', fontsize=8)
        ax.set_title(f"{model}: {result['models'][model]['runs_ok']} identical runs", fontsize=9)
        ax.tick_params(axis='x', labelsize=7)
    fig.text(0.5, -0.02, 'Dots: one run each. Dashed lines: label cut points (20 Weakened, 80 Code red). Right: hand label from the recorded run; unmarked items were not kept.', ha='center', fontsize=7)
    fig.savefig(ROOT / 'figures/nubble-judge-repeats.png', bbox_inches='tight', facecolor='white')
    print(json.dumps({m: {k: v for k, v in r.items() if k not in ('items', 'run_meta')} for m, r in result['models'].items()}, indent=1))


if __name__ == '__main__':
    main()
