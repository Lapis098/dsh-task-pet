#!/usr/bin/env python3
"""Render the README banner, demo GIF and static preview from the bundled pack.

Requires Pillow and the macOS system fonts. Run from the repository root:
    python3 scripts/make_assets.py
"""
from __future__ import annotations

import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SPRITE = ROOT / "app" / "resources" / "pack" / "sprite.png"
OUT = ROOT / "assets"
OUT.mkdir(exist_ok=True)

PACK = json.loads((ROOT / "app" / "resources" / "pack" / "pet.json").read_text(encoding="utf-8"))
CELL_W, CELL_H = int(PACK["cellWidth"]), int(PACK["cellHeight"])
COLS, ROWS = int(PACK.get("columns", 8)), int(PACK.get("rows", 9))

FONT_ZH = "/System/Library/Fonts/Hiragino Sans GB.ttc"
FONT_EN = "/System/Library/Fonts/HelveticaNeue.ttc"
FONT_MONO = "/System/Library/Fonts/SFNSMono.ttf"


def zh(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_ZH, size, index=2 if bold else 0)


def en(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_EN, size, index=1 if bold else 0)


def mono(size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_MONO, size)


# Animation rows follow the Codex/Petdex 8x9 atlas contract.
IDLE = (0, [280, 110, 110, 140, 140, 320])
RUN_LEFT = (2, [120, 120, 120, 120, 120, 120, 120, 220])
WAVING = (3, [140, 140, 140, 280])
RUNNING = (7, [120, 120, 120, 120, 120, 220])


def frame_for(anim, ms: float):
    row, durations = anim
    local = ms % sum(durations)
    for index, duration in enumerate(durations):
        if local < duration:
            return row, index
        local -= duration
    return row, len(durations) - 1


class Sprite:
    def __init__(self):
        self.sheet = Image.open(SPRITE).convert("RGBA")

    def cell(self, row: int, col: int) -> Image.Image:
        return self.sheet.crop((col * CELL_W, row * CELL_H, (col + 1) * CELL_W, (row + 1) * CELL_H))

    def frame(self, anim, ms: float, scale: float) -> Image.Image:
        row, col = frame_for(anim, ms)
        cell = self.cell(row, col)
        if scale == 1:
            return cell
        return cell.resize((round(CELL_W * scale), round(CELL_H * scale)), Image.LANCZOS)


SPRITE_IMG = Sprite()


def vertical_gradient(w: int, h: int, top: tuple[int, int, int], bottom: tuple[int, int, int]) -> Image.Image:
    base = Image.new("RGB", (w, h))
    pixels = base.load()
    for y in range(h):
        t = y / max(1, h - 1)
        color = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        for x in range(w):
            pixels[x, y] = color
    return base


def add_glow(base: Image.Image, center, radius, color, strength=70):
    glow = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(glow)
    cx, cy = center
    steps = 14
    for i in range(steps, 0, -1):
        r = radius * i / steps
        alpha = round(strength * (1 - i / steps) ** 2)
        d.ellipse((cx - r, cy - r * 0.72, cx + r, cy + r * 0.72), fill=(*color, alpha))
    glow = glow.filter(ImageFilter.GaussianBlur(radius // 6))
    return Image.alpha_composite(base.convert("RGBA"), glow)


def dotted_grid(w: int, h: int, step=32, color=(255, 255, 255, 14)) -> Image.Image:
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for y in range(step // 2, h, step):
        for x in range(step // 2, w, step):
            d.ellipse((x - 1, y - 1, x + 1, y + 1), fill=color)
    return layer


def wrap(text: str, font: ImageFont.FreeTypeFont, max_width: int) -> list[str]:
    lines, current = [], ""
    for char in text:
        trial = current + char
        if font.getlength(trial) <= max_width or not current:
            current = trial
        else:
            lines.append(current)
            current = char
    if current:
        lines.append(current)
    return lines


def draw_bubble(img: Image.Image, x: int, y: int, width: int, text: str, *, fade: float = 1.0, body_size: int = 25, meta: str = "") -> int:
    body = zh(body_size)
    title_font = en(20, bold=True)
    pad = 24
    lines = wrap(text, body, width - pad * 2 - 10)
    # Avoid a lone closing bracket/particle on the next line.
    for i in range(1, len(lines)):
        if lines[i] and lines[i][0] in "」』）】、，。！？":
            lines[i - 1] += lines[i][0]
            lines[i] = lines[i][1:]
    lines = [line for line in lines if line]
    line_h = body_size + 12
    meta_h = 26 if meta else 0
    height = pad + 28 + 12 + line_h * len(lines) + meta_h + 18
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    radius = 22
    # soft shadow
    shadow = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((x + 2, y + 8, x + width + 2, y + height + 8), radius, fill=(15, 23, 42, 55))
    shadow = shadow.filter(ImageFilter.GaussianBlur(12))
    img.alpha_composite(Image.blend(Image.new("RGBA", img.size, (0, 0, 0, 0)), shadow, fade))

    d.rounded_rectangle((x, y, x + width, y + height), radius, fill=(255, 255, 255, 252), outline=(229, 231, 235, 255), width=2)
    d.ellipse((x + pad, y + pad + 6, x + pad + 12, y + pad + 18), fill=(37, 99, 235, 255))
    d.text((x + pad + 24, y + pad + 1), "DeepSeek", font=title_font, fill=(107, 114, 128, 255))
    for i, line in enumerate(lines):
        d.text((x + pad, y + pad + 40 + i * line_h), line, font=body, fill=(17, 24, 39, 255))
    if meta:
        d.text((x + pad, y + pad + 40 + line_h * len(lines) + 3), meta, font=zh(17), fill=(107, 114, 128, 255))
    layer.putalpha(Image.eval(Image.alpha_composite(Image.new("RGBA", img.size, (0, 0, 0, 0)), layer).getchannel("A"), lambda a: round(a * fade)))
    img.alpha_composite(layer)
    return height


def draw_pet(img: Image.Image, anim, ms: float, x: int, y: int, scale: float):
    frame = SPRITE_IMG.frame(anim, ms, scale)
    # soft drop shadow
    shadow = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(shadow)
    w, h = frame.size
    d.ellipse((x + w * 0.18, y + h * 0.9, x + w * 0.82, y + h * 0.99), fill=(15, 23, 42, 48))
    shadow = shadow.filter(ImageFilter.GaussianBlur(12))
    img.alpha_composite(shadow)
    img.alpha_composite(frame, (x, y))


def draw_cursor(img: Image.Image, x: int, y: int, opacity: float = 1.0):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    pts = [(0, 0), (0, 26), (7, 20), (12, 32), (17, 30), (12, 18), (21, 18)]
    pts = [(x + px, y + py) for px, py in pts]
    d.polygon(pts, fill=(255, 255, 255, 255), outline=(15, 23, 42, 255))
    d.line(pts + [pts[0]], fill=(15, 23, 42, 255), width=2)
    if opacity < 1:
        layer.putalpha(Image.eval(layer.getchannel("A"), lambda a: round(a * opacity)))
    img.alpha_composite(layer)


def base_scene(w: int, h: int) -> Image.Image:
    # Clean, light background: readable first, decoration second.
    bg = vertical_gradient(w, h, (248, 250, 252), (255, 255, 255))
    return bg.convert("RGBA")


def has_cjk(text: str) -> bool:
    return any("\u4e00" <= ch <= "\u9fff" or "\u3000" <= ch <= "\u303f" or "\uff00" <= ch <= "\uffef" for ch in text)


def draw_code_window(img: Image.Image, x: int, y: int, w: int, h: int, lines: list[str], title: str = "dsh-task-pet — DSH"):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle((x, y, x + w, y + h), 16, fill=(255, 255, 255, 250), outline=(229, 231, 235, 255), width=2)
    d.rounded_rectangle((x, y, x + w, y + 42), 16, fill=(248, 250, 252, 255))
    d.rectangle((x, y + 28, x + w, y + 42), fill=(248, 250, 252, 255))
    for i, color in enumerate([(255, 95, 86), (255, 189, 46), (39, 201, 63)]):
        d.ellipse((x + 18 + i * 20, y + 15, x + 30 + i * 20, y + 27), fill=color)
    title_font = zh(16, bold=True) if has_cjk(title) else mono(16)
    d.text((x + 86, y + 10), title, font=title_font, fill=(107, 114, 128, 255))
    code_font = mono(17)
    for i, line in enumerate(lines):
        yy = y + 60 + i * 27
        number = f"{i + 1:>2}"
        line_font = zh(16) if has_cjk(line) else code_font
        d.text((x + 20, yy), number, font=code_font, fill=(156, 163, 175, 255))
        color = (55, 65, 81, 255)
        if line.strip().startswith("//"):
            color = (148, 163, 184, 255)
        elif line.strip().startswith("+"):
            color = (5, 150, 105, 255)
        elif "正在处理" in line:
            color = (37, 99, 235, 255)
        d.text((x + 56, yy), line, font=line_font, fill=color)
    img.alpha_composite(layer)


def tag(img: Image.Image, x: int, y: int, text: str, *, fg=(29, 78, 216), bg=(239, 246, 255), border=(191, 219, 254), pad_x=11, pad_y=6):
    d = ImageDraw.Draw(img)
    f = zh(17)
    w = round(f.getlength(text)) + pad_x * 2
    h = 34
    d.rounded_rectangle((x, y, x + w, y + h), 17, fill=(*bg, 255), outline=(*border, 255), width=1)
    d.text((x + pad_x, y + pad_y - 1), text, font=f, fill=fg)
    return w


def make_banner():
    w, h = 1280, 640
    img = base_scene(w, h)
    d = ImageDraw.Draw(img)
    # Brand line
    d.text((72, 64), "DeepSeek Harness", font=en(22, bold=True), fill=(37, 99, 235, 255))
    d.text((72, 126), "DSH Task Pet", font=en(92, bold=True), fill=(17, 24, 39, 255))
    d.text((74, 234), "会看你正在做什么的 macOS 桌宠", font=zh(40, bold=True), fill=(31, 41, 55, 255))
    d.text((74, 300), "任务运行时显示当前任务并计时，完成后提醒；拖动播放奔跑动画，", font=zh(20), fill=(75, 85, 99, 255))
    d.text((74, 334), "松手即停、零惯性；大小可调，最近完成也会记下来。", font=zh(20), fill=(75, 85, 99, 255))
    x = 74
    for label in ["任务气泡", "任务计时", "拖动动画", "零惯性", "自由缩放", "完成记录"]:
        x += tag(img, x, 400, label) + 8
    d.text((74, 506), "github.com/Lapis098/dsh-task-pet", font=mono(22), fill=(37, 99, 235, 255))
    d.text((74, 548), "macOS 13+  ·  DSH 插件  ·  Swift + AppKit  ·  MIT", font=zh(19), fill=(107, 114, 128, 255))

    # Right-side showcase card
    card = (760, 64, 1216, 576)
    card_layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    cd = ImageDraw.Draw(card_layer)
    cd.rounded_rectangle((card[0] + 4, card[1] + 12, card[2] + 4, card[3] + 12), 36, fill=(15, 23, 42, 45))
    cd = cd.filter(ImageFilter.GaussianBlur(18)) if False else cd
    img.alpha_composite(card_layer.filter(ImageFilter.GaussianBlur(16)))
    cd = ImageDraw.Draw(img)
    cd.rounded_rectangle(card, 36, fill=(248, 250, 252, 255), outline=(229, 231, 235, 255), width=2)
    # bubble in card
    draw_bubble(img, 800, 96, 404, "正在处理「做发布页」", body_size=22, meta="已用时 00:12")
    draw_pet(img, RUNNING, 340, 918, 246, 1.62)
    img.convert("RGB").save(OUT / "banner.png", optimize=True)
    print("wrote", OUT / "banner.png")


def render_demo_frame(t: float) -> Image.Image:
    w, h = 800, 500
    img = base_scene(w, h)
    draw_code_window(img, 40, 62, 250, 352, [
        "// DSH task",
        "任务：做发布页",
        "状态：运行中",
        "",
        "+ bubble: show task",
        "+ drag: run anim",
        "+ release: stop",
        "+ resize: 40-150%",
    ], "DSH — 正在运行")
    # timing
    if t < 1.2:
        phase, pet_x, anim, bubble, bfade = "running", 500, RUNNING, "正在处理「做发布页」", 1.0
        ms = t * 1000
        cursor = None
    elif t < 2.6:
        k = (t - 1.2) / 1.4
        eased = k * k * (3 - 2 * k)
        phase, pet_x, anim, bubble, bfade = "drag", round(500 - 120 * eased), RUN_LEFT, "正在处理「做发布页」", 1.0
        ms = (t - 1.2) * 1000
        cursor = (pet_x + 132, 212)
    elif t < 3.2:
        phase, pet_x, anim, bubble, bfade = "running", 380, RUNNING, "正在处理「做发布页」", 1.0
        ms = t * 1000
        cursor = None
    elif t < 5.6:
        phase, pet_x, anim, bubble, bfade = "complete", 380, WAVING, "「做发布页」这一轮结束啦！", 1.0
        ms = (t - 3.2) * 1000
        cursor = None
    else:
        phase, pet_x, anim, bubble, bfade = "idle", 380, IDLE, "", 0.0
        ms = (t - 5.6) * 1000
        cursor = None
    pet_y = 168
    if bfade > 0:
        bx = max(20, min(800 - 360 - 20, pet_x + 117 - 180))
        meta = ""
        if phase in ("running", "drag"):
            meta = f"已用时 00:{12 + int(t):02d}"
        elif phase == "complete":
            meta = "用时 00:15"
        draw_bubble(img, bx, 26, 360, bubble, fade=bfade, body_size=23, meta=meta)
    draw_pet(img, anim, ms, pet_x, pet_y, 1.5)
    if cursor:
        draw_cursor(img, *cursor)
    d = ImageDraw.Draw(img)
    if phase == "drag":
        d.rounded_rectangle((40, 438, 360, 476), 12, fill=(255, 255, 255, 255), outline=(191, 219, 254, 255), width=1)
        d.text((58, 446), "拖动中：播放奔跑动画，松手即停", font=zh(19), fill=(29, 78, 216, 255))
    elif phase == "complete":
        d.rounded_rectangle((40, 438, 286, 476), 12, fill=(240, 253, 244, 255), outline=(167, 243, 208, 255), width=1)
        d.text((58, 446), "完成后：挥手 + 完成提示", font=zh(19), fill=(5, 150, 105, 255))
    else:
        d.rounded_rectangle((40, 438, 292, 476), 12, fill=(255, 255, 255, 255), outline=(229, 231, 235, 255), width=1)
        d.text((58, 446), "任务进行中：气泡显示当前任务", font=zh(19), fill=(75, 85, 99, 255))
    # top-left label
    d.text((40, 26), "DSH Task Pet · demo", font=mono(16), fill=(107, 114, 128, 255))
    return img.convert("RGB")


def make_demo_gif():
    fps = 15
    duration = 6.8
    frames = [render_demo_frame(i / fps) for i in range(round(duration * fps))]
    palette_frames = [f.quantize(colors=200, method=Image.MEDIANCUT, dither=Image.FLOYDSTEINBERG) for f in frames]
    palette_frames[0].save(
        OUT / "demo.gif",
        save_all=True,
        append_images=palette_frames[1:],
        duration=round(1000 / fps),
        loop=0,
        optimize=False,
        disposal=2,
    )
    print("wrote", OUT / "demo.gif")


def render_resize_frame(t: float) -> Image.Image:
    w, h = 720, 460
    img = base_scene(w, h)
    draw_code_window(img, 36, 54, 250, 330, [
        "// resize",
        "Option + 滚轮",
        "40% – 150%",
        "位置记忆",
        "大小记忆",
        "高 DPI 清晰",
    ], "DSH — 缩放")
    # smooth scale cycle: 0.75 -> 1.25 -> 0.75
    cycle = (t % 4.2) / 4.2
    if cycle < 0.35:
        k = cycle / 0.35
        scale = 0.75 + 0.5 * (k * k * (3 - 2 * k))
    elif cycle < 0.65:
        scale = 1.25
    elif cycle < 0.92:
        k = (cycle - 0.65) / 0.27
        scale = 1.25 - 0.5 * (k * k * (3 - 2 * k))
    else:
        scale = 0.75
    pet_w = round(CELL_W * scale)
    pet_h = round(CELL_H * scale)
    pet_x = 610 - pet_w
    pet_y = 472 - pet_h
    draw_bubble(img, 392, 36, 286, "正在处理「调整桌宠大小」", body_size=24, meta="已用时 00:12")
    draw_pet(img, RUNNING, t * 1000, pet_x, pet_y, scale)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((36, 400, 300, 438), 12, fill=(255, 255, 255, 255), outline=(229, 231, 235, 255), width=1)
    d.text((54, 408), f"当前大小：{round(scale * 100)}%", font=zh(19), fill=(55, 65, 81, 255))
    d.text((508, 22), "Option/Cmd + 滚轮缩放", font=zh(16), fill=(107, 114, 128, 255))
    return img.convert("RGB")


def make_resize_gif():
    fps = 12
    duration = 4.2
    frames = [render_resize_frame(i / fps) for i in range(round(duration * fps))]
    p = [f.quantize(colors=180, method=Image.MEDIANCUT, dither=Image.FLOYDSTEINBERG) for f in frames]
    p[0].save(OUT / "resize.gif", save_all=True, append_images=p[1:], duration=round(1000 / fps), loop=0, optimize=False, disposal=2)
    print("wrote", OUT / "resize.gif")


def make_screenshot():
    w, h = 1200, 750
    img = base_scene(w, h)
    draw_code_window(img, 62, 84, 470, 492, [
        "// DeepSeek Harness session",
        "task: 给桌宠项目做 GitHub 发布页",
        "",
        "> 整理 README 与演示动图",
        "> 检查安装步骤与授权说明",
        "> 上传到 GitHub 并验证页面",
        "",
        "+ 正在处理「做 GitHub 发布页」",
    ], "DeepSeek Harness")
    draw_bubble(img, 662, 108, 448, "正在处理「做 GitHub 发布页」", meta="已用时 00:12")
    draw_pet(img, RUNNING, 1500, 800, 338, 2.0)
    d = ImageDraw.Draw(img)
    d.text((62, 650), "任务运行时，气泡持续显示你当前在做什么", font=zh(26), fill=(17, 24, 39, 255))
    d.text((62, 692), "拖动播放左右奔跑动画，松手即停，不会被甩飞", font=zh(20), fill=(107, 114, 128, 255))
    img.convert("RGB").save(OUT / "screenshot.png", optimize=True)
    print("wrote", OUT / "screenshot.png")


if __name__ == "__main__":
    make_banner()
    make_demo_gif()
    make_resize_gif()
    make_screenshot()
