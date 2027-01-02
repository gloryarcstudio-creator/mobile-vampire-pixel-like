// render.js draw(): DrawActor
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        static void drawActors(Game s)
        {
        // actors sorted by y
        seenHero = null;
        actors.RemoveRange(0, actors.Count - 0); for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (s.mitten != null && e.lasso != null && e.lasso.ph == "mit") continue; actors.Add(T(ENEMIES[e.type]?.rides) && (e.state == "load" || e.state == "off") ? new Foe { rugFlat = e, x = e.x, y = e.y - 16 } : e); }   // Шальной ковёр spread on the ground: under those who hop on or off
        for (var (l_p, i_p) = (s.props, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (!p.dead) actors.Add(p); }
        for (var (l_c, i_c) = (s.charms, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c]; if (!c.dead) actors.Add(new Foe { charmS = c, x = c.x, y = c.y }); }
        foreach (var k in s.jins) actors.Add(new Foe { jinS = k, x = k.x, y = k.y - CONFIG.bog.foot });   // Джинн: his lamp
        if (s.flax != null) actors.Add(new Foe { flxS = s.flax, x = s.flax.x, y = s.flax.st == "reap" && s.flax.t > ENEMIES["noon"].flax.reap.up ? h.y + Sin(s.flax.a + noonTurn(s.flax)) * 17 : s.flax.y });   // Полудница
        foreach (var k in s.knives) { actors.Add(new Foe { vlkS = k, x = k.x, y = k.y - CONFIG.bog.foot }); if (k.lie > 0) actors.Add(new Foe { vlkB = k, x = k.bx, y = k.by }); }   // Волкодлак: his stump, and he himself while he lies
        if (s.fork != null && !s.over) actors.Add(new Foe { forkS = s.fork, x = s.fork.x, y = s.fork.y - CONFIG.bog.foot });   // Распутье
        if (T(s.vein)) actors.Add(new Foe { veinS = s.vein, x = s.vein.x, y = s.vein.y - 3 });   // Самоцветная жила
        if (s.sundew != null) { var k = s.sundew; actors.Add(new Foe { dewS = k, x = k.x, y = k.y - CONFIG.bog.foot }); actors.Add(new Foe { dewH = k, x = k.x, y = 1e9 }); }   // Росянка: its leaves among the crowd, its head over it
        if (T(s.rick) && s.rick.end != "gone") actors.Add(new Foe { rickS = s.rick, x = s.rick.x, y = s.rick.y - CONFIG.bog.foot });   // Скирда
        if (s.swn != null) { var k = s.swn; actors.Add(new Foe { swnS = k, x = k.x, y = k.y - CONFIG.bog.foot }); if (k.st == "sit" && k.down && !k.has) actors.Add(new Foe { swnA = k, x = k.ax, y = k.ay - CONFIG.bog.foot }); }   // Царевна-лягушка, and the arrow in the ground
        if (s.sman != null) actors.Add(new Foe { smanS = s.sman, x = s.sman.x, y = s.sman.y - CONFIG.bog.foot });   // Снеговик
        if (s.drake != null && (s.drake.st == "egg" || s.drake.st == "lost" || s.drake.st == "hatch")) actors.Add(new Foe { eggS = s.drake, x = s.drake.x, y = s.drake.y - CONFIG.bog.foot });   // Драконье яйцо
        if (s.grief != null && s.grief.st != "neck" && s.grief.st != "spin" && !s.over) actors.Add(new Foe { griefS = true, x = s.grief.x, y = s.grief.y });   // «Горе верёвочкой»
        if (s.apart != null && s.apart.st == "out" && !s.over) actors.Add(new Foe { apartS = true, x = s.apart.soul.x, y = s.apart.soul.y + 0.01 });   // «Душа нараспашку»: the soul
        if (T(s.oddFires)) oddFlames(s, X, Y, actors);   // «Чёт и нечет»: the fire on the tiles
        foreach (var G in s.thbs) for (int i = 0; i < 3; i++) actors.Add(new Foe { thbS = G, thbI = i, x = G.cups[i].x, y = G.cups[i].y + 1 });   // Элита-напёрсточница: her thimbles
        foreach (var k in s.doors) { actors.Add(new Foe { doorS = k, doorI = 0, x = k.ax, y = k.ay }); actors.Add(new Foe { doorS = k, doorI = 1, x = k.bx, y = k.by }); }   // Элита-привратница: her two doors
        foreach (var k in s.husks) actors.Add(new Foe { huskS = k, x = k.x, y = k.y });   // Элита-матрёшка: her empty shells
        if (s.comb != null && s.comb.st != "fly") { var C = s.comb; double n = combCount(C.hl); for (int i = 0; i < n; i++) { var (px, py, _, _) = combSpot(i, n, C.id, C.x, C.y, C.ux, C.uy, C.hl, C.dp, C.side); actors.Add(new Foe { combC = C, combI = i, x = px, y = py }); } }   // Гребень Яги: its trees
        if (s.clew != null) actors.Add(new Foe { clewC = s.clew, x = s.clew.x, y = s.clew.y });   // Клубок-путеводник
        if (s.mitten != null && s.mitten.st != "fling") actors.Add(new Foe { mitM = s.mitten, x = s.mitten.x, y = s.mitten.y + 1 });   // Рукавичка
        if (s.hdg != null) hdgActors(s, actors);   // «Живая изгородь»
        if (s.vanka != null) actors.Add(new Foe { vankaS = s.vanka, x = s.vanka.x, y = s.vanka.y - CONFIG.bog.foot + 8 });   // Ванька-встанька
        if (s.organ != null) for (int k = 0; k < 5; k++) actors.Add(new Foe { orgS = s.organ, orgK = k, x = organX(s.organ, k), y = s.organ.y - CONFIG.bog.foot });   // Хрустальный орган: its five pipes
        if (s.gate != null) actors.Add(new Foe { gateS = s.gate, x = s.gate.x, y = s.gate.y + CONFIG.gate.deep - CONFIG.bog.foot }); else gateSee = 0;   // Ворота заставы
        if (s.hut != null) actors.Add(new Foe { hutS = s.hut, x = s.hut.x, y = s.hut.y - CONFIG.bog.foot });   // Избушка на курьих ножках
        if (s.eml != null) emlActors(s, actors);   // Емелина печь
        if (s.kos != null) kosActors(s, actors);   // Кощеев ларец
        if (s.btr != null) btrActors(s, actors);   // Тридцать три богатыря
        if (s.dvo != null) dvoActors(s, actors);   // Двое из сумы
        if (s.hosSeen > 0) foreach (var q in s.enemies) if (T(ENEMIES[q.type].hose) && T(q.state) && !q.dead && !q.under) { actors.Add(new Foe { hosE = q, x = q.hosX, y = q.hosY + 0.5 }); if (q.state == "hosjet" && q.hosB > 0) actors.Add(new Foe { hosE = q, hosU = true, x = s.hero.x, y = s.hero.y - 0.3 }); }   // Костяной пожарный: his barrel, and the swelling behind the hero's foot
        if (s.kch != null) for (int kp = 0; kp < 3; kp++) actors.Add(new Foe { kchS = s.kch, kchP = kp, x = s.kch.x, y = s.kch.y - CONFIG.bog.foot + (kp == 0 ? -6 : kp == 1 ? -0.5 : 6) });   // Качели: the far trestle, the plank, the near one
        if (s.krv != null) actors.Add(new Foe { krvS = s.krv, x = s.krv.x, y = s.krv.y });   // Каравай: the loaf
        if (s.trl != null) trlActors(s, actors);   // Вагонетки
        if (s.jst != null) jstActors(s, actors);   // Призрачный турнир
        if (s.krs != null) krsActors(s, actors);   // Карусель на льду
        if (s.sph != null) actors.Add(new Foe { sphS = s.sph, x = s.sph.x, y = s.sph.y - CONFIG.bog.foot });   // Каменный сфинкс
        if (s.anv != null) actors.Add(new Foe { anvS = s.anv, x = s.anv.x, y = s.anv.y - CONFIG.bog.foot });   // Небесная кузня
        if (s.saw != null) actors.Add(new Foe { sawS = s.saw, x = s.saw.x, y = s.saw.y - 13 });   // Подкидная доска (behind whoever sits on it)
        if (s.samovar != null) actors.Add(new Foe { samS = s.samovar, x = s.samovar.x, y = s.samovar.y - CONFIG.bog.foot });   // Самовар
        if (s.caravan != null) foreach (var c in s.caravan.camels) actors.Add(new Foe { camelS = c, x = c.x, y = c.y - CONFIG.bog.foot });   // Призрачный караван
        for (var (l_c, i_c) = (s.gyres, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c]; if (!c.dead && !c.hid && !c.gone) actors.Add(new Foe { gyreS = c, x = c.x, y = c.y }); }
        for (var (l_m, i_m) = (s.mounds, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m]; if (!T(m.trunk)) actors.Add(new Foe { mound = m, x = m.x, y = m.y }); }   // a fallen dead tree is drawn on the ground (dwGround)
        if (T(s.dw) && s.dw.st != "log") actors.Add(new Foe { dwS = s.dw, x = s.dw.x, y = s.dw.y - CONFIG.bog.foot });   // Сухостой
        for (int j = 0; j < s.stakes.Count; j++) {   // Частокол: the stakes, and the rope between two standing side by side
          var k = s.stakes[j]; var n = j + 1 < s.stakes.Count ? s.stakes[j + 1] : null;
          if (k.dead || k.t < 0) continue;
          actors.Add(new Foe { stakeK = k, x = k.x, y = k.y - CONFIG.bog.foot });
          if (n != null && !n.dead && n.row == k.row && n.i == k.i + 1 && n.t >= Sim.STAKE.lag && k.t < k.life - Sim.STAKE.sink && n.t < n.life - Sim.STAKE.sink) actors.Add(new Foe { stakeRope = k, next = n, x = k.x, y = Max(k.y, n.y) - CONFIG.bog.foot + 0.01 });
        }
        if (T(al)) actors.Add(new Foe { altarStone = true, x = al.x, y = al.y - 9 / PPU });
        if (T(s.trader)) actors.Add(new Foe { peddler = s.trader, x = s.trader.x, y = s.trader.y - 2 / PPU });
        if (T(s.captive)) actors.Add(new Foe { captive = s.captive, x = s.captive.x, y = s.captive.y });
        foreach (var row in s.salRows) foreach (var p in row.pts) if (p.t < 0) actors.Add(new Foe { salS = p, x = p.x, y = p.y });   // Потешные огни: those that stand yet
        if (s.sword != null && !s.over) {   // Меч-кладенец: behind him when it points up, else over those it reaches across
          var W = s.sword; double sn = Sin(W.a); bool own = W.st == "up" || W.st == "hold";
          if (!own || !(h.fly != null || (s.shaft != null && s.shaft.ride != null))) actors.Add(new Foe { swordS = W, x = W.x, y = own ? (sn < -0.15 ? h.y - 0.01 : h.y + 1 + Max(0, sn) * W.len) : W.st == "fly" ? W.y + W.len * 0.4 : W.y });
        }
        foreach (var P in s.piles) if (P.st == "mill") actors.Add(new Foe { pileP = P, x = P.x, y = P.y + P.r * 0.4 });   // Просыпанная соль: the free-for-all
        if (s.league != null && s.league.st == "solo") actors.Add(new Foe { leagueK = s.league, x = s.league.x, y = s.league.y + (s.league.up ? 14 : 0) });   // Сапоги-скороходы, by themselves
        if (s.bowSeq > 0 && !s.over) foreach (var w in s.weapons) if (w.arrows != null) foreach (var o in w.arrows) if (o.st == "stuck") actors.Add(new Foe { bowA = o, x = o.x, y = o.y });   // Верная стрела
        if (s.grdSeq > 0 && !s.over) foreach (var w in s.weapons) if (w.figs != null) foreach (var F in w.figs) if (F.st == "set") actors.Add(new Foe { grdF = F, grdK = WEAPONS[w.id].evolved ? 1 : 0, x = F.x, y = F.y });   // Городки
        if (s.domLaid > 0 && !s.over) foreach (var w in s.weapons) if (w.doms != null) foreach (var R in w.doms) foreach (var p in R.L) if (p.f < DOMINO.drop) actors.Add(new Foe { domP = p, domR = R, domK = WEAPONS[w.id].evolved ? 1 : 0, x = p.x, y = p.y + 7 / PPU - CONFIG.bog.foot });   // Каменное домино
        if (s.depart != null) foreach (var p in s.depart.posts) actors.Add(new Foe { depP = p, x = p.x, y = p.y + 8 / PPU - CONFIG.bog.foot });   // Присядем на дорожку: the milestones
        if (s.eagle != null && !s.over) {   // Орёл или решка: the coin, the bars of the cage
          var k = s.eagle; double foot = CONFIG.bog.foot;
          if (k.st == "drop" || k.st == "spin") actors.Add(new Foe { eglC0 = k, x = k.x, y = k.y - foot });
          if (k.st == "cage" || k.st == "shut") for (int i = 0; i < EGL_N; i++) { double a = (i + 0.5) / EGL_N * PI * 2; actors.Add(new Foe { eglB = k, eglJ = i, x = k.cx + Cos(a) * eglR(k), y = k.cy + Sin(a) * eglR(k) - foot }); }
        }
        if (s.guest != null && !s.over && s.guest.st == "lie" && s.guest.i < 2) actors.Add(new Foe { gstK = s.guest, x = s.guest.x, y = s.guest.y - CONFIG.bog.foot });   // Упала вилка: the fork, the spoon
        foreach (var k in s.kas) actors.Add(new Foe { kasP = k, x = k.x, y = k.y - CONFIG.bog.foot });   // Горшочек каши
        if (s.sau != null && !s.over) actors.Add(new Foe { sauA = s.sau, x = h.x + s.sau.x, y = s.sau.st == "bite" ? 1e9 : h.y + s.sau.y * CONFIG.props.saucer.squash - 3 });   // Яблочко на блюдечке
        if (s.turnip != null) actors.Add(new Foe { turB = s.turnip, x = s.turnip.x, y = s.turnip.st == "air" ? 1e9 : (s.turnip.st == "lie" ? s.turnip.ly : s.turnip.y) - CONFIG.bog.foot + 1 });   // Репка
        if (s.cloth != null && s.cloth.st != "feast") actors.Add(new Foe { clothK = s.cloth, x = s.cloth.bx, y = s.cloth.by - (s.cloth.st == "lay" ? 4 : 0) });   // Скатерть-самобранка: the roll, the knot
        foreach (var p in s.fernPots) actors.Add(new Foe { fernP = p, x = p.x, y = p.y - CONFIG.bog.foot });   // Цвет папоротника: the pot of gold
        if (s.seine != null) actors.Add(new Foe { seineS = s.seine, x = s.seine.x, y = s.seine.st == "cast" ? 1e9 : s.seine.y + s.seine.r * CONFIG.props.seine.squash + 3 });   // Невод: over those it holds
        if (T(s.mirage)) actors.Add(new Foe { mirageD = s.mirage, x = s.mirage.x, y = s.mirage.y });
        if (s.belt != null && s.belt.st == "lie") actors.Add(new Foe { beltS = s.belt, x = s.belt.x, y = s.belt.y });   // «Дырявый пояс»
        if (T(s.watch)) actors.Add(new Foe { watchF = s.watch, x = s.watch.x, y = s.watch.y - 2 / PPU });
        if (T(s.sail) && !s.sail.ride && s.sail.end != "wreck") actors.Add(new Foe { sailB = s.sail, x = s.sail.x, y = s.sail.y - CONFIG.bog.foot });
        foreach (var m in s.helms) if (m.st != "lie") actors.Add(new Foe { helmF = m, x = m.x, y = m.y - CONFIG.bog.foot });
        if (T(s.mill)) actors.Add(new Foe { millS = s.mill, x = s.mill.x, y = s.mill.y - CONFIG.bog.foot });
        if (s.plough != null && s.plough.end != "dust") actors.Add(new Foe { ploughP = s.plough, x = s.plough.x, y = s.plough.y - CONFIG.bog.foot });
        if (T(s.pend)) { var q = pendPose(s, s.pend); actors.Add(new Foe { pendB = s.pend, x = q.x, y = q.y - CONFIG.bog.foot + 0.02 }); }
        if (T(s.wisps) && !T(s.wisps.flare)) { var p = wispPos(s.wisps); actors.Add(new Foe { wispL = s.wisps, x = p.x, y = p.y - CONFIG.bog.foot }); }
        foreach (var q in s.quilts) {   // Лоскутница's quilts: lying, under all who walk over them; in the air, over all but her
          var Q = CONFIG.hero.quilt; bool on = Abs(h.x - q.x) < Q.hw + 12 && Abs(h.y - q.y) < Q.hh + 16;
          actors.Add(new Foe { quilt = q, x = q.x, y = q.t >= Q.fly ? q.y - Q.hh : on ? h.y - 0.1 : 1e9 });
        }
        if (!s.over) foreach (var p in s.glasses) actors.Add(new Foe { glass = p, x = p.x, y = p.y });   // Зеркальщица's mirrors
        if (s.hatT > 0 && !s.over) actors.Add(new Foe { hatS = true, x = s.hatX, y = s.hatY });   // Шапка-невидимка: his likeness where they last saw him
        if (s.div != null && !s.over) actors.Add(new Foe { divG = true, x = s.div.gx, y = s.div.gy + 13 });   // Птичница: her goose
        for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; if (T(w.pets) && WEAPONS[w.id].kind == "familiar") for (var (l_p, i_p) = (w.pets, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; actors.Add(new Foe { pet = p, moon = w.id == "moonpack", x = p.x, y = p.y }); } }
        if (T(s.herd) && T(s.herd.deer)) for (var (l_d, i_d) = (s.herd.deer, 0); i_d < l_d.Count; i_d++) { var d = l_d[i_d]; actors.Add(new Foe { stag = d, x = d.x, y = d.y }); }
        if (T(s.aval)) for (int i = 0; i < s.aval.crags.Count; i++) { var c = s.aval.crags[i]; actors.Add(new Foe { crag = c, i = i, x = c.x, y = c.y }); }
        if (T(s.heel)) actors.Add(new Foe { heel = s.heel, x = s.heel.x, y = s.heel.y - 0.01 });
        foreach (var w in s.weapons) if (w.sweep != null && WEAPONS[w.id].kind == "broom" && !s.over) for (int i = 0; i < w.sweep.n; i++) actors.Add(new Foe { besom = true, w = w, i = i, x = h.x, y = h.y + Sin(w.sweep.a0 + w.sweep.dir * (w.sweep.a + i * PI * 2 / w.sweep.n)) * w.sweep.R * 0.7 });   // Помело, sorted by its twigs
        foreach (var w in s.weapons) if (w.uhv != null && !s.over && h.fly == null && (w.uhv.st != "rest" || T(w.uhv.id) && w.uhv.t < 0.16)) actors.Add(new Foe { uhvW = w, x = h.x, y = h.y + Min(0, Sin(w.uhv.a) * w.uhv.L) - 0.02 });   // Ухват
        if (T(s.oxoSeq) && !s.over) foreach (var w in s.weapons) if (w.oxo != null) foreach (var B in w.oxo) { double x, y; if (B.st == "play") (x, y, _, _) = oxoAt(B); else (x, y) = oxoSpot(B, B.aim >= 0 ? B.aim : B.was); actors.Add(new Foe { oxoB = B, oxoW = w, x = x, y = y }); }   // Крестики-нолики
        if (T(s.rshSeq) && !s.over) { foreach (var w in s.weapons) if (w.rsh != null) foreach (var P in w.rsh) actors.Add(new Foe { rshP = P, rshO = w, x = P.x, y = Hypot(P.x + P.ox - s.hero.x, P.y - s.hero.y) < P.r + 6 ? Min(P.y, s.hero.y - 0.5) : P.y + (T(P.to) ? 2 : 0) }); foreach (var V in s.rshW) actors.Add(new Foe { rshV = V, x = V.x1, y = T(V.k) ? s.hero.y + 1 : V.y1 + 1 }); }   // Решето: never over him
        if (T(s.sklSeq) && !s.over) { foreach (var w in s.weapons) if (w.skl != null) foreach (var P in w.skl) actors.Add(new Foe { sklP = P, sklW = w, x = P.x, y = P.y }); foreach (var C in s.sklCuts) actors.Add(new Foe { sklC = C, x = C.x, y = C.y }); }   // Скалка
        foreach (var O in s.uhvOvs) actors.Add(new Foe { uhvO = O, x = O.x, y = O.y + 4 });   // Садись на лопату
        for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; if (T(w.balls) && WEAPONS[w.id].kind == "flail" && !s.over) for (int i = 0; i < w.balls.Count; i++) { var b = w.balls[i]; actors.Add(new Foe { ball = b, w = w, i = i, x = b.x, y = b.y }); } }   // just behind the hero when they stand on one spot
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (p.kind == "idol" && p.life > 0) actors.Add(new Foe { idol = p, x = p.x, y = p.y }); }
        foreach (var r in s.rugs) actors.Add(new Foe { rugS = r, x = r.x, y = r.y - CONFIG.bog.foot - 5 });   // Шальной ковёр, tame
        aloft = Sim.inMortar(s) && !s.over; onRug = h.fly != null && h.fly.rug && !s.over;   // Летучая ступа (or on Шальной ковёр): he flies over everyone's heads
        heroActor.x = h.x; heroActor.y = aloft || onRug || Sim.inStride(s) && !s.over ? 1e9 : h.y; actors.Add(heroActor);
        if (Sim.uzdOn(s) && !s.over) actors.Add(new Foe { uzdU = true, x = h.x, y = h.y + 0.01 });   // Уздечка: over his legs
        frozen = s.freezeT > 0; propSpr = Or(G.look.prop, "lantern"); lampsOn = s.omens.Contains("lamps");   // Свет фонарей: lanterns marked
        StableSort(actors, (a, b) => Cmp(a.y - b.y));
          for (var (l_a, i_a) = (actors, 0); i_a < l_a.Count; i_a++) { var a = l_a[i_a]; drawActor(s, a); }

        if (T(s.gas.Count)) gasVeil(s, X, Y);   // Гремучий газ: wisps of the clouds over the crowd, and the flame running through a lit one

        }
        static void drawActor(Game s, Foe a)
        {
          if (a == heroActor) {
            if (s.shaft != null && s.shaft.ride != null) return;   // Старая штольня: underground (the mound is drawn with the floor)
            if (s.chmIn != null && s.chmIn.t < CONFIG.chasm.down && !s.over) return;   // «Пропасть за спиной»: down in it (drawn over the crowd, in chmOver)
            double fq = onRug ? (s.t - h.fly.t0) / h.fly.air : 0;   // on the carpet: up at once, level, down at the end
            var fly = onRug ? 0.95 * Min(1, fq * 5, (1 - fq) * 5) + 0.05 * Sin(s.t * 6) : T(h.fly) && !h.fly.mortar ? Sin(PI * Min(1, (s.t - h.fly.t0) / h.fly.air)) : 0;   // Гейзеры: thrown up over the crowd
            var foxK = (s.t - s.foxAt) / 0.24; var hop = foxK >= 0 && foxK < 1 ? Round(Sin(foxK * PI) * 7) * s.foxSide : 0;   // Лисий хвост: a whisk aside
            var sx = X(h.x) + hop; var sy = Y(h.y) - Round(fly * (Sim.inStride(s) ? h.fly.big ? CONFIG.props.league.big.lift : CONFIG.props.league.lift : 30)) - (aloft ? heroUp(s) : 0) - (aloft || onRug ? 0 : sklHop(s) + jstLift(s) + uzdLift(s) + emlLift(s)); var sail = T(s.sail) && s.sail.ride && !T(s.sail.end) ? s.sail : null;
            if (aloft) { mortarRing(s, X, Y, true); mortarTub(s, sx, sy, false); }
            else if (onRug) rugFlight(s, sx, sy, Y(h.y));
            else if (T(h.fly) && !h.fly.mortar) {   // his shadow stays on the ground, smaller the higher he is; steam streams off his feet (Элита-подменыш: sparks of his thread)
              var w = s.swap; var cf = w == null ? s.chmIn : null; double wx = w != null ? w.x1 - w.x0 : cf != null ? cf.x1 - cf.x0 : 0, wy = w != null ? w.y1 - w.y0 : cf != null ? cf.y1 - cf.y0 : 0; bool wf = w != null || cf != null; double wl = wf ? Or(Hypot(wx, wy), 1) : 1, bx = wf ? wx / wl : h.dashX, by = wf ? wy / wl : h.dashY;
              shadow(sx, Y(h.y) + 12, Round(12 - fly * 6));
              if (!h.fly.league) for (int i = 0; i < 4; i++) {
                var q = (s.t * 5 + (double)i / 4) % 1;
                l.globalAlpha = 0.55 * (1 - q); l.fillStyle = T(i % 2) ? s.chmIn != null ? "#d8c8a8" : w != null ? SWAP_HUE[0] : "#dfeef4" : "#ffffff";
                l.fillRect(Round(sx - bx * q * 14 + (i - 1.5) * 2), Round(sy + 12 - by * q * 10 + q * 6), 2, 2);
              }
              l.globalAlpha = 1;
            } else if (T(sail)) {   // Песчаная ладья: he stands at the bow of the yacht, the sail full behind him (two frames as it flaps)
              var fl = h.facing < 0; var bx = sx + (fl ? 9 : -9);
              shadow(bx, sy + 23, 36);
              spr("sailBoat", 1 + Floor(s.t * 7) % 2, bx, sy + 4, fl);
            } else if (!Sim.jstOn(s) && !Sim.uzdOn(s) && !Sim.emlOn(s) || s.over) shadow(sx, sy + 12 + sklHop(s), 12);
            if (s.over && (!s.won || s.endless)) {   // fallen hero: struck down, he is drawn last, over the foes and the dark (see fallenHero)
              if (!(h.hp <= 0)) fallenHero(s, sx, sy, 1);
              return;
            }
            if (s.crk != null && T(s.crk.on) && !aloft) { crkPot(s, sx, sy); return; }   // Горшеня: under his pot
            if (s.slumber != null && s.slumber.st == "dream" && !s.over) { slmBed(s, sx, sy); return; }   // Летал во сне: he sleeps
            if (s.gild != null) { gildSnake(s, X, Y); return; }   // Змеёвка: a little snake for a moment
            if (s.wepT > 0 && !s.over && !(h.dashT > 0)) { wepHero(s, sx, sy); return; }   // Элита-несмеяна: skidding through her tears
            if (Sim.kchOn(s) && !s.over) { kchHero(s, X, Y); return; }   // Качели: on the plank
            if (s.nail != null && !s.over && h.fly == null) { nailHero(s, sx, sy); return; }   // Небесная кузня: in the ash like a nail
            if (s.muhFlat > 0 && !s.over && h.fly == null) return;   // Мухобойка: he is the pancake, drawn over the others (muhHero)
            if (h.tumT > 0) {   // «Спящий великан»: knocked off his feet, he rolls along with them
              var im = SP[heroSprite(s)][4];
              l.save(); l.translate(sx, sy + 3 - Round(Abs(Sin(h.tumA)) * 4)); l.rotate(Round(h.tumA / PI * 4) * PI / 4); l.drawImage(h.facing < 0 ? im.f : im.n, -Floor(im.w / 2.0), -Floor(im.h / 2.0)); l.restore();
              rollDust(s, sx, sy + 12, 0);
              return;
            }
            for (var (l_f, i_f) = (s.fx, 0); i_f < l_f.Count; i_f++) { var f = l_f[i_f]; if (f.type == "dashGhost") {   // Рывок: fading copies left along the way, tinted like the night air
              spr(heroSprite(s), 1, X(f.x), Y(f.y), f.flip, false, 0.5 * (1 - f.t / f.life));
            } }
            var blink = h.iframes > 0 && !(h.dashT > 0) && !aloft && !(s.kch != null && s.kch.st == "gone" && h.iframes <= CONFIG.swing.safe) && !(s.pnk != null && (s.pnk.st == "won" || s.pnk.st == "king") && h.iframes <= CONFIG.pnk.safe) && !(s.rod != null && h.iframes <= CONFIG.hero.rod.guard) && !(s.sea != null && s.sea.st == "wave" && h.iframes <= CONFIG.hero.sea.guard) && !(s.clack != null && s.t < s.clack.safe) && !(s.goat != null && s.t < s.goat.safe) && !(s.bayun != null && s.t < s.bayun.safe) && !(s.pave != null && s.t < s.pave.safe) && !(s.kol != null && s.t < s.kol.safe) && !(s.crk != null && s.t < s.crk.safe) && !(s.lsh != null && s.t < s.lsh.hoot + CONFIG.hero.leshy.guard) && !(s.scp != null && (s.scpRow != null || s.scpN > 0 && s.t < s.scp.at + 0.5)) && !(s.div != null && (s.div.st == "shake" || s.div.n >= CONFIG.hero.divo.need || s.div.st == "rest" && s.div.t < 0.6)) && !(s.swn != null && s.swn.st == "turn") && !(s.sph != null && s.sph.st == "yes") && !(s.clewOn > 0) && !(s.mitPads > 0) && !(s.t < s.anvTmp - CONFIG.anvil.temper + CONFIG.anvil.safe) && !(s.t < s.jinSafe) && !(s.t < s.snzSafe) && !(s.t < s.pytSafe) && !(s.t < s.kasSafe) && !(s.league != null && h.iframes <= CONFIG.props.league.grace) && !(s.turnip != null && s.turnip.own) && s.swap == null && !(s.t - s.foxAt < CONFIG.hero.fox.iframes) && Floor(s.t * 20) % 2 == 0;   // a dodge is no wound: no blinking
            if (s.foxT > 0) {   // Лисий хвост: off at a run after a dodge, orange fox-fire streaming back off the feet
              double k = Min(1, s.foxT / 0.3); var dx = h.moving ? -h.facing : -s.foxSide;
              l.globalCompositeOperation = "lighter";
              glow(sx, sy + 8, 12, "rgba(255,150,60,A)", 0.3 * k);
              l.globalCompositeOperation = "source-over";
              for (int i = 0; i < 6; i++) {
                var q = (s.t * 3.5 + (double)i / 6) % 1; double x = Round(sx + dx * (4 + q * 14)); double y = Round(sy + 3 + (i % 3) * 3 - q * 3);
                l.globalAlpha = 0.9 * (1 - q) * k; l.fillStyle = T(i % 2) ? "#ff9a3a" : "#ffd08a";
                l.fillRect(dx > 0 ? x : x - 3, y, 4, 1); l.fillStyle = "#fff2d8"; l.fillRect(dx > 0 ? x : x + 3, y, 1, 1);
              }
              l.globalAlpha = 1;
            }
            double pose = T(sail) || aloft || onRug ? -1 : s.goat != null ? goatPose(s) : s.bayun != null ? bynPose(s) : s.pave != null ? pavPose(s) : -1;   // Коза-дереза, Кот учёный, Китоврас
            double gait = h.moving && !T(sail) && !aloft && !onRug ? Floor(s.t * 9) % 4 : 4 + Floor(s.t * 1.6) % 2, bun = s.kol != null && !T(sail) && !aloft && !onRug ? kolPose(s, gait) : s.crk != null ? crkPose(s, gait) : s.lsh != null && !T(sail) && !aloft && !onRug ? lshGait(s, gait) : s.scp != null && !T(sail) && !aloft && !onRug ? scpPose(s, gait) : s.div != null && !T(sail) && !aloft && !onRug ? divPose(s, gait) : -1;   // Колобок, Горшеня, Леший, Пострел, Птичница
            var fr = bun >= 0 ? bun : pose >= 0 ? pose : gait;   // aboard he stands
            double wood = s.lsh != null && bun >= 0 ? lshLook(s) : 0, my = sy + (T(wood) ? lshRise(wood) : 0);   // Леший: his middle is higher, the taller he is
            if (wood > 1) { shadow(sx, sy + 12, 10 + wood * 7); l.globalAlpha = 1; }
            if (!T(sail) && !aloft) rushWind(s, sx, sy, h);
            wardBerries(s, X, Y, true);
            poiseRing(s, sx, sy, true);
            if (s.stats.gild > 0 && !s.over && !blink) gildReady(s, sx, sy, true);   // Змеёвка
            if (s.stats.bayun > 0 && !s.over && !aloft) bynGauge(s, sx, sy, true);   // Кот учёный
            if (s.stats.pave > 0 && !s.over && !aloft && !blink) pavReady(s, sx, sy);   // Китоврас
            if (s.stats.kolob > 0 && !s.over && !aloft) { kolTrail(s, sx, sy, h); kolSong(s, sx, sy); }   // Колобок
            if (s.stats.comb > 0 && s.comb == null && !(s.combT > 0) && !s.over && !blink) combReady(s, sx, sy);   // Гребень Яги
            if (s.stats.clew > 0 && !s.over && !blink) clewHand(s, sx, sy);   // Клубок-путеводник
            if (s.clewOn > 0 && !s.over) clewAura(s, sx, sy, true);
            if (s.stats.yawn > 0 && !s.over && !blink) { dreamHerb(s, sx, sy); if (T(s.dreamN)) dreamCloud(s, sx, sy); }   // Сон-трава
            if (s.yearSeason >= 0 && !s.over) yearWheel(s, sx, sy);   // Колесо года at his feet
            double veil = hatVeil(s);   // Шапка-невидимка: he and all he wears go out of sight
            bool royal = s.mntT > 0 && !blink && !s.over && h.fly == null && !(veil > 0) && !(s.mntT < 1.5 && Floor(s.t * 8) % 2 != 0);   // Элита в мантии: her mantle on his shoulders
            if (royal) mntDrape(sx, sy - 13, 24, 26, h.moving ? -h.facing : 0);
            bool seat = s.depart != null && s.depart.st == "sit" && !(veil > 0);   // Присядем на дорожку
            if (s.depart != null && (s.depart.st == "ready" || s.depart.st == "go") && !blink && veil < 0.5 && !aloft) departBack(s, sx, sy, fr);
            if (!blink && pouchOn(s) && veil < 0.5) heroPouch(s, sx, sy, h.facing < 0, fr);   // «Тяжёлая сума» on his back
            if (!blink && veil < 0.5) heroDoll(s, sx, sy, h);   // Восковая кукла at his back shoulder
            if (seat) departSeat(s, sx, sy, fr);
            else if (rubOn(s) && !(veil > 0) && !s.over) rubHero(s, sx, my, fr);   // Рубаха наизнанку
            else if (s.sneeze != null && s.sneeze.st != "rest" && !(veil > 0) && !aloft && !T(sail) && pose < 0) sneezeHero(s, sx, my, fr);   // Чих к правде
            else if (veil > 0) spr(heroSprite(s), fr, sx, my, h.facing < 0, false, 1 - 0.8 * veil);
            else if (!blink && wood > 1) { spr(heroSprite(s), fr, sx, my, h.facing < 0, false); if (h.hurt > 0) spr(heroSprite(s), fr, sx, my, h.facing < 0, "white", 0.45); }   // Леший: a white giant would be too much
            else if (!blink) spr(heroSprite(s), fr, sx, my, h.facing < 0, h.hurt > 0 ? "white" : s.apart != null && s.apart.st == "out" ? "hollow" : null);
            if (s.stats.quilt > 0 && s.scraps > 0 && !blink && !(veil > 0)) spr("quiltPile", quiltPile(s), sx + (h.facing < 0 ? 7 : -7), sy + 2 + (h.moving ? fr % 2 : 0), h.facing < 0, s.scraps >= CONFIG.hero.quilt.need && Sin(s.t * 12) > 0.6);   // Лоскутница's scraps
            if (royal) mntCollar(sx, sy - 11, 22, 26);
            if (aloft) mortarTub(s, sx, sy, true);
            if (veil < 0.5) heroCrown(s, sx, sy - (wood > 1 ? lshTop(wood) : 0));
            if (s.grief != null && s.grief.st == "neck" && !blink && !s.over) griefNeck(s, sx, sy, fr);   // «Горе верёвочкой»
            if (s.salute != null && veil < 0.5 && !blink && h.fly == null) saluteBack(s, sx, sy);   // Потешные огни
            if (s.league != null && s.league.st == "worn" && !blink && !s.over && veil < 0.5) { leagueFeet(s, sx, sy); leaguePips(s, sx, sy); }   // Сапоги-скороходы
            if (s.fern != null && !blink && !s.over) fernHand(s, sx, sy, fr);   // Цвет папоротника
            if (s.stats.yoke > 0 && veil < 0.5 && !blink) heroYoke(s, sx, sy, fr);   // Коромысло
            poiseRing(s, sx, sy, false);
            if (s.t < s.anvTmp && !s.over && !blink && !(veil > 0)) anvTemper(s, fr, sx, my, h.facing < 0);   // Небесная кузня
            if (s.clewOn > 0 && !s.over) clewAura(s, sx, sy, false);   // Клубок-путеводник
            if ((s.stats.mitten > 0 || s.mitPads > 0) && !s.over && !blink && !aloft && veil < 0.5) mitHand(s, sx, sy);   // Рукавичка
            if (T(s.molN) && !s.over && !aloft) { molGlow(s, sx, sy); molPips(s, sx, sy); }   // Молодильное яблоко
            if (s.stats.sea > 0 && !s.over && !blink && !aloft && veil < 0.5) seaHandy(s, sx, sy);   // Море в бутылке
            if (s.stats.uzda > 0 && !s.over && !blink && !aloft && veil < 0.5) uzdHandy(s, sx, sy);   // Уздечка
            if (s.stats.zhmur > 0 && !s.over && !blink && !aloft && veil < 0.5) zhmHandy(s, sx, sy);   // Платок для жмурок
            if (s.stats.apple > 0 && !s.over && !blink && !aloft && veil < 0.5) molHand(s, sx, sy);
            if (s.stats.pyatak > 0 && !s.over && !blink && !aloft && veil < 0.5) pytHand(s, sx, sy);   // Неразменный пятак
            if (s.stats.gild > 0 && !s.over && !blink) gildReady(s, sx, sy, false);
            if (s.stats.bayun > 0 && !s.over && !aloft) bynGauge(s, sx, sy, false);
            wardBerries(s, X, Y, false);
            if (s.slumber != null && s.slumber.st == "yawn" && !s.over) slmDrowsy(s, sx, sy);   // Летал во сне
            if (s.stats.grace > 0 && h.iframes > 0 && !(h.dashT > 0) && !aloft) {   // Медный колокольчик: a gold ring holds round the hero while he can't be hurt
              double k = Min(1, h.iframes / (CONFIG.hero.iframes + s.stats.grace)); var R = 10 + (1 - k) * 5;
              l.globalAlpha = 0.2 + 0.5 * k; l.strokeStyle = "#ffd27a"; l.lineWidth = 1;
              l.beginPath(); l.ellipse(sx, sy + 1, R, R * 0.92, 0, 0, PI * 2); l.stroke();
              l.fillStyle = "#fff3b8"; for (int i = 0; i < 4; i++) { var an = i * PI / 2 + s.t * 3; l.fillRect(Round(sx + Cos(an) * R), Round(sy + 1 + Sin(an) * R * 0.92), 1, 1); }
              l.globalAlpha = 1;
            }
            if (h.snareT > 0 && !(s.mumHold > 0) && !s.traps.Exists(k => k.hero && !T(k.open) && !k.dead)) {   // held by roots: they coil round the legs, a twitch now and then as the hero strains (an old trap shows itself)
              var tw = Floor(s.t * 8) % 4 == 0 ? 1 : 0;
              for (int i = 0; i < 4; i++) {
                var y0 = sy + 12 - i * 2.5; var w = 7 - i * 0.5;
                l.fillStyle = T(i % 2) ? "#64402a" : "#40261a";
                for (int j = 0; j < 9; j++) { var q = (double)j / 8; l.fillRect(Round(sx - w + q * w * 2 + tw), Round(y0 - Sin(q * PI) * 1.5 + (T(i % 2) ? q * 2 : -q * 2)), 2, 1); }
              }
              l.fillStyle = "#8c6040"; l.fillRect(sx - 8, sy + 8, 1, 4); l.fillRect(sx + 7, sy + 7, 1, 5); l.fillRect(sx - 2, sy + 5, 1, 2);
              l.fillStyle = "#3a8a48"; l.fillRect(sx + 7, sy + 6, 2, 1);
            }
            forkHero(s, sx, sy);   // Распутье: the heat of the sword's road, or the falling green of the heart's
            foreach (var k in s.traps) if (k.hero && !T(k.open) && !k.dead) spr("trap", 3, X(k.x), Y(k.y) - 2);   // «Забытые капканы»: the old jaws shut on his leg, over his feet
            if (s.kasMight > 0) kasAura(s, sx, sy);   // Горшочек каши
            if (s.mlks.Count > 0) mlkWade(s, X, Y, sx, Round(Y(h.y + CONFIG.bog.foot)));   // Крынка молока
            if (s.irisMight > 0) irisAura(s, sx, sy);   // Радуга
            if (s.chinaGlow > 0) chinaAura(s, sx, sy);   // Посуда к счастью
            if (s.placeLeft > 0) {   // Место силы: a golden glow about him, sparks rising off him; out of the circle it dims as the gold wears off
              double gk = Min(1, s.placeLeft / CONFIG.omen.place.linger * 1.5);
              l.globalCompositeOperation = "lighter"; glow(sx, sy + 2, 14, "rgba(255,214,110,A)", (0.28 + 0.06 * Sin(s.t * 5)) * gk); l.globalCompositeOperation = "source-over";
              for (int i = 0; i < 3; i++) { double q = (s.t * 1.2 + i / 3.0) % 1; l.globalAlpha = (1 - q) * gk; l.fillStyle = "#fff2b0"; l.fillRect(Round(sx - 5 + i * 5 + Sin(q * 6 + i) * 1.5), Round(sy + 8 - q * 20), 1, 2); }
              l.globalAlpha = 1;
            }
            if (s.ropeT > 0) {   // Снежные ловчие: loops of the ice rope round his legs, frost glinting; they loosen in the last half second
              double k = Min(1, s.ropeT / 0.5);
              l.globalAlpha = k;
              for (int i = 0; i < 3; i++) {
                var y0 = sy + 11 - i * 2.5; var w = 7 - i;
                l.strokeStyle = "rgba(16,30,52,0.8)"; l.lineWidth = 2;
                l.beginPath(); l.ellipse(sx, y0, w, 1.6, 0.15 * (i - 1), 0, PI * 2); l.stroke();
                l.strokeStyle = T(i % 2) ? "#bfe6ff" : "#e8f8ff"; l.lineWidth = 1;
                l.beginPath(); l.ellipse(sx, y0, w, 1.6, 0.15 * (i - 1), 0, PI * 2); l.stroke();
              }
              l.fillStyle = "#ffffff"; var g = Floor(s.t * 8) % 4;
              l.fillRect(Round(sx - 5 + g * 3), Round(sy + 9), 1, 1);
              l.globalAlpha = 1;
            }
            drawHammer(X, Y, s, h, sx, sy);
            if (h.wade && !blink) {   // knee-deep in the mire: water over the feet, rings when walking
              pxEllipse(l, sx, sy + 11, 8, 2.5, "#1b382f");
              l.fillStyle = "#3f6e5e"; l.fillRect(sx - 6, sy + 10, 4, 1); l.fillRect(sx + 2, sy + 12, 3, 1);
              if (h.moving) {
                var k = (s.t * 2.5) % 1;
                l.strokeStyle = ("rgba(150,200,180," + ((0.6 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1;
                l.beginPath(); l.ellipse(sx, sy + 11, 8 + k * 8, (8 + k * 8) * 0.35, 0, 0, PI * 2); l.stroke();
              }
            }
            if (h.chillT > 0) {   // frosted feet while sliding on ice
              glow(sx, sy + 10, 12, "rgba(150,210,255,A)", 0.5);
              l.fillStyle = "#e6f6ff";
              for (int k = 0; k < 3; k++) l.fillRect(Round(sx - 6 + ((s.t * 20 + k * 5) % 12)), Round(sy + 6 + ((k * 7 + Floor(s.t * 8)) % 6)), 1, 1);
            }
            if (s.drumT > 0 && !blink) {   // Боевой барабан: a warm beat rings out from the hero's feet, fading in its last second
              double k = Min(1, s.drumT); var q = (s.t % DRUM_BEAT) / DRUM_BEAT; var rr = 6 + q * 12;
              glow(sx, sy + 6, 18, "rgba(255,140,60,A)", (0.3 + 0.35 * (1 - q)) * k);
              l.strokeStyle = ("rgba(255,190,90," + ((0.95 * (1 - q) * k).toFixed(2)) + ")"); l.lineWidth = 1;
              l.beginPath(); l.ellipse(sx, sy + 11, rr, rr * 0.35, 0, 0, PI * 2); l.stroke();
            }
            if (s.lullOn && !blink) {   // Затишье: a still pool of pale light at the hero's feet, a few motes rising slowly
              glow(sx, sy + 8, 16, "rgba(160,200,255,A)", 0.28);
              l.strokeStyle = ("rgba(190,220,255," + ((0.55 + 0.25 * Sin(s.t * 3)).toFixed(2)) + ")"); l.lineWidth = 1;
              l.beginPath(); l.ellipse(sx, sy + 11, 10, 3.5, 0, 0, PI * 2); l.stroke();
              l.fillStyle = "#e8f2ff";
              for (int k = 0; k < 3; k++) { var t = (s.t * 0.6 + (double)k / 3) % 1; l.globalAlpha = 1 - t; l.fillRect(Round(sx - 7 + k * 7), Round(sy + 8 - t * 16), 1, 1); }
              l.globalAlpha = 1;
            }
            if (s.beastOn && !blink) {   // Загнанный зверь: a crimson glow at his feet throbs like a racing heart, each beat sends a ring out, red sparks fly up off him
              var q = s.t % 0.7; var beat = opt.flash ? Min(1, Exp(-q / 0.09) + (q > 0.16 ? 0.6 * Exp(-(q - 0.16) / 0.09) : 0)) : 0.4;
              l.globalCompositeOperation = "lighter";
              glow(sx, sy + 4, 22, "rgba(255,40,40,A)", 0.22 + 0.3 * beat);
              l.globalCompositeOperation = "source-over";
              l.strokeStyle = ("rgba(255,70,60," + ((0.5 + 0.45 * beat).toFixed(2)) + ")"); l.lineWidth = 1;
              l.beginPath(); l.ellipse(sx, sy + 11, 10 + 2 * beat, 3.6 + beat * 0.7, 0, 0, PI * 2); l.stroke();
              if (opt.flash && q < 0.45) {   // the beat's ring runs out over the ground and fades
                var k = q / 0.45;
                l.strokeStyle = ("rgba(255,110,90," + ((0.75 * (1 - k)).toFixed(2)) + ")");
                l.beginPath(); l.ellipse(sx, sy + 11, 11 + k * 14, 3.9 + k * 5, 0, 0, PI * 2); l.stroke();
              }
              for (int k = 0; k < 6; k++) {
                var t = (s.t * 1.4 + (double)k / 6) % 1; var side = T(k % 2) ? 1 : -1;
                l.globalAlpha = 1 - t * t; l.fillStyle = t < 0.35 ? "#ffd0b0" : "#ff4a3a";
                l.fillRect(Round(sx + side * (4 + (k % 3) * 2) + side * t * 4), Round(sy - 2 - t * 16), 1, 2);
              }
              l.globalAlpha = 1;
            }
            if (s.heelWarn && T(s.heel) && !blink) {   // «Тень по пятам»: he has stood too long, his shadow is nearly on him; a cold ring closes in
              var W2 = CONFIG.heels.warn; double k = Max(0, Min(1, (s.stillT - (heelLag(s) - W2)) / W2)); var R = 22 - 12 * k;
              pxEllipse(l, sx, sy + 11, R, R * 0.36, ("rgba(20,10,40," + ((0.18 + 0.3 * k).toFixed(2)) + ")"));
              l.lineWidth = 1;
              foreach (var (o, c) in new (double, string)[] { (0, "196,180,255"), (1.5, "110,90,220") }) {
                l.strokeStyle = ("rgba(" + (c) + "," + ((0.55 + 0.45 * k).toFixed(2)) + ")");
                l.beginPath(); l.ellipse(sx, sy + 11, R + o, (R + o) * 0.36, 0, 0, PI * 2); l.stroke();
              }
              l.fillStyle = "#efeaff";
              for (int i = 0; i < 6; i++) { var an = (double)i / 6 * PI * 2 + s.t * 2; l.fillRect(Round(sx + Cos(an) * R), Round(sy + 11 + Sin(an) * R * 0.36) - 1, 1, 2); }
            }
            if (s.numbT > 0 && !blink) {   // Ледяная ворожея: numb hands: a pale ring at his feet runs down with the time left, ice glints round him
              double k = Min(1, s.numbT / ENEMIES["frostwitch"].numb.t); double fade = Min(1, s.numbT / 0.5);
              l.strokeStyle = ("rgba(20,40,70," + ((0.45 * fade).toFixed(2)) + ")"); l.lineWidth = 3;
              l.beginPath(); l.ellipse(sx, sy + 11, 13, 4.7, 0, -PI / 2, -PI / 2 + PI * 2 * k); l.stroke();
              l.strokeStyle = ("rgba(190,235,255," + ((0.9 * fade).toFixed(2)) + ")"); l.lineWidth = 1;
              l.beginPath(); l.ellipse(sx, sy + 11, 13, 4.7, 0, -PI / 2, -PI / 2 + PI * 2 * k); l.stroke();
              for (int i = 0; i < 5; i++) {
                var an = (double)i / 5 * PI * 2 + s.t * 0.8; var tw = 0.5 + 0.5 * Sin(s.t * 7 + i * 1.7);
                double gx = Round(sx + Cos(an) * 10); double gy = Round(sy - 1 + Sin(an) * 7);
                l.fillStyle = ("rgba(220,248,255," + ((fade * (0.35 + 0.65 * tw)).toFixed(2)) + ")");
                l.fillRect(gx, gy, 1, 1); if (tw > 0.8) { l.fillRect(gx - 1, gy, 3, 1); l.fillRect(gx, gy - 1, 1, 3); }
              }
              for (int i = 0; i < 3; i++) {   // flakes falling off his hands
                var q = (s.t * 0.9 + (double)i / 3) % 1; double fx2 = Round(sx + (i - 1) * 6 + Sin(s.t * 3 + i) * 1.5); double fy2 = Round(sy - 2 + q * 14);
                l.fillStyle = ("rgba(240,252,255," + ((fade * 0.8 * (1 - q)).toFixed(2)) + ")"); l.fillRect(fx2, fy2, 1, 1);
              }
            }
            if (s.burrs.Count > 0 && !blink) heroBurrs(s, sx, sy, h.facing < 0);   // Репейная элита: burrs stuck on him
            heroBar(h, sx, sy, s);
            if (s.leafOn) leafRise(s, sx, sy);   // Подорожник: leaves drift up round him while the wound mends
            if (s.yearSeason >= 0 && !s.over) yearMotes(s, sx, sy);   // Колесо года
            seenHero = new SeenHero { fr = fr, sx = sx, sy = sy, blink = blink };
            return;
          }
          if (a.stakeK != null) {   // Частокол: bursts up out of the ground point first, stands leaning out towards the foes, cracks as it wears,
            // and at the end sinks back; Калёный острог's points glow
            var k = a.stakeK; int wr = k.hp <= k.wear / 3 ? 2 : k.hp <= k.wear * 2 / 3 ? 1 : 0; var sp = SP[k.hot ? "stakeHot" : "stake"][wr + (k.seed < 0.6 ? 3 : 0)];
            double sx = X(k.x), foot = Y(k.y) + 2;
            if (sx < -20 || foot < -10 || sx > W + 20 || foot > H + 40) return;
            double up = Min(1, k.t / 0.08), sink = Max(0, Min(1, (k.life - k.t) / Sim.STAKE.sink));
            double hgt = Max(1, Round(sp.h * Min(up, sink)));
            l.drawImage(k.lean < 0 ? sp.f : sp.n, 0, 0, sp.w, hgt, Round(sx - (double)sp.w / 2), foot - hgt, sp.w, hgt);   // the point comes up first and goes down last
            if (k.hot) { l.globalCompositeOperation = "lighter"; glow(sx + k.lean, foot - hgt + 3, 6, "rgba(255,130,40,A)", 0.22 + 0.08 * Sin(s.t * 7 + k.seed * 9)); l.globalCompositeOperation = "source-over"; }
            return;
          }
          if (a.stakeRope != null) {   // a rope lashing two stakes together, sagging between them, a dark under-line so it reads on snow
            var k = a.stakeRope; var n = a.next; double x0 = X(k.x), y0 = Y(k.y) - 7, x1 = X(n.x), y1 = Y(n.y) - 7, len = Max(1, Round(Hypot(x1 - x0, y1 - y0)));
            if (x0 < -30 && x1 < -30 || x0 > W + 30 && x1 > W + 30 || y0 < -30 && y1 < -30 || y0 > H + 40 && y1 > H + 40) return;
            for (var i = 1; i < len; i++) {
              double q = i / len, x = Round(x0 + (x1 - x0) * q), y = Round(y0 + (y1 - y0) * q + Sin(q * PI) * 1.6);
              l.fillStyle = "#2e1e0c"; l.fillRect(x, y + 1, 1, 1);
              l.fillStyle = i % 3 != 0 ? "#b89458" : "#d8b878"; l.fillRect(x, y, 1, 1);
            }
            return;
          }
          if (T(a.mound) && T(a.mound.dam)) {   // Бобр-запрудник: a stake of the dam shoots up out of the mire, stands, and at the end sinks back
            var m = a.mound; var sp = SP["damLog"][(m.i + m.dam) % 2]; var sx = X(m.x); var foot = Y(m.y) + 3;
            if (sx < -20 || foot < -10 || sx > W + 20 || foot > H + 30) return;
            double up = Min(1, m.t / 0.14); double sink = Max(0, Min(1, (m.life - m.t) / ENEMIES["beaver"].dam.sink));
            double hgt = Max(1, Round(sp.h * Min(up, 0.35 + 0.65 * sink)));
            l.globalAlpha = 0.4 + 0.6 * sink;
            l.drawImage(sp.n, 0, 0, sp.w, hgt, Round(sx - (double)sp.w / 2), foot - hgt, sp.w, hgt);   // the top comes up first and goes down last
            l.globalAlpha = 1;
            return;
          }
          if (T(a.mound)) {   // Обвал: the heap drops into place, lies there, and at the end sinks into the dust
            var m = a.mound; var sp = SP["caveheap"][Floor(m.seed * 2) % 2]; var sx = X(m.x); var sy = Y(m.y);
            if (sx < -40 || sy < -20 || sx > W + 40 || sy > H + 50) return;
            double drop = Max(0, 1 - m.t / 0.16); double fade = Max(0, Min(1, (m.life - m.t) / 1.5));
            l.globalAlpha = fade;
            l.drawImage(sp.n, Round(sx - (double)sp.w / 2), Round(sy - 30 - drop * 26 + (1 - fade) * 8));
            l.globalAlpha = 1;
            return;
          }
          if (T(a.idol)) {   // Сторожевой идол: grinds up out of the ground, its eyes flare as it throws, it flickers before it falls
            var p = a.idol; var sp = SP[p.gold ? "idolGold" : "idol"][p.flash > 0 ? 1 : 0]; var sx = X(p.x); var foot = Y(p.y) + 8;
            if (sx < -20 || foot < -10 || sx > W + 20 || foot > H + 30) return;
            double up = Min(1, p.age / IDOL.rise); double hgt = Max(1, Round(sp.h * up));
            shadow(sx, foot, 7);
            if (p.lured > 0 && up >= 1) {   // Ваятель: rings of ember light drawing in towards a beckoning idol
              var R = IDOL.lure * s.stats.area * PPU; var q = (s.t * 0.9 + p.seed) % 1; var r = R * (1 - q) * 0.7 + 6;
              l.strokeStyle = p.gold ? "#ffd27a" : "#ff9a4a"; l.lineWidth = 1; l.globalAlpha = 0.35 * Sin(PI * q);
              l.beginPath(); l.ellipse(sx, foot - 1, r, r * 0.5, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1;
            }
            l.globalAlpha = p.life < 1 ? 0.6 + 0.4 * Cos(p.life * 22) : 1;
            l.drawImage(sp.n, 0, 0, sp.w, hgt, Round(sx - (double)sp.w / 2), foot - hgt + 1, sp.w, hgt);   // the top comes up first
            l.globalAlpha = 1;
            if (p.flash > 0) { l.globalCompositeOperation = "lighter"; glow(sx, foot - 13, 7, p.gold ? "rgba(255,210,90,A)" : "rgba(255,140,60,A)", 0.5 * p.flash / 0.14); l.globalCompositeOperation = "source-over"; }
            return;
          }
          if (T(a.pet)) {   // Дух-волк: a see-through wolf with a soft glow, lunging when it bites
            var p = a.pet; var hop = Round((Or(p.hop, 0)) * 1.6); var sx = X(p.x) + (p.bite > 0 ? p.face * 3 : 0); var sy = Y(p.y) - 4 - hop;
            if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) return;
            var name = a.moon ? "moonWolf" : "spiritWolf";
            if (T(p.leap)) {   // Прыжок: a ghostly streak back along the arc, a shadow left on the ground below
              shadow(X(p.x), Y(p.y) + 7, Max(5, 10 - hop * 0.3));
              var J = p.leap;
              for (int k = 1; k <= 3; k++) {
                double kk = Max(0, J.k - k * 0.12); var q = 1 - (1 - kk) * (1 - kk);
                spr(name, 1, X(J.x0 + (J.tx - J.x0) * q), Y(J.y0 + (J.ty - J.y0) * q) - 4 - Round(Sin(PI * kk) * 16), p.face < 0, false, 0.26 - k * 0.06);
              }
            }
            l.globalCompositeOperation = "lighter";
            glow(sx, sy, 16, a.moon ? "rgba(170,150,255,A)" : "rgba(110,180,255,A)", T(p.leap) ? 0.45 : 0.28);
            l.globalCompositeOperation = "source-over";
            if (T(p.leap)) { spr(name, 1, sx, sy, p.face < 0, false, 0.92); return; }
            if (p.run) foreach (var (o, al2) in new (double, double)[] { (7, 0.12), (3.5, 0.22) }) spr(name, Floor(s.t * 12), sx - p.face * o, sy, p.face < 0, false, al2);
            spr(name, p.run ? Floor(s.t * 12) : 0, sx, sy, p.face < 0, p.bite > 0.08, 0.88);
            return;
          }
          if (T(a.heel)) { drawHeel(s, a.heel, X, Y); return; }
          if (a.camelS != null) {   // Призрачный караван: a ghost camel on its lane, half see-through, its bundles (solid goods) on its back
            var c = a.camelS; var v = s.caravan; var C = CONFIG.caravan; var sx = X(c.x); var sy = Y(c.y);
            if (v == null || sx < -50 || sy < -50 || sx > W + 50 || sy > H + 30) return;
            var fade = v.end ? Max(0, 1 - v.endT / C.fade) : Min(1, v.t / 0.8); var flip = v.dir < 0; double fr = Floor(v.t * 5 + c.i * 1.3) % 4;
            double sh = s.t - c.knockAt < 0.15 ? (T(Floor(s.t * 40) % 2) ? 1 : -1) : 0; var ox = sx - 23 + sh; var oy = sy - 37;
            pxEllipse(l, sx, sy, 17, 3.5, "rgba(10,34,38," + (0.22 * fade).toFixed(3) + ")");
            var ahead = c.i >= 1 ? v.camels[(int)c.i - 1] : null;
            if (ahead != null) {   // the halter rope to the tail of the camel ahead, sagging
              var ax = X(ahead.x) + (flip ? 16 : -16); var ay = Y(ahead.y) - 21; var bx = sx + (flip ? -20 : 20); var by = sy - 30;
              l.globalAlpha = 0.85 * fade; l.fillStyle = "#5a3a1e";
              for (int i = 0; i <= 12; i++) { var k = i / 12.0; l.fillRect(Round(ax + (bx - ax) * k), Round(ay + (by - ay) * k + Sin(k * PI) * 3), 1, 1); }
              l.globalAlpha = 1;
            }
            l.globalCompositeOperation = "lighter";
            glow(sx, sy - 18, 26, "rgba(110,220,200,A)", (0.1 + Sin(s.t * 2 + c.i) * 0.03) * fade);
            l.globalCompositeOperation = "source-over";
            spr("camel", fr, sx + sh, sy - 18, flip, false, 0.74 * fade);
            for (int k = 0; k < c.packs; k++) { var px = PACK_AT[k][0]; var py = PACK_AT[k][1]; spr("camelPack", (c.i + k) % 3, ox + (flip ? 46 - px : px), oy + py, flip, false, fade); }
            if (!v.end) for (int i = 0; i < 3; i++) {   // ghost dust lifting off its feet
              var q = (s.t * 0.8 + i / 3.0 + c.i * 0.37) % 1;
              l.globalAlpha = 0.5 * (1 - q) * fade; l.fillStyle = "#c4f2e6";
              l.fillRect(Round(sx + (flip ? 1 : -1) * (8 + i * 6 + q * 6)), Round(sy - 1 - q * 10), 1, 1);
            }
            l.globalAlpha = 1;
            return;
          }
          if (T(a.dwS)) { drawDw(s, a.dwS, X, Y); return; }   // Сухостой
          if (a.dewH != null) { drawDewHead(s, a.dewH, X, Y); return; }
          if (a.dewS != null) { drawDewLeaves(a.dewS, X, Y); return; }   // Росянка
          if (T(a.rickS)) { drawRick(s, a.rickS, X, Y); return; }   // Скирда: it stands up out of the rye; a blow shakes it and straw flies; alight, it burns down to a charred heap
          if (a.smanS != null) { drawSman(s, a.smanS, X, Y); return; }   // Снеговик
          if (T(a.hdgS)) { hdgDraw(s, a, X, Y); return; }   // «Живая изгородь»
          if (a.thbS != null) { thbDraw(s, a.thbS, a.thbI, X, Y); return; }   // Элита-напёрсточница
          if (a.doorS != null) { drawDoor(s, a.doorS, a.doorI, X, Y); return; }   // Элита-привратница
          if (a.griefS) { drawGrief(s, X, Y); return; }   // «Горе верёвочкой»
          if (a.apartS) { drawSoul(s, X, Y); return; }   // «Душа нараспашку»
          if (a.oddF != 0) { drawOddFire(s, a, X, Y); return; }   // «Чёт и нечет»
          if (a.huskS != null) { drawHusk(s, a.huskS, X, Y); return; }   // Элита-матрёшка
          if (a.clewC != null) { drawClew(s, a.clewC, X, Y); return; }   // Клубок-путеводник
          if (a.mitM != null) { drawMitten(s, a.mitM, X, Y); return; }   // Рукавичка
          if (a.combC != null) { combTree(s, a.combC, a.combI, X, Y); return; }   // Гребень Яги
          if (a.vankaS != null) { drawVanka(s, a.vankaS, X, Y); return; }   // Ванька-встанька
          if (a.emlK != null) { emlDraw(s, a, X, Y); return; }   // Емелина печь
          if (a.kosA != null) { kosDraw(s, a, X, Y); return; }   // Кощеев ларец
          if (a.btrK != null || a.btrD || a.btrC) { btrDraw(s, a, X, Y); return; }   // Тридцать три богатыря
          if (a.dvoL != null) { dvoDraw(s, a, X, Y); return; }   // Двое из сумы
          if (a.hosE != null) { if (a.hosU) hosBulge(s, a.hosE, hosPath(s, a.hosE, X, Y)); else hosBarrel(s, a.hosE, X, Y); return; }   // Костяной пожарный
          if (a.kchS != null) { kchDraw(s, a, X, Y); return; }   // Качели
          if (a.krvS != null) { krvLoaf(s, a, X, Y); return; }   // Каравай
          if (a.trlS != null) { trlDraw(s, a, X, Y); return; }   // Вагонетки
          if (a.jstS != null) { jstDraw(s, a, X, Y); return; }   // Призрачный турнир
          if (a.krsS != null) { krsDraw(s, a, X, Y); return; }   // Карусель на льду
          if (a.sphS != null) { drawSph(s, a.sphS, X, Y); return; }   // Каменный сфинкс
          if (a.swnS != null) { drawSwn(s, a.swnS, X, Y); return; }   // Царевна-лягушка
          if (a.swnA != null) { drawSwnArrow(s, a.swnA, X, Y); return; }
          if (a.eggS != null) { drawDragonEgg(s, a.eggS, X, Y); return; }   // Драконье яйцо
          if (a.orgS != null) { drawOrgPipe(s, a.orgS, a.orgK, X, Y); return; }   // Хрустальный орган
          if (a.gateS != null) { drawGate(s, a.gateS, X, Y, fdt); return; }   // Ворота заставы
          if (a.hutS != null) { drawHut(s, a.hutS, X, Y); return; }   // Избушка на курьих ножках
          if (a.anvS != null) { drawAnv(s, a.anvS, X, Y); return; }   // Небесная кузня
          if (a.sawS != null) { drawSaw(s, a.sawS, X, Y); return; }   // Подкидная доска
          if (a.samS != null) { drawSamovar(s, a.samS, X, Y); return; }   // Самовар
          if (T(a.veinS)) {   // Самоцветная жила: it pushes up out of the floor; a blow or the hero's digging shakes it and knocks a crystal out; it sinks back
            var v = a.veinS; var C = CONFIG.vein; var sx = X(v.x); var sy = Y(v.y);
            if (sx < -30 || sy < -50 || sx > W + 30 || sy > H + 30) return;
            var up = T(v.end) ? Max(0, 1 - v.endT / C.sink) : Min(1, v.t / C.rise); var f = v.end == "done" ? 5 : Min(4, Floor((1 - v.left / C.n) * 5));
            var late = !T(v.end) && v.t > C.life - 4; var sh = s.t - v.restAt < 0.12 || (v.digging && v.digT > C.dig * 0.7) || (late && Floor(s.t * 8) % 4 == 0) || (v.end == "done" && v.endT < 0.3) ? (T(Floor(s.t * 40) % 2) ? 1 : -1) : 0;
            pxEllipse(l, sx, sy, 14, 4, "rgba(12,8,30,0.45)");
            if (f < 5) {
              l.globalCompositeOperation = "lighter";
              glow(sx, sy - 10, 22, "rgba(150,120,255,A)", (0.16 + Sin(s.t * 3 + v.seed * 9) * 0.05) * up * (0.4 + 0.6 * v.left / C.n));
              l.globalCompositeOperation = "source-over";
            }
            if (up < 1) { l.save(); l.beginPath(); l.rect(sx - 16, sy - 40, 32, 42); l.clip(); }
            spr("vein", f, sx + sh, sy - 9 + Round((1 - up) * 22));
            if (up < 1) l.restore();
            if (f < 5 && up >= 1) {   // a twinkle on a crystal
              var q = (s.t * 1.3 + v.seed) % 1; var pts = new double[][] { new double[] { -9, -14 }, new double[] { 8, -15 }, new double[] { -5, -19 }, new double[] { 4, -21 }, new double[] { 0, -23 } }; double k = Floor(s.t * 1.3 + v.seed * 7) % (5 - f) + f;
              if (q < 0.35) { var pv = pts[(int)Min(4, k)]; var px = pv[0]; var py = pv[1]; l.globalAlpha = 1 - q / 0.35; l.fillStyle = "#ffffff"; l.fillRect(sx + px, sy + py - 1, 1, 3); l.fillRect(sx + px - 1, sy + py, 3, 1); l.globalAlpha = 1; }
            }
            if (v.digging) {   // the hero at it: sparks fly where he digs
              var hx = X(s.hero.x); var hy = Y(s.hero.y) + 2; var ux = sx - hx; var uy = sy - 8 - hy; var ul = Or(Hypot(ux, uy), 1); double bx = Round(hx + ux / ul * 6); double by = Round(hy + uy / ul * 6);
              var k = v.digT / C.dig;
              if (k > 0.75) for (int i = 0; i < 4; i++) { var an = i * 1.7 + s.t * 20; l.fillStyle = T(i % 2) ? "#ffd27a" : "#ffffff"; l.fillRect(bx + Round(Cos(an) * (2 + (k - 0.75) * 16)), by + Round(Sin(an) * (2 + (k - 0.75) * 10)), 1, 1); }
            }
            return;
          }
          if (a.forkS != null) { forkStoneDraw(s, a.forkS, X, Y); return; }   // Распутье
          if (a.jinS != null) { jinLamp(s, a.jinS, X, Y); return; }   // Джинн
          if (a.flxS != null) { drawFlx(s, a.flxS, X, Y); return; }   // Полудница
          if (a.vlkS != null) { vlkStump(s, a.vlkS, X, Y); return; }   // Волкодлак
          if (a.vlkB != null) { vlkBody(s, a.vlkB, X, Y); return; }
          if (T(a.charmS)) {   // Заговорённая элита: the charm stone grinds up out of the ground; it shudders when a blow chips it
            var c = a.charmS; var sx = X(c.x); var sy = Y(c.y);
            if (sx < -20 || sy < -40 || sx > W + 20 || sy > H + 20) return;
            var Tr = CONFIG.elite.traits["charm"]; double f = Min(3, Tr.hits - c.hits); double rise = Min(1, c.t / 0.35); var sh = s.t - c.restAt < 0.18 ? (T(Floor(s.t * 40) % 2) ? 1 : -1) : 0;
            pxEllipse(l, sx, sy + 2, 9, 3, "rgba(12,8,30,0.4)");
            double R = Round((c.r + s.hero.r) * PPU * 0.8);   // where to step: a jade ring of runes on the ground round its root
            l.strokeStyle = "rgba(8,34,26,0.45)"; l.lineWidth = 1; l.beginPath(); l.ellipse(sx, sy + 3, R, R * 0.4, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = ("rgba(127,240,200," + ((0.85 * rise).toFixed(2)) + ")"); l.lineWidth = 1; l.setLineDash(new double[] { 3, 2 }); l.lineDashOffset = s.t * 8;
            l.beginPath(); l.ellipse(sx, sy + 2, R, R * 0.4, 0, 0, PI * 2); l.stroke(); l.setLineDash(new double[] {  });
            l.globalCompositeOperation = "lighter";
            glow(sx, sy - 6, 16, "rgba(90,230,190,A)", (0.16 + Sin(s.t * 4 + c.id) * 0.05) * rise);
            l.globalCompositeOperation = "source-over";
            if (rise < 1) { l.save(); l.beginPath(); l.rect(sx - 12, sy - 40, 24, 43); l.clip(); }
            spr("charmStone", f, sx + sh, sy + 2 - 10 + Round((1 - rise) * 20));
            if (rise < 1) l.restore();
            var q = (s.t * 0.7 + c.id * 0.31) % 1;   // a fleck of light rising off the rune
            l.globalAlpha = 1 - q; l.fillStyle = "#dcfff2"; l.fillRect(Round(sx + Sin(q * 7 + c.id) * 2), Round(sy - 10 - q * 14), 1, 1); l.globalAlpha = 1;
            return;
          }
          if (T(a.gyreS)) {   // Элита в каменном вихре: a stone whirling round its elite, tumbling, a trail of dust behind it; it shudders when chipped
            var c = a.gyreS; var sx = X(c.x); var sy = Y(c.y);
            if (sx < -20 || sy < -30 || sx > W + 20 || sy > H + 20) return;
            var Tr = CONFIG.elite.traits["gyre"]; double lift = 7; double grow = Min(1, c.t / 0.3); var sh = s.t - c.restAt < 0.15 ? (T(Floor(s.t * 40) % 2) ? 1 : -1) : 0;
            pxEllipse(l, sx, sy + 1, Max(1, Round(4 * grow)), 1.5, "rgba(12,8,30,0.35)");
            for (int k = 1; k <= 3; k++) {   // dust kicked up along the way it came
              var an = c.a - k * 0.22;
              double dx = Round(sx - (Cos(c.a) - Cos(an)) * (Tr.R + 8) * PPU); double dy = Round(sy - lift - (Sin(c.a) - Sin(an)) * (Tr.R + 8) * Tr.flat * PPU);
              l.globalAlpha = 0.5 - k * 0.13; l.fillStyle = k == 1 ? "#c8b08a" : "#8a7458"; l.fillRect(dx, dy + (k % 2), k == 1 ? 2 : 1, 1);
            }
            l.globalAlpha = 1;
            double f = Min(2, Tr.hits - c.hits) * 2 + (Floor(s.t * 9 + c.i) % 2);
            if (grow < 1) spr("gyreStone", f, sx + sh, sy - lift, false, false, grow);
            else spr("gyreStone", f, sx + sh, sy - lift);
            return;
          }
          if (T(a.ball)) { drawFlail(s, a.w, a.ball, a.i, X, Y); return; }
          if (a.glass != null) { drawGlass(s, a.glass, X, Y); return; }
          if (a.quilt != null) { drawQuilt(s, a.quilt, X, Y); return; }
          if (a.quiltN > 0) return;   // under a quilt: only its hump shows
          if (a.under && (a.thbId > 0 || (a.lasso != null && a.lasso.ph == "thb"))) return;   // Элита-напёрсточница: under a thimble
          if (a.divG) { divGoose(s, X, Y); return; }   // Птичница
          if (a.hatS) { drawHatGhost(s, X, Y); return; }
          if (a.rugS != null) { drawRug(s, a.rugS, X, Y); return; }
          if (a.rugFlat != null) { var e = a.rugFlat; double ex = X(e.x), ey = Y(e.y); if (ex > -40 && ey > -40 && ex < W + 40 && ey < H + 40) drawCarpet(s, e, ENEMIES[e.type], ex, ey, frozen); return; }
          if (a.besom) { drawBroom(s, a.w, a.i, X, Y); if (a.w.sweep.leaf[(int)a.i] > 0 && !a.w.sweep.done) leafWhirl(s, h, a.w.sweep, (int)a.i, X, Y); return; }
          if (T(a.crag)) { drawCrag(s, a.crag, a.i, s.aval.t, X, Y); return; }   // Лавина: a crag the snow will part round
          if (T(a.stag)) {   // a twilight stag at full gallop: see-through, glowing, an afterimage and dust behind it
            var d = a.stag; var dir = s.herd.dir; var sx = X(d.x); var sy = Y(d.y) - 6;
            if (sx < -40 || sy < -40 || sx > W + 40 || sy > H + 40) return;
            double fr = Floor(s.t * 13 + d.ph);
            shadow(sx, sy + 17, 20);
            l.fillStyle = "rgba(210,200,240,0.55)";
            for (int i = 0; i < 4; i++) {
              var q = (s.t * 3 + i * 0.25 + d.ph) % 1;
              l.fillRect(Round(sx - dir * (8 + q * 16)), Round(sy + 16 - q * 5 - (i % 2) * 2), 2, 1 + (q < 0.5 ? 1 : 0));
            }
            l.globalCompositeOperation = "lighter";
            glow(sx, sy, 18, "rgba(160,150,255,A)", 0.3);
            l.globalCompositeOperation = "source-over";
            spr("stag", fr - 1, sx - dir * 6, sy, dir < 0, false, 0.18);
            spr("stag", fr, sx, sy, dir < 0, false, 0.92);
            return;
          }
          if (T(a.captive)) { drawCaptive(s, a.captive, X, Y); return; }
          if (T(a.wispL)) { drawWisp(s, a.wispL, X, Y); return; }
          if (T(a.watchF)) { drawWatch(s, a.watchF, X, Y); return; }
          if (T(a.sailB)) { drawSailBoat(s, a.sailB, X, Y); return; }
          if (a.helmF != null) { helmFly(s, a.helmF, X(a.helmF.x), Y(a.helmF.y)); return; }
          if (T(a.millS)) { drawMill(s, a.millS, X, Y); return; }
          if (a.ploughP != null) { drawPlough(s, a.ploughP, X, Y); return; }
          if (T(a.pendB)) { drawPend(s, a.pendB, X, Y); return; }
          if (a.seineS != null) { drawSeine(s, a.seineS, X, Y); return; }
          if (a.salS != null) { drawRocket(s, a.salS, X, Y); return; }
          if (a.leagueK != null) { leagueSolo(s, a.leagueK, X, Y); return; }   // Сапоги-скороходы
          if (a.kasP != null) { drawKasPot(s, a.kasP, X, Y); return; }   // Горшочек каши
          if (a.sauA != null) { sauFruit(s, a.sauA, X, Y); return; }   // Яблочко на блюдечке
          if (a.turB != null) { turnipBody(s, a.turB, X, Y); return; }   // Репка
          if (a.uhvW != null) { uhvPole(s, a.uhvW, X, Y); return; }   // Ухват
          if (a.uhvO != null) { uhvStove(s, a.uhvO, X, Y); return; }   // Садись на лопату
          if (a.lasso != null && a.lasso.ph == "uhvin") return;   // …in the stove
          if (a.oxoB != null) { oxoRival(s, a.oxoW, a.oxoB, X, Y); return; }   // Крестики-нолики
          if (a.rshP != null) { rshSieve(s, a.rshO, a.rshP, X, Y); return; }   // Решето
          if (a.rshV != null) { rshWonFly(s, a.rshV, X, Y); return; }
          if (a.lasso != null && a.lasso.ph == "rsh") return;   // in it
          if (a.sklP != null) { sklPin(s, a.sklW, a.sklP, X, Y); return; }   // Скалка
          if (a.sklC != null) { sklWheel(s, a.sklC, X, Y); return; }
          if (a.lasso != null && a.lasso.ph == "skl") return;   // wound on it
          if (a.bowA != null) { bowStand(s, a.bowA, X, Y); return; }   // Верная стрела
          if (a.grdF != null) { grdFigure(s, a.grdF, a.grdK, X, Y); return; }   // Городки
          if (a.domP != null) { dominoSlab(a.domP, a.domR, a.domK, X, Y, s.t); return; }   // Каменное домино
          if (a.eglC0 != null) { eglCoin(s, a.eglC0, X, Y); return; }   // Орёл или решка
          if (a.eglB != null) { eglBarDraw(s, a.eglB, a.eglJ, X, Y, 0); return; }
          if (a.gstK != null) { gstDraw(s, a.gstK, X, Y); return; }   // Упала вилка
          if (a.depP != null) { departPole(s, a.depP, X, Y); return; }   // Присядем на дорожку
          if (a.clothK != null) { if (a.clothK.st == "tie") clothSack(s, a.clothK, X, Y); else clothRoll(s, a.clothK, X, Y); return; }   // Скатерть-самобранка
          if (a.fernP != null) { fernPot(s, a.fernP, X, Y); return; }   // Цвет папоротника
          if (a.pileP != null) { drawPile(s, a.pileP, X, Y); return; }   // Просыпанная соль
          if (a.swordS != null) { drawSword(s, a.swordS, X, Y); return; }
          if (T(a.mirageD)) { drawMirage(s, a.mirageD, X, Y); return; }
          if (a.beltS != null) { drawBelt(s, a.beltS, X, Y); return; }
          if (T(a.peddler)) {   // the merchant on his rug, lantern flickering, a coin bobbing over his hat
            var tr = a.peddler; var sx = X(tr.x); var sy = Y(tr.y) - 14;
            if (sx < -30 || sy < -50 || sx > W + 30 || sy > H + 30) return;
            double fl = Floor(s.t * 6 + tr.n) % 2; double bob = Round(Sin(s.t * 3) * 1.5); var flip = h.x < tr.x;
            spr("trader", fl, sx, sy, flip);
            l.globalCompositeOperation = "lighter";
            glow(sx + (flip ? -11 : 11), sy - 6, 10, "rgba(255,190,90,A)", 0.35 + fl * 0.1);
            l.globalCompositeOperation = "source-over";
            spr("coin", Floor(s.t * 8) % 4, sx, sy - 22 + bob);
            return;
          }
          if (a.altarStone) {   // the standing stone at the back of the dais, a crystal bobbing over it
            var sx = X(a.x); var sy = Y(al.y) - 21;
            if (sx < -20 || sy < -50 || sx > W + 20 || sy > H + 30) return;
            var on = T(s.vow) || al.charge > 0 ? 1 : 0; double bob = Round(Sin(s.t * 2.4) * 1.5);
            spr("altarStone", on, sx, sy);
            spr("altarGem", on, sx, sy - 22 + bob);
            l.globalCompositeOperation = "lighter";
            glow(sx, sy - 22 + bob, 12, "rgba(169,121,255,A)", T(on) ? 0.5 : 0.25 + Sin(s.t * 3) * 0.08);
            l.globalCompositeOperation = "source-over";
            return;
          }
          if (a.prop) {   // lantern: stands on its base, flame flickers
            var sx = X(a.x); var sy = Y(a.y);
            if (sx < -20 || sy < -40 || sx > W + 20 || sy > H + 20) return;
            var ps = SP[propSpr][0];
            shadow(sx, sy + 2, 14);
            spr(propSpr, Floor(s.t * 8 + a.seed * 4), sx, sy + 3 - (double)ps.h / 2);
            l.globalCompositeOperation = "lighter";
            glow(sx, sy - 13, 12, ("rgba(" + (PROP_GLOW[propSpr] ?? PROP_GLOW["lantern"]) + ",A)"), 0.22 + Sin(s.t * 9 + a.seed * 7) * 0.05);
            l.globalCompositeOperation = "source-over";
            if (lampsOn) lampMark(s, sx, sy, a.seed);
            return;
          }
          {   // a foe (or a prop): its own scope, so the names above can be used again
          if (a.irisT > 0) return;   // Радуга: on its way over (irisAir)
          if (a.chinaT > 0) { chinaFoe(s, a, X, Y); return; }   // Посуда к счастью
          if (a.brsSt == "flat") return;   // Элита-рисовальщица, a picture on the ground (brsSheet)
          if (a.uzdU) { uzdUnder(s, X, Y, 1); return; }   // Уздечка: under the hero
          if (a.lasso != null && a.lasso.ph == "uzd") { uzdFoe(s, a, X, Y); return; }
          if (a.lasso != null && a.lasso.ph == "zhm") { zhmFoe(s, a, X, Y); return; }   // Платок для жмурок: he is «it»
          if (a.lasso != null && a.lasso.ph == "mol") { molFoe(s, a, X, Y); return; }   // Молодильное яблоко: a child for a while
          if (a.frogT > 0) { irisFrog(s, a, X, Y); return; }   // …and a frog
          if (a.gildT > 0) { gildFoe(s, a, X, Y); return; }   // Змеёвка: a golden statue
          if (s.sneeze != null && !a.boss && (a.snzT > 0 || s.t - a.snzP < 0.24)) { sneezeFoe(s, a, X, Y); return; }   // Чих к правде
          if (a.rubT > 0) { rubFoe(s, a, X, Y); return; }   // Рубаха наизнанку
          if (a.papT > s.t && !a.boss) { papFoe(s, a, X, Y); return; }   // Чистый лист
          if (a.yawnT > 0 || a.napT > 0) { yawnFoe(s, a, X, Y); return; }   // Сон-трава: yawning, or asleep
          if (a.feastT == 4) return;   // Скатерть-самобранка: rolled up in it
          if (a.pile > 0 && s.piles.Exists(P => P.id == a.pile && P.st == "mill")) return;   // Просыпанная соль: drawn with the free-for-all
          var d = T(a.spr) ? spreadSprite(a.type, a.spr) : ENEMIES[a.type];   // Рудоед grows into bigger sprites
          var sx = X(a.x); var sy = Y(a.y);
          if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) return;
          if (T(d.mimic)) {   // Фонарь-обманка: asleep, drawn exactly as this map's lantern (only it blinks now and then); awake, up on its legs
            var pglow = ("rgba(" + (PROP_GLOW[propSpr] ?? PROP_GLOW["lantern"]) + ",A)");
            if (a.sleep) {
              var ps = SP[propSpr][0];
              shadow(sx, sy + 2, 14);
              spr(propSpr, Floor(s.t * 8 + a.phase * 4), sx, sy + 3 - (double)ps.h / 2);
              l.globalCompositeOperation = "lighter";
              glow(sx, sy - 13, 12, pglow, 0.22 + Sin(s.t * 9 + a.phase * 7) * 0.05);
              l.globalCompositeOperation = "source-over";
              if (lampsOn) lampMark(s, sx, sy, a.phase);
              if ((s.t + a.phase * 3) % 4.2 < 0.24) {   // the tell: two eyes open for a blink
                var F = MIMIC_FACE[propSpr] ?? MIMIC_FACE["lantern"]; double x0 = Round(sx - (double)ps.w / 2); double y0 = Round(sy + 3 - ps.h);
                foreach (var eye in F) { double ex = eye[0], ey = eye[1];
                  var x = x0 + Round(ex); var y = y0 + Round(ey);
                  l.fillStyle = "#1a0608"; l.fillRect(x - 1, y, 3, 1);
                  l.fillStyle = "#fff6d0"; l.fillRect(x, y, 1, 1);
                }
              }
              return;
            }
            var mice = frozen; var name = mimicSprite(s); var ms = SP[name][0]; var gy = sy + 3;
            var k = a.state == "wake" ? Min(1, 1 - a.stateT / d.mimic.rise) : 1;
            shadow(sx, sy + 2, 18);
            var mjit = a.state == "wake" && !mice ? (T(Floor(s.t * 30) % 2) ? 1 : -1) : 0;
            l.save(); l.beginPath(); l.rect(sx - 40, gy - 80, 80, 80); l.clip();   // the legs unfold out of the ground
            spr(name, mice ? 0 : Floor(s.t * 12 + a.phase), sx + mjit, gy - (double)ms.h / 2 + Round((1 - k) * 6), h.x < a.x, a.flash > 0 ? "white" : mice ? "ice" : null);
            l.restore();
            l.globalCompositeOperation = "lighter";
            glow(sx, gy - ms.h + 9, 12, pglow, 0.3 + Sin(s.t * 13 + a.phase) * 0.08);
            l.globalCompositeOperation = "source-over";
            return;
          }
          var body = T(d.chain) && !a.head ? d.chain.part : T(d.knife) ? vlkPose(a) : T(d.jinn) ? jinPose(a) : d.sprite;   // Жильный многоног: its parts behind the head
          var sz = SP[body][0];
          var ice = frozen && !a.boss;
          if (T(d.lord) && a.state == "arrive") { lordRise(s, a, d, sx, sy, sz); return; }   // Явление: still rising out of the shadow
          if (T(a.blink)) { shadeBlink(s, a, d, sx, sy); return; }   // Теневая элита: going into its shadow, gone, or coming up
          if (T(d.rides)) { drawCarpet(s, a, d, sx, sy, ice); if (a.dazeT > 0.1 && !ice) dazeStars(sx, sy - 14, s.t * 5 + a.phase, 2); return; }   // Шальной ковёр
          if (T(a.jin) && a.state == "jinout") { var k = s.jins.Find(q => q.id == a.jinK); if (k != null) { jinRise(s, a, k, sx, sy, X, Y); return; } }   // Джинн: on his way out of the lamp
          if (T(a.jin)) { var k = s.jins.Find(q => q.id == a.jinK); double up = jinLift(s, a); if (k != null) jinTail(s, X(k.x) + 13 * k.sd, Y(k.y) - 15, sx - 3, sy - up + 22, a.id, 1); }   // Джинн: his tail of smoke
          if (a.rideP == "on") { /* aboard one: the carpet casts the shadow */ }
          else if (T(a.illusion)) { /* Двоящаяся элита: a double is haze and casts no shadow — the one tell of the real one */ }
          else if (a.state == "latch" || a.state == "hide") { /* Лесной клещ on the hero or in the grass: no shadow of its own */ }
          else if (a.sawI > 0) { /* Подкидная доска: on the plank, off the ground */ }
          else if (T(d.dive)) { var up = flyLift(a, d.dive); shadow(sx, sy + (double)sz.h / 2 - 1, up > 12 ? 12 : 18); }   // Пустынный гриф: high up, a small shadow
          else if (T(d.stove)) { double sk = a.elite ? 1.5 : 1; foreach (double o in new double[] { -7, 0, 7 }) pxEllipse(l, sx, Round(sy + (17 - (a.elite ? 8 : 0)) * sk + 2 + o * 0.6 * sk), Round(19 * sk - Abs(o) * 0.6), Round(6 * sk), "rgba(12,6,14,0.3)"); }   // Печь-погорелица: a broad one, under her feet
          else if (T(d.plague)) shadow(sx, sy + (double)sz.h / 2 - 1, a.state == "swarm" ? 9 : 11);   // Саранча: its shadow stays on the ground
          else if (T(d.flax)) shadow(sx, sy + 10, 18);   // Полудница
          else if (T(d.hose)) shadow(sx, sy + 10, a.elite ? 32 : a.state == "hosfly" ? 13 : 18);   // Костяной пожарный
          else if (T(d.wrap)) shadow(sx, sy + 11, a.elite ? 30 : 17);   // Мумия-размотайка
          else if (T(d.rink)) shadow(sx, sy + 9, (a.elite ? 1.7 : 1) * (a.state == "ermjump" ? 12 : a.state == "ermslip" || a.state == "ermdown" ? 30 : 20));   // Горностай-фигурист
          else if (T(d.whistle)) { double u = rakRise(a); var p = s.rakH.Find(q => q.id == a.id && (q.st == "up" || a.state == "rakoff")); if (u > 0 && p != null) rakMound(Round(X(p.x)), Round(Y(p.y)) + 4, u, s.t); else shadow(sx, sy + 9, a.elite ? 40 : 28); }   // Рак-свистун: his hill
          else if (T(d.lode)) foreach (double o in new double[] { -3, 0, 3 }) pxEllipse(l, sx, sy + (a.elite ? 29 : 16) + o, (a.elite ? 26 : 17) - Abs(o), 4, "rgba(12,8,30,0.2)");   // Железняк: a broad one
          else if (T(d.jinn) && !T(a.jin)) shadow(sx, sy + 10, 14);   // Джинн: a lamp stands on the ground
          else if (!d.ghost && !d.@float) shadow(sx, sy + (double)sz.h / 2 - 1, Max(8, sz.w * 0.7));
          else shadow(sx, sy + (double)sz.h / 2 + 3, d.@float ? Max(8, sz.w * 0.55) : 8);
          if (a.rallyT > 0 && !ice && !T(a.state)) {   // rallied by a banner: crimson streaks flying off behind it as it marches
            var bx = a.x > h.x ? 1 : -1; var fy = sy + Round((double)sz.h / 2); double x0 = Round(sx + bx * ((double)sz.w / 2 - 1)); var k = (s.t * 6 + a.phase) % 1;
            l.fillStyle = "rgba(255,90,70,0.75)";
            foreach (var (oy, len) in new (double, double)[] { (-6, 4), (-2, 6), (2, 3) }) l.fillRect(bx > 0 ? x0 + Round(k * 3) : x0 - len - Round(k * 3), fy + oy - Round(sz.h * 0.25), len, 1);
          }
          bool surge = a.surgeT > 0 && !ice && !a.elite, held = a.hushT > 0 && !surge && !ice && !a.elite;   // Элита с бубном: bounding on the beat, or holding still before it
          if (surge) {   // golden streaks fly off behind it
            double ax = a.x - h.x, ay = a.y - h.y, k = Min(1, a.surgeT / BOUND_S);
            l.fillStyle = "rgba(255,216,100," + (0.3 + 0.6 * k).toFixed(3) + ")";
            foreach (var (o, len) in new (double, double)[] { (-5, 5), (-1, 9), (3, 6) }) {
              if (Abs(ax) >= Abs(ay)) { double x0 = Round(sx + Sign(ax) * sz.w / 2); l.fillRect(ax > 0 ? x0 : x0 - len, sy + o, len, 1); }
              else { double y0 = Round(sy + Sign(ay) * sz.h / 2) - 5; l.fillRect(sx + o, ay > 0 ? y0 : y0 - len, 1, len); }
            }
          } else if (held) {   // two golden ticks under its planted feet
            double fy = sy + Round(sz.h / 2.0) + 1, w = Max(3, Round(sz.w * 0.22));
            l.fillStyle = "rgba(255,216,100,0.85)"; l.fillRect(Round(sx - w - 2), fy, w, 1); l.fillRect(Round(sx + 2), fy, w, 1);
          }
          var slowed = a.slowT > 0 && !ice && !a.boss; var aT = slowed ? s.t * 0.45 : s.t;   // a slowed foe's legs drag too
          var fr = ice || held || a.sawI > 0 || a.depT > 0 || a.rideP == "on" ? Floor(a.phase) : Floor(aT * (T(d.moth) ? (a.litT > 0 ? 18 : 13) : d.wobble ? 12 : d.@float ? 5 : 7) + a.phase);
          double bob = ice || T(d.plague) || a.phoS > s.t || a.phoT > s.t ? 0 : d.ghost || d.@float ? Round(Sin(s.t * 3 + a.phase) * 2)
            : a.leapT > 0 ? -Round(Sin(PI * (1 - a.leapT / d.latch.air)) * 6)   // Лесной клещ: up in its leap
            : a.jigT > 0 && a.solo == a.jigN ? soloBob(a)   // Гусляр: squatting and springing up
            : a.jigT > 0 ? -Round(Sin(PI * Min(1, a.jigA / a.jigD)) * 7)   // Гусли-самогуды: a hop in the round dance
            : a.depT > 0 ? departLow(a, d.@float || d.ghost || T(d.dive), sz.w, sz.h)   // Присядем на дорожку: it sits
            : a.turT > 0 ? (a.turT == 2 && s.turnip != null ? Round(turTug(s.turnip) * 2) : 0)   // Репка: down on their heels at each pull
            : a.feastT > 0 ? (a.feastT == 2 ? -Round(Abs(Sin(s.t * 8 + a.phase * 3)) * 2) : a.feastT == 3 ? Round(Sin(s.t * 1.7 + a.phase) * 0.8) : 0)   // Скатерть-самобранка: eating, or dozing over an empty dish
            : a.gazeT > 0 ? -Round(Abs(Sin(s.t * 7 + a.phase)) * 2) : 0;   // Потешные огни: it hops for a better look
          if (T(d.latch) && a.state == "hide") {   // Лесной клещ in wait: a tuft of grass like any other, but it twitches now and then
            var tw = !ice && (s.t * 1.1 + a.phase) % 1.8 < 0.35; var j = tw ? (T(Floor(s.t * 26) % 2) ? 1 : -1) : 0;
            pxEllipse(l, sx, sy + 3, 4, 1.5, "#24432e");   // the grass grows thicker where they sit
            spr("tuft", 2, sx + j, sy);
            if (tw) {   // a glimpse of its back and legs
              l.fillStyle = "#6a2a22"; l.fillRect(Round(sx - 1 + j), Round(sy + 2), 3, 1);
              l.fillStyle = "#3a1612"; l.fillRect(Round(sx - 3 + j), Round(sy + 3), 1, 1); l.fillRect(Round(sx + 3 + j), Round(sy + 3), 1, 1);
            }
            return;
          }
          if (T(d.burrow) && a.under) {   // under the ash: a mound of cinders creeping along, sparks rising off it
            var gy = sy + Round((double)sz.h / 2) - 2;
            l.globalCompositeOperation = "lighter"; glow(sx, gy - 1, 9, "rgba(255,110,30,A)", 0.14 + Sin(s.t * 7 + a.phase) * 0.05); l.globalCompositeOperation = "source-over";
            pxEllipse(l, sx, gy, 6, 2.5, "#3a2a24");
            pxEllipse(l, sx, gy - 1, 4, 1.6, "#4e3a30");
            l.fillStyle = "#ff7a24";
            for (int i = 0; i < 3; i++) l.fillRect(Round(sx - 4 + i * 3 + Sin(s.t * 9 + i + a.phase)), gy - (i % 2), 1, 1);
            l.fillStyle = "#ffc54a";
            for (int i = 0; i < 2; i++) { var q = (s.t * 1.4 + (double)i / 2 + a.phase) % 1; l.fillRect(Round(sx - 2 + i * 4 + Sin(q * 9) * 1.5), Round(gy - 2 - q * 9), 1, 1); }
            return;
          }
          if (T(d.burrow) && !ice && (a.state == "dive" || (a.state == "up" && a.stateT > d.burrow.up - 0.25))) {   // bursting out, or sinking back
            var k = a.state == "dive" ? a.stateT / d.burrow.dive : (d.burrow.up - a.stateT) / 0.25; var gy = sy + Round((double)sz.h / 2);
            l.save(); l.beginPath(); l.rect(sx - 40, gy - 80, 80, 80); l.clip();
            spr(d.sprite, fr, sx, sy + Round((1 - k) * sz.h * 0.85), h.x < a.x, a.flash > 0);
            l.restore();
            pxEllipse(l, sx, gy, 8, 2.5, "#2a1e1c");
            return;
          }
          if (T(a.master) && !ice) glow(sx, sy - 3, 13, "rgba(120,255,110,A)", 0.22 + Sin(s.t * 5 + a.phase) * 0.06);   // raised by a priest
          if (a.boss) glow(sx, sy, d.final ? 48 : 36, d.final ? "rgba(170,110,255,A)" : "rgba(255,120,40,A)", d.final ? 0.2 : 0.12);
          if (T(d.lord) && a.state == "rush") {   // afterimages streaming behind a rush
            foreach (var (o, al) in new (double, double)[] { (18, 0.16), (11, 0.26), (5, 0.4) }) spr(d.sprite, 0, sx - a.cdx * o * PPU, sy + bob - a.cdy * o * PPU, a.cdx < 0, false, al);
          }
          if (T(d.lord) && a.state == "spin" && !ice) {   // a slow violet halo while the spiral turns
            l.globalCompositeOperation = "lighter";
            glow(sx, sy - 4, 40, "rgba(197,140,255,A)", 0.18 + Sin(s.t * 14) * 0.06);
            l.globalCompositeOperation = "source-over";
          }
          if (T(d.lord) && a.state == "cast") {   // gathering ring before a volley
            var k = 1 - a.stateT / d.lord.windup; double rr = Round((1 - k) * 46 + 12);
            l.globalAlpha = 0.3 + k * 0.6; l.strokeStyle = "#ff5a8a"; l.lineWidth = 2;
            l.beginPath(); l.ellipse(sx, sy - 4, rr, rr * 0.8, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1;
          }
          var hop = d.charge != null && d.charge.hop;   // toads: 0 sit, 1 crouch, 2 in the air, 3 land
          var hfr = hop ? (ice ? 0 : a.state == "windup" ? 1 : a.state == "dash" ? 2 : a.state == "rest" ? 3 : 0) : T(d.howl) || a.den > 0 ? packFrame(a, d, ice, s.t, fr) : T(d.gaggle) ? gooseFrame(a, ice, s.t, fr) : T(d.plague) ? locustFrame(a, d.plague, s.plague, s.t, ice) : T(d.gaze) ? crowFrame(a, d.gaze, ice) : T(d.toss) ? harvFrame(a, fr) : T(d.jab) ? heronFrame(a, ice, s.t) : T(d.elk) ? elkFrame(a, ice, s.t, fr) : T(d.rank) ? castleFrame(a, ice) : T(d.stove) ? stoveFrame(s, a, ice, fr) : T(d.lode) ? lodeFrame(s, a, ice, fr) : T(d.lace) ? lacerFrame(s, a, ice, fr) : T(d.whistle) ? rakFrame(s, a, ice, fr) : T(d.rink) ? ermFrame(s, a, ice) : T(d.wrap) ? mumFrame(s, a, ice) : T(d.hose) ? hosFrame(a, ice ? 0 : s.t) : fr;
          double lift = (T(d.dive) ? flyLift(a, d.dive) : hop && a.state == "dash" && !ice ? Round(Sin(PI * (1 - a.stateT / d.charge.dash)) * 7) : 0)
            + (!double.IsNaN(a.tossAt) && s.t - a.tossAt < a.tossDur ? Round(Sin(PI * (s.t - a.tossAt) / a.tossDur) * 16) : 0)   // Гейзеры: flung up by the steam
            + (a.state == "ringrush" && !ice ? Round(Sin(PI * Max(0, Min(1, 1 - (a.stateT - ENEMIES["shewolf"].howl.on) / ENEMIES["shewolf"].howl.fly))) * 11) : 0)   // Седая волчица: her wolves in the leap
            + (surge && !T(a.state) ? Round(Sin(PI * Min(1, a.surgeT / BOUND_S)) * 7) : held ? -1 : 0)   // Элита с бубном: up in the bound, or crouched for it
            + (a.toySt == "run" && !ice ? Round(Abs(Sin(s.t * 13)) * 5 * a.toyT / CONFIG.elite.traits["toy"].run) : 0)   // Заводная элита: hopping along while the spring is strong
            + (T(a.stlSt) ? stlTall(a, ice) : 0)   // Элита на ходулях
            + (a.swapFly && s.swap != null ? Round(Sin(PI * Min(1, s.swap.t / CONFIG.elite.traits["swap"].air)) * 24) : 0)   // Элита-подменыш: flying to the hero's place
            + (a.matT > 0 ? Round(Sin(PI * (1 - a.matT / CONFIG.elite.traits["matry"].air)) * 26) : a.matN > 0 && !ice && !(a.dazeT > 0) && !(a.trapT > 0) ? Round(Abs(Sin(s.t * (7 + 1.5 * (3 - a.matN)) + a.phase)) * 5) : 0)   // Элита-матрёшка: leaping out of her shell, or hopping along in it
            + (a.pitUp > s.t && !ice ? Round(Sin(PI * (a.pitUp - s.t) / CONFIG.chasm.hop) * 15) : 0)   // «Пропасть за спиной»: springing out of it
            + (a.sawI > 0 || a.sawFly != null ? sawFoeLift(s, a) : 0)   // Подкидная доска: sitting on it, or thrown off it
            + (a.hurl != null ? hurlLift(a, sz) : 0)   // Элита-метательница: held up over its head, or flying
            + (a.lasso != null ? lassoLift(a) : 0)   // Аркан: caught, or flying back into the crowd
            + (T(a.seaC) && s.sea != null ? seaLift(s, a) : 0)   // Море в бутылке: up on the wave
            + (a.net && s.seine != null ? seineLift(s.seine, a, s.t) : 0)   // Невод: heaped up in the bag, struggling
            + (a.bub != null ? bubLift(a) : 0)   // Зачарованные пузыри: hanging in a bubble
            + (T(a.ride) ? riderLift(s, a) : 0)   // Шальной ковёр: hopping on, aboard, hopping off or falling
            + (T(d.rank) && !ice ? castleLift(a, d.rank) : 0)   // Каменная тура: hopping to the next square
            + (T(d.gaze) && a.state == "hop" && !ice ? crowLift(a, d.gaze) : 0)   // Пугало: up off its pole and down
            + (T(d.plague) && !ice ? locustLift(a, d.plague, s.plague, s.t) : 0)   // Саранча: hopping, or on the wing
            + (T(d.gaggle) && a.state == "flee" && !ice ? Round(Abs(Sin(s.t * 9 + a.phase)) * 5) : 0)   // Гуси: half running, half flying
            + (T(d.hose) ? hosLift(s, a, ice) : 0)   // Костяной пожарный
            + (T(d.wrap) ? Round(MUM_LIFT * (a.elite ? 1.7 : 1)) + (a.state == "mumglee" && !ice ? Round(Abs(Sin(s.t * 9)) * 7) : 0) : 0)   // Мумия-размотайка: her feet on the sand; hopping for joy
            + (T(d.rink) ? ermLift(a) : 0)   // Горностай-фигурист: in the air on his jump
            + (T(d.whistle) ? rakLift(a) : 0)   // Рак-свистун: up on his hill
            + (T(d.lode) ? LODE_LIFT : 0)   // Железняк: his shell, not his jaws, is the middle of him
            + (T(d.flax) ? NOON_LIFT - (ice ? 0 : noonBob(s, a.phase)) + (a.state == "flxgo" ? Round((d.flax.bye - a.stateT) * 26) : 0) : 0)   // Полудница: afloat
            + (T(d.jinn) && !ice ? jinLift(s, a) : 0)   // Джинн: afloat, or in a hop of his lamp
            + (T(d.knife) && T(a.state) && !ice ? vlkLift(a) : 0)   // Волкодлак: over the stump, or in his spring
            + (T(d.jab) && a.state == "fly" ? heronLift(a, d.jab) : 0)   // Цапля: in flight to a pool
            - (a.swimT > 0 && !ice ? Round(sz.h * (a.elite ? 1.7 : 1) * 0.3 * swimDip(a)) : 0)   // Тонкий лёд: sunk to the chest
            - (a.lasso != null && a.lasso.ph == "mlk" && !ice ? mlkSunk(a, sz.h) : 0)   // Крынка молока: up to the chest in it
            - (a.pitT > 0 && !ice ? Round(sz.h * (a.elite ? 1.7 : 1) * 0.42 * chmDip(a)) : 0)   // «Пропасть за спиной»: down in the pit
            - (a.bkhT > s.t && !ice ? Round(sz.h * (a.elite ? 1.7 : 1) * 0.2 * bkhSunk(s, a)) : 0);   // Бархан: sunk to the waist in sand
          if (a.riseT > 0) {   // a drowned climbing back out of the mire, or the dead out of the ground
            var k = 1 - a.riseT / (Or(a.riseMax, CONFIG.bog.riseT)); var gy = sy + Round((double)sz.h / 2);
            l.save(); l.beginPath(); l.rect(sx - 40, gy - 80, 80, 80); l.clip();
            spr(d.sprite, 0, sx, sy + Round((1 - k) * sz.h * 0.8), h.x < a.x, a.flash > 0, a.restless ? 0.75 : double.NaN);
            if (a.restless) spr(d.sprite, 0, sx, sy + Round((1 - k) * sz.h * 0.8), h.x < a.x, true, 0.45 * (1 - k) + 0.25);   // «Неупокоенные»: a pale shade, palest as it breaks the ground
            l.restore();
            pxEllipse(l, sx, gy, 8, 2.5, MAPS[Or(s.mapId, "forest")].bog ? "#1b382f" : "#26221e");   // mire, or a hole under the flagstones
            return;
          }
          if (a.elite) {
            var eheave = T(d.roll) && a.state == "heave" && !ice;
            int doll = a.matN > 0 ? (int)(CONFIG.elite.traits["matry"].n - a.matN) : -1; double k1 = (sz.w > 24 ? 1.5 : 2) * (Or(a.grow, 1));   // Элита-матрёшка: which of her shells she has on
            double k = doll >= 0 ? 1 : k1; var list = SP[eheave ? "yetiHeave" : d.sprite]; var im = doll >= 0 ? SP["matry"][doll] : list[((hfr % list.Count) + list.Count) % list.Count];   // Ненасытная элита grows on its meals
            bool whirl = a.toySt == "spin" && !ice;   // Заводная элита: spinning like a top
            var eflip = whirl ? Cos(s.t * 24) < 0 : a.wepSt == "fun" ? a.id % 2 == 1 : T(d.stove) || T(d.lode) || T(d.lace) ? false : T(d.hose) ? hosFlip(s, a) : T(d.wrap) ? mumFlip(s, a) : T(d.rink) ? ermFlip(s, a) : T(d.whistle) ? a.cdx < 0 : T(d.rank) ? castleFrame(a, ice) >= 2 && a.cdx < 0 : T(a.state) && a.state != "cast" ? a.cdx < 0 : h.x < a.x;
            var img = a.flash > 0 ? (eflip ? im.wf : im.wn) : a.phoS > s.t && !ice ? sepia(eflip ? im.f : im.n) : ice ? icy(eflip ? im.f : im.n) : (eflip ? im.f : im.n);
            var tr = a.trait; var tc = Or(ELITE_GLOW[tr], "255,210,80");
            glow(sx, sy, Round(26 * (Or(a.grow, 1))), ("rgba(" + (tc) + ",A)"), (tr == "volatile" ? 0.4 + Sin(s.t * 11) * 0.18 : 0.35 + Sin(s.t * 6) * 0.1));
            var gq = tr == "glutton" ? Max(0, 1 - (s.t - a.gulpAt) / 0.35) : 0;   // Ненасытная элита: it swells as a meal goes down
            double bk = Or(a.blnK, 0), bD = 1.2 * Max(im.w, im.h) * k, bon = bk > 0 && s.t - a.blnAt < 0.18 ? Sin((s.t - a.blnAt) / 0.18 * PI) * 0.12 : 0; bool bflat = a.blnFlat > s.t && !ice;   // Надутая элита: round and wobbling, or flat as a rag
            double dw = Round(im.w * k * (1 + bon) * (bflat ? 1.25 : 1) * (1 + 0.2 * gq) * (whirl ? 0.4 + 0.6 * Abs(Cos(s.t * 24)) : 1)); double dh = Round(im.h * k * (1 + (bD / (im.h * k) - 1) * bk - bon) * (bflat ? 0.5 : 1) * (1 - 0.08 * gq)); double top = bflat ? Round(sy + im.h * k / 2 - (k - 1) * 4) - dh : a.blnSt == "ball" ? Round(sy - dh / 2 - 6 - (ice ? 0 : Sin(s.t * 4 + a.phase) * 3)) : T(a.blnSt) ? Round(sy - dh / 2 - 3) : doll >= 0 ? Round(sy - lift + sz.h * k1 / 2 - (k1 - 1) * 4) - dh : Round(sy + bob - lift - dh / 2 - (k - 1) * 4);
            if (tr == "swift" && !ice) {   // afterimages trailing away from the hero
              var ax = sx - X(h.x); var ay = sy - Y(h.y); var al = Or(Hypot(ax, ay), 1);
              foreach (var (o, al2) in new (double, double)[] { (10, 0.18), (5, 0.32) }) {
                l.globalAlpha = al2; l.drawImage(eflip ? im.wf : im.wn, Round(sx - dw / 2 + ax / al * o), Round(top + ay / al * o), dw, dh);
              }
              l.globalAlpha = 1;
            }
            if (tr == "shade" && !ice) {   // its shadow pools darker under it and smokes
              pxEllipse(l, sx, top + dh - 1, Round(dw * 0.36), Max(2, Round(dw * 0.12)), "#1a0e2a");
              l.fillStyle = "#3a2258";
              for (int i = 0; i < 4; i++) { var w = (s.t * 0.9 + (double)i / 4 + a.phase) % 1; l.globalAlpha = 0.8 * (1 - w); l.fillRect(Round(sx - dw * 0.3 + ((i * 11) % Max(1, Round(dw * 0.6)))), Round(top + dh - 3 - w * dh * 0.7), 2, 2); }
              l.globalAlpha = 1;
            }
            if (tr == "twins" && !T(a.illusion)) pxEllipse(l, sx, top + dh - 1, Round(dw * 0.36), Max(2, Round(dw * 0.12)), "rgba(12,8,30,0.5)");   // Двоящаяся элита: the real one's shadow at its feet, the tell
            if (tr == "rewind" && a.past != null && a.past.Count > 0 && !ice) {   // Возвратная элита: its echo where it was `back` s ago, a dotted thread of time to it
              var ro = a.past[0]; var rq = Min(1, (a.rwClock - ro.c) / CONFIG.elite.traits["rewind"].back);
              if (rq > 0.15) {
                var rox = X(ro.x); var roy = Y(ro.y); var rfo = dh / 2 - (k - 1) * 4 - 1; var rofl = rox > X(h.x); var rot = Round(roy - dh / 2 - (k - 1) * 4);
                l.fillStyle = "rgba(255,120,220," + (0.6 * rq).toFixed(3) + ")";
                for (int i = 1; i < 6; i++) { var u = (double)i / 6; l.fillRect(Round(rox + (sx - rox) * u) - 1, Round(roy + rfo + (sy - roy) * u), 3, 2); }
                l.globalCompositeOperation = "lighter"; glow(rox, roy, 22, "rgba(255,110,220,A)", 0.3 * rq); l.globalCompositeOperation = "source-over";
                l.globalAlpha = 0.3 * rq; l.drawImage(rofl ? im.f : im.n, Round(rox - dw / 2), rot, dw, dh);
                l.globalAlpha = (0.32 + 0.1 * Sin(s.t * 7 + a.phase)) * rq; l.drawImage(rofl ? im.wf : im.wn, Round(rox - dw / 2), rot, dw, dh);
                l.globalAlpha = 1;
              }
            }
            if (a.toySt == "run" || a.toySt == "rest") toyKey(Round(sx + (eflip ? 1 : -1) * dw * 0.3) + (a.toySt == "rest" && !ice ? Floor(s.t * 20) % 2 : 0), Round(top + dh * 0.5), eflip ? 1 : -1, a.toyKey);   // Заводная элита: the key in her back
            if (whirl) toyWhirl(s, sx, top, im.w * k, dh, false);
            if (T(a.stlSt) && a.stlSt != "sway") stlPoles(s, a, X, Y, sx, top + dh, ice);   // Элита на ходулях
            if (tr == "mantle" && !a.mntOff) mntDrape(sx, top, dw, dh, ice ? 0 : Sin(s.t * 5 + a.phase));   // Элита в мантии
            if (d.ghost) l.globalAlpha = 0.85;
            if (T(d.chainBall)) convictBall(a, X, Y, sx, top + dh / 2, dh / 2, eflip, false, k);
            if (doll >= 0) {   // Элита-матрёшка: swaying as she hops, cracked as the shell wears out
              double w = s.t * (7 + 1.5 * doll) + a.phase; bool still = ice || a.dazeT > 0 || a.trapT > 0;
              matryBody(a.flash > 0 ? im.wn : ice ? icy(im.n) : im.n, doll, sx, top, still || a.matT > 0 ? 0 : Cos(w) * 0.9, still ? 0 : a.matT > 0 ? 3 : Abs(Sin(w)) < 0.3 ? 2 : 0);
              if (!(a.flash > 0) && !ice) matryCracks(doll, sx, top, a.hp / a.maxHp, a.id % 89 + doll);
            } else if (a.blnSt == "kick" || a.blnSt == "zip") {   // Надутая элита: tumbling through the air, what she has left behind her
              double cy = top + dh / 2; bool zip = a.blnSt == "zip";
              for (int i = 6; i > 0; i--) { l.globalAlpha = 0.5 * (1 - (double)i / 7); pxEllipse(l, sx - a.blnUx * i * 9, cy - a.blnUy * i * 9 + (i % 2 != 0 ? 2 : -2), (zip ? 9 : 6) - i * 0.7, (zip ? 8 : 5) - i * 0.6, zip ? "#ffe8f4" : "#ffd040"); }
              l.globalAlpha = 1; l.save(); l.translate(Round(sx), Round(cy)); l.rotate(Round((zip ? Atan2(a.blnUy, a.blnUx) + Sin(s.t * 40) * 0.5 : s.t * 16) * 4) / 4); blnBody(img, -Floor(dw / 2), -Floor(dh / 2), dw, dh, (bD / (im.w * k) - 1) * bk); l.restore(); blnSkin(s, a, sx, top, dw, dh, bD);
            } else if (bk > 0) blnBody(img, Round(sx - dw / 2) + (a.blnSt == "aim" && !ice ? Floor(s.t * 30) % 2 * 2 - 1 : 0), top, dw, dh, (bD / (im.w * k) - 1) * bk);
            else if (a.depT > 0 && !d.@float && !d.ghost && !T(d.dive)) {   // Присядем на дорожку: an elite sits like the rest
              double t0 = top - bob;
              l.save(); l.beginPath(); l.rect(sx - 90, t0 - 60, 180, dh + 60); l.clip();
              l.drawImage(img, Round(sx - dw / 2), top, dw, dh);
              l.restore();
              departFeet(a, sx, t0 + dh / 2, dw, dh);
            } else if (a.stlSt == "sway") stlTopple(s, a, X, Y, img, dw, dh, sx, sy);   // Элита на ходулях: on her way down
            else if (stlLies(a)) {   // …and flat on the ground
              l.save(); l.translate(Round(sx), Round(top + dh * 0.7)); l.rotate((a.stlUx >= 0 ? 1 : -1) * PI / 2); l.drawImage(img, -Floor(dw / 2), -Floor(dh / 2), dw, dh); l.restore();
            } else if (a.wepSt == "fun") wepLying(s, a, img, sx, top, dw, dh, k, eflip, ice);   // Элита-несмеяна: rolling with laughter
            else if (a.mntFell > s.t) {   // Элита в мантии: pulled off her feet, she lies on her back
              double q = Min(1, (CONFIG.elite.traits["mantle"].fell - a.mntFell + s.t) / 0.22);
              l.save(); l.translate(Round(sx), Round(top + dh * (0.5 + 0.25 * q) - Sin(q * PI) * 14)); l.rotate((eflip ? 1 : -1) * Round(q * 4) / 4 * PI / 2); l.drawImage(img, -Floor(dw / 2), -Floor(dh / 2), dw, dh); l.restore();
            } else
            l.drawImage(img, Round(sx - dw / 2), top, dw, dh);
            if (tr == "mantle" && !a.mntOff) mntCollar(sx, top, dw, dh);
            if (tr == "photo") phoGear(s, a, sx, top, k, eflip, ice);
            if (tr == "gossip") gspGear(s, a, sx, top, dw, dh, k, eflip, ice);
            if (tr == "weep" && a.wepSt != "fun") wepGear(s, a, sx, top, dw, dh, k, eflip, ice);
            if (bk > 0 && a.blnSt != "kick" && a.blnSt != "zip") blnSkin(s, a, sx, top, dw, dh, bD);
            l.globalAlpha = 1;
            if (T(d.stove)) stoveOver(s, a, sx, top + dh / 2, ice, k);
            if (T(d.lode)) lodeOver(s, a, sx, top + dh * 0.76, ice, k);
            if (T(a.illusion) && !ice) {   // Двоящаяся элита: now and then a pale band runs down a double, as through haze
              var q = (s.t * 0.8 + a.id * 0.37) % 1;
              if (q < 0.3) { var row = Floor(q / 0.3 * (im.h - 1)); l.globalAlpha = 0.5; l.drawImage(eflip ? im.wf : im.wn, 0, row, im.w, 2, Round(sx - dw / 2), top + Round(row * k), dw, Round(2 * k)); l.globalAlpha = 1; }
            }
            if (T(d.chainBall)) convictBall(a, X, Y, sx, top + dh / 2, dh / 2, eflip, true, k);
            if (eheave) heldSnowball(a, d, sx, top, k);
            if (T(d.hook) && a.state != "reel") lureBulb(sx + (eflip ? -1 : 1) * Round(d.hook.lure[0] * PPU * k), top + dh / 2 + Round(d.hook.lure[1] * PPU * k), a.state == "lure" ? 1 - a.stateT / d.hook.windup : 0, s.t * 4 + a.phase);
            if (tr == "rewind" && a.backT > 0 && !ice) {   // turning its glass: a dial round it, the hand running backwards
              var dq = 1 - a.backT / CONFIG.elite.traits["rewind"].windup; double dR = Round(dw * 0.62); var dcy = top + dh / 2; var db = -PI / 2 - dq * PI * 2;
              l.strokeStyle = "rgba(255,140,230," + (0.45 + 0.4 * dq).toFixed(3) + ")"; l.lineWidth = 1;
              l.beginPath(); l.ellipse(sx, dcy, dR, dR * 0.8, 0, 0, PI * 2); l.stroke();
              l.fillStyle = "#ffd0f4";
              for (int i = 0; i < 12; i++) { var dc = (double)i / 12 * PI * 2; l.fillRect(Round(sx + Cos(dc) * dR) - 1, Round(dcy + Sin(dc) * dR * 0.8) - 1, 2, 2); }
              l.strokeStyle = "#ffffff"; l.lineWidth = 2;
              l.beginPath(); l.moveTo(sx, dcy); l.lineTo(Round(sx + Cos(db) * dR * 0.85), Round(dcy + Sin(db) * dR * 0.68)); l.stroke(); l.lineWidth = 1;
            }
            if (tr == "lapta" && !ice) lapHand(s, a, sx, top, dw, dh, eflip);   // Элита с лаптой: her bat
            if (tr == "tabor") tabDrum(s, a, sx, top, dw, eflip, ice);   // Элита с бубном: the tambourine in its hand
            if (tr == "leech" && a.sipXp > 0 && !ice) leechBelly(s, a, sx, top, dw, dh);   // Элита-пиявка: the light it drank
            if (whirl) toyWhirl(s, sx, top, im.w * k, dh, true);
            if (tr == "burr") burrHide(s, a, sx, top, dw, dh, ice);   // Репейная элита: its burrs, bristling as it winds up
            if (tr == "ward" && a.ward > 0) {   // a shimmering bubble, as thick as the shield is full
              var f = a.ward / a.wardMax; var rx = dw / 2 + 4; var ry = dh / 2 + 3; var cy = top + dh / 2;
              l.globalCompositeOperation = "lighter";
              glow(sx, cy, Max(rx, ry) + 4, "rgba(120,170,255,A)", 0.12 + f * 0.18);
              l.globalCompositeOperation = "source-over";
              l.strokeStyle = ("rgba(170,205,255," + ((0.35 + f * 0.5).toFixed(2)) + ")"); l.lineWidth = f > 0.5 ? 2 : 1;
              l.beginPath(); l.ellipse(sx, cy, rx, ry, 0, 0, PI * 2); l.stroke();
              var sh = (s.t * 1.6 + a.phase) % (PI * 2);   // a glint running round the rim
              l.strokeStyle = "rgba(235,245,255,0.85)"; l.lineWidth = 1;
              l.beginPath(); l.ellipse(sx, cy, rx, ry, 0, sh, sh + 0.7); l.stroke();
            } else if (tr == "mend" && a.mendT > 0 && !ice) {   // gathering light: pink motes drawn in, the glow swelling
              var Tr = CONFIG.elite.traits["mend"]; var kk = 1 - a.mendT / Tr.windup; var cy = top + dh / 2;
              l.globalCompositeOperation = "lighter"; glow(sx, cy, 18 + kk * 14, "rgba(255,140,200,A)", 0.25 + kk * 0.35); l.globalCompositeOperation = "source-over";
              for (int i = 0; i < 8; i++) {
                var an = (double)i / 8 * PI * 2 + a.phase; var dd = (1 - kk) * (Tr.r * PPU * 0.55) + 3;
                l.fillStyle = T(i % 2) ? "#ffffff" : "#ff9ad0";
                l.fillRect(Round(sx + Cos(an) * dd), Round(cy + Sin(an) * dd * 0.6), 2, 2);
              }
            } else if (tr == "shackle" && a.shackT > 0 && !ice) {   // Кандальная элита winding up: an iron chain whirled in a loop over its head, faster and faster, the cuff at its end
              var kk = 1 - a.shackT / CONFIG.elite.traits["shackle"].windup; var cy = top - 11; var sp = s.t * (8 + kk * 14) + a.phase; double rx = Round(dw * 0.3) + 3; double ry = 3; double n = 12;
              l.strokeStyle = ("rgba(200,210,235," + ((0.25 + kk * 0.4).toFixed(2)) + ")"); l.lineWidth = 1; l.beginPath(); l.ellipse(sx, cy, rx, ry, 0, 0, PI * 2); l.stroke();   // the blur of the loop
              var pts = new List<(double x, double y)>(); for (int i = 0; i < n; i++) { var an = sp - i * 0.45; pts.Add((sx + Cos(an) * rx, cy + Sin(an) * ry)); }
              pts.Add((sx + (eflip ? -1 : 1) * 3, cy + 6));   // down to its fist
              ironLinks(pts.GetRange(1, pts.Count - 1), false);
              var (cx, cyy) = pts[0]; var hot = kk > 0.6 && T(Floor(s.t * 16) % 2);   // the cuff
              l.strokeStyle = CHAIN_IRON[0]; l.lineWidth = 3; l.beginPath(); l.ellipse(Round(cx), Round(cyy), 3.5, 2.5, 0, 0, PI * 2); l.stroke();
              l.strokeStyle = hot ? "#ff6a4a" : CHAIN_IRON[2]; l.lineWidth = 1; l.beginPath(); l.ellipse(Round(cx), Round(cyy), 3.5, 2.5, 0, 0, PI * 2); l.stroke();
            } else if (tr == "leader" && a.callCd > 0 && a.callCd < LEADER_TELL && !ice) {   // about to call its kin: green rings drawn in, the glow swelling
              var kk = 1 - a.callCd / LEADER_TELL; var cy = top + dh / 2;
              l.globalCompositeOperation = "lighter"; glow(sx, cy, 18 + kk * 12, "rgba(154,240,108,A)", 0.2 + kk * 0.4); l.globalCompositeOperation = "source-over";
              for (int j = 0; j < 2; j++) {   // two rings closing in on it, one after the other, brighter as they near
                var q = (kk * 2 + j * 0.5) % 1; var R = dw * 1.7 * (1 - q) + dw * 0.5;
                l.strokeStyle = ("rgba(20,40,10," + ((0.35 * q + 0.1).toFixed(2)) + ")"); l.lineWidth = 3;
                l.beginPath(); l.ellipse(sx, cy, R, R * 0.6, 0, 0, PI * 2); l.stroke();
                l.strokeStyle = ("rgba(170,250,120," + ((0.3 + 0.6 * q).toFixed(2)) + ")"); l.lineWidth = 1;
                l.beginPath(); l.ellipse(sx, cy, R, R * 0.6, 0, 0, PI * 2); l.stroke();
              }
            } else if (tr == "volatile" && !ice) {   // sparks rising off it
              l.fillStyle = "#ffb24a";
              for (int i = 0; i < 3; i++) {
                var q = (s.t * 1.3 + (double)i / 3 + a.phase) % 1;
                l.fillRect(Round(sx - dw / 3 + ((i * 7 + Floor(a.phase * 5)) % Max(1, Round(dw * 0.66)))), Round(top + dh * 0.7 - q * (dh * 0.9)), 1, q < 0.5 ? 2 : 1);
              }
            }
            if (tr == "gyre" && !ice) {   // Элита в каменном вихре: the path its stones sweep, a faint dotted ring of churned earth round its feet
              var Tr = CONFIG.elite.traits["gyre"]; var fy = Y(a.y); double rx = Round((a.r + Tr.R) * PPU); double ry = Max(3, Round(rx * Tr.flat));
              l.strokeStyle = "rgba(40,26,14,0.35)"; l.lineWidth = 2; l.beginPath(); l.ellipse(sx, fy + 1, rx, ry, 0, 0, PI * 2); l.stroke();
              l.strokeStyle = "rgba(214,190,150,0.45)"; l.lineWidth = 1; l.setLineDash(new double[] { 1, 3 }); l.lineDashOffset = -s.t * Tr.spin * rx * 0.5;
              l.beginPath(); l.ellipse(sx, fy, rx, ry, 0, 0, PI * 2); l.stroke(); l.setLineDash(new double[] {  });
            }
            if (tr == "charm" && a.charm > 0 && !ice) {   // Заговорённая элита: a ring of jade runes turning at its feet, a faint shell over it
              var fy = top + dh - 1; double rx = Round(dw * 0.55) + 3; double ry = Max(3, Round(rx * 0.32)); var cy = top + dh / 2;
              l.globalCompositeOperation = "lighter"; glow(sx, cy, Max(dw, dh) / 2 + 6, "rgba(90,230,190,A)", 0.1 + Sin(s.t * 5 + a.phase) * 0.04); l.globalCompositeOperation = "source-over";
              l.strokeStyle = "rgba(10,40,32,0.55)"; l.lineWidth = 2; l.beginPath(); l.ellipse(sx, fy + 1, rx, ry, 0, 0, PI * 2); l.stroke();
              l.strokeStyle = "rgba(127,240,200,0.75)"; l.lineWidth = 1; l.setLineDash(new double[] { 3, 2 }); l.lineDashOffset = -s.t * 10;
              l.beginPath(); l.ellipse(sx, fy, rx, ry, 0, 0, PI * 2); l.stroke(); l.setLineDash(new double[] {  });
              for (int i = 0; i < 3; i++) {   // three rune marks riding the ring
                var an = s.t * 1.4 + i * PI * 2 / 3 + a.phase; double x = Round(sx + Cos(an) * rx); double y = Round(fy + Sin(an) * ry);
                l.fillStyle = "#0f3a30"; l.fillRect(x - 1, y - 2, 3, 4);
                l.fillStyle = Sin(an) > 0 ? "#dcfff2" : "#7ff0c8"; l.fillRect(x, y - 2, 1, 4); l.fillRect(x - 1, y - 1 + (i % 2) * 2, 1, 1); l.fillRect(x + 1, y - 1 + ((i + 1) % 2) * 2, 1, 1);
              }
            }
            if (T(s.skpN)) skpBound(s, a, sx, top, dh);   // Элита со скакалкой: wound up in it
            if (a.wepSt == "fun") return;   // Элита-несмеяна: her kokoshnik is crown enough
            if (a.stlSt == "sway") return;   // Элита на ходулях: her crown comes down with her
            // crown marker, and the gift's sign beside it
            l.fillStyle = "#ffd54a"; var cy0 = top - 5;
            l.fillRect(sx - 3, cy0 + 1, 7, 2); l.fillRect(sx - 3, cy0 - 1, 1, 2); l.fillRect(sx, cy0 - 2, 1, 3); l.fillRect(sx + 3, cy0 - 1, 1, 2);
            if (T(tr)) eliteSign(tr, sx + 7, cy0 - 2);
            if (a.dazeT > 0.1 && !ice && !(a.lovT > s.t)) dazeStars(sx, top + 3, s.t * 5 + a.phase, 2);   // wheeling round its crown
            if (s.kas.Count > 0 && !a.boss && !T(d.@float) && !T(d.wobble) && !T(d.dive) && !T(d.ghost) && !a.under) kasLip(s, a, sx, Round(Y(a.y + a.r * 0.6)) + 3);   // Горшочек каши: in it up to the ankles
            if (a.mlkB > s.t) mlkLip(s, a, sx, Round(Y(a.y + a.r * 0.6)) + 3);   // Крынка молока: stuck in its bank
            return;
          }
          if (a.lasso != null && (a.lasso.ph == "dvo" || a.lasso.ph == "dvofly" || a.lasso.ph == "butt" || a.lasso.ph == "kol" || a.lasso.ph == "mitfly" || a.lasso.ph == "mlkfly")) return;   // tossed by Коза-дереза, or shaken out of Рукавичка: drawn over the crowd (goatAir)
          if (a.lasso != null && a.lasso.ph == "knt" && a.lasso.k != 1) { kntFoe(s, a, sx, sy, sz.h, ice); return; }   // «Кто кого перетянет»: at the rope
          if (a.lasso != null && a.lasso.ph == "kch" && a.lasso.k > 0) { kchFoe(s, a, sx, sy, sz.h, ice); return; }   // Качели: on the plank, or flying off it
          if (a.lasso != null && a.lasso.ph == "krv" && a.lasso.k != 1) { krvFoe(s, a, sx, sy, sz.h, ice); return; }   // Каравай: in the round
          if (a.lasso != null && a.lasso.ph == "vlt" && a.lasso.k != 1) { if (a.lasso.k == 0) vltBent(s, a, sx, sy, sz.h, ice, h.x < a.x); return; }   // «Чехарда»: bent double in the row; in the air or in the heap: drawn over the crowd (vltAir)
          if (a.sawFly != null) { sawTumble(s, a, d, sx, sy, sz.h, ice, h.x < a.x); return; }   // Подкидная доска: head over heels in the sky
          if (a.rollV > 0 || (T(a.rollA) && s.giant != null && s.giant.st == "doze" && a.dazeT > 0.12)) {   // «Спящий великан»: head over heels, or laid out after it
            rollFoe(s, a, d, sx, sy, sz.h, fr, ice, h.x < a.x);
            return;
          }
          if (a.sklF > s.t && !a.elite && !a.boss) { sklFlatFoe(s, a, sx, sy, sz.h, fr, ice, h.x < a.x); return; }   // Скалка: flat as a pancake
          if (a.downT > 0 && !a.elite) { downFoe(s, a, d, sx, sy, sz.h, fr, ice, h.x < a.x); return; }   // Стеклянные бусы: flat on its back
          if (a.huskHp > 0) {   // Элита-матрёшка: a foe in one of her shells
            double top = drawHusked(s, a, d, sx, sy + bob, lift, sz.h, fr, ice, h.x < a.x);
            if (a.dazeT > 0.1 && !ice) dazeStars(sx, top + 3, s.t * 5 + a.phase, 1);
            return;
          }
          var charging = a.state == "windup" || a.state == "dash" || a.state == "rest" || a.state == "aim" || a.state == "rush";
          var flip = T(d.stove) || T(d.lode) || T(d.lace) ? false : T(d.hose) ? hosFlip(s, a) : T(d.wrap) ? mumFlip(s, a) : T(d.rink) ? ermFlip(s, a) : T(d.whistle) ? a.cdx < 0 : T(d.rank) ? castleFrame(a, ice) >= 2 && a.cdx < 0 : a.jigT > 0 && !a.net ? a.jigK % 2 == 0 : a.turT == 2 && s.turnip != null ? s.turnip.x < a.x : a.feastT > 1 && !a.net ? feastFlip(s, a) : a.gazeT > 0 && !a.net ? a.gazeX < a.x : a.rideP == "fall" ? Floor(s.t * 14 + a.rideI) % 2 == 0 : a.net ? Floor(s.t * 2.2 + a.phase * 3) % 2 == 0 : a.hurl != null && a.hurl.ph == "air" ? Floor(a.hurl.t * 10) % 2 == 0 : a.lasso != null && a.lasso.ph != "pull" && a.lasso.ph != "lac" ? Floor(a.lasso.t * 12) % 2 == 0 : charging || d.thief || T(d.watch) || T(d.chain) || (T(d.dive) && a.state != "sky") || (T(d.hook) && T(a.state)) || (T(d.sting) && T(a.state)) || (T(d.blast) && T(a.state)) || (T(d.blow) && T(a.state)) || (T(d.eat) && T(a.gem)) || (T(d.sap) && T(a.state)) || (T(d.siege) && T(a.state)) || (T(d.lens) && T(a.state)) || (T(d.jet) && T(a.state)) || (T(d.prowl) && T(a.state)) || (T(d.knife) && T(a.state)) || (T(d.howl) && T(a.state)) || a.den > 0 || (T(d.hear) && T(a.state)) || T(d.plague) || a.gan > 0 || (T(d.jab) && T(a.state) && a.state != "stand" && a.state != "rest") || T(d.elk) || T(d.skate) || a.fearT > 0 || T(a.lost) ? a.cdx < 0 : h.x < a.x;   // the magpie faces where it flies, an angler down his line
          var jit = (a.fearT > 0 && !ice && Floor(s.t * 20 + a.id) % 3 == 0) || (a.state == "windup" && !ice && !hop) || (T(d.elk) && a.state == "tell" && !ice) || (a.state == "vlkcrouch" && !ice && a.stateT < d.knife.spring.crouch * 0.5) || (T(d.stove) && !ice && (a.state == "stovebake" || a.state == "stovefull") && Floor(s.t * 24) % 2 == 0) || (T(d.rank) && a.state == "rankset" && !ice && a.stateT < d.rank.tell * 0.5) || (T(d.blast) && a.state == "swell" && !ice && a.stateT < d.blast.fuse * 0.65) || (T(d.song) && a.state == "wake" && !ice) || (T(d.egg) && a.hatchT < d.egg.crack && !ice && Floor(s.t * (8 + 16 * (1 - a.hatchT / d.egg.crack))) % 3 == 0) || a.state == "slam" || a.state == "aim" || a.state == "roar" || a.state == "root" || (a.state == "heft" && a.stateT < CONFIG.guardThrow.heft * 0.7) ? (T(Floor(s.t * 30) % 2) ? 1 : -1) : 0;
          var raise = a.state == "slam" ? Round((1 - a.stateT / d.slam.windup) * 5) : a.state == "heft" ? Round((1 - a.stateT / CONFIG.guardThrow.heft) * 3) : 0;   // rising up before the blow (or the throw)
          double afr = T(d.stove) ? stoveFrame(s, a, ice, fr) : T(d.knife) ? vlkFrame(a, ice, s.t, fr) : T(d.flax) ? noonFrame(s, a, ice) : T(d.jinn) ? jinFrame(s, a, ice) : T(d.lode) ? lodeFrame(s, a, ice, fr) : T(d.lace) ? lacerFrame(s, a, ice, fr) : T(d.whistle) ? rakFrame(s, a, ice, fr) : T(d.rink) ? ermFrame(s, a, ice) : T(d.wrap) ? mumFrame(s, a, ice) : T(d.hose) ? hosFrame(a, ice ? 0 : s.t) : T(d.mime) ? (a.state == "mimebow" ? 2 : a.state == "mimetired" ? 3 + (ice ? 0 : Floor(s.t * 4) % 2) : fr % 2) : T(d.egg) ? Min(2, Floor(Max(0, 1 - a.hatchT / d.egg.hatch) * 3)) : T(d.song) ? (a.state == "sing" ? 1 + Floor(s.t * 8) % 2 : a.state == "wake" ? 1 : 0) : hop ? hfr : T(d.prowl) ? (ice || a.state == "rest" ? 0 : a.state == "crouch" ? 2 : a.state == "leap" ? 3 : fr % 2) : T(d.howl) || a.den > 0 ? packFrame(a, d, ice, s.t, fr) : T(d.gaggle) ? gooseFrame(a, ice, s.t, fr) : T(d.plague) ? locustFrame(a, d.plague, s.plague, s.t, ice) : T(d.gaze) ? crowFrame(a, d.gaze, ice) : T(d.toss) ? harvFrame(a, fr) : T(d.jab) ? heronFrame(a, ice, s.t) : T(d.elk) ? elkFrame(a, ice, s.t, fr) : T(d.rank) ? castleFrame(a, ice) : T(d.hear) ? (ice ? 0 : a.state == "listen" ? 2 : a.state == "sniff" ? 3 + Floor(s.t * 5 + a.phase) % 2 : a.state == "run" ? Floor(s.t * 16 + a.phase) % 2 : fr % 2) : d.thief ? (a.state == "perch" || ice ? 0 : 1 + Floor(s.t * 12 + a.phase) % 3)
            : ice ? fr : T(d.lens) && T(a.state) ? (a.state == "focus" ? Floor(s.t * 6 + a.phase) : 0) : T(d.jet) && T(a.state) ? (a.state == "pump" ? Floor(s.t * 5 + a.phase) : 0) : T(d.skate) ? (a.skT < d.skate.push ? 2 : a.skT > d.skate.push + d.skate.glide - 0.14 ? 1 : 0) : T(d.siege) ? (a.state == "span" ? Floor(s.t * 5 + a.phase) : a.state == "sight" && a.aimLock ? 1 : T(a.state) ? 0 : fr) : T(d.sap) ? (a.state == "run" || a.state == "flee" ? Floor(s.t * 14 + a.phase) : a.state == "plant" ? Floor(s.t * 12) : T(a.state) ? 0 : fr) : a.state == "dash" || a.state == "rush" ? Floor(s.t * 16) : T(d.dive) ? Floor(s.t * 4 + a.phase) : T(d.watch) ? (a.state == "turn" ? 0 : a.state == "horn" ? Floor(s.t * 12) : fr) : T(a.state) ? 0 : fr;   // a vulture's slow wingbeat
          if (slowed && T(SLOW_RING[a.slowBy]) && !T(d.dive) && !d.@float && !d.ghost && !d.wobble) pxEllipse(l, sx, sy + (double)sz.h / 2 - 1, Max(4, Round(sz.w * 0.4)), 1.6, SLOW_RING[a.slowBy]);   // rime (or star dust, or rune light) on the ground at its feet
          if (d.thief && !ice) glow(sx, sy + bob, 16, "rgba(255,214,90,A)", 0.22 + Sin(s.t * 8) * 0.08);   // the hoard glints
          if (T(d.tongue) && a.bellyT > 0 && !ice) glow(sx, sy + bob + 2, 10, "rgba(255,110,200,A)", 0.45 * Min(1, a.bellyT / 0.5) * (0.8 + 0.2 * Sin(s.t * 12)));   // Жабий язык: the swallowed spell glows in its belly
          if (T(d.hear) && a.state == "listen" && !ice) {   // Слепыш: it listens, ears spread; faint rings of hearing ripple out from them
            foreach (var sg in new[] { -1, 1 }) for (int i = 0; i < 2; i++) {
              var q = (s.t * 1.6 + (double)i / 2 + a.phase) % 1; double R = 3 + q * 6, ex = sx + sg * 5 + (flip ? -1 : 1), ey = sy + bob - 5;
              l.strokeStyle = "rgba(244,210,200," + (0.75 * (1 - q)).toFixed(3) + ")"; l.lineWidth = 1;
              l.beginPath(); l.arc(ex, ey, R, sg > 0 ? -0.7 : PI - 0.7, sg > 0 ? 0.7 : PI + 0.7); l.stroke();
            }
          }
          if (T(d.hear) && a.state == "run" && !ice) {   // ...and at the run it throws earth up behind it
            for (int i = 0; i < 3; i++) {
              var q = (s.t * 4 + (double)i / 3 + a.phase) % 1; double bx = sx + (flip ? 1 : -1) * (6 + q * 7), by = sy + 5 - q * 4 + (hash(i, Floor(s.t * 4 + a.phase)) - 0.5) * 3;
              l.fillStyle = "rgba(120,96,80," + (0.8 * (1 - q)).toFixed(3) + ")"; l.fillRect(Round(bx), Round(by), q < 0.3 ? 2 : 1, q < 0.3 ? 2 : 1);
            }
          }
          if (T(d.sap) && (a.state == "light" || a.state == "run") && !ice) {   // Гоблин-подрывник: the fuse of the charge he hugs fizzes
            var fx0 = sx + (flip ? -6 : 6); var fy0 = sy + bob - 4;
            l.globalCompositeOperation = "lighter"; glow(fx0, fy0, 8, "rgba(255,190,80,A)", 0.5 + Sin(s.t * 40) * 0.2); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 3; i++) {
              var q = (s.t * 3 + (double)i / 3 + a.phase) % 1;
              l.fillStyle = q < 0.4 ? "#fff0b0" : "#ff8a3a";
              l.fillRect(Round(fx0 + (hash(i, Floor(s.t * 12)) - 0.5) * 6 * q), Round(fy0 - q * 6), 1, 1);
            }
          }
          if (T(d.egg) && !ice) {   // Жаркое яйцо: the heat throbs round it, quicker and brighter as it nears hatching
            double k = Max(0, 1 - a.hatchT / d.egg.hatch);
            l.globalCompositeOperation = "lighter";
            glow(sx, sy + 1, 7 + 7 * k, "rgba(255,110,30,A)", (0.25 + 0.45 * k) * (0.75 + 0.25 * Sin(s.t * (4 + 18 * k) + a.phase)));
            l.globalCompositeOperation = "source-over";
          } else if (T(d.lay) && !ice) {   // Пепельная наседка: her craw glows, brightest while she squats
            l.globalCompositeOperation = "lighter";
            glow(sx + (flip ? -4 : 4), sy + 3, a.state == "squat" ? 14 : 9, "rgba(255,120,40,A)", a.state == "squat" ? 0.5 : 0.25);
            l.globalCompositeOperation = "source-over";
          } else if (T(d.blast) && !ice) {   // Жаробрюх: its belly glows through the cracks; swelling, hotter and faster to throb
            var q = a.state == "swell" ? 1 - a.stateT / d.blast.fuse : 0;
            l.globalCompositeOperation = "lighter";
            glow(sx, sy - 1, 9 + 12 * q, "rgba(255,110,30,A)", (0.2 + 0.45 * q) * (0.8 + 0.2 * Sin(s.t * (5 + 30 * q) + a.phase)));
            l.globalCompositeOperation = "source-over";
          }
          if (T(d.slam) && a.rage && !ice) {   // Страж в ярости: a red heat throbs round it and cinders rise off its shoulders
            l.globalCompositeOperation = "lighter";
            glow(sx, sy - 2, sz.w * 1.3, "rgba(255,70,40,A)", 0.34 + Sin(s.t * 10) * 0.1);
            l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 9; i++) {
              var q = (s.t * 1.2 + (double)i / 9 + a.phase) % 1; var big = q < 0.55;
              l.fillStyle = big ? "#ffb04a" : "#ff5a2a";
              l.fillRect(Round(sx - sz.w * 0.4 + ((i * 7) % Max(1, Round(sz.w * 0.8)))), Round(sy - sz.h * 0.3 - q * sz.h * 0.8), big ? 2 : 1, big ? 2 : 1);
            }
          }
          double fade = d.lord != null && a.state == "fade" ? 1 - 0.85 * (1 - a.stateT / d.lord.step.fade) : d.lord != null && a.state == "emerge" ? 0.15 + 0.85 * (1 - a.stateT / d.lord.step.emerge) : double.NaN;
          if (!double.IsNaN(fade)) {   // melting into the dark or stepping out of it: wisps rise off him
            l.globalCompositeOperation = "lighter"; glow(sx, sy, 30, "rgba(150,90,230,A)", 0.3 * (1 - fade) + 0.1); l.globalCompositeOperation = "source-over";
            l.fillStyle = "#2a1640";
            for (int i = 0; i < 6; i++) { var q = (s.t * 1.7 + (double)i / 6) % 1; l.fillRect(Round(sx - 12 + ((i * 9) % 24)), Round(sy + 14 - q * 34), 2, 3); }
          }
          var heave = T(d.roll) && a.state == "heave" && !ice; var rooting = T(d.snare) && a.state == "root" && !ice; var rearing = T(d.sting) && a.state == "sting" && !ice;
          var swelling = T(d.blast) && a.state == "swell" && !ice;   // Жаробрюх puffing up: a bigger body, frame by how far the fuse has burnt
          var rear = rearing ? Round((double)(SP["scorpionSting"][0].h - sz.h) / 2) : swelling ? Round((double)(SP["bloaterSwell"][0].h - sz.h) / 2) : 0;   // the taller pose keeps its feet where they were
          var curled = T(d.quills) && a.state == "curl" && !ice;   // Колючий ёж: rays mark where each quill will fly, growing out to their reach
          if (curled) {
            var Q = d.quills; double k = Min(1, 1 - a.stateT / Q.tell); var reach = Q.speed * Q.life * PPU; var oy = sy - 3 * PPU;
            for (int i = 0; i < Q.n; i++) {
              var an = a.phase + i / Q.n * PI * 2; double c = Cos(an); double sn = Sin(an);
              for (int r = 9; r < 9 + (reach - 9) * k; r += 7) {
                l.fillStyle = ("rgba(255," + JsNum.ToString((150 - Round(r / reach * 60))) + ",90," + JsNum.ToString((0.55 - 0.3 * r / reach)) + ")");
                l.fillRect(Round(sx + c * r) - 1, Round(oy + sn * r) - 1, 2, 2);
              }
            }
          }
          var pose = T(d.gaggle) ? goosePose(a) : T(d.plague) ? locustPose(a, d.plague, s.plague) : a.state == "ringset" ? "wolfSet" : a.state == "ringdown" ? "wolfDown" : T(d.moth) && a.litT > 0 && !ice ? "firemothLit" : heave ? "yetiHeave" : rooting ? "rootlingCast" : rearing ? "scorpionSting" : swelling ? "bloaterSwell" : curled ? "hedgehogCurl" : T(d.dive) && a.state == "dive" && !ice ? "vultureDive" : T(d.dive) && a.state == "feed" ? "vultureFeed" : T(d.watch) && a.state == "horn" && !ice ? "sentryHorn" : body;
          var pfr = a.phoS > s.t ? 0 : T(d.dive) && a.state == "feed" ? (ice || Floor(s.t * 2.5 + a.phase * 3) % 3 == 0 ? 1 : 0) : a.state == "slam" ? 0 : swelling ? Min(2, Floor((1 - a.stateT / d.blast.fuse) * 3)) : curled ? (a.stateT < d.quills.tell * 0.5 ? 1 : 0) : heave ? Floor(s.t * 6) : rooting ? Floor(s.t * 10) : rearing ? Floor(s.t * 8) : d.whirl && (a.state == "whirl" || a.state == "wind") && !ice ? Floor(s.t * (a.state == "whirl" ? 10 : 5)) : afr; var py = sy + bob - lift - raise - rear;
          var hard = a.flash > 0 && !a.soft; var alpha = !double.IsNaN(fade) ? fade : d.ghost ? 0.85 : T(d.prowl) && !T(a.state) && !ice && Hypot(a.x - h.x, a.y - h.y) > d.prowl.near ? d.prowl.hide : a.restless && !ice ? 0.72 : double.NaN;
          if (s.stats.shove > 0 && !a.boss && !ice) {   // Медвежья лапа: a foe sent flying trails streaks of dust behind it
            double kv = Hypot(a.kbx, a.kby); var P = CONFIG.hero.paw;
            if (kv > P.min) {
              var ux = a.kbx / kv; var uy = a.kby / kv; var cx = sx + jit - ux * sz.w * 0.35; var cy = py - uy * sz.h * 0.2; double len = Min(22, 6 + kv * 0.06);
              l.fillStyle = "#efe6d2";
              foreach (var (o, f) in new (double o, double f)[] { (-0.28, 0.7), (0, 1), (0.28, 0.8) }) for (int i = 0; i < len * f; i++) {
                l.globalAlpha = Min(0.9, (kv - P.min) / 90 + 0.45) * (1 - i / (len * f));
                l.fillRect(Round(cx - ux * i - uy * o * sz.h), Round(cy - uy * i + ux * o * sz.h), 1, 1);
              }
              l.globalAlpha = 1;
            }
          }
          if (T(d.moth) && a.litT > 0 && !ice) {   // Огнёвка alight: a halo of fire round it (throbbing faster as its fire runs out), sparks trailing
            var mend = a.litT < 1; var mk = mend ? 0.75 + 0.25 * Sin(s.t * 40) : 0.8 + 0.2 * Sin(s.t * 14 + a.phase);
            l.globalCompositeOperation = "lighter"; glow(sx + jit, py, (mend ? 13 : 10) * mk, "rgba(255,140,40,A)", 0.55 * mk); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 4; i++) {
              var q = (s.t * 3 + (double)i / 4 + a.phase) % 1; var ox = Round(-a.cdx * q * 12 + Sin(i * 2.3 + a.phase) * 2); var oy = Round(q * 8 - 3);
              l.fillStyle = q < 0.35 ? "#fff3b8" : q < 0.7 ? "#ffb040" : "#a8401a"; l.fillRect(Round(sx + jit) + ox, Round(py) + oy, 1, 1);
            }
          }
          if (T(d.chainBall)) convictBall(a, X, Y, sx + jit, py, (double)sz.h / 2, flip, false);
          double waxT = double.IsNaN(a.waxAt) || ice ? 9 : s.t - a.waxAt;   // Восковая кукла: pricked, it goes waxen a moment
          bool ferns = a.fernT > 0 || s.t - a.fernW < 0.5;   // Цвет папоротника
          if (ferns) fernFoe(s, a, sx, sy + bob - lift, sz, false);
          if (T(d.stove)) { spr("stove", pfr, sx + jit, py, false, waxT < DOLL.wax ? "wax" : hard ? "white" : ice ? "ice" : a.sphT > s.t ? "sand" : slowed && a.slowBy == "ice" ? "frost" : null, alpha); if (!hard) stoveOver(s, a, sx + jit, py, ice, 1); }   // Печь-погорелица
          else if (T(d.mime) && a.state == "mime" && !ice) mimeTwin(s, a, sx, sy);   // Передразница: his reflection
          else if (a.depT > 0 && !d.@float && !d.ghost && !T(d.dive)) {   // Присядем на дорожку: its legs folded under it, its feet before it
            l.save(); l.beginPath(); l.rect(sx - 70, sy - 110, 140, 110 + Round(sz.h / 2.0)); l.clip();
            spr(pose, pfr, sx + jit, py, flip, hard ? "white" : ice ? "ice" : slowed && a.slowBy == "ice" ? "frost" : null, alpha);
            l.restore();
            departFeet(a, sx, sy, sz.w, sz.h);
          } else spr(pose, pfr, sx + jit, py, flip, waxT < DOLL.wax ? "wax" : hard ? "white" : ice ? "ice" : a.phoS > s.t ? "sepia" : a.sphT > s.t ? "sand" : a.seaF > s.t || slowed && a.slowBy == "ice" ? "frost" : null, alpha);
          if (a.seaF > s.t && !ice) seaFigure(s, a, sx + jit, py, sz);   // Море в бутылке
          if (ferns) fernFoe(s, a, sx, sy + bob - lift, sz, true);
          if (a.turT == 2 && s.turnip != null) turnipArm(s, a, sx, sy + bob - lift, sz);   // Репка
          if (a.feastT > 1 && !a.net) feastSigns(s, a, sx, sy + bob - lift, sz);   // Скатерть-самобранка
          if (waxT < DOLL.wax) waxPin(sx + jit, py, sz.h, waxT);
          if (T(d.lode) && !hard) lodeOver(s, a, sx + jit, py + 14, ice, 1);   // Железняк: what he wears, his field
          if (a.gan > 0 && !ice) gooseSigns(s, a, sx + jit, py, sz, flip);   // Гуси
          if (T(d.lens) && (a.state == "lift" || a.state == "focus") && !ice) {   // Солнцелов: the lens catches the sun, brighter as he lifts it
            var (lx, ly) = lensAt(a, sx + jit, py, flip); var lk = a.state == "focus" ? 1 : 1 - a.stateT / d.lens.set;
            l.globalCompositeOperation = "lighter"; glow(lx, ly, 5 + 6 * lk, "rgba(255,230,140,A)", (0.35 + 0.45 * lk) * (0.85 + 0.15 * Sin(s.t * 20))); l.globalCompositeOperation = "source-over";
          }
          if (T(d.jet) && (a.state == "pump" || a.state == "blow") && !ice && !a.elite && pose == "bellowsSet") {   // Горнодув: the nozzle's mouth heats as he pumps
            var bsp = SP["bellowsSet"][0]; var nx = Round(sx + jit - bsp.w / 2.0) + (flip ? bsp.w - 1 - BELLOWS_TIP[0] : BELLOWS_TIP[0]) + 0.5; var ny = Round(py - bsp.h / 2.0) + BELLOWS_TIP[1] + 0.5;
            var nk = a.state == "blow" ? 1 : 1 - a.stateT / d.jet.set;
            l.globalCompositeOperation = "lighter"; glow(nx, ny, 3 + 5 * nk, "rgba(255,160,60,A)", 0.3 + 0.5 * nk); l.globalCompositeOperation = "source-over";
          }
          // a scorch (the holy flame's tick, a burn): a pale wash over its own colours, not the white of a blow, so a crowd
          // standing in the flame round the hero doesn't pulse into a white cloud every tick
          if (a.flash > 0 && a.soft) spr(pose, pfr, sx + jit, py, flip, true, (double.IsNaN(alpha) ? 1 : alpha) * 0.4 * Min(1, a.flash / 0.1));
          if (a.restless && !ice && !hard) {   // «Неупокоенные»: a pale shade: a cold wash over it, a chill glow, motes of grave-light drifting up off it
            spr(pose, pfr, sx + jit, py, flip, true, 0.24 + Sin(s.t * 3 + a.id) * 0.06);
            l.globalCompositeOperation = "lighter"; glow(sx, py, Max(10, sz.w * 0.8), "rgba(140,200,255,A)", 0.16); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 3; i++) {
              var q = (s.t * 0.9 + (double)i / 3 + a.id * 0.137) % 1;
              l.fillStyle = q < 0.5 ? "rgba(220,240,255,0.8)" : ("rgba(150,200,255," + ((0.9 * (1 - q)).toFixed(2)) + ")");
              l.fillRect(Round(sx - sz.w * 0.3 + ((i * 5 + a.id) % Max(1, Round(sz.w * 0.6))) + Sin(q * 6 + i) * 1.5), Round(py + sz.h * 0.2 - q * sz.h * 0.9), 1, q < 0.3 ? 2 : 1);
            }
          }
          if (slowed) slowSpecks(a, sx + jit, sy + bob - lift, sz.w, sz.h, s.t);
          if (T(d.gaze) && a.state == "hop" && !ice)   // Пугало: its eyes burn while it hops at his back
          {
            double ey = py - (double)sz.h / 2 + 7 + (pfr == 1 || pfr == 3 ? 1 : 0);
            l.globalCompositeOperation = "lighter"; glow(sx + jit, ey, 5, "rgba(255,150,50,A)", 0.28 + Sin(s.t * 12 + a.phase) * 0.08); l.globalCompositeOperation = "source-over";
          }
          if (a.gateT > 0 && !ice) spr("gateshield", Floor(s.t * 8 + a.id) % 5 == 0 ? 1 : 0, sx + (h.x < a.x ? -4 : 4), sy + 3 - Round(Abs(Sin(s.t * 16 + a.id)) * 1.5), false, false, Min(1, a.gateT * 4));   // Ворота заставы: the garrison at the run, behind its shields
          if (a.trapT > 0) {   // Волчий капкан, «Забытые капканы»: the shut jaws on its feet, in front of it; else Ловчий аркан's rope round it
            Trap jaw = null;
            foreach (var k in s.traps) if (k.foe == a.id && !k.armed && !T(k.open) && !k.dead) { jaw = k; break; }
            if (jaw != null) spr("trap", jaw.wild ? 3 : 1, X(jaw.x), Y(jaw.y) - 2);
            else boundCoils(sx, py, sz.w, sz.h);
          }
          if (T(d.howl) && a.state == "howl" && !ice) {   // Седая волчица: her howl goes out in thin rings from her muzzle to the sky
            double mx = sx + (flip ? -1 : 1) * 10, my = py - Round((double)sz.h / 2) + 2;
            for (int i = 0; i < 3; i++) {
              double q = (s.t * 1.5 + i / 3.0) % 1, R = 4 + q * 26, m = flip ? PI + 0.9 : -0.9;
              l.strokeStyle = "rgba(24,30,58," + (0.5 * (1 - q)).toFixed(3) + ")"; l.lineWidth = 2;
              l.beginPath(); l.arc(mx, my + 1, R, m - 0.75, m + 0.75); l.stroke();
              l.strokeStyle = "rgba(240,246,255," + (0.95 * (1 - q)).toFixed(3) + ")"; l.lineWidth = q < 0.5 ? 2 : 1;
              l.beginPath(); l.arc(mx, my, R, m - 0.75, m + 0.75); l.stroke();
            }
          }
          if (a.state == "ringset" && !ice) glow(sx + (flip ? -8 : 8), py + 2, 4, "rgba(150,230,255,A)", 0.5 + 0.25 * Sin(s.t * 18));   // eyes alight, ready to spring
          if (a.dazeT > 0.1 && !ice && !a.boss && a.hurl == null && a.lasso == null && a.bub == null && !(a.lovT > s.t)) dazeStars(sx + jit, py - sz.h / 2 - 3, s.t * 5 + a.phase);
          if (a.state == "ringdown" && !ice) {   // seeing stars
            for (int i = 0; i < 3; i++) {
              double an = s.t * 5 + i / 3.0 * PI * 2 + a.phase, x = Round(sx + (flip ? -8 : 8) + Cos(an) * 6), y = Round(py - 4 + Sin(an) * 2);
              l.fillStyle = "#5a4210"; l.fillRect(x - 1, y + 1, 3, 1);
              l.fillStyle = Sin(an) > 0 ? "#fff0a0" : "#e0b040";
              l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3);
            }
          }
          if (T(d.rank) && !ice) castleSlits(s, a, d.rank, sx + (a.state == "rankjam" ? 0 : jit), py, flip);   // Каменная тура
          if (T(d.chainBall)) {
            convictBall(a, X, Y, sx + jit, py, (double)sz.h / 2, flip, true);
            if (a.state == "dizzy" && !ice) {   // reeling after the whirl: three little stars wheel round his head
              for (int i = 0; i < 3; i++) {
                var an = s.t * 5 + (double)i / 3 * PI * 2; double x = Round(sx + Cos(an) * 7); double y = Round(py - (double)sz.h / 2 - 1 + Sin(an) * 2);
                l.fillStyle = Sin(an) > 0 ? "#ffe08a" : "#c9a640";
                l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3);
              }
            }
          }
          if (T(d.slam) && a.state == "heft" && !ice) {   // Глыба стража: a boulder tears out of the ground at its feet and goes up over its head
            double k = Min(1, 1 - a.stateT / CONFIG.guardThrow.heft); var gy = sy + Round((double)sz.h / 2) - 1; var top = py - Round((double)sz.h / 2) - 7;
            var up = k < 0.3 ? 0 : (k - 0.3) / 0.7; var e2 = 1 - (1 - up) * (1 - up); var side = flip ? -1 : 1;
            var bx = sx + jit + side * Round((1 - e2) * 11); var by = k < 0.3 ? gy - 6 + Round((1 - k / 0.3) * 14) : Round(gy - 6 - (gy - 6 - top) * e2);
            var hx = sx + side * 11;
            if (k < 0.7) {   // the ground breaks open where it comes out, clods and dust kick up
              var q = k / 0.7; var Tr = BOULDER_TINT[a.type] ?? BOULDER_TINT["golem"];
              pxEllipse(l, hx, gy + 1, 12, 3.5, ("rgba(20,14,10," + ((0.55 * (1 - q * 0.6)).toFixed(3)) + ")"));
              l.fillStyle = ("rgba(20,14,10," + ((0.7 * (1 - q)).toFixed(3)) + ")");
              for (int i = 0; i < 4; i++) { var ca = i * 1.6 + 0.3; for (int r = 9; r < 15; r++) l.fillRect(Round(hx + Cos(ca) * r), Round(gy + 1 + Sin(ca) * r * 0.3), 1, 1); }
              for (int i = 0; i < 9; i++) {
                var dxp = (i - 4) * (2 + q * 4); double hh = Sin(Min(1, q * 1.4) * PI) * (6 + (i % 3) * 4);
                l.globalAlpha = 1 - q * 0.7; l.fillStyle = i % 3 == 2 ? Tr[2] : T(i % 2) ? Tr[0] : Tr[1];
                l.fillRect(Round(hx + dxp), Round(gy - hh), T(i % 3) ? 2 : 3, T(i % 3) ? 2 : 3);
              }
              l.globalAlpha = 1;
            }
            if (k < 0.3) { l.save(); l.beginPath(); l.rect(bx - 12, by - 12, 24, gy + 1 - (by - 12)); l.clip(); drawBoulder(bx, by, a.type, 0); l.restore(); }
            else drawBoulder(bx, by, a.type, 0);
          }
          if (T(d.song) && (a.state == "wake" || a.state == "sing") && !ice) {   // Поющий лик: its eyes and the sign on its brow kindle
            l.globalCompositeOperation = "lighter";
            foreach (var ox in new double[] { -3.5, 3.5 }) glow(sx + ox, sy, 4, "rgba(255,214,90,A)", 0.5);
            glow(sx, sy - 6, 6, "rgba(255,214,90,A)", 0.4 + Sin(s.t * 12) * 0.15);
            l.globalCompositeOperation = "source-over";
          }
          if (T(d.chain) && a.head && !ice) {   // Жильный многоног: the head's eyes glow like its veins
            l.globalCompositeOperation = "lighter"; glow(sx + (flip ? -4 : 4), sy + 1, 5, "rgba(86,216,226,A)", 0.3 + Sin(s.t * 7 + a.phase) * 0.1); l.globalCompositeOperation = "source-over";
          }
          if (rearing) {   // venom gathers on the raised sting
            l.globalCompositeOperation = "lighter";
            glow(sx + (flip ? -5 : 5), sy - rear - 6, 6, "rgba(190,255,80,A)", 0.25 + 0.4 * (1 - a.stateT / d.sting.windup));
            l.globalCompositeOperation = "source-over";
          }
          if (T(d.eat) && a.belly > 0 && !ice) {   // Рудоед: the gems in his sac glow, brighter the more he has swallowed
            l.globalCompositeOperation = "lighter";
            glow(sx + jit + (flip ? 1 : -1) * Round(sz.w * 0.06), sy + bob - lift - Round(sz.h * 0.1), Round(sz.w * 0.4), "rgba(120,170,255,A)", Min(0.55, 0.15 + a.belly * 0.015) + Sin(s.t * 5 + a.phase) * 0.05);
            l.globalCompositeOperation = "source-over";
          }
          if (T(d.lamp) && !ice) {   // the dead miner's lamp still burns on his helmet; a sentry's lantern, held low while he blows
            var lp = T(d.watch) && a.state == "horn" ? new double[] { 4, 7 } : d.lamp; var dim = a.restT > 0 ? 0.45 : 1;
            l.globalCompositeOperation = "lighter";
            glow(sx + jit + (flip ? -lp[0] : lp[0]), sy + bob - lift + lp[1], 7, "rgba(255,214,120,A)", (0.4 + Sin(s.t * 9 + a.phase * 6) * 0.08) * dim);
            l.globalCompositeOperation = "source-over";
          }
          if (T(d.watch) && !ice) {   // Мёртвый дозорный: an eye-bar over his hat fills while the hero stands in his light; a red «!» as he blows
            double tx = Round(sx + jit); double ty = Round(sy + bob - lift - (double)sz.h / 2) - 4;
            if (a.state == "horn") {
              if (Floor(s.t * 8) % 2 == 0) { l.fillStyle = "#1a1020"; l.fillRect(tx - 2, ty - 10, 4, 10); l.fillStyle = "#ff5a4a"; l.fillRect(tx - 1, ty - 9, 2, 5); l.fillRect(tx - 1, ty - 3, 2, 2); }
            } else if (a.eye > 0) {
              double k = Min(1, a.eye / d.watch.spot);
              l.fillStyle = "#1a1020"; l.fillRect(tx - 7, ty - 4, 14, 4);
              l.fillStyle = k > 0.6 ? "#ff8a4a" : "#ffd27a"; l.fillRect(tx - 6, ty - 3, Max(1, Round(12 * k)), 2);
            }
          }
          if (a.psnT > 0 && !ice) {   // Гриб-пылевик: poisoned, it stands in a sickly haze and green bubbles rise off it, one a layer (five at most)
            var n = Min(5, Or(a.psn, 1)); double fa = Min(1, a.psnT / 0.5); var top = sy + bob - lift - raise;
            pxEllipse(l, sx, sy + (double)sz.h / 2 - 1, Max(4, Round(sz.w * 0.42)), 1.8, ("rgba(150,205,60," + ((0.45 * fa).toFixed(2)) + ")"));
            for (int i = 0; i < n; i++) {
              var q = (s.t * 0.7 + i / n + a.phase * 0.31) % 1; double x = Round(sx + jit + (hash(i, Floor(a.phase * 97)) - 0.5) * sz.w * 0.8); double y = Round(top + sz.h * 0.25 - q * sz.h * 0.85);
              l.globalAlpha = fa * (q < 0.8 ? 1 : (1 - q) * 5);
              l.fillStyle = "#26360c"; l.fillRect(x - 1, y - 1, 4, 4);
              l.fillStyle = q < 0.5 ? "#8fcf34" : "#b8e65a"; l.fillRect(x, y, 2, 2);
              l.fillStyle = "#f0ffc0"; l.fillRect(x, y, 1, 1);
            }
            l.globalAlpha = 1;
          }
          if (a.burnT > 0 && !ice) {   // set alight by the holy flame: small tongues of fire lick up off it
            var n = sz.w > 40 ? 3 : sz.w > 22 ? 2 : 1; double fa = Min(1, a.burnT / 0.4);
            for (int i = 0; i < n; i++) {
              var ox = n == 1 ? 0 : ((double)i / (n - 1) - 0.5) * sz.w * 0.5; var oy = -sz.h * (0.15 + 0.12 * ((i + 1) % 2));
              spr("flame", Floor(s.t * 10 + a.phase * 7 + i * 2), sx + jit + ox, sy + bob - lift - raise + oy, i % 2 == 1, false, 0.85 * fa);
            }
          }
          if (heave) heldSnowball(a, d, sx, sy - Floor((double)sz.h / 2), 1);
          if (T(d.ring) && a.state == "tell" && !ice) {   // Кварцевый звонарь: the raised fork rings, white light swelling at its prongs
            var q = 1 - a.stateT / d.ring.tell; var fy = sy + bob - Floor((double)sz.h / 2) + 2; var fx = sx + (flip ? -1 : 1);
            l.globalCompositeOperation = "lighter"; glow(fx, fy, 8 + q * 8, "rgba(190,160,255,A)", 0.35 + q * 0.5); l.globalCompositeOperation = "source-over";
            l.strokeStyle = ("rgba(230,220,255," + ((0.3 + 0.6 * q).toFixed(2)) + ")"); l.lineWidth = 1;
            foreach (var k in new double[] { 0, 1 }) { var rr = 4 + ((s.t * 14 + k * 4) % 8); l.beginPath(); l.arc(fx, fy, rr, PI * 1.1, PI * 1.9); l.stroke(); }
          }
          if (T(d.muck) && a.state == "gather" && !ice) muckBlob(sx, sy + bob - Floor((double)sz.h / 2) - 3, 1 - a.stateT / d.muck.windup, s.t);   // Кикимора gathers her clump of mire
          if (T(d.hook) && a.state != "reel") lureBulb(sx + (flip ? -1 : 1) * Round(d.hook.lure[0] * PPU), sy + bob + Round(d.hook.lure[1] * PPU), ice ? 0 : a.state == "lure" ? 1 - a.stateT / d.hook.windup : 0, s.t * 4 + a.phase);
          if (a.state == "raise" && !ice) {   // the skull on the staff blazes while the priest calls
            var k = 1 - a.stateT / d.raise.windup; double ox = d.raise.hand[0], oy = d.raise.hand[1];
            l.globalCompositeOperation = "lighter";
            glow(sx + (flip ? -ox : ox), sy + bob + oy, 5 + k * 10, "rgba(120,255,110,A)", 0.4 + k * 0.45);
            l.globalCompositeOperation = "source-over";
          }
          if (a.swimT > 0 && !ice) {   // Тонкий лёд: in the water up to the chest, rings going out round it
            double hh = sz.h * (a.elite ? 1.7 : 1), ww = sz.w * (a.elite ? 1.7 : 1), S = Round(hh * 0.3 * swimDip(a)), wl = Round(sy + bob + hh / 2) - 1;
            pxEllipse(l, sx, wl + S / 2 + 1, Round(ww * 0.6), Round(S / 2) + 2, "#21425f");
            var rr = (s.t * 1.6 + a.phase) % 1;
            l.strokeStyle = "rgba(214,236,255," + (0.8 * (1 - rr)).toFixed(3) + ")"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(sx, wl + 1, ww * (0.45 + rr * 0.4), 2 + rr * 2, 0, 0, PI * 2); l.stroke();
          }
          if (a.lasso != null && a.lasso.ph == "mlk" && !ice) mlkDip(s, a, X, Y, sx, Round(Y(a.y + a.r * 0.6)) - 2, Min(12, Round(sz.w * 0.42)), Round(sz.h * 0.34));   // Крынка молока
          if (a.mlkB > s.t && a.lasso == null && !a.boss && !ice) mlkLip(s, a, sx, Round(Y(a.y + a.r * 0.6)) + 3);   // …or stuck in its bank
          if (a.pitT > 0 && !ice) chmSunk(s, a, sx, sy + bob, sz.w, sz.h);   // «Пропасть за спиной»
          if (a.bkhT > s.t && !ice) bkhHeap(s, a, sz, sx, sy, bob);   // Бархан: a heap of sand up to the waist
          if (T(d.peck) && a.state == "peck" && !ice) {   // Грач на огонёк: speed lines trail the rook diving at a glow
            double ux = Or(a.cdx, 0), uy = Or(a.cdy, 0), cx = sx, cy = sy + bob - lift;
            for (int i = -1; i <= 1; i++) {
              double ox = -uy * i * 3, oy = ux * i * 3, L = i == 0 ? 14 : 9;
              double x0 = Round(cx - ux * 6 + ox) + 0.5, y0 = Round(cy - uy * 6 + oy) + 0.5, x1 = Round(cx - ux * (6 + L) + ox) + 0.5, y1 = Round(cy - uy * (6 + L) + oy) + 0.5;
              l.strokeStyle = "rgba(16,10,22,0.55)"; l.lineWidth = 3; l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke();
              l.strokeStyle = "rgba(235,228,255,0.7)"; l.lineWidth = 1; l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke();
            }
          }
          if ((a.state == "cast" || a.state == "spin") && !ice) {
            var k = a.state == "spin" ? 0.8 : 1 - a.stateT / (d.ranged != null ? d.ranged.windup : d.lord.windup);
            var hand = d.lord != null ? new double[] { 14, -21 } : d.ranged.hand ?? new double[] { 6, -10 }; var ox = hand[0]; var oy = hand[1];
            l.globalCompositeOperation = "lighter";
            glow(sx + (flip ? -ox : ox), sy + bob + oy, (T(d.lord) ? 8 : 4) + k * (T(d.lord) ? 14 : 8), T(d.ranged) && d.ranged.arrow ? "rgba(255,200,120,A)" : T(d.ranged) && d.ranged.hex ? "rgba(150,215,255,A)" : "rgba(255,60,110,A)", (T(d.ranged) && d.ranged.arrow ? 0.25 : 0.5) + k * 0.4);
            l.globalCompositeOperation = "source-over";
            if (T(d.ranged) && d.ranged.hex) snowflake(Round(sx + (flip ? -ox : ox)), Round(sy + bob + oy), 1.5 + k * 3, s.t * (3 + k * 6), 0.6 + 0.4 * k);   // Ледяная ворожея: the hex spins up on her staff
          }
          }
        }
    }
}
