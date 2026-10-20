"""Render the README charts from results/data/*.json.

    uv run --with matplotlib python scripts/make_charts.py

Colors: a fixed categorical order per model (validated for color-vision deficiency, direct labels
everywhere because two slots sit below 3:1 contrast on white). The Opus reference is neutral gray.
"""

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "results" / "data"
OUT = ROOT / "results" / "charts"
OUT.mkdir(parents=True, exist_ok=True)

MODEL_COLORS = {
    "Opus 5.5": "#52514e",
    "Qwen3-Coder-Next": "#2a78d6",
    "Qwen3.8-27B": "#eb6834",
    "Qwen3.6-35B-A3B": "#1baf7a",
    "Qwen3.8-Flash-Next": "#eda100",
}
BRIEFS = ["Bonsai", "Lighthouse", "Dashboard", "Windmill"]
INK, MUTED, GRID, SURFACE = "#0b0b0b", "#52514e", "#e6e5e0", "#fcfcfb"

plt.rcParams.update(
    {
        "font.family": "DejaVu Sans",
        "font.size": 10,
        "axes.edgecolor": GRID,
        "axes.labelcolor": MUTED,
        "xtick.color": MUTED,
        "ytick.color": MUTED,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "figure.facecolor": SURFACE,
        "axes.facecolor": SURFACE,
        "savefig.facecolor": SURFACE,
    }
)

runs = json.loads((DATA / "visual_runs.json").read_text())
speed = json.loads((DATA / "speed.json").read_text())


LIVE = "kit v10 + lint rule"  # benchmarked in full on 2026-10-12; the live kit builds on it
SLOTS = 5  # bars per brief panel: Opus, the full-run kit, at most three other models


def quality_vs_time() -> None:
    """Every bonsai run as a dot, colored by model. Only Opus and the full-run kit are labeled: with ~50
    Flash-Next runs between 6 and 8, per-run labels landed on top of each other."""
    rows = [r for r in runs if r["brief"] == "Bonsai"]
    opus = next(r for r in rows if r["model"] == "Opus 5.5")
    fig, ax = plt.subplots(figsize=(9, 5.2), dpi=150)
    ax.grid(axis="y", color=GRID, linewidth=1)
    ax.set_axisbelow(True)
    budget = 2 * opus["minutes"]
    ax.axvline(budget, color=MUTED, linestyle=(0, (4, 4)), linewidth=1)
    ax.text(
        budget + 0.6, 0.2, "time budget (2x Opus)", color=MUTED, fontsize=9, va="bottom"
    )
    ax.axhline(opus["score"], color=MUTED, linestyle=(0, (4, 4)), linewidth=1)
    for model, color in MODEL_COLORS.items():
        pts = [r for r in rows if r["model"] == model]
        if not pts:
            continue
        ax.scatter(
            [r["minutes"] for r in pts],
            [r["score"] for r in pts],
            s=110 if model == "Opus 5.5" else 46,
            color=color,
            edgecolor=SURFACE,
            linewidth=1.2,
            alpha=1 if model == "Opus 5.5" else 0.85,
            zorder=3,
            label=f"{model} ({len(pts)} run{'s' if len(pts) > 1 else ''})"
            if model != "Opus 5.5"
            else "Opus 5.5 (reference)",
        )
    ax.annotate(
        f"Opus 5.5: {opus['score']:.1f} in {opus['minutes']:.0f} min",
        (opus["minutes"], opus["score"]),
        xytext=(10, 6),
        textcoords="offset points",
        fontsize=9,
        color=INK,
    )
    live = sorted((r for r in rows if r["kit"] == LIVE), key=lambda r: r["minutes"])
    ax.scatter(
        [r["minutes"] for r in live],
        [r["score"] for r in live],
        s=130,
        facecolor="none",
        edgecolor=INK,
        linewidth=1.4,
        zorder=4,
        label=f"{LIVE}, circled: "
        + "; ".join(f"{r['score']:.1f} in {r['minutes']:.0f} min" for r in live),
    )
    ax.set_xlim(0, 48)
    ax.set_ylim(-0.4, 10)
    ax.set_xlabel("minutes to finished page")
    ax.set_ylabel("score (1-10, judged by Opus, not blind)")
    ax.set_title(
        "Pixel-art bonsai: every run, quality against time",
        loc="left",
        color=INK,
        fontsize=12,
    )
    ax.legend(
        frameon=False, loc="upper left", bbox_to_anchor=(0, -0.13), ncol=3, fontsize=8.5
    )
    fig.tight_layout()
    fig.savefig(OUT / "bonsai_quality_vs_time.png")
    plt.close(fig)


def best_per_brief() -> None:
    """Per brief: Opus, the full-run kit, and each model's best run over all kit versions. The full list of
    kit versions (30 bars per brief) is in results/data/visual_runs.json and docs/HISTORY.md."""
    briefs = [b for b in BRIEFS if any(r["brief"] == b for r in runs)]
    fig, axes = plt.subplots(2, 2, figsize=(12, 6.6), dpi=150)
    axes = list(axes.flat)
    for ax in axes[len(briefs) :]:
        ax.set_visible(False)
    for ax, brief in zip(axes, briefs, strict=False):
        rows = [r for r in runs if r["brief"] == brief]
        bars = []
        opus = next((r for r in rows if r["model"] == "Opus 5.5"), None)
        if opus:
            bars.append(("Opus 5.5 (reference)", opus))
        live = [r for r in rows if r["kit"] == LIVE]
        if live:
            bars.append(
                (
                    f"Flash-Next, {LIVE}",
                    max(live, key=lambda r: (r["score"], -r["minutes"])),
                )
            )
        for model in [m for m in MODEL_COLORS if m != "Opus 5.5"]:
            mine = [r for r in rows if r["model"] == model]
            if mine:
                b = max(mine, key=lambda r: (r["score"], -r["minutes"]))
                if b["kit"] == LIVE:
                    continue
                short = (
                    model.replace("Qwen3.8-", "")
                    .replace("Qwen3.6-", "")
                    .replace("Qwen3-", "")
                )
                bars.append((f"{short}, best version ({b['kit'].split(',')[0]})", b))
        ys = [SLOTS - 1 - i for i in range(len(bars))]
        ax.barh(
            ys,
            [r["score"] for _, r in bars],
            color=[MODEL_COLORS[r["model"]] for _, r in bars],
            height=0.58,
        )
        for y, (_, r) in zip(ys, bars, strict=True):
            ax.text(
                r["score"] + 0.15,
                y,
                f"{r['score']:.1f} · {r['minutes']:.0f} min",
                va="center",
                fontsize=8.5,
                color=INK,
            )
        ax.set_yticks(ys, [label for label, _ in bars], fontsize=8.5)
        ax.set_xlim(0, 12.5)
        ax.set_ylim(-0.5, SLOTS - 0.5)
        ax.set_xlabel("score (Opus judge, not blind)", fontsize=8.5)
        ax.set_xticks([0, 5, 10])
        ax.grid(axis="x", color=GRID)
        ax.set_axisbelow(True)
        ax.set_title(brief, loc="left", color=INK, fontsize=11)
    fig.suptitle(
        f"Best run per brief: Opus, Flash-Next with {LIVE}, each model's best version (score, minutes)",
        x=0.01,
        ha="left",
        color=INK,
        fontsize=12,
    )
    fig.tight_layout()
    fig.savefig(OUT / "best_per_brief.png")
    plt.close(fig)


def decode_speed() -> None:
    rows = sorted(speed, key=lambda r: r["tok_s"])
    fig, ax = plt.subplots(figsize=(8, 3.2), dpi=150)
    ys = range(len(rows))
    ax.barh(
        list(ys),
        [r["tok_s"] for r in rows],
        color=[MODEL_COLORS[r["model"]] for r in rows],
        height=0.55,
    )
    for y, r in zip(ys, rows, strict=True):
        ax.text(
            r["tok_s"] + 2,
            y,
            f"{r['tok_s']:.1f} tok/s · {r['active_b']}B active"
            + (" · vision" if r["vision"] == "yes" else ""),
            va="center",
            fontsize=8.5,
            color=INK,
        )
    ax.set_yticks(list(ys), [r["model"] for r in rows], fontsize=9)
    ax.set_xlim(0, max(r["tok_s"] for r in rows) * 1.55)
    ax.grid(axis="x", color=GRID)
    ax.set_axisbelow(True)
    ax.set_title(
        "Single-stream decode speed on the DGX Spark",
        loc="left",
        color=INK,
        fontsize=12,
    )
    fig.tight_layout()
    fig.savefig(OUT / "decode_speed.png")
    plt.close(fig)


if __name__ == "__main__":
    quality_vs_time()
    best_per_brief()
    decode_speed()
    print("charts ->", OUT)
