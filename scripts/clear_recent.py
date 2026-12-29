#!/usr/bin/env python3
"""archive ページの「最近の記事」セクションを空にする。

index.html の「最近の記事」は build_recent.py が `archive/{file}` 形式のリンクで埋める。
その index.html を archive/ へコピーすると、リンクが /archive/archive/... を指して切れる。
archive ページではこのセクションを使わないので、マーカーの間を空にする。

- `<!-- recent:start -->` の行と、その後ろの `<!-- recent:end -->` の行の間だけを消す
- マーカー行そのものは残す
- 開始・終了のどちらかが無い、または同じ行にある場合は何も変えない（ページの残りを消さないため）
- 処理後もセクションの中身が残る場合は、切れたリンクを黙って公開しないよう exit 1 で知らせる
"""

import re
import sys
from pathlib import Path

SECTION = re.compile(
    r"^([ \t]*<!-- recent:start -->[ \t]*\n).*?^([ \t]*<!-- recent:end -->)",
    re.DOTALL | re.MULTILINE,
)

LEFTOVER = '<section class="section recent-articles">'


def clear(text: str) -> str:
    return SECTION.sub(r"\1\2", text, count=1)


def main() -> None:
    if len(sys.argv) != 2:
        print("usage: clear_recent.py <archive page>", file=sys.stderr)
        sys.exit(2)
    path = Path(sys.argv[1])
    text = path.read_text(encoding="utf-8")
    new_text = clear(text)
    if new_text != text:
        path.write_text(new_text, encoding="utf-8")
        print(f"OK: {path} の最近の記事セクションを空にした")
    else:
        print(f"OK: {path} は変更なし")
    if LEFTOVER in new_text:
        print(
            f"::error::{path} に最近の記事セクションが残っている。"
            "recent:start と recent:end のマーカー行を確かめ、セクションを手で消すこと",
            file=sys.stderr,
        )
        sys.exit(1)


if __name__ == "__main__":
    main()
