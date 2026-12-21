// core.js: Зачарованные пузыри (C228): bubbleAct, bubbleBlow, bubbleSystem, bubbleHold, bubblePop
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        // Зачарованные пузыри: how fast a bubble turns after its foe (rad/s); `near`: how far a bubble that lost its foe, or a
        // small bubble of the evolved weapon, looks for one
        internal sealed class BubbleK { public readonly double turn = 2.6; public readonly double near = 90; }
        internal static readonly BubbleK BUBBLE = new BubbleK();
        // what a bubble can catch: a plain foe in the open, on its feet, no bigger than `big` (no crawler's part, no singing face)
        static bool bubbleable(Foe o, double big) => edible(o) && !T(o.state) && o.hurl == null && !(o.trapT > 0) && o.r <= big && !T(ENEMIES[o.type].chain) && !T(ENEMIES[o.type].song);

        internal static void bubbleAct(Game s, Weapon w, WNums ws, double dt)
        {
            var h = s.hero; var st = s.stats;
            if ((w.cd -= dt) > 0) return;
            double R = ws.range * st.area;
            var prey = nearestEnemies(s, ws.count + 6).FindAll(e => !e.prop && e.bub == null && Hypot(e.x - h.x, e.y - h.y) < R);
            if (prey.Count == 0) { w.cd = 0.15; return; }
            w.cd = ws.cd * st.cd;
            for (int i = 0; i < ws.count; i++)
            {
                var e = prey[i % prey.Count]; double a = Atan2(e.y - h.y, e.x - h.x) + (i >= prey.Count ? (i - prey.Count + 1) * 0.6 * (i % 2 != 0 ? 1 : -1) : 0);
                bubbleBlow(s, h.x + Cos(a) * 4, h.y - 3 + Sin(a) * 4, a, e.id, new Bubble
                {
                    src = w.id, r = ws.r * st.area, life = ws.life, speed = ws.speed, dmg = ws.dmg, big = ws.big, hold = ws.hold * st.dur, tick = ws.tick, sq = ws.sq,
                    daze = ws.daze, splash = ws.splash * st.area, spl = ws.spl, kids = Or(ws.kids, 0), kidR = Or(ws.kidR, 0) * st.area, kidLife = Or(ws.kidLife, 0), kidSpeed = Or(ws.kidSpeed, 0), kidK = Or(ws.kidK, 0),
                    drift = Or(st.bubbleDrift, 0),   // Мыловарка: her captives float away
                });
            }
            s.events.Add("bubble");
        }
        static void bubbleBlow(Game s, double x, double y, double a, double tgt, Bubble b)
        {
            b.x = x; b.y = y; b.vx = Cos(a) * b.speed; b.vy = Sin(a) * b.speed; b.t = 0; b.tgt = tgt; b.seed = s.bubbleN % 64; s.bubbleN++; b.ht = 0; b.tk = 0;
            s.bubbles.Add(b);
        }
        // the bubbles in the air: steer after their foe (or the nearest free one, once theirs is gone or caught), catch the first
        // that touches one (a guardian, an elite, a big foe or a prop bursts it), fade away at the end of their life
        internal static void bubbleSystem(Game s, double dt)
        {
            bool gone = false;
            for (var (l_b, i_b) = (s.bubbles, 0); i_b < l_b.Count; i_b++) { var b = l_b[i_b];
                if (b.dead) { gone = true; continue; }
                if ((b.t += dt) >= b.life)
                {
                    b.dead = gone = true; s.bubbleFaded++;
                    addFx(s, new Fx { type = "bubblefade", x = b.x, y = b.y, r = b.r, t = 0, life = 0.3 });
                    continue;
                }
                var e = T(b.tgt) ? s.enemies.Find(m => m.id == b.tgt) : null;
                if (e != null && !e.dead && !e.under && e.bub == null)
                {
                    double a = Atan2(b.vy, b.vx), da = ((Atan2(e.y - b.y, e.x - b.x) - a + PI * 3) % (PI * 2)) - PI, turn = BUBBLE.turn * dt;
                    double na = a + Max(-turn, Min(turn, da));
                    b.vx = Cos(na) * b.speed; b.vy = Sin(na) * b.speed;
                }
                else
                {   // its foe is gone or caught: it turns after the nearest free one near it
                    Foe best = null; double bd = BUBBLE.near;
                    forEnemiesNear(s, b.x, b.y, BUBBLE.near, m =>
                    {
                        if (m.dead || m.prop || m.sleep || m.blink != null || m.bub != null) return;
                        double d = Hypot(m.x - b.x, m.y - b.y);
                        if (d < bd) { bd = d; best = m; }
                    });
                    b.tgt = best != null ? best.id : 0;
                }
                b.x += b.vx * dt; b.y += b.vy * dt;
                Foe hit = null; double hd = double.PositiveInfinity;
                forEnemiesNear(s, b.x, b.y, b.r + 16, m =>
                {
                    if (m.dead || m.sleep || m.blink != null || m.bub != null) return;
                    double d = Hypot(m.x - b.x, m.y - b.y);
                    if (d < b.r + m.r && d < hd) { hd = d; hit = m; }
                });
                if (hit == null) continue;
                b.dead = gone = true;
                if (bubbleable(hit, b.big))
                {   // caught: it hangs in the bubble, out of the fight
                    hit.bub = b; b.ht = 0; b.tk = b.tick; b.px = hit.x; b.py = hit.y; hit.kbx = hit.kby = 0; hit.slowT = 0;
                    if (b.drift > 0) { var hh = s.hero; double ddx = hit.x - hh.x, ddy = hit.y - hh.y, dd = Or(Hypot(ddx, ddy), 1); b.dx = ddx / dd; b.dy = ddy / dd; }   // Мыловарка: away from where she stands
                    s.bubbleCaught++; s.events.Add("bubcatch");
                    addFx(s, new Fx { type = "bubcatch", x = hit.x, y = hit.y, r = hit.r, t = 0, life = 0.3 });
                }
                else
                {   // too big, or not to be held: it bursts on it
                    var src = s.dmgSrc; s.dmgSrc = b.src;
                    damageEnemy(s, hit, b.dmg, b.vx / b.speed, b.vy / b.speed, 20); s.dmgSrc = src;
                    s.bubbleBurst++; bubblePop(s, b.x, b.y, b, hit);
                }
            }
            if (gone) s.bubbles = s.bubbles.FindAll(b => !b.dead);
        }
        // a caught foe, in its step: it hangs where it was caught; every `tick` s the bubble squeezes it; after `hold` s (or at
        // once once any blow has hit the bubble) it bursts and the foe drops dazed. Felled in it, it bursts too (killEnemy)
        internal static void bubbleHold(Game s, Foe e, double dt)
        {
            var B = e.bub;
            if (e.flash > 0) e.flash -= dt;
            if (B.drift > 0) { B.px += B.dx * B.drift * dt; B.py += B.dy * B.drift * dt; s.bubbleDrifted += B.drift * dt; }   // Мыловарка: it floats away from her
            e.x = B.px; e.y = B.py; e.kbx = e.kby = 0;
            B.ht += dt; s.bubbleHeld += dt;
            if (B.ht < B.hold && (B.tk -= dt) <= 0)
            {
                B.tk += B.tick;
                var src0 = s.dmgSrc; s.dmgSrc = B.src; s.bubSelf = true;
                damageEnemy(s, e, B.dmg * B.sq, 0, 0, 0);
                s.dmgSrc = src0; s.bubSelf = false; s.bubbleSqueeze++;
                if (e.bub == null) return;   // squeezed to death: it burst as it fell
            }
            if (B.ht < B.hold) return;
            e.bub = null; e.dazeT = B.daze;
            var src = s.dmgSrc; s.dmgSrc = B.src;
            damageEnemy(s, e, B.dmg, 0, 0, 0); s.dmgSrc = src;
            bubblePop(s, e.x, e.y, B, e);
        }
        // it bursts at (x, y): the splash wounds every plain foe near (not `e`, the one it held or burst on) and bursts the
        // bubbles it reaches; the evolved bubble throws out its small bubbles
        internal static void bubblePop(Game s, double x, double y, Bubble B, Foe e)
        {
            var src = s.dmgSrc; var self = s.bubSelf; s.dmgSrc = B.src; s.bubSelf = false;
            forEnemiesNear(s, x, y, B.splash + 14, m =>
            {
                if (m == e || m.dead || m.prop || m.sleep || m.under || T(m.illusion) || m.blink != null) return;
                double d = Hypot(m.x - x, m.y - y);
                if (d >= B.splash + m.r) return;
                damageEnemy(s, m, B.dmg * B.spl, (m.x - x) / Or(d, 1), (m.y - y) / Or(d, 1), 20); s.bubbleSplash++;
            });
            s.dmgSrc = src; s.bubSelf = self;
            if (B.kids > 0)
            {
                var near = new List<(double d, Foe m)>();
                forEnemiesNear(s, x, y, BUBBLE.near, m => { if (m != e && !m.prop && !m.sleep) near.Add((Hypot(m.x - x, m.y - y), m)); });
                near.Sort((p, q) => p.d < q.d ? -1 : p.d > q.d ? 1 : p.m.id.CompareTo(q.m.id));
                for (int i = 0; i < B.kids; i++)
                {
                    var m = i < near.Count ? near[i].m : null; double a = m != null ? Atan2(m.y - y, m.x - x) : (i / B.kids + B.seed * 0.13) * PI * 2;
                    bubbleBlow(s, x + Cos(a) * 3, y + Sin(a) * 3, a, m != null ? m.id : 0, new Bubble
                    {
                        src = B.src, r = B.kidR, life = B.kidLife, speed = B.kidSpeed, dmg = B.dmg * B.kidK, big = B.big, hold = B.hold * B.kidK, tick = B.tick, sq = B.sq,
                        daze = B.daze, splash = B.splash * 0.6, spl = B.spl, kids = 0, kidR = 0, kidLife = 0, kidSpeed = 0, kidK = 0, drift = B.drift, small = true,
                    });
                    s.bubbleKids++;
                }
            }
            addFx(s, new Fx { type = "bubblepop", x = x, y = y, r = B.r, t = 0, life = 0.4, seed = B.seed });
            s.bubblePops++; s.events.Add("bubpop");
        }
    }
}
