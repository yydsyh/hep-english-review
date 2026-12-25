"""Flag missing or possibly partial IPA in the site's built-in cards."""
import json
import re
from pathlib import Path

source = (Path(__file__).resolve().parents[1] / "cards.js").read_text(encoding="utf-8")
cards = json.loads(source.split("=", 1)[1].strip().removesuffix(";"))
issues = []
for card in cards:
    ipa = card.get("ipa")
    sounds = re.findall(r"[^\s/‖|]+", ipa) if isinstance(ipa, str) else []
    words = [word for word in card["back"].split() if any(c.isalnum() for c in word)]
    if not sounds or len(sounds) < len(words):
        issues.append(f"#{card['id']} {card['back']} → {ipa!r}")

if issues:
    raise SystemExit("请核对缺失或疑似不完整的音标\n" + "\n".join(issues))
print(f"已检查 {len(cards)} 张内置卡片的音标覆盖情况。")
