"""Render review plots from the private tables, with no source textures."""

import sys
from collections import Counter
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

import native as n
from study import BASE, HOLD, read, zones

TEAL = "#006f69"
GOLD = "#bd652b"
DARK = "#18383c"
GREY = "#596f70"
PAPER = "#faf8f1"
plt.rcParams.update(
    {
        "font.size": 12,
        "axes.titlesize": 14,
        "axes.titleweight": "bold",
        "axes.titlelocation": "left",
        "text.color": DARK,
        "axes.labelcolor": DARK,
        "xtick.color": GREY,
        "ytick.color": DARK,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.edgecolor": "#abbbba",
        "figure.facecolor": PAPER,
        "axes.facecolor": PAPER,
        "savefig.dpi": 120,
    }
)


def make(root):
    data = root / "data"
    out = root / "plots"
    out.mkdir(exist_ok=True)

    def rows(name):
        return read(data / (name + ".csv"))

    def save(fig, name):
        fig.savefig(out / (name + ".png"))
        plt.close(fig)

    panel = {x["ref"][:-2]: x for x in rows("panel") if x["ref"].endswith(".0")}
    vis = {x["ref"][:-2]: x for x in rows("visibility")}
    keys = BASE + HOLD
    fig, axes = plt.subplots(1, 4, figsize=(14, 7.2), sharey=True, layout="constrained")
    yy = np.arange(len(keys))
    for j, (ax, d, k, title, mul) in enumerate(
        zip(
            axes,
            [panel, panel, vis, vis],
            ["per100", "open4", "ink50", "half"],
            [
                "Parts / 100 hexes",
                "Clear past 4 (%)",
                "View ink (%)",
                "Half covered (%)",
            ],
            [1, 100, 100, 100],
        )
    ):
        val = [float(d[i][k]) * mul for i in keys]
        ax.barh(yy, val, color=[TEAL if a in BASE else GOLD for a in keys], height=0.56)
        ax.set_title(title, pad=12)
        ax.axhline(len(BASE) - 0.5, c=GREY, lw=0.8)
        ax.set_yticks(yy, [x.upper() for x in keys])
        ax.set_xlim(0, max(val) * 1.34)
        ax.spines["left"].set_visible(False)
        ax.tick_params(axis="y", length=0, pad=9)
        ax.set_axisbelow(True)
        ax.grid(axis="x", alpha=0.18)
        for i, v in enumerate(val):
            ax.text(
                v + max(val) * 0.025,
                i,
                (f"{v:.2f}" if not j or 0 < v < 1 else f"{v:.1f}"),
                va="center",
                fontsize=10,
            )
    axes[0].invert_yaxis()
    save(fig, "density")
    specs = [
        ("desert1", "grass"),
        ("argarden", "tree"),
        ("modgard", "crop"),
        ("argarden", "bush+tree"),
    ]
    fig, axes = plt.subplots(2, 2, figsize=(13.8, 6.4), layout="constrained")
    for ax, (k, mark) in zip(axes.flat, specs):
        r = [
            x
            for x in rows("conditional" if "+" not in mark else "g")
            if x["ref"] == k + ".0" and x["marks"] == mark
        ]
        x = np.arange(5)
        ax.fill_between(
            x, [float(i["lo"]) for i in r], [float(i["hi"]) for i in r], color="#b9ded3"
        )
        ax.plot(x, [float(i["median"]) for i in r], "--", color=TEAL, lw=1.8)
        ax.plot(x, [float(i["g"]) for i in r], "o-", color=GOLD, lw=2.6)
        ax.set_title(
            k.upper()
            + "   /   "
            + mark.replace("+", " × ")
            + "    ·    "
            + r[0]["a"]
            + (" / " + r[0]["b"] if r[0]["b"] else "")
            + " sites"
        )
        ax.set_xticks(x, ["1", "1–2", "2–4", "4–8", "8–12"])
        ax.set_ylabel("pair correlation g")
        ax.grid(axis="y", alpha=0.22)
        ax.set_ylim(bottom=0)
    save(fig, "dependence")
    fig, axes = plt.subplots(
        1, 2, figsize=(14, 4.4), layout="constrained", width_ratios=[1.6, 1]
    )
    ax = axes[0]
    ss = rows("spacing")
    labels = []
    for i, (k, role) in enumerate(
        [
            ("desert1", "grass"),
            ("desert3", "grass"),
            ("argarden", "tree"),
            ("argarden", "rock"),
            ("argarden", "bush"),
            ("modgard", "bush"),
            ("modgard", "crop"),
            ("gstfarm", "crop"),
        ]
    ):
        row = next(t for t in ss if t["ref"] == k + ".0" and t["role"] == role)
        labels.append(k.upper() + "   " + role + "  (" + row["placed"] + ")")
        lo, mid, hi = [float(row["nn" + p]) for p in ["10", "50", "90"]]
        ax.plot([lo, hi], [i, i], lw=4, c="#8abeb4")
        ax.scatter([mid], [i], s=88, color=TEAL, zorder=3)
        ax.text(mid + 0.16, i - 0.15, f"{mid:.2f}", fontsize=10, va="bottom")
    ax.set_yticks(range(len(labels)), labels)
    ax.set_ylim(len(labels) - 0.4, -0.9)
    ax.set_xlim(left=0)
    ax.grid(axis="x", alpha=0.2)
    ax.set_xlabel("Nearest same-type placement  /  hex steps")
    ax.set_title("10th to 90th percentile   ·   dot at median", pad=14)
    ax = axes[1]
    clusters = rows("clusters")
    for j, which in enumerate([["desert1", "desert2"], ["desert3"]]):
        cc = Counter(int(r["sites"]) for r in clusters if r["ref"][:-2] in which)
        bins = [1, 2, 3, 4, 5]
        ax.bar(
            np.arange(5) + (j - 0.5) * 0.36,
            [cc[v] if v < 5 else sum(c for k, c in cc.items() if k >= 5) for v in bins],
            width=0.36,
            color=[TEAL, GOLD][j],
            label=["DESERT1 + 2", "DESERT3"][j],
        )
    ax.set_xticks(range(5), ["1", "2", "3", "4", "5+"])
    ax.legend(frameon=False)
    ax.set_title("Desert clusters", pad=14)
    ax.set_xlabel("Occupied pins per cluster")
    ax.set_ylabel("Number of clusters")
    save(fig, "spacing")
    paths = rows("directions")
    fig, axes = plt.subplots(1, 2, figsize=(13.8, 4.6), layout="constrained")
    names = ["desert1", "desert2", "desert3", "city1", "modgard", "gstfarm", "vctyctyd"]
    u = np.arange(len(names))
    for ax, mode in zip(axes, ["art", "family"]):
        for j, axis in enumerate("uv"):
            vals = [
                100
                * float(
                    next(
                        x["repeat"]
                        for x in paths
                        if x["ref"] == k + ".0"
                        and x["axis"] == axis
                        and x["plane"] == mode
                    )
                )
                for k in names
            ]
            ax.barh(
                u + (j - 0.5) * 0.33,
                vals,
                0.3,
                color=[TEAL, GOLD][j],
                label=axis.upper() + " axis",
            )
        ax.set_yticks(u, [k.upper() for k in names])
        ax.invert_yaxis()
        ax.set_xlim(0, 100)
        ax.set_xlabel("Matching adjacent pairs (%)")
        ax.grid(axis="x", alpha=0.18)
        ax.legend(loc="upper right", frameon=False)
        ax.set_title(
            "Same " + ("native art file" if mode == "art" else "floor family"), pad=12
        )
    save(fig, "adjacency")
    fig, axes = plt.subplots(1, 3, figsize=(14, 4.8), layout="constrained")
    for ax, k in zip(axes, ["argarden", "desert1", "mountn1"]):
        m = zones(data, k + ".0")
        for name, c in [
            ("margin", "#dfddd2"),
            ("backdrop", "#bea985"),
            ("edge", "#958b72"),
            ("reachable", "#88cbb8"),
            ("face", "#ac4e32"),
            ("roof", "#8b7ea7"),
            ("scroll", "#293e45"),
            ("exit", "#d0832f"),
        ]:
            ok = m[name].copy()
            if name in ["reachable", "face"]:
                ok &= m["core"]
            if name in ["margin", "roof"]:
                ok &= n.grow(m["inside"], 16)
            ax.scatter(
                n.PX[ok],
                n.PY[ok],
                s=14 if k == "mountn1" else 4,
                c=c,
                marker="s",
                linewidths=0,
            )
        ax.invert_yaxis()
        ax.set_aspect("equal")
        ax.set_title(
            k.upper() + "    /    " + str(int(m["core"].sum())) + " core", pad=10
        )
        ax.axis("off")
    save(fig, "envelopes")
    fig, axes = plt.subplots(1, 3, figsize=(14, 4.15), layout="constrained")
    overlay = rows("overlays")
    for ax, k in zip(axes, ["desert1", "desert3", "desert8"]):
        group = [v for v in overlay if v["left"] == k]
        for which, color in [("retained", TEAL), ("added", GOLD)]:
            ids = [int(z["hex"]) for z in group if z["group"] == which]
            ax.scatter(
                n.PX[ids],
                n.PY[ids],
                color=color,
                s=8 if which == "retained" else 12,
                linewidth=0,
            )
        x, y = int(group[0]["x"]), int(group[0]["y"])
        ax.add_patch(
            plt.Rectangle((x, y), 640, 380, fill=False, edgecolor=DARK, lw=1.6)
        )
        ax.set_xlim(2500, 5500)
        ax.set_ylim(1500, -400)
        ax.set_aspect("equal")
        ax.axis("off")
        ax.set_title(k.upper() + "   →   " + group[0]["right"].upper())
    save(fig, "retained")


if __name__ == "__main__":
    make(Path(sys.argv[1]))
