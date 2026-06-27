import { createCanvas, loadImage } from "@napi-rs/canvas";
import moment from "moment-timezone";
import * as https from "https";
import * as http from "http";
import * as fs from "fs";
import * as path from "path";

const PROJECT_ROOT = process.cwd();

const LEVELS = [
    { level: 1, months: 0,  color: "#BE7AB7", glow: "#BE7AB7", emoji: "boost_level_1" },
    { level: 2, months: 2,  color: "#C97FC2", glow: "#C97FC2", emoji: "boost_level_2" },
    { level: 3, months: 3,  color: "#D485CE", glow: "#D485CE", emoji: "boost_level_3" },
    { level: 4, months: 6,  color: "#E08BD9", glow: "#E08BD9", emoji: "boost_level_4" },
    { level: 5, months: 9,  color: "#EB91E5", glow: "#EB91E5", emoji: "boost_level_5" },
    { level: 6, months: 12, color: "#F598F0", glow: "#F598F0", emoji: "boost_level_6" },
    { level: 7, months: 15, color: "#FF9FFB", glow: "#FF9FFB", emoji: "boost_level_7" },
    { level: 8, months: 18, color: "#FFA6FF", glow: "#FFA6FF", emoji: "boost_level_8" },
    { level: 9, months: 24, color: "#FFADFF", glow: "#FFADFF", emoji: "boost_level_9" },
];

const badgeCache = new Map<string, any>();

async function loadBadge(emojiName: string): Promise<any | null> {
    if (badgeCache.has(emojiName)) return badgeCache.get(emojiName);
    try {
        const buf = fs.readFileSync(path.join(PROJECT_ROOT, "emojis", `${emojiName}.png`));
        const img = await loadImage(buf);
        badgeCache.set(emojiName, img);
        return img;
    } catch { return null; }
}

async function fetchBuf(url: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        const lib = url.startsWith("https") ? https : http;
        lib.get(url, res => {
            const chunks: Buffer[] = [];
            res.on("data", c => chunks.push(c));
            res.on("end", () => resolve(Buffer.concat(chunks)));
            res.on("error", reject);
        }).on("error", reject);
    });
}

function rgba(hex: string, a = 1) {
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${a})`;
}

function drawCornerFrame(ctx: any, cx: number, cy: number, r: number, color: string, armLen = 14, thick = 2, gap = 4) {
    const half = r + gap;
    ctx.strokeStyle = color;
    ctx.lineWidth = thick;
    ctx.lineCap = "square";
    const corners = [
        { x: cx - half, y: cy - half, dx:  1, dy:  1 },
        { x: cx + half, y: cy - half, dx: -1, dy:  1 },
        { x: cx - half, y: cy + half, dx:  1, dy: -1 },
        { x: cx + half, y: cy + half, dx: -1, dy: -1 },
    ];
    for (const { x, y, dx, dy } of corners) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * armLen, y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + dy * armLen); ctx.stroke();
    }
}

function drawLock(ctx: any, cx: number, cy: number, size: number, color: string) {
    const bw = size * 0.55, bh = size * 0.45;
    const bx = cx - bw / 2, by = cy - bh / 2 + size * 0.08;
    const shR = size * 0.22;
    ctx.strokeStyle = color;
    ctx.lineWidth = size * 0.12;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, by - shR + size * 0.04, shR, Math.PI, 0, false);
    ctx.stroke();
    ctx.fillStyle = color;
    const br = size * 0.08;
    ctx.beginPath();
    ctx.moveTo(bx + br, by); ctx.lineTo(bx + bw - br, by);
    ctx.arcTo(bx + bw, by, bx + bw, by + br, br);
    ctx.lineTo(bx + bw, by + bh - br);
    ctx.arcTo(bx + bw, by + bh, bx + bw - br, by + bh, br);
    ctx.lineTo(bx + br, by + bh);
    ctx.arcTo(bx, by + bh, bx, by + bh - br, br);
    ctx.lineTo(bx, by + br);
    ctx.arcTo(bx, by, bx + br, by, br);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.beginPath(); ctx.arc(cx, by + bh * 0.38, size * 0.09, 0, Math.PI * 2); ctx.fill();
}

function dashedCircle(ctx: any, cx: number, cy: number, r: number, color: string, dashLen = 6, gap = 4, lw = 1.5) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = lw;
    ctx.setLineDash([dashLen, gap]);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]); ctx.restore();
}

export async function generateBoostCard(username: string, avatarUrl: string, boostDate: Date): Promise<Buffer> {
    const W = 920, H = 415;
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext("2d") as any;

    // metrics
    const months      = moment().diff(boostDate, "months");
    const currentIdx  = LEVELS.reduce((best, lv, i) => lv.months <= months ? i : best, 0);
    const nextIdx     = currentIdx < LEVELS.length - 1 ? currentIdx + 1 : null;
    const nextLevel   = nextIdx !== null ? LEVELS[nextIdx] : null;
    const nextDate    = nextLevel ? moment(boostDate).add(nextLevel.months, "months").toDate() : null;
    const daysToNext  = nextDate ? Math.max(0, moment(nextDate).diff(moment(), "days")) : 0;
    const curColor    = LEVELS[currentIdx].color;
    const curGlow     = LEVELS[currentIdx].glow;
    const FRAME_COLOR = "#ff73fa";

    // preload badges
    const badgeImgs = await Promise.all(LEVELS.map(lv => loadBadge(lv.emoji)));

    // background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#0f0918");
    bg.addColorStop(1, "#150d22");
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(0, 0, W, H, 20); ctx.fill();

    // dot grid
    ctx.fillStyle = "rgba(255,255,255,0.022)";
    for (let x = 22; x < W; x += 38) for (let y = 22; y < H; y += 38) {
        ctx.beginPath(); ctx.arc(x, y, 1, 0, Math.PI * 2); ctx.fill();
    }

    // subtle top glow
    const topGlow = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, W * 0.6);
    topGlow.addColorStop(0, rgba(curColor, 0.12));
    topGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, W, H);

    // border
    ctx.strokeStyle = rgba(curColor, 0.45);
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(1, 1, W - 2, H - 2, 20); ctx.stroke();

    // avatar
    const AX = W / 2, AY = 95, AR = 48;

    const ag = ctx.createRadialGradient(AX, AY, AR * 0.3, AX, AY, AR * 2.6);
    ag.addColorStop(0, rgba(curGlow, 0.3));
    ag.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = ag;
    ctx.beginPath(); ctx.arc(AX, AY, AR * 2.6, 0, Math.PI * 2); ctx.fill();

    try {
        const buf = await fetchBuf(avatarUrl.includes("?") ? avatarUrl : `${avatarUrl}?size=128`);
        const img = await loadImage(buf);
        ctx.save();
        ctx.beginPath(); ctx.arc(AX, AY, AR, 0, Math.PI * 2); ctx.clip();
        ctx.drawImage(img, AX - AR, AY - AR, AR * 2, AR * 2);
        ctx.restore();
    } catch {
        ctx.fillStyle = "#1b1222";
        ctx.beginPath(); ctx.arc(AX, AY, AR, 0, Math.PI * 2); ctx.fill();
    }

    ctx.strokeStyle = rgba(curColor, 0.9);
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(AX, AY, AR + 3, 0, Math.PI * 2); ctx.stroke();

    dashedCircle(ctx, AX, AY, AR + 13, rgba(curGlow, 0.6), 6, 4, 1.5);
    drawCornerFrame(ctx, AX, AY, AR + 13, FRAME_COLOR, 15, 2, 2);

    // ── username ─────────────────────────────────────────────────────────
    const NAME_Y   = AY + AR + 26;
    const NAME_H   = 28;
    const NAME_PAD = 20;

    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const nameText  = username.toUpperCase();
    const textWidth = ctx.measureText(nameText).width;
    const pillW     = textWidth + NAME_PAD * 2;
    const pillX     = AX - pillW / 2;
    const pillY     = NAME_Y - NAME_H / 2;
    const pillR     = NAME_H / 2;

    // pill background
    ctx.fillStyle = rgba(curColor, 0.12);
    ctx.beginPath();
    ctx.moveTo(pillX + pillR, pillY);
    ctx.lineTo(pillX + pillW - pillR, pillY);
    ctx.arcTo(pillX + pillW, pillY, pillX + pillW, pillY + pillR, pillR);
    ctx.lineTo(pillX + pillW, pillY + NAME_H - pillR);
    ctx.arcTo(pillX + pillW, pillY + NAME_H, pillX + pillW - pillR, pillY + NAME_H, pillR);
    ctx.lineTo(pillX + pillR, pillY + NAME_H);
    ctx.arcTo(pillX, pillY + NAME_H, pillX, pillY + NAME_H - pillR, pillR);
    ctx.lineTo(pillX, pillY + pillR);
    ctx.arcTo(pillX, pillY, pillX + pillR, pillY, pillR);
    ctx.closePath();
    ctx.fill();

    // pill border
    ctx.strokeStyle = rgba(curColor, 0.35);
    ctx.lineWidth = 1;
    ctx.stroke();

    // username text
    ctx.fillStyle = "#e8d8f8";
    ctx.fillText(nameText, AX, NAME_Y);

    // boost start date below username
    ctx.font = "12px sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillStyle = rgba(curColor, 0.75);
    ctx.fillText(`Boosting since: ${moment(boostDate).format("MMMM D, YYYY")}`, AX, NAME_Y + NAME_H / 2 + 16);

    // progress bar
    const BAR_Y  = 275;
    const BL     = 55;
    const BR     = W - 55;
    const SPACE  = (BR - BL) / (LEVELS.length - 1);

    // track background
    ctx.strokeStyle = "rgba(255,255,255,0.07)";
    ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(BL, BAR_Y); ctx.lineTo(BR, BAR_Y); ctx.stroke();

    // filled track
    if (currentIdx > 0) {
        const endX = BL + currentIdx * SPACE;
        const pg = ctx.createLinearGradient(BL, 0, endX, 0);
        pg.addColorStop(0, rgba("#aa55ff", 0.75));
        pg.addColorStop(1, rgba(curColor, 1));
        ctx.strokeStyle = pg;
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(BL, BAR_Y); ctx.lineTo(endX, BAR_Y); ctx.stroke();
    }

    // badges
    const R_LOCK = 17, R_DONE = 21, R_CUR = 32;

    for (let i = 0; i < LEVELS.length; i++) {
        const lv       = LEVELS[i];
        const bx       = BL + i * SPACE;
        const by       = BAR_Y;
        const isCur    = i === currentIdx;
        const isUnlock = i <= currentIdx;
        const r        = isCur ? R_CUR : isUnlock ? R_DONE : R_LOCK;
        const badgeImg = badgeImgs[i];

        if (isCur) {
            const og = ctx.createRadialGradient(bx, by, r * 0.2, bx, by, r * 2.8);
            og.addColorStop(0, rgba(lv.glow, 0.5));
            og.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = og;
            ctx.beginPath(); ctx.arc(bx, by, r * 2.8, 0, Math.PI * 2); ctx.fill();
        }

        if (isUnlock) {
            const dg = ctx.createRadialGradient(bx - r * 0.2, by - r * 0.2, 0, bx, by, r);
            dg.addColorStop(0, rgba(lv.color, 0.3));
            dg.addColorStop(1, rgba(lv.color, 0.07));
            ctx.fillStyle = dg;
        } else {
            ctx.fillStyle = "rgba(18,12,30,0.95)";
        }
        ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();

        if (badgeImg) {
            const imgSz = r * (isCur ? 1.85 : isUnlock ? 1.70 : 1.25);
            if (!isUnlock) {
                ctx.save(); ctx.globalAlpha = 0.18;
                ctx.drawImage(badgeImg, bx - imgSz / 2, by - imgSz / 2, imgSz, imgSz);
                ctx.restore();
            } else {
                ctx.drawImage(badgeImg, bx - imgSz / 2, by - imgSz / 2, imgSz, imgSz);
            }
        }

        if (!isUnlock) {
            drawLock(ctx, bx, by + r * 0.05, r * 0.72, "rgba(160,140,180,0.75)");
        }

        ctx.strokeStyle = isUnlock ? rgba(lv.color, 0.85) : "rgba(60,45,80,0.5)";
        ctx.lineWidth = isCur ? 2.5 : 1.5;
        ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.stroke();

        if (isCur) {
            dashedCircle(ctx, bx, by, r + 9, rgba(lv.glow, 0.65), 5, 4, 1.5);
            drawCornerFrame(ctx, bx, by, r + 9, FRAME_COLOR, 10, 2, 2);
        }

        // level number label
        const labelY = by + r + 16;
        ctx.font = isCur ? "bold 11px sans-serif" : "10px sans-serif";
        ctx.fillStyle = isCur
            ? lv.color
            : isUnlock ? "rgba(210,195,230,0.85)" : "rgba(100,85,120,0.6)";
        ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
        ctx.fillText(`Lv.${lv.level}`, bx, labelY);
    }

    // info text
    const IY = BAR_Y + R_CUR + 50;
    ctx.textAlign = "center";

    if (nextLevel && nextDate) {
        ctx.font = "14px sans-serif";
        ctx.fillStyle = "rgba(200,185,220,0.82)";
        ctx.fillText(`Days to next badge: ${daysToNext} days`, W / 2, IY);
        ctx.font = "bold 16px sans-serif";
        ctx.fillStyle = curColor;
        ctx.fillText(`Target date: ${moment(nextDate).format("YYYY-MM-DD")}`, W / 2, IY + 26);
    } else {
        ctx.font = "bold 16px sans-serif";
        ctx.fillStyle = curColor;
        ctx.fillText("Max Boost Level Reached! 🎉", W / 2, IY + 13);
    }

    // footer
    ctx.font = "10px sans-serif";
    ctx.fillStyle = "rgba(90,80,110,0.5)";
    ctx.textAlign = "right"; ctx.textBaseline = "alphabetic";
    ctx.fillText("Developed by 305", W - 18, H - 12);

    return canvas.toBuffer("image/png") as unknown as Buffer;
}
