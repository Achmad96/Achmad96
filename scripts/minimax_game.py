#!/usr/bin/env python3
"""Interactive GitHub Profile README Tic-Tac-Toe Arena vs. Minimax AI.

Reads/writes state in game_state.json and updates README.md between
<!-- ARENA_START --> and <!-- ARENA_END --> markers.
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from urllib.parse import urlencode

REPO_SLUG = "Achmad96/Achmad96"
ARENA_START = "<!-- ARENA_START -->"
ARENA_END = "<!-- ARENA_END -->"

WIN_LINES = (
    ((0, 0), (0, 1), (0, 2)),
    ((1, 0), (1, 1), (1, 2)),
    ((2, 0), (2, 1), (2, 2)),
    ((0, 0), (1, 0), (2, 0)),
    ((0, 1), (1, 1), (2, 1)),
    ((0, 2), (1, 2), (2, 2)),
    ((0, 0), (1, 1), (2, 2)),
    ((0, 2), (1, 1), (2, 0)),
)

CELL_LABELS = {
    (0, 0): "A1",
    (0, 1): "B1",
    (0, 2): "C1",
    (1, 0): "A2",
    (1, 1): "B2",
    (1, 2): "C2",
    (2, 0): "A3",
    (2, 1): "B3",
    (2, 2): "C3",
}


def default_state() -> dict:
    return {
        "board": [["" for _ in range(3)] for _ in range(3)],
        "status": "playing",  # playing | ai_win | human_win | draw
        "stats": {
            "games_played": 0,
            "ai_wins": 0,
            "draws": 0,
            "human_wins": 0,
        },
        "last_event": "Arena ready! Click any empty square below to challenge my Minimax AI.",
        "history": [],
    }


def load_state(path: Path) -> dict:
    if not path.exists():
        return default_state()
    data = json.loads(path.read_text(encoding="utf-8"))
    base = default_state()
    base.update(data)
    return base


def save_state(path: Path, state: dict) -> None:
    path.write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")


def sanitize_username(username: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9-]", "", username or "").strip("-")
    return cleaned or "challenger"


def check_winner(board: list[list[str]]) -> str | None:
    for line in WIN_LINES:
        vals = [board[r][c] for r, c in line]
        if vals[0] and vals[0] == vals[1] == vals[2]:
            return vals[0]
    if all(board[r][c] for r in range(3) for c in range(3)):
        return "draw"
    return None


def minimax(
    board: list[list[str]],
    depth: int,
    is_maximizing: bool,
    alpha: int,
    beta: int,
    counter: list[int],
) -> int:
    counter[0] += 1
    result = check_winner(board)
    if result == "O":
        return 10 - depth
    if result == "X":
        return depth - 10
    if result == "draw":
        return 0

    if is_maximizing:
        best = -100
        for r in range(3):
            for c in range(3):
                if not board[r][c]:
                    board[r][c] = "O"
                    score = minimax(board, depth + 1, False, alpha, beta, counter)
                    board[r][c] = ""
                    best = max(best, score)
                    alpha = max(alpha, best)
                    if beta <= alpha:
                        return best
        return best

    best = 100
    for r in range(3):
        for c in range(3):
            if not board[r][c]:
                board[r][c] = "X"
                score = minimax(board, depth + 1, True, alpha, beta, counter)
                board[r][c] = ""
                best = min(best, score)
                beta = min(beta, best)
                if beta <= alpha:
                    return best
    return best


def choose_ai_move(board: list[list[str]]) -> tuple[tuple[int, int] | None, int]:
    best_score = -100
    best_move: tuple[int, int] | None = None
    nodes = [0]

    # Prefer center and corners on equal scores for sharper tactical play.
    preference = [(1, 1), (0, 0), (0, 2), (2, 0), (2, 2), (0, 1), (1, 0), (1, 2), (2, 1)]
    for r, c in preference:
        if not board[r][c]:
            board[r][c] = "O"
            score = minimax(board, 0, False, -100, 100, nodes)
            board[r][c] = ""
            if score > best_score:
                best_score = score
                best_move = (r, c)
    return best_move, nodes[0]


def issue_url(title: str, body: str) -> str:
    params = urlencode({"title": title, "body": body})
    return f"https://github.com/{REPO_SLUG}/issues/new?{params}"


def render_arena(state: dict) -> str:
    board = state["board"]
    status = state["status"]
    stats = state["stats"]

    def render_cell(r: int, c: int) -> str:
        val = board[r][c]
        label = CELL_LABELS[(r, c)]
        if val == "X":
            return "**❌**"
        if val == "O":
            return "**⭕**"
        if status != "playing":
            return "⬜"
        url = issue_url(
            f"game|move|{r},{c}",
            f"Playing move {label} against Achmad's Minimax AI!\n\nJust click **Create** / **Submit new issue** — GitHub Actions will compute the AI's counter-move and update the README automatically.",
        )
        return f"[⬜ {label}]({url})"

    reset_url = issue_url(
        "game|reset",
        "Starting a new Tic-Tac-Toe match against Achmad's Minimax AI!\n\nJust click **Create** / **Submit new issue** to reset the board.",
    )

    status_badge = {
        "playing": "🟢 **Your Turn (`❌`)** — Click any open tile to play",
        "ai_win": "🤖 **Minimax AI Wins!** — Click **New Match** for a rematch",
        "human_win": "🏆 **Challenger Wins!** — Impossible feat unlocked!",
        "draw": "🤝 **Draw!** — Optimal play detected. Click **New Match** to play again",
    }.get(status, "🟢 **Your Turn (`❌`)**")

    lines = [
        ARENA_START,
        "",
        '<div align="center">',
        "",
        f"{status_badge}",
        "",
        "| | **A** | **B** | **C** |",
        "| :---: | :---: | :---: | :---: |",
        f"| **1** | {render_cell(0, 0)} | {render_cell(0, 1)} | {render_cell(0, 2)} |",
        f"| **2** | {render_cell(1, 0)} | {render_cell(1, 1)} | {render_cell(1, 2)} |",
        f"| **3** | {render_cell(2, 0)} | {render_cell(2, 1)} | {render_cell(2, 2)} |",
        "",
        f"> **Arena Log:** {state['last_event']}",
        "",
        f"`Matches: {stats['games_played']}` · `AI Wins: {stats['ai_wins']}` · `Draws: {stats['draws']}` · `Challenger Wins: {stats['human_wins']}` · **[🔄 Start New Match]({reset_url})**",
        "",
        "</div>",
        "",
        ARENA_END,
    ]
    return "\n".join(lines)


def update_readme(readme_path: Path, state: dict) -> None:
    content = readme_path.read_text(encoding="utf-8")
    pattern = re.compile(
        rf"{re.escape(ARENA_START)}.*?{re.escape(ARENA_END)}",
        flags=re.DOTALL,
    )
    rendered = render_arena(state)
    if not pattern.search(content):
        raise ValueError(f"Markers {ARENA_START} .. {ARENA_END} not found in {readme_path}")
    updated = pattern.sub(lambda _: rendered, content, count=1)
    readme_path.write_text(updated, encoding="utf-8")


def process_command(state: dict, command: str, actor: str) -> str:
    user = sanitize_username(actor)
    cmd = (command or "").strip()

    if cmd == "game|reset":
        state["board"] = [["" for _ in range(3)] for _ in range(3)]
        state["status"] = "playing"
        state["history"] = []
        state["last_event"] = f"`@{user}` reset the board. Your move (`❌`)!"
        return f"🔄 Board reset by @{user}! Head back to the [profile README](https://github.com/{REPO_SLUG}) to make the opening move."

    match = re.fullmatch(r"game\|move\|([0-2]),([0-2])", cmd)
    if not match:
        return (
            f"Hi @{user}! Unrecognized arena command `{cmd}`. "
            f"Click a tile on the [profile README](https://github.com/{REPO_SLUG}) to play."
        )

    if state["status"] != "playing":
        return (
            f"Hi @{user}! That match has already ended. "
            f"Click **Start New Match** on the [profile README](https://github.com/{REPO_SLUG}) to play a fresh round!"
        )

    r, c = int(match.group(1)), int(match.group(2))
    board = state["board"]
    if board[r][c]:
        return (
            f"Hi @{user}! Tile **{CELL_LABELS[(r, c)]}** is already occupied. "
            f"Pick an open tile on the [profile README](https://github.com/{REPO_SLUG})!"
        )

    # Apply human move
    board[r][c] = "X"
    human_cell = CELL_LABELS[(r, c)]
    state["history"].append(f"@{user}:{human_cell}")

    outcome = check_winner(board)
    if outcome == "X":
        state["status"] = "human_win"
        state["stats"]["games_played"] += 1
        state["stats"]["human_wins"] += 1
        state["last_event"] = f"🏆 `@{user}` played **{human_cell}** and defeated the Minimax AI!"
        return f"🏆 Incredible move at **{human_cell}**, @{user}! You beat the AI!"
    if outcome == "draw":
        state["status"] = "draw"
        state["stats"]["games_played"] += 1
        state["stats"]["draws"] += 1
        state["last_event"] = f"🤝 `@{user}` played **{human_cell}** — match ended in an optimal draw!"
        return f"🤝 Clean move at **{human_cell}**, @{user}! We reached a draw — optimal play!"

    # AI counter-move using Alpha-Beta Minimax
    ai_move, nodes = choose_ai_move(board)
    assert ai_move is not None
    ar, ac = ai_move
    board[ar][ac] = "O"
    ai_cell = CELL_LABELS[(ar, ac)]
    state["history"].append(f"AI:{ai_cell}")

    outcome = check_winner(board)
    if outcome == "O":
        state["status"] = "ai_win"
        state["stats"]["games_played"] += 1
        state["stats"]["ai_wins"] += 1
        state["last_event"] = (
            f"`@{user}` played **{human_cell}** → Minimax AI countered at **{ai_cell}** "
            f"*(evaluated {nodes} states)* and won!"
        )
        return (
            f"🤖 Nice try, @{user}! You played **{human_cell}**, and my Alpha-Beta Minimax AI "
            f"countered at **{ai_cell}** (evaluating `{nodes}` game states) to win the match! "
            f"Return to the [profile README](https://github.com/{REPO_SLUG}) for a rematch."
        )
    if outcome == "draw":
        state["status"] = "draw"
        state["stats"]["games_played"] += 1
        state["stats"]["draws"] += 1
        state["last_event"] = (
            f"`@{user}` played **{human_cell}** → Minimax AI countered at **{ai_cell}** "
            f"*(evaluated {nodes} states)* — optimal draw!"
        )
        return (
            f"🤝 Well played, @{user}! You played **{human_cell}**, I answered at **{ai_cell}** "
            f"(evaluating `{nodes}` states), and we drew! Rematch on the [profile README](https://github.com/{REPO_SLUG})."
        )

    state["last_event"] = (
        f"`@{user}` played **{human_cell}** → Minimax AI countered at **{ai_cell}** "
        f"*(evaluated {nodes} states)*. Your move!"
    )
    return (
        f"⚔️ Move accepted, @{user}! You took **{human_cell}**; my Alpha-Beta Minimax AI "
        f"countered at **{ai_cell}** (evaluating `{nodes}` game states). "
        f"Check the updated board on the [profile README](https://github.com/{REPO_SLUG})!"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Update GitHub Profile README Minimax Arena")
    parser.add_argument("--state", type=Path, default=Path("game_state.json"))
    parser.add_argument("--readme", type=Path, default=Path("README.md"))
    parser.add_argument("--command", type=str, default="")
    parser.add_argument("--actor", type=str, default="challenger")
    parser.add_argument("--render-only", action="store_true")
    parser.add_argument("--reply-file", type=Path, default=None)
    args = parser.parse_args()

    state = load_state(args.state)
    reply = ""
    if not args.render_only and args.command:
        reply = process_command(state, args.command, args.actor)
    save_state(args.state, state)
    update_readme(args.readme, state)

    if args.reply_file:
        args.reply_file.write_text(reply, encoding="utf-8")
    elif reply:
        print(reply)


if __name__ == "__main__":
    main()
