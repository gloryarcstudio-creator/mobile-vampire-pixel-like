// The software canvas (Core/Draw/Canvas2D.cs) against the browser's: runs a scene of canvas calls written for
// js/canvas-ref.js, compares the pixels with Chromium's and writes a picture: Chromium | C# | difference ×4.
//   node js/canvas-ref.js js/canvas-scene.json REF.json && Parity canvas js/canvas-scene.json REF.json OUT.png
using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Text.Json;
using Twilight.Core;

namespace Twilight.Parity
{
    static class Pixels
    {
        public static int CanvasCheck(string sceneFile, string refFile, string outPng)
        {
            var sc = JsonDocument.Parse(File.ReadAllText(sceneFile)).RootElement;
            int w = sc.GetProperty("w").GetInt32(), h = sc.GetProperty("h").GetInt32();
            var cv = new HtmlCanvas(w, h); var g = cv.getContext("2d"); g.imageSmoothingEnabled = false;
            HtmlCanvas img = null;   // the scene's source image (img: w, h, straight RGBA) for drawImage calls
            if (sc.TryGetProperty("img", out var si))
            {
                int iw = si.GetProperty("w").GetInt32(), ih = si.GetProperty("h").GetInt32();
                var id = g.createImageData(iw, ih); int n = 0;
                foreach (var x in si.GetProperty("px").EnumerateArray()) id.data[n++] = (byte)x.GetInt32();
                img = new HtmlCanvas(iw, ih); img.getContext("2d").putImageData(id, 0, 0);
            }
            foreach (var call in sc.GetProperty("calls").EnumerateArray())
            {
                string m = call[0].GetString();
                double A(int i) => call[i].GetDouble();
                switch (m)
                {
                    case "set":
                        string p = call[1].GetString(); var v = call[2];
                        switch (p)
                        {
                            case "fillStyle": g.fillStyle = v.GetString(); break;
                            case "strokeStyle": g.strokeStyle = v.GetString(); break;
                            case "lineWidth": g.lineWidth = v.GetDouble(); break;
                            case "globalAlpha": g.globalAlpha = v.GetDouble(); break;
                            case "globalCompositeOperation": g.globalCompositeOperation = v.GetString(); break;
                            case "lineDashOffset": g.lineDashOffset = v.GetDouble(); break;
                            case "lineCap": g.lineCap = v.GetString(); break;
                            case "lineJoin": g.lineJoin = v.GetString(); break;
                            default: throw new Exception("set " + p);
                        }
                        break;
                    case "fillRect": g.fillRect(A(1), A(2), A(3), A(4)); break;
                    case "drawImage":
                        if (call.GetArrayLength() == 3) g.drawImage(img, A(1), A(2));
                        else if (call.GetArrayLength() == 5) g.drawImage(img, A(1), A(2), A(3), A(4));
                        else g.drawImage(img, A(1), A(2), A(3), A(4), A(5), A(6), A(7), A(8));
                        break;
                    case "beginPath": g.beginPath(); break;
                    case "moveTo": g.moveTo(A(1), A(2)); break;
                    case "lineTo": g.lineTo(A(1), A(2)); break;
                    case "closePath": g.closePath(); break;
                    case "rect": g.rect(A(1), A(2), A(3), A(4)); break;
                    case "arc": g.arc(A(1), A(2), A(3), A(4), A(5), call.GetArrayLength() > 6 && call[6].GetBoolean()); break;
                    case "ellipse": g.ellipse(A(1), A(2), A(3), A(4), A(5), A(6), A(7)); break;
                    case "quadraticCurveTo": g.quadraticCurveTo(A(1), A(2), A(3), A(4)); break;
                    case "fill": g.fill(); break;
                    case "stroke": g.stroke(); break;
                    case "clip": g.clip(); break;
                    case "save": g.save(); break;
                    case "restore": g.restore(); break;
                    case "translate": g.translate(A(1), A(2)); break;
                    case "rotate": g.rotate(A(1)); break;
                    case "scale": g.scale(A(1), A(2)); break;
                    case "setLineDash": { var d = new List<double>(); foreach (var x in call[1].EnumerateArray()) d.Add(x.GetDouble()); g.setLineDash(d.ToArray()); break; }
                    case "radial":
                        {
                            var r = g.createRadialGradient(A(1), A(2), A(3), A(4), A(5), A(6));
                            foreach (var st in call[7].EnumerateArray()) r.addColorStop(st[0].GetDouble(), st[1].GetString());
                            g.fillStyle = r; break;
                        }
                    default: throw new Exception("call " + m);
                }
            }
            var rf = JsonDocument.Parse(File.ReadAllText(refFile)).RootElement.GetProperty("px");
            var want = new byte[w * h * 4]; int k = 0;
            foreach (var x in rf.EnumerateArray()) want[k++] = (byte)x.GetInt32();
            var got = Straight(cv);
            int over8 = 0, over32 = 0, max = 0;
            for (int i = 0; i < w * h; i++)
            {
                int d = 0;
                for (int c = 0; c < 4; c++) d = Math.Max(d, Math.Abs(want[i * 4 + c] - got[i * 4 + c]));
                if (d > 8) over8++;
                if (d > 32) over32++;
                max = Math.Max(max, d);
            }
            Console.WriteLine($"{w}×{h}: {over8} pixels differ by more than 8 ({100.0 * over8 / (w * h):F2}%), {over32} by more than 32, most {max}");
            if (outPng != null) WriteCompare(outPng, w, h, want, got, 3);
            return 0;
        }

        // straight RGBA bytes of a canvas, as getImageData gives them
        public static byte[] Straight(HtmlCanvas cv)
        {
            var b = new byte[cv.Width * cv.Height * 4];
            for (int i = 0; i < cv.px.Length; i++)
            {
                uint p = cv.px[i]; int a = (int)(p >> 24);
                if (a == 0) continue;
                b[i * 4] = (byte)Math.Min(255, ((p & 255) * 255 + a / 2) / a);
                b[i * 4 + 1] = (byte)Math.Min(255, ((p >> 8 & 255) * 255 + a / 2) / a);
                b[i * 4 + 2] = (byte)Math.Min(255, ((p >> 16 & 255) * 255 + a / 2) / a);
                b[i * 4 + 3] = (byte)a;
            }
            return b;
        }

        public static void WriteCompare(string file, int w, int h, byte[] a, byte[] b, int z)
        {
            int W = (w * 3 + 4) * z, H = h * z;
            var img = new byte[W * H * 4];
            void Put(int ox, byte[] src, bool diff)
            {
                for (int y = 0; y < h; y++) for (int x = 0; x < w; x++)
                    {
                        int i = (y * w + x) * 4; byte r, g, bb;
                        if (!diff) { float al = src[i + 3] / 255f; r = (byte)(src[i] * al); g = (byte)(src[i + 1] * al); bb = (byte)(src[i + 2] * al); }
                        else { r = (byte)Math.Min(255, Math.Abs(a[i] - b[i]) * 4); g = (byte)Math.Min(255, Math.Abs(a[i + 1] - b[i + 1]) * 4); bb = (byte)Math.Min(255, Math.Abs(a[i + 2] - b[i + 2]) * 4 + Math.Abs(a[i + 3] - b[i + 3]) * 4); }
                        for (int yy = 0; yy < z; yy++) for (int xx = 0; xx < z; xx++)
                            {
                                int o = ((y * z + yy) * W + (ox + x) * z + xx) * 4;
                                img[o] = r; img[o + 1] = g; img[o + 2] = bb; img[o + 3] = 255;
                            }
                    }
            }
            Put(0, a, false); Put(w + 2, b, false); Put(2 * w + 4, null, true);
            Png(file, W, H, img);
        }

        // alpha false: an RGB file (the alpha bytes of rgba are dropped), as the stores want an opaque app icon
        public static void Png(string file, int w, int h, byte[] rgba, bool alpha = true)
        {
            using var ms = new MemoryStream();
            void Chunk(string type, byte[] data)
            {
                var len = BitConverter.GetBytes(data.Length); Array.Reverse(len); ms.Write(len);
                var t = System.Text.Encoding.ASCII.GetBytes(type); ms.Write(t); ms.Write(data);
                uint crc = Crc(t, data); var cb = BitConverter.GetBytes(crc); Array.Reverse(cb); ms.Write(cb);
            }
            ms.Write(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 });
            var ihdr = new byte[13];
            void Be(int v, int at) { ihdr[at] = (byte)(v >> 24); ihdr[at + 1] = (byte)(v >> 16); ihdr[at + 2] = (byte)(v >> 8); ihdr[at + 3] = (byte)v; }
            Be(w, 0); Be(h, 4); ihdr[8] = 8; ihdr[9] = (byte)(alpha ? 6 : 2);
            Chunk("IHDR", ihdr);
            using (var raw = new MemoryStream())
            {
                using (var z = new ZLibStream(raw, CompressionLevel.Fastest, true))
                    for (int y = 0; y < h; y++)
                    {
                        z.WriteByte(0);
                        if (alpha) z.Write(rgba, y * w * 4, w * 4);
                        else for (int x = 0; x < w; x++) z.Write(rgba, (y * w + x) * 4, 3);
                    }
                Chunk("IDAT", raw.ToArray());
            }
            Chunk("IEND", Array.Empty<byte>());
            File.WriteAllBytes(file, ms.ToArray());
        }
        static uint[] table;
        static uint Crc(byte[] a, byte[] b)
        {
            if (table == null) { table = new uint[256]; for (uint n = 0; n < 256; n++) { uint c = n; for (int k = 0; k < 8; k++) c = (c & 1) != 0 ? 0xEDB88320 ^ (c >> 1) : c >> 1; table[n] = c; } }
            uint crc = 0xFFFFFFFF;
            foreach (var x in a) crc = table[(crc ^ x) & 255] ^ (crc >> 8);
            foreach (var x in b) crc = table[(crc ^ x) & 255] ^ (crc >> 8);
            return crc ^ 0xFFFFFFFF;
        }
    }
}
