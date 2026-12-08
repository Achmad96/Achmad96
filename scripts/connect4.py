#!/usr/bin/env python3
"""Minimalist GitHub Profile README Connect 4 vs. Alpha-Beta AI.

- Stores match state in game_state.json
- Renders a crisp vector board to assets/connect4.svg
- Updates README.md between <!-- GAME_START --> and <!-- GAME_END -->
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from urllib.parse import urlencode

REPO_SLUG = "Achmad96/Achmad96"
GAME_START = "<!-- GAME_START -->"
GAME_END = "<!-- GAME_END -->"

ROWS = 6
COLS = 7
EMPTY = 0
HUMAN = 1
AI = 2
SEARCH_DEPTH = 5
COL_ORDER = (3, 2, 4, 1, 5, 0, 6)


def default_state() -> dict:
    return {
        "board": [[EMPTY for _ in range(COLS)] for _ in range(ROWS)],
        "status": "playing",  # playing | human_win | ai_win | draw
        "move_count": 0,
        "last_move": None,  # [row, col]
        "winning_cells": [],  # [[r, c], ...]
        "stats": {
            "human_wins": 0,
            "ai_wins": 0,
            "draws": 0,
        },
        "last_event": "Ready — pick a column (1–7) to start.",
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
    return cleaned or "player"


def get_valid_columns(board: list[list[int]]) -> list[int]:
    return [c for c in COL_ORDER if board[0][c] == EMPTY]


def drop_row(board: list[list[int]], col: int) -> int | None:
    for r in range(ROWS - 1, -1, -1):
        if board[r][col] == EMPTY:
            return r
    return None


def find_winning_cells(board: list[list[int]], piece: int) -> list[list[int]]:
    # Horizontal
    for r in range(ROWS):
        for c in range(COLS - 3):
            if all(board[r][c + i] == piece for i in range(4)):
                return [[r, c + i] for i in range(4)]
    # Vertical
    for r in range(ROWS - 3):
        for c in range(COLS):
            if all(board[r + i][c] == piece for i in range(4)):
                return [[r + i, c] for i in range(4)]
    # Positive diagonal
    for r in range(ROWS - 3):
        for c in range(COLS - 3):
            if all(board[r + i][c + i] == piece for i in range(4)):
                return [[r + i, c + i] for i in range(4)]
    # Negative diagonal
    for r in range(3, ROWS):
        for c in range(COLS - 3):
            if all(board[r - i][c + i] == piece for i in range(4)):
                return [[r - i, c + i] for i in range(4)]
    return []


def score_window(window: list[int], piece: int) -> int:
    opp = HUMAN if piece == AI else AI
    p_cnt = window.count(piece)
    o_cnt = window.count(opp)
    e_cnt = window.count(EMPTY)

    if p_cnt == 4:
        return 10000
    if p_cnt == 3 and e_cnt == 1:
        return 12
    if p_cnt == 2 and e_cnt == 2:
        return 3
    if o_cnt == 3 and e_cnt == 1:
        return -15
    if o_cnt == 2 and e_cnt == 2:
        return -2
    return 0


def evaluate_board(board: list[list[int]]) -> int:
    score = 0
    # Center column control
    center = [board[r][COLS // 2] for r in range(ROWS)]
    score += center.count(AI) * 4
    score -= center.count(HUMAN) * 3

    # Horizontal
    for r in range(ROWS):
        for c in range(COLS - 3):
            score += score_window([board[r][c + i] for i in range(4)], AI)
    # Vertical
    for c in range(COLS):
        for r in range(ROWS - 3):
            score += score_window([board[r + i][c] for i in range(4)], AI)
    # Diagonals
    for r in range(ROWS - 3):
        for c in range(COLS - 3):
            score += score_window([board[r + i][c + i] for i in range(4)], AI)
    for r in range(3, ROWS):
        for c in range(COLS - 3):
            score += score_window([board[r - i][c + i] for i in range(4)], AI)

    return score


def alphabeta(
    board: list[list[int]],
    depth: int,
    alpha: int,
    beta: int,
    maximizing: bool,
    nodes: list[int],
) -> tuple[int | None, int]:
    nodes[0] += 1
    valid_cols = get_valid_columns(board)

    if find_winning_cells(board, AI):
        return None, 1_000_000 + depth
    if find_winning_cells(board, HUMAN):
        return None, -1_000_000 - depth
    if not valid_cols:
        return None, 0
    if depth == 0:
        return None, evaluate_board(board)

    if maximizing:
        best_score = -10_000_000
        best_col = valid_cols[0]
        for col in valid_cols:
            row = drop_row(board, col)
            assert row is not None
            board[row][col] = AI
            _, score = alphabeta(board, depth - 1, alpha, beta, False, nodes)
            board[row][col] = EMPTY
            if score > best_score:
                best_score = score
                best_col = col
            alpha = max(alpha, best_score)
            if alpha >= beta:
                break
        return best_col, best_score

    best_score = 10_000_000
    best_col = valid_cols[0]
    for col in valid_cols:
        row = drop_row(board, col)
        assert row is not None
        board[row][col] = HUMAN
        _, score = alphabeta(board, depth - 1, alpha, beta, True, nodes)
        board[row][col] = EMPTY
        if score < best_score:
            best_score = score
            best_col = col
        beta = min(beta, best_score)
        if alpha >= beta:
            break
    return best_col, best_score


def choose_ai_column(board: list[list[int]]) -> tuple[int | None, int]:
    nodes = [0]
    col, _ = alphabeta(board, SEARCH_DEPTH, -10_000_000, 10_000_000, True, nodes)
    return col, nodes[0]


def render_svg(state: dict, svg_path: Path) -> None:
    board = state["board"]
    last_move = tuple(state["last_move"]) if state.get("last_move") else None
    winning = {tuple(cell) for cell in state.get("winning_cells", [])}

    width = 468
    height = 414
    pad_x = 24
    top_y = 54
    pitch = 60
    radius = 21

    elements = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" role="img" aria-label="Connect 4 board">',
        "  <style>",
        '    .label { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }',
        "  </style>",
        f'  <rect x="1" y="1" width="{width - 2}" height="{height - 2}" rx="12" fill="#111318" stroke="#262932" stroke-width="1.5" />',
        # Minimal top legend
        '  <text x="24" y="31" fill="#A1A1AA" font-size="11.5" font-weight="600" letter-spacing="1.2" class="label">CONNECT 4</text>',
        '  <circle cx="340" cy="27" r="5" fill="#14B8A6" />',
        '  <text x="351" y="31" fill="#D4D4D8" font-size="11" class="label">You</text>',
        '  <circle cx="404" cy="27" r="5" fill="#F59E0B" />',
        '  <text x="415" y="31" fill="#D4D4D8" font-size="11" class="label">AI</text>',
        f'  <line x1="24" y1="44" x2="{width - 24}" y2="44" stroke="#20242D" stroke-width="1" />',
    ]

    # Grid cells
    for r in range(ROWS):
        cy = top_y + r * pitch + pitch // 2
        for c in range(COLS):
            cx = pad_x + c * pitch + pitch // 2
            val = board[r][c]
            is_win = (r, c) in winning
            is_last = last_move == (r, c)

            if val == EMPTY:
                elements.append(
                    f'  <circle cx="{cx}" cy="{cy}" r="{radius}" fill="#191D26" stroke="#262B36" stroke-width="1.2" />'
                )
            elif val == HUMAN:
                elements.append(
                    f'  <circle cx="{cx}" cy="{cy}" r="{radius}" fill="#14B8A6" />'
                )
                elements.append(
                    f'  <circle cx="{cx}" cy="{cy}" r="{radius - 5}" fill="none" stroke="#2DD4BF" stroke-width="1.5" opacity="0.65" />'
                )
            else:
                elements.append(
                    f'  <circle cx="{cx}" cy="{cy}" r="{radius}" fill="#F59E0B" />'
                )
                elements.append(
                    f'  <circle cx="{cx}" cy="{cy}" r="{radius - 5}" fill="none" stroke="#FCD34D" stroke-width="1.5" opacity="0.65" />'
                )

            if is_win:
                elements.append(
                    f'  <circle cx="{cx}" cy="{cy}" r="{radius + 2.5}" fill="none" stroke="#FAFAFA" stroke-width="2.5" />'
                )
            elif is_last:
                elements.append(
                    f'  <circle cx="{cx}" cy="{cy}" r="{radius + 2}" fill="none" stroke="#E4E4E7" stroke-width="1.6" stroke-dasharray="4 3" />'
                )

    # Column numbers
    label_y = top_y + ROWS * pitch + 24
    for c in range(COLS):
        cx = pad_x + c * pitch + pitch // 2
        col_full = board[0][c] != EMPTY or state["status"] != "playing"
        fill = "#3F3F46" if col_full else "#A1A1AA"
        elements.append(
            f'  <text x="{cx}" y="{label_y}" text-anchor="middle" fill="{fill}" font-size="12" font-weight="600" class="label">{c + 1}</text>'
        )

    elements.append("</svg>")
    svg_path.parent.mkdir(parents=True, exist_ok=True)
    svg_path.write_text("\n".join(elements) + "\n", encoding="utf-8")


def issue_url(title: str, body: str) -> str:
    params = urlencode({"title": title, "body": body})
    return f"https://github.com/{REPO_SLUG}/issues/new?{params}"


def render_markdown_block(state: dict) -> str:
    board = state["board"]
    status = state["status"]
    stats = state["stats"]
    move_count = state["move_count"]

    img_src = (
        f"./assets/connect4.svg?v={move_count}"
        if move_count > 0
        else "./assets/connect4.svg"
    )

    col_cells = []
    for c in range(COLS):
        col_num = c + 1
        if status == "playing" and board[0][c] == EMPTY:
            url = issue_url(
                f"c4|drop|{col_num}",
                f"Dropping a disc in column {col_num}.\n\nClick **Create** / **Submit new issue** — GitHub Actions will compute the AI reply and update the board.",
            )
            col_cells.append(f"[**{col_num}**]({url})")
        else:
            col_cells.append(f"~~{col_num}~~")

    reset_url = issue_url(
        "c4|reset",
        "Resetting the Connect 4 board for a new game.\n\nClick **Create** / **Submit new issue** to start fresh.",
    )

    lines = [
        GAME_START,
        "",
        '<div align="center">',
        "",
        f'<img src="{img_src}" alt="Connect 4 board" width="440" />',
        "",
        f"Drop column: &nbsp; {' &nbsp;·&nbsp; '.join(col_cells)} &nbsp;&nbsp;|&nbsp;&nbsp; [New game]({reset_url})",
        "",
        f"<sub>{state['last_event']} &nbsp;·&nbsp; Record: {stats['human_wins']} you / {stats['ai_wins']} AI / {stats['draws']} draws</sub>",
        "",
        "</div>",
        "",
        GAME_END,
    ]
    return "\n".join(lines)


def update_readme(readme_path: Path, state: dict) -> None:
    content = readme_path.read_text(encoding="utf-8")
    pattern = re.compile(
        rf"{re.escape(GAME_START)}.*?{re.escape(GAME_END)}",
        flags=re.DOTALL,
    )
    rendered = render_markdown_block(state)
    if not pattern.search(content):
        raise ValueError(f"Markers {GAME_START} .. {GAME_END} not found in {readme_path}")
    updated = pattern.sub(lambda _: rendered, content, count=1)
    readme_path.write_text(updated, encoding="utf-8")


def process_command(state: dict, command: str, actor: str) -> str:
    user = sanitize_username(actor)
    cmd = (command or "").strip()

    if cmd == "c4|reset":
        state["board"] = [[EMPTY for _ in range(COLS)] for _ in range(ROWS)]
        state["status"] = "playing"
        state["last_move"] = None
        state["winning_cells"] = []
        state["move_count"] += 1
        state["last_event"] = f"Board reset by @{user}. Your move."
        return f"Board reset by @{user}. Head back to https://github.com/{REPO_SLUG} to play."

    match = re.fullmatch(r"c4\|drop\|([1-7])", cmd)
    if not match:
        return f"Unrecognized command `{cmd}`. Pick a column on https://github.com/{REPO_SLUG}."

    if state["status"] != "playing":
        return f"This game has already finished. Click **New game** on https://github.com/{REPO_SLUG} to start another."

    col = int(match.group(1)) - 1
    board = state["board"]
    row = drop_row(board, col)
    if row is None:
        return f"Column {col + 1} is full, @{user}. Pick another column on https://github.com/{REPO_SLUG}."

    # Human move
    board[row][col] = HUMAN
    state["move_count"] += 1
    state["last_move"] = [row, col]

    win_cells = find_winning_cells(board, HUMAN)
    if win_cells:
        state["status"] = "human_win"
        state["winning_cells"] = win_cells
        state["stats"]["human_wins"] += 1
        state["last_event"] = f"@{user} played col {col + 1} and beat the AI."
        return f"Nice win, @{user}! Dropping in column {col + 1} connected four. Check https://github.com/{REPO_SLUG}."

    if not get_valid_columns(board):
        state["status"] = "draw"
        state["stats"]["draws"] += 1
        state["last_event"] = f"@{user} played col {col + 1} — game ended in a draw."
        return f"Draw! Column {col + 1} filled the board. Start a rematch on https://github.com/{REPO_SLUG}."

    # AI move
    ai_col, nodes = choose_ai_column(board)
    assert ai_col is not None
    ai_row = drop_row(board, ai_col)
    assert ai_row is not None
    board[ai_row][ai_col] = AI
    state["move_count"] += 1
    state["last_move"] = [ai_row, ai_col]

    ai_win = find_winning_cells(board, AI)
    if ai_win:
        state["status"] = "ai_win"
        state["winning_cells"] = ai_win
        state["stats"]["ai_wins"] += 1
        state["last_event"] = (
            f"@{user} played col {col + 1}; AI answered col {ai_col + 1} ({nodes:,} nodes) and won."
        )
        return (
            f"You dropped in column {col + 1}; the AI replied in column {ai_col + 1} "
            f"(evaluated {nodes:,} positions) and connected four. Rematch at https://github.com/{REPO_SLUG}."
        )

    if not get_valid_columns(board):
        state["status"] = "draw"
        state["stats"]["draws"] += 1
        state["last_event"] = (
            f"@{user} played col {col + 1}; AI answered col {ai_col + 1} — draw."
        )
        return f"You played column {col + 1}; AI replied column {ai_col + 1} — draw! https://github.com/{REPO_SLUG}"

    state["last_event"] = (
        f"@{user} played col {col + 1} → AI replied col {ai_col + 1} ({nodes:,} nodes evaluated)."
    )
    return (
        f"Move recorded: you dropped in column {col + 1}, AI replied in column {ai_col + 1} "
        f"(depth-{SEARCH_DEPTH} alpha-beta, {nodes:,} nodes). Updated board: https://github.com/{REPO_SLUG}"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Update GitHub Profile Connect 4 game")
    parser.add_argument("--state", type=Path, default=Path("game_state.json"))
    parser.add_argument("--readme", type=Path, default=Path("README.md"))
    parser.add_argument("--svg", type=Path, default=Path("assets/connect4.svg"))
    parser.add_argument("--command", type=str, default="")
    parser.add_argument("--actor", type=str, default="player")
    parser.add_argument("--render-only", action="store_true")
    parser.add_argument("--reply-file", type=Path, default=None)
    args = parser.parse_args()

    state = load_state(args.state)
    reply = ""
    if not args.render_only and args.command:
        reply = process_command(state, args.command, args.actor)

    save_state(args.state, state)
    render_svg(state, args.svg)
    update_readme(args.readme, state)

    if args.reply_file:
        args.reply_file.write_text(reply, encoding="utf-8")
    elif reply:
        print(reply)


if __name__ == "__main__":
    main()
