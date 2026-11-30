#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-only
"""Draw the Nubble product flow (figure 1 of version 0.4). Diagram only; reports no result."""
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

ROOT = Path(__file__).resolve().parents[1]
steps = [
    ('1  Website address', 'the only input the\nreader types'),
    ('2  Company profile', 'products, buyers,\nmain claim;\nreader corrects'),
    ('3  Rival set', 'live web search;\nevery rival has\na source link'),
    ('4  Daily reading', 'rival blogs, posts,\nlab releases, news'),
    ('5  Relevance filter', 'items that do not\ntouch the company\nare dropped'),
    ('6  Three depths', 'Original / Executive\nsummary / So what'),
    ('7  Pressure label', 'Code red 80-100\nWeakened 20-79\nWorth knowing 1-19'),
]
fig, ax = plt.subplots(figsize=(13, 3.4), dpi=200)
ax.set_xlim(0, 7 * 1.85); ax.set_ylim(0, 3.4); ax.axis('off')
for i, (head, body) in enumerate(steps):
    x = 0.1 + i * 1.85
    human = i in (1, 2)
    ax.add_patch(FancyBboxPatch((x, 0.9), 1.6, 1.9, boxstyle='round,pad=0.02,rounding_size=0.08',
                                fc='#eef3f8' if not human else '#fff4e5', ec='#33475b', lw=1.1))
    ax.text(x + 0.8, 2.45, head, ha='center', va='center', fontsize=9.2, weight='bold', color='#1b2a38')
    ax.text(x + 0.8, 1.55, body, ha='center', va='center', fontsize=8, color='#1b2a38', linespacing=1.3)
    if i < len(steps) - 1:
        ax.annotate('', xy=(x + 1.85, 1.85), xytext=(x + 1.62, 1.85), arrowprops=dict(arrowstyle='->', color='#33475b', lw=1.2))
ax.text(0.1 + 1.85 + 1.7, 0.55, 'shaded: the reader checks and corrects (never fills in a form)', ha='center', fontsize=8, color='#8a5a00')
ax.text(0.1 + 5 * 1.85 + 1.7, 0.55, 'every kept item links back to its original', ha='center', fontsize=8, color='#1b2a38')
fig.savefig(ROOT / 'figures/nubble-product-flow.png', bbox_inches='tight', facecolor='white')
print('wrote figures/nubble-product-flow.png')
