// render.js iconURL, giftIconURL, mapPreviewURL, spriteSize, sprite: pictures for the menus, outside the field.
// They return the canvas itself (the browser made a data: URL of it); the front end turns it into a texture.
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // a sprite frame scaled up `px` times; `dark` draws a flat silhouette (unknown bestiary entries)
        public static HtmlCanvas iconURL(string name, double px = 3, double frame = 0, bool dark = false)
        {
            var sp = SP[name][frame];
            var c = new HtmlCanvas(); c.width = sp.w * px; c.height = sp.h * px;
            var x = c.getContext("2d"); x.imageSmoothingEnabled = false;
            x.drawImage(sp.n, 0, 0, c.width, c.height);
            if (dark) { x.globalCompositeOperation = "source-in"; x.fillStyle = "#4a3a72"; x.fillRect(0, 0, c.width, c.height); }
            return c;
        }

        public static (double w, double h) spriteSize(string name) => (SP[name][0].w, SP[name][0].h);

        // Дары элиты in the bestiary: the gift's sign under a crown, in its glow, as by an elite's crown on the field
        // (`dark`: one flat silhouette until the gift is met)
        public static HtmlCanvas giftIconURL(string tr, double px = 2, bool dark = false)
        {
            var c = new HtmlCanvas(); c.width = c.height = 22 * px;
            var x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.scale(px, px);
            if (!dark)
            {
                var g = x.createRadialGradient(11, 13, 1, 11, 13, 11);
                g.addColorStop(0, "rgba(" + ELITE_GLOW[tr] + ",0.65)"); g.addColorStop(1, "rgba(" + ELITE_GLOW[tr] + ",0)");
                x.fillStyle = g; x.fillRect(0, 0, 22, 22);
            }
            x.fillStyle = "#ffd54a"; x.fillRect(8, 5, 7, 2); x.fillRect(8, 3, 1, 2); x.fillRect(11, 2, 1, 3); x.fillRect(14, 3, 1, 2);   // the crown
            var (col, rows) = ELITE_SIGN[tr];
            x.fillStyle = "#120a1c"; x.fillRect(5, 8, 12, 12);
            x.fillStyle = col;
            for (int j = 0; j < rows.Length; j++) for (int i = 0; i < 5; i++) if (i < rows[j].Length && rows[j][i] == '1') x.fillRect(6 + i * 2, 9 + j * 2, 2, 2);
            if (dark) { x.globalCompositeOperation = "source-in"; x.fillStyle = "#4a3a72"; x.fillRect(0, 0, 22, 22); }
            return c;
        }

        // little postcard of a map for the picker: its ground, a drift, decor and three locals
        // `crop` {x, y, w, h}: only that part of the postcard (a map's chip on the achievements screen)
        public static HtmlCanvas mapPreviewURL(string id, double px = 2, double[] crop = null)
        {
            var G = ground(id); var w = crop != null ? crop[2] : 120; var h = crop != null ? crop[3] : 52;
            var c = new HtmlCanvas(); c.width = w * px; c.height = h * px;
            var x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.scale(px, px);
            if (crop != null) x.translate(-crop[0], -crop[1]);
            x.drawImage(G.tile, 0, 0); x.drawImage(G.tile, 96, 0);
            void put(string name, double fr, double cx, double cy) { var sp = SP[name][fr]; x.drawImage(sp.n, Round(cx - (double)sp.w / 2), Round(cy - (double)sp.h / 2)); }
            put(G.look.patch, 1, 70, 34);
            if (MAPS[id].bog) x.drawImage(bogImage(22, 0.8), 84 - 27, 30 - 30);   // a pool of mire
            var decor = G.look.decor;
            for (int i = 0; i < decor.Length && i < 9; i++) put(decor[i]._0, decor[i]._1, 8 + hash(i, 3) * 104, 6 + hash(3, i) * 40);
            var pv = G.look.preview;
            for (int i = 0; i < pv.Length; i++) put(pv[i], 0, 26 + i * 34, 30 + (i % 2) * 6);
            return c;
        }

        // a sprite frame's canvas, for scenes outside the field
        public static HtmlCanvas sprite(string name, double f = 0) { var list = SP[name]; return list[f % list.Count].n; }
    }
}
