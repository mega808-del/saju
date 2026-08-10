#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
이성효의 명리학 — PWA 아이콘 PNG 생성기
========================================
icon.svg 와 동일한 디자인(어두운 네이비 배경 + 금색 링 + 음양태극)을
Python 표준 라이브러리만으로 icon-192.png / icon-512.png 로 생성합니다.

실행 방법 (이 프로젝트 폴더에서):
    python make_icons.py

생성 파일:
    icon-192.png
    icon-512.png
"""
import math
import os
import struct
import zlib

# ─── 색상 (styles.css :root 와 동일 계열) ───
BG = (10, 10, 26)        # #0a0a1a (어두운 네이비)
GOLD = (241, 196, 15)    # #f1c40f (밝은 금색)
RING = (201, 169, 108)   # #c9a96c (차분한 금색 링)


def write_png(path, width, height, pixels):
    """RGBA 픽셀 리스트 -> PNG 파일 (표준 라이브러리만 사용)"""
    def chunk(typ, data):
        return (struct.pack(">I", len(data)) + typ + data
                + struct.pack(">I", zlib.crc32(typ + data) & 0xFFFFFFFF))

    raw = bytearray()
    for y in range(height):
        raw.append(0)  # 필터: None
        for x in range(width):
            r, g, b, a = pixels[y * width + x]
            raw += bytes((r, g, b, a))

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)
    print("생성됨:", path)


def sample_color(px, py, S):
    """한 픽셀(좌표 px,py)의 색을 결정 (반환: RGBA 튜플)"""
    cx = cy = S / 2.0
    R = 0.32 * S          # 음양태극 반지름
    ring_r = 0.38 * S     # 금색 링 반지름
    ring_w = 0.045 * S    # 금색 링 두께
    round_r = 0.22 * S    # 라운드 모서리 반지름

    # ── 음양태극 (좌표 중심 기준) ──
    dx = px - cx
    dy = py - cy
    d = math.hypot(dx, dy)

    r, g, b = BG
    if d <= R:
        left = px < cx
        upper = math.hypot(px - cx, py - (cy - R / 2.0)) <= R / 2.0
        lower = math.hypot(px - cx, py - (cy + R / 2.0)) <= R / 2.0
        dot_u = math.hypot(px - cx, py - (cy - R / 2.0)) <= R / 6.0
        dot_l = math.hypot(px - cx, py - (cy + R / 2.0)) <= R / 6.0
        if not left or lower:
            r, g, b = GOLD       # 오른쪽 절반 + 아래 렌즈
        if upper:
            r, g, b = BG         # 위 렌즈
        if dot_u:
            r, g, b = GOLD
        if dot_l:
            r, g, b = BG

    # ── 금색 링 (바깥쪽) ──
    if abs(d - ring_r) <= ring_w / 2.0:
        r, g, b = RING

    # ── 라운드 모서리 투명 처리 (배경 밖은 투명) ──
    hw = S / 2.0 - round_r
    cx0, cy0 = cx - hw, cy - hw
    cx1, cy1 = cx + hw, cy + hw
    qx = max(cx0 - px, px - cx1, 0.0)
    qy = max(cy0 - py, py - cy1, 0.0)
    dist = math.hypot(qx, qy) - round_r
    alpha = 1.0
    if dist > 0.0:
        alpha = 0.0
    elif dist > -1.0:
        alpha = 1.0 + dist  # 1픽셀 경계 부드럽게
    return (r, g, b, max(0, min(1, alpha)))


def render(size):
    """size x size RGBA 픽셀 배열 생성 (3x3 슈퍼샘플링)"""
    pixels = []
    for y in range(size):
        for x in range(size):
            ar = ag = ab = aa = 0
            for sy in range(3):
                for sx in range(3):
                    px = x + (sx + 0.5) / 3.0
                    py = y + (sy + 0.5) / 3.0
                    r, g, b, a = sample_color(px, py, float(size))
                    ar += r * a
                    ag += g * a
                    ab += b * a
                    aa += a
            n = aa or 1.0
            # 알파: 9개 서브픽셀 알파(각 0~1)의 평균 → 0~255 바이트로 환산
            pixels.append((int(ar / n), int(ag / n), int(ab / n), int(round(aa / 9.0 * 255))))
    return pixels


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    for size in (192, 512):
        print(f"{size}x{size} 렌더링 중...")
        pixels = render(size)
        write_png(os.path.join(here, f"icon-{size}.png"), size, size, pixels)
    print("완료! icon-192.png / icon-512.png 가 생성되었습니다.")


if __name__ == "__main__":
    main()
