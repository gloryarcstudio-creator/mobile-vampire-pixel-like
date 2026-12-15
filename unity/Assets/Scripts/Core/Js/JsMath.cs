// JsMath: the JavaScript Math functions the simulation uses, bit for bit as V8 computes them.
//
// The game's simulation was written in JavaScript and runs on a fixed step with a seeded RNG, so a run is fully
// determined by its seed and its input. To check the C# port against the original, both must produce the very same
// doubles. .NET's Math.Sin, Math.Atan2, Math.Exp, Math.Pow and Math.Asin come from the platform's C library and differ
// from V8's in the last bit for 3–20% of inputs; V8's Math.hypot is not sqrt(x*x + y*y) either. Those last bits grow
// into a different run within seconds. So the functions here follow V8: fdlibm (Sun Microsystems, 1993: "Permission to
// use, copy, modify, and distribute this software is freely granted, provided that this notice is preserved") for the
// transcendental ones, and V8's own scaled Kahan sum for hypot.
//
// Everything is double; nothing here touches UnityEngine.
using System;

namespace Twilight.Core
{
    public static class JsMath
    {
        public const double PI = 3.141592653589793;

        // ---------- words of a double ----------
        static int Hi(double x) => (int)(BitConverter.DoubleToInt64Bits(x) >> 32);
        static uint Lo(double x) => (uint)BitConverter.DoubleToInt64Bits(x);
        static double Make(int hi, uint lo) => BitConverter.Int64BitsToDouble(((long)hi << 32) | lo);
        static double WithHi(double x, int hi) => Make(hi, Lo(x));
        static double WithLo(double x, uint lo) => Make(Hi(x), lo);

        // ---------- the simple ones, with JavaScript's edge rules ----------

        // Math.round: the nearest integer, halves up (toward +infinity), as V8 does it: ceil, then one down if that overshot
        public static double Round(double x)
        {
            if (double.IsNaN(x) || double.IsInfinity(x)) return x;
            double c = Math.Ceiling(x);
            return c - 0.5 > x ? c - 1 : c;
        }
        public static double Floor(double x) => Math.Floor(x);
        public static double Ceil(double x) => Math.Ceiling(x);
        public static double Abs(double x) => Math.Abs(x);
        public static double Sqrt(double x) => Math.Sqrt(x);
        // only the renderer uses these (nothing the simulation keeps depends on them)
        public static double Tan(double x) => Math.Tan(x);
        public static double Log(double x) => Math.Log(x);
        public static double Trunc(double x) => Math.Truncate(x);
        public static double Sign(double x) => double.IsNaN(x) ? double.NaN : x > 0 ? 1 : x < 0 ? -1 : x;
        // Math.max / Math.min: NaN wins, and +0 is above -0
        public static double Max(double a, double b)
        {
            if (double.IsNaN(a) || double.IsNaN(b)) return double.NaN;
            if (a == b && a == 0) return Hi(a) < 0 ? b : a;
            return a > b ? a : b;
        }
        public static double Min(double a, double b)
        {
            if (double.IsNaN(a) || double.IsNaN(b)) return double.NaN;
            if (a == b && a == 0) return Hi(a) < 0 ? a : b;
            return a < b ? a : b;
        }
        public static double Max(double a, double b, double c) => Max(Max(a, b), c);
        public static double Min(double a, double b, double c) => Min(Min(a, b), c);
        public static double Max(params double[] v) { double m = double.NegativeInfinity; foreach (var x in v) m = Max(m, x); return m; }
        public static double Min(params double[] v) { double m = double.PositiveInfinity; foreach (var x in v) m = Min(m, x); return m; }

        // ToInt32, what `x | 0` gives: the double truncated, then taken modulo 2^32 as a signed 32-bit integer
        public static int ToInt32(double x)
        {
            if (double.IsNaN(x) || double.IsInfinity(x)) return 0;
            double t = Math.Truncate(x);
            if (t >= -2147483648.0 && t <= 2147483647.0) return (int)t;
            double m = t % 4294967296.0;
            if (m < 0) m += 4294967296.0;
            return unchecked((int)(uint)m);
        }
        // ToUint32, what `x >>> 0` gives
        public static uint ToUint32(double x) => unchecked((uint)ToInt32(x));
        // Math.imul
        public static int Imul(double a, double b) => unchecked(ToInt32(a) * ToInt32(b));

        // ---------- Math.hypot: V8 scales by the largest and sums the squares with Kahan's compensation ----------
        public static double Hypot(double a, double b)
        {
            bool nan = false; double max = 0, x = 0, y = 0;
            if (double.IsNaN(a)) nan = true; else { x = Math.Abs(a); if (x > max) max = x; }
            if (double.IsNaN(b)) nan = true; else { y = Math.Abs(b); if (y > max) max = y; }
            if (double.IsPositiveInfinity(max)) return double.PositiveInfinity;
            if (nan) return double.NaN;
            if (max == 0) return 0;
            double sum = 0, comp = 0;
            double n = x / max, summand = n * n - comp, pre = sum + summand;
            comp = (pre - sum) - summand; sum = pre;
            n = y / max; summand = n * n - comp; pre = sum + summand;
            sum = pre;
            return Math.Sqrt(sum) * max;
        }
        public static double Hypot(double a, double b, double c)
        {
            double[] v = { a, b, c }; bool nan = false; double max = 0;
            for (int i = 0; i < 3; i++) { if (double.IsNaN(v[i])) nan = true; else { v[i] = Math.Abs(v[i]); if (v[i] > max) max = v[i]; } }
            if (double.IsPositiveInfinity(max)) return double.PositiveInfinity;
            if (nan) return double.NaN;
            if (max == 0) return 0;
            double sum = 0, comp = 0;
            for (int i = 0; i < 3; i++) { double n = v[i] / max, s = n * n - comp, p = sum + s; comp = (p - sum) - s; sum = p; }
            return Math.Sqrt(sum) * max;
        }

        // ---------- scalbn ----------
        const double two54 = 1.80143985094819840000e+16, twom54 = 5.55111512312578270212e-17, hugeS = 1.0e+300, tinyS = 1.0e-300;
        static double Scalbn(double x, int n)
        {
            int hx = Hi(x); uint lx = Lo(x);
            int k = (hx & 0x7ff00000) >> 20;
            if (k == 0)
            {
                if ((lx | (uint)(hx & 0x7fffffff)) == 0) return x;
                x *= two54; hx = Hi(x); k = ((hx & 0x7ff00000) >> 20) - 54;
                if (n < -50000) return tinyS * x;
            }
            if (k == 0x7ff) return x + x;
            k = k + n;
            if (k > 0x7fe) return hugeS * CopySign(hugeS, x);
            if (k > 0) return WithHi(x, (hx & unchecked((int)0x800fffff)) | (k << 20));
            if (k <= -54)
            {
                if (n > 50000) return hugeS * CopySign(hugeS, x);
                return tinyS * CopySign(tinyS, x);
            }
            k += 54;
            x = WithHi(x, (hx & unchecked((int)0x800fffff)) | (k << 20));
            return x * twom54;
        }
        static double CopySign(double x, double y) => WithHi(x, (Hi(x) & 0x7fffffff) | (Hi(y) & unchecked((int)0x80000000)));

        // ---------- sin / cos (fdlibm s_sin.c, s_cos.c, k_sin.c, k_cos.c, e_rem_pio2.c, k_rem_pio2.c) ----------
        const double S1 = -1.66666666666666324348e-01, S2 = 8.33333333332248946124e-03, S3 = -1.98412698298579493134e-04,
            S4 = 2.75573137070700676789e-06, S5 = -2.50507602534068634195e-08, S6 = 1.58969099521155010221e-10;
        static double KSin(double x, double y, int iy)
        {
            int ix = Hi(x) & 0x7fffffff;
            if (ix < 0x3e400000) { if ((int)x == 0) return x; }
            double z = x * x, v = z * x;
            double r = S2 + z * (S3 + z * (S4 + z * (S5 + z * S6)));
            if (iy == 0) return x + v * (S1 + z * r);
            return x - ((z * (0.5 * y - v * r) - y) - v * S1);
        }
        const double C1 = 4.16666666666666019037e-02, C2 = -1.38888888888741095749e-03, C3 = 2.48015872894767294178e-05,
            C4 = -2.75573143513906633035e-07, C5 = 2.08757232129817482790e-09, C6 = -1.13596475577881948265e-11;
        static double KCos(double x, double y)
        {
            int ix = Hi(x) & 0x7fffffff;
            if (ix < 0x3e400000) { if ((int)x == 0) return 1.0; }
            double z = x * x;
            double r = z * (C1 + z * (C2 + z * (C3 + z * (C4 + z * (C5 + z * C6)))));
            if (ix < 0x3FD33333) return 1.0 - (0.5 * z - (z * r - x * y));
            double qx = ix > 0x3fe90000 ? 0.28125 : Make(ix - 0x00200000, 0);
            double hz = 0.5 * z - qx, a = 1.0 - qx;
            return a - (hz - (z * r - x * y));
        }

        static readonly int[] TwoOverPi = {
            0xA2F983, 0x6E4E44, 0x1529FC, 0x2757D1, 0xF534DD, 0xC0DB62, 0x95993C, 0x439041, 0xFE5163, 0xABDEBB, 0xC561B7,
            0x246E3A, 0x424DD2, 0xE00649, 0x2EEA09, 0xD1921C, 0xFE1DEB, 0x1CB129, 0xA73EE8, 0x8235F5, 0x2EBB44, 0x84E99C,
            0x7026B4, 0x5F7E41, 0x3991D6, 0x398353, 0x39F49C, 0x845F8B, 0xBDF928, 0x3B1FF8, 0x97FFDE, 0x05980F, 0xEF2F11,
            0x8B5A0A, 0x6D1F6D, 0x367ECF, 0x27CB09, 0xB74F46, 0x3F669E, 0x5FEA2D, 0x7527BA, 0xC7EBE5, 0xF17B3D, 0x0739F7,
            0x8A5292, 0xEA6BFB, 0x5FB11F, 0x8D5D08, 0x560330, 0x46FC7B, 0x6BABF0, 0xCFBC20, 0x9AF436, 0x1DA9E3, 0x91615E,
            0xE61B08, 0x659985, 0x5F14A0, 0x68408D, 0xFFD880, 0x4D7327, 0x310606, 0x1556CA, 0x73A8C9, 0x60E27B, 0xC08C6B };
        static readonly int[] NPio2Hw = {
            0x3FF921FB, 0x400921FB, 0x4012D97C, 0x401921FB, 0x401F6A7A, 0x4022D97C, 0x4025FDBB, 0x402921FB, 0x402C463A,
            0x402F6A7A, 0x4031475C, 0x4032D97C, 0x40346B9C, 0x4035FDBB, 0x40378FDB, 0x403921FB, 0x403AB41B, 0x403C463A,
            0x403DD85A, 0x403F6A7A, 0x40407E4C, 0x4041475C, 0x4042106C, 0x4042D97C, 0x4043A28C, 0x40446B9C, 0x404534AC,
            0x4045FDBB, 0x4046C6CB, 0x40478FDB, 0x404858EB, 0x404921FB };
        const double two24 = 1.67772160000000000000e+07, twon24 = 5.96046447753906250000e-08,
            invpio2 = 6.36619772367581382433e-01, pio2_1 = 1.57079632673412561417e+00, pio2_1t = 6.07710050650619224932e-11,
            pio2_2 = 6.07710050630396597660e-11, pio2_2t = 2.02226624879595063154e-21, pio2_3 = 2.02226624871116645580e-21,
            pio2_3t = 8.47842766036889956997e-32;

        static int RemPio2(double x, double[] y)
        {
            int hx = Hi(x), ix = hx & 0x7fffffff;
            double z, w, t, r, fn;
            if (ix <= 0x3fe921fb) { y[0] = x; y[1] = 0; return 0; }
            if (ix < 0x4002d97c)
            {
                if (hx > 0)
                {
                    z = x - pio2_1;
                    if (ix != 0x3ff921fb) { y[0] = z - pio2_1t; y[1] = (z - y[0]) - pio2_1t; }
                    else { z -= pio2_2; y[0] = z - pio2_2t; y[1] = (z - y[0]) - pio2_2t; }
                    return 1;
                }
                z = x + pio2_1;
                if (ix != 0x3ff921fb) { y[0] = z + pio2_1t; y[1] = (z - y[0]) + pio2_1t; }
                else { z += pio2_2; y[0] = z + pio2_2t; y[1] = (z - y[0]) + pio2_2t; }
                return -1;
            }
            if (ix <= 0x413921fb)
            {
                t = Math.Abs(x);
                int n = (int)(t * invpio2 + 0.5);
                fn = n;
                r = t - fn * pio2_1;
                w = fn * pio2_1t;
                if (n < 32 && ix != NPio2Hw[n - 1]) y[0] = r - w;
                else
                {
                    int j = ix >> 20;
                    y[0] = r - w;
                    int i = j - ((Hi(y[0]) >> 20) & 0x7ff);
                    if (i > 16)
                    {
                        t = r; w = fn * pio2_2; r = t - w; w = fn * pio2_2t - ((t - r) - w); y[0] = r - w;
                        i = j - ((Hi(y[0]) >> 20) & 0x7ff);
                        if (i > 49) { t = r; w = fn * pio2_3; r = t - w; w = fn * pio2_3t - ((t - r) - w); y[0] = r - w; }
                    }
                }
                y[1] = (r - y[0]) - w;
                if (hx < 0) { y[0] = -y[0]; y[1] = -y[1]; return -n; }
                return n;
            }
            if (ix >= 0x7ff00000) { y[0] = y[1] = x - x; return 0; }
            int e0 = (ix >> 20) - 1046;
            z = Make(ix - (e0 << 20), Lo(x));
            var tx = new double[3];
            for (int i = 0; i < 2; i++) { tx[i] = (int)z; z = (z - tx[i]) * two24; }
            tx[2] = z;
            int nx = 3;
            while (tx[nx - 1] == 0) nx--;
            int nn = KRemPio2(tx, y, e0, nx, 2);
            if (hx < 0) { y[0] = -y[0]; y[1] = -y[1]; return -nn; }
            return nn;
        }

        static readonly int[] InitJk = { 2, 3, 4, 6 };
        static readonly double[] PIo2 = {
            1.57079625129699707031e+00, 7.54978941586159635335e-08, 5.39030252995776476554e-15, 3.28200341580791294123e-22,
            1.27065575308067607349e-29, 1.22933308981111328932e-36, 2.73370053816464559624e-44, 2.16741683877804819444e-51 };
        static int KRemPio2(double[] x, double[] y, int e0, int nx, int prec)
        {
            int jz, jx, jv, jp, jk, carry, n, i, j, k, m, q0, ih;
            var iq = new int[20]; double z, fw; var f = new double[20]; var fq = new double[20]; var q = new double[20];
            jk = InitJk[prec]; jp = jk;
            jx = nx - 1;
            jv = (e0 - 3) / 24; if (jv < 0) jv = 0;
            q0 = e0 - 24 * (jv + 1);
            j = jv - jx; m = jx + jk;
            for (i = 0; i <= m; i++, j++) f[i] = j < 0 ? 0.0 : TwoOverPi[j];
            for (i = 0; i <= jk; i++) { fw = 0.0; for (j = 0; j <= jx; j++) fw += x[j] * f[jx + i - j]; q[i] = fw; }
            jz = jk;
            while (true)
            {
                for (i = 0, j = jz, z = q[jz]; j > 0; i++, j--)
                {
                    fw = (int)(twon24 * z);
                    iq[i] = (int)(z - two24 * fw);
                    z = q[j - 1] + fw;
                }
                z = Scalbn(z, q0);
                z -= 8.0 * Math.Floor(z * 0.125);
                n = (int)z;
                z -= n;
                ih = 0;
                if (q0 > 0) { i = iq[jz - 1] >> (24 - q0); n += i; iq[jz - 1] -= i << (24 - q0); ih = iq[jz - 1] >> (23 - q0); }
                else if (q0 == 0) ih = iq[jz - 1] >> 23;
                else if (z >= 0.5) ih = 2;
                if (ih > 0)
                {
                    n += 1; carry = 0;
                    for (i = 0; i < jz; i++)
                    {
                        j = iq[i];
                        if (carry == 0) { if (j != 0) { carry = 1; iq[i] = 0x1000000 - j; } }
                        else iq[i] = 0xffffff - j;
                    }
                    if (q0 > 0)
                    {
                        if (q0 == 1) iq[jz - 1] &= 0x7fffff;
                        else if (q0 == 2) iq[jz - 1] &= 0x3fffff;
                    }
                    if (ih == 2) { z = 1.0 - z; if (carry != 0) z -= Scalbn(1.0, q0); }
                }
                if (z == 0)
                {
                    j = 0;
                    for (i = jz - 1; i >= jk; i--) j |= iq[i];
                    if (j == 0)
                    {
                        for (k = 1; iq[jk - k] == 0; k++) { }
                        for (i = jz + 1; i <= jz + k; i++)
                        {
                            f[jx + i] = TwoOverPi[jv + i];
                            fw = 0.0; for (j = 0; j <= jx; j++) fw += x[j] * f[jx + i - j];
                            q[i] = fw;
                        }
                        jz += k;
                        continue;
                    }
                }
                break;
            }
            if (z == 0.0) { jz -= 1; q0 -= 24; while (iq[jz] == 0) { jz--; q0 -= 24; } }
            else
            {
                z = Scalbn(z, -q0);
                if (z >= two24) { fw = (int)(twon24 * z); iq[jz] = (int)(z - two24 * fw); jz += 1; q0 += 24; iq[jz] = (int)fw; }
                else iq[jz] = (int)z;
            }
            fw = Scalbn(1.0, q0);
            for (i = jz; i >= 0; i--) { q[i] = fw * iq[i]; fw *= twon24; }
            for (i = jz; i >= 0; i--) { fw = 0.0; for (k = 0; k <= jp && k <= jz - i; k++) fw += PIo2[k] * q[i + k]; fq[jz - i] = fw; }
            fw = 0.0;
            for (i = jz; i >= 0; i--) fw += fq[i];
            y[0] = ih == 0 ? fw : -fw;
            fw = fq[0] - fw;
            for (i = 1; i <= jz; i++) fw += fq[i];
            y[1] = ih == 0 ? fw : -fw;
            return n & 7;
        }

        [ThreadStatic] static double[] yBuf;
        public static double Sin(double x)
        {
            int ix = Hi(x) & 0x7fffffff;
            if (ix <= 0x3fe921fb) return KSin(x, 0, 0);
            if (ix >= 0x7ff00000) return x - x;
            var y = yBuf ?? (yBuf = new double[2]);
            int n = RemPio2(x, y);
            switch (n & 3)
            {
                case 0: return KSin(y[0], y[1], 1);
                case 1: return KCos(y[0], y[1]);
                case 2: return -KSin(y[0], y[1], 1);
                default: return -KCos(y[0], y[1]);
            }
        }
        public static double Cos(double x)
        {
            int ix = Hi(x) & 0x7fffffff;
            if (ix <= 0x3fe921fb) return KCos(x, 0);
            if (ix >= 0x7ff00000) return x - x;
            var y = yBuf ?? (yBuf = new double[2]);
            int n = RemPio2(x, y);
            switch (n & 3)
            {
                case 0: return KCos(y[0], y[1]);
                case 1: return -KSin(y[0], y[1], 1);
                case 2: return -KCos(y[0], y[1]);
                default: return KSin(y[0], y[1], 1);
            }
        }

        // ---------- atan / atan2 (fdlibm s_atan.c, e_atan2.c) ----------
        static readonly double[] AtanHi = { 4.63647609000806093515e-01, 7.85398163397448278999e-01, 9.82793723247329054082e-01, 1.57079632679489655800e+00 };
        static readonly double[] AtanLo = { 2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17 };
        static readonly double[] AT = {
            3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01,
            9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02,
            4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02 };
        public static double Atan(double x)
        {
            int hx = Hi(x), ix = hx & 0x7fffffff, id;
            if (ix >= 0x44100000)
            {
                if (ix > 0x7ff00000 || (ix == 0x7ff00000 && Lo(x) != 0)) return x + x;
                return hx > 0 ? AtanHi[3] + AtanLo[3] : -AtanHi[3] - AtanLo[3];
            }
            if (ix < 0x3fdc0000)
            {
                if (ix < 0x3e400000) return x;   // |x| < 2^-27 (V8 / FreeBSD bound)
                id = -1;
            }
            else
            {
                x = Math.Abs(x);
                if (ix < 0x3ff30000)
                {
                    if (ix < 0x3fe60000) { id = 0; x = (2.0 * x - 1.0) / (2.0 + x); }
                    else { id = 1; x = (x - 1.0) / (x + 1.0); }
                }
                else
                {
                    if (ix < 0x40038000) { id = 2; x = (x - 1.5) / (1.0 + 1.5 * x); }
                    else { id = 3; x = -1.0 / x; }
                }
            }
            double z = x * x, w = z * z;
            double s1 = z * (AT[0] + w * (AT[2] + w * (AT[4] + w * (AT[6] + w * (AT[8] + w * AT[10])))));
            double s2 = w * (AT[1] + w * (AT[3] + w * (AT[5] + w * (AT[7] + w * AT[9]))));
            if (id < 0) return x - x * (s1 + s2);
            z = AtanHi[id] - ((x * (s1 + s2) - AtanLo[id]) - x);
            return hx < 0 ? -z : z;
        }
        const double tinyA = 1.0e-300, pi_o_4 = 7.8539816339744827900E-01, pi_o_2 = 1.5707963267948965580E+00,
            piA = 3.1415926535897931160E+00, pi_lo = 1.2246467991473531772E-16;
        public static double Atan2(double y, double x)
        {
            int hx = Hi(x), ix = hx & 0x7fffffff, hy = Hi(y), iy = hy & 0x7fffffff;
            uint lx = Lo(x), ly = Lo(y);
            if ((ix | (int)((lx | (uint)(-(int)lx)) >> 31)) > 0x7ff00000 || (iy | (int)((ly | (uint)(-(int)ly)) >> 31)) > 0x7ff00000) return x + y;
            if (((hx - 0x3ff00000) | (int)lx) == 0) return Atan(y);
            int m = ((hy >> 31) & 1) | ((hx >> 30) & 2);
            if ((iy | (int)ly) == 0)
            {
                switch (m) { case 0: case 1: return y; case 2: return piA + tinyA; default: return -piA - tinyA; }
            }
            if ((ix | (int)lx) == 0) return hy < 0 ? -pi_o_2 - tinyA : pi_o_2 + tinyA;
            if (ix == 0x7ff00000)
            {
                if (iy == 0x7ff00000)
                {
                    switch (m) { case 0: return pi_o_4 + tinyA; case 1: return -pi_o_4 - tinyA; case 2: return 3.0 * pi_o_4 + tinyA; default: return -3.0 * pi_o_4 - tinyA; }
                }
                switch (m) { case 0: return 0.0; case 1: return -0.0; case 2: return piA + tinyA; default: return -piA - tinyA; }
            }
            if (iy == 0x7ff00000) return hy < 0 ? -pi_o_2 - tinyA : pi_o_2 + tinyA;
            int k = (iy - ix) >> 20;
            double z;
            if (k > 60) { z = pi_o_2 + 0.5 * pi_lo; m &= 1; }
            else if (hx < 0 && k < -60) z = 0.0;
            else z = Atan(Math.Abs(y / x));
            switch (m)
            {
                case 0: return z;
                case 1: return -z;
                case 2: return piA - (z - pi_lo);
                default: return (z - pi_lo) - piA;
            }
        }

        // ---------- exp (fdlibm e_exp.c) ----------
        const double o_threshold = 7.09782712893383973096e+02, u_threshold = -7.45133219101941108420e+02,
            ln2HI0 = 6.93147180369123816490e-01, ln2LO0 = 1.90821492927058770002e-10, invln2 = 1.44269504088896338700e+00,
            P1 = 1.66666666666666019037e-01, P2 = -2.77777777770155933842e-03, P3 = 6.61375632143793436117e-05,
            P4 = -1.65339022054652515390e-06, P5 = 4.13813679705723846039e-08, twom1000 = 9.33263618503218878990e-302;
        public static double Exp(double x)
        {
            double y, hi = 0, lo = 0, c, t;
            int k = 0;
            int hxs = Hi(x);
            int xsb = (hxs >> 31) & 1;
            int hx = hxs & 0x7fffffff;
            if (hx >= 0x40862E42)
            {
                if (hx >= 0x7ff00000)
                {
                    if (((hx & 0xfffff) | (int)Lo(x)) != 0) return x + x;
                    return xsb == 0 ? x : 0.0;
                }
                if (x > o_threshold) return double.PositiveInfinity;
                if (x < u_threshold) return 0.0;
            }
            if (hx > 0x3fd62e42)
            {
                if (hx < 0x3FF0A2B2)
                {
                    hi = xsb == 0 ? x - ln2HI0 : x + ln2HI0; lo = xsb == 0 ? ln2LO0 : -ln2LO0; k = 1 - xsb - xsb;
                }
                else
                {
                    k = (int)(invln2 * x + (xsb == 0 ? 0.5 : -0.5));
                    t = k;
                    hi = x - t * ln2HI0;
                    lo = t * ln2LO0;
                }
                x = hi - lo;
            }
            else if (hx < 0x3e300000) return 1.0 + x;
            else k = 0;
            t = x * x;
            c = x - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
            if (k == 0) return 1.0 - ((x * c) / (c - 2.0) - x);
            y = 1.0 - ((lo - (x * c) / (2.0 - c)) - hi);
            if (k >= -1021) return WithHi(y, Hi(y) + (k << 20));
            return WithHi(y, Hi(y) + ((k + 1000) << 20)) * twom1000;
        }

        // ---------- asin (fdlibm e_asin.c) ----------
        const double pio2_hi = 1.57079632679489655800e+00, pio2_lo = 6.12323399573676603587e-17, pio4_hi = 7.85398163397448278999e-01,
            pS0 = 1.66666666666666657415e-01, pS1 = -3.25565818622400915405e-01, pS2 = 2.01212532134862925881e-01,
            pS3 = -4.00555345006794114027e-02, pS4 = 7.91534994289814532176e-04, pS5 = 3.47933107596021167570e-05,
            qS1 = -2.40339491173441421878e+00, qS2 = 2.02094576023350569471e+00, qS3 = -6.88283971605453293030e-01,
            qS4 = 7.70381505559019352791e-02;
        public static double Asin(double x)
        {
            double t, w, p, q, c, r, s;
            int hx = Hi(x), ix = hx & 0x7fffffff;
            if (ix >= 0x3ff00000)
            {
                if (((ix - 0x3ff00000) | (int)Lo(x)) == 0) return x * pio2_hi + x * pio2_lo;
                return double.NaN;
            }
            if (ix < 0x3fe00000)
            {
                if (ix < 0x3e400000) return x;
                t = x * x;
                p = t * (pS0 + t * (pS1 + t * (pS2 + t * (pS3 + t * (pS4 + t * pS5)))));
                q = 1.0 + t * (qS1 + t * (qS2 + t * (qS3 + t * qS4)));
                w = p / q;
                return x + x * w;
            }
            w = 1.0 - Math.Abs(x);
            t = w * 0.5;
            p = t * (pS0 + t * (pS1 + t * (pS2 + t * (pS3 + t * (pS4 + t * pS5)))));
            q = 1.0 + t * (qS1 + t * (qS2 + t * (qS3 + t * qS4)));
            s = Math.Sqrt(t);
            if (ix >= 0x3FEF3333) { w = p / q; t = pio2_hi - (2.0 * (s + s * w) - pio2_lo); }
            else
            {
                w = WithLo(s, 0);
                c = (t - w * w) / (s + w);
                r = p / q;
                p = 2.0 * s * r - (pio2_lo - 2.0 * c);
                q = pio4_hi - 2.0 * w;
                t = pio4_hi - (p - q);
            }
            return hx > 0 ? t : -t;
        }

        // ---------- pow (V8's e_pow.c, with JavaScript's rules for NaN and 1 ** ±Infinity) ----------
        static readonly double[] bp = { 1.0, 1.5 }, dp_h = { 0.0, 5.84962487220764160156e-01 }, dp_l = { 0.0, 1.35003920212974897128e-08 };
        const double two53 = 9007199254740992.0, hugeP = 1.0e300, tinyP = 1.0e-300,
            L1 = 5.99999999999994648725e-01, L2 = 4.28571428578550184252e-01, L3 = 3.33333329818377432918e-01,
            L4 = 2.72728123808534006489e-01, L5 = 2.30660745775561754067e-01, L6 = 2.06975017800338417784e-01,
            lg2 = 6.93147180559945286227e-01, lg2_h = 6.93147182464599609375e-01, lg2_l = -1.90465429995776804525e-09,
            ovt = 8.0085662595372944372e-17, cp = 9.61796693925975554329e-01, cp_h = 9.61796700954437255859e-01,
            cp_l = -7.02846165095275826516e-09, ivln2 = 1.44269504088896338700e+00, ivln2_h = 1.44269502162933349609e+00,
            ivln2_l = 1.92596299112661746887e-08;
        // V8's port of e_pow.c (src/base/ieee754.cc) differs from fdlibm in one line, and so does this one: the final
        // r = z·t1 / ((t1 − 2) − (w + z·w)) where fdlibm has r = z·t1 / (t1 − 2) − (w + z·w). It changes the last bit of
        // about 4% of results, so it is kept as V8 has it
        public static double Pow(double x, double y)
        {
            if (double.IsNaN(y)) return double.NaN;
            if (double.IsInfinity(y) && (x == 1 || x == -1)) return double.NaN;
            double z, ax, z_h, z_l, p_h, p_l, y1, t1, t2, r, s, t, u, v, w;
            int i, j, k, yisint, n, hx, hy, ix, iy;
            uint lx, ly;
            hx = Hi(x); lx = Lo(x); hy = Hi(y); ly = Lo(y);
            ix = hx & 0x7fffffff; iy = hy & 0x7fffffff;
            if ((iy | (int)ly) == 0) return 1.0;
            if (ix > 0x7ff00000 || (ix == 0x7ff00000 && lx != 0) || iy > 0x7ff00000 || (iy == 0x7ff00000 && ly != 0)) return x + y;
            yisint = 0;
            if (hx < 0)
            {
                if (iy >= 0x43400000) yisint = 2;
                else if (iy >= 0x3ff00000)
                {
                    k = (iy >> 20) - 0x3ff;
                    if (k > 20) { uint jj = ly >> (52 - k); if ((jj << (52 - k)) == ly) yisint = 2 - (int)(jj & 1); }
                    else if (ly == 0) { j = iy >> (20 - k); if ((j << (20 - k)) == iy) yisint = 2 - (j & 1); }
                }
            }
            if (ly == 0)
            {
                if (iy == 0x7ff00000)
                {
                    if (((ix - 0x3ff00000) | (int)lx) == 0) return y - y;
                    if (ix >= 0x3ff00000) return hy >= 0 ? y : 0.0;
                    return hy < 0 ? -y : 0.0;
                }
                if (iy == 0x3ff00000) return hy < 0 ? 1.0 / x : x;
                if (hy == 0x40000000) return x * x;
                if (hy == 0x3fe00000 && hx >= 0) return Math.Sqrt(x);
            }
            ax = Math.Abs(x);
            if (lx == 0)
            {
                if (ix == 0x7ff00000 || ix == 0 || ix == 0x3ff00000)
                {
                    z = ax;
                    if (hy < 0) z = 1.0 / z;
                    if (hx < 0)
                    {
                        if (((ix - 0x3ff00000) | yisint) == 0) z = double.NaN;
                        else if (yisint == 1) z = -z;
                    }
                    return z;
                }
            }
            n = (hx >> 31) + 1;
            if ((n | yisint) == 0) return double.NaN;
            s = 1.0;
            if ((n | (yisint - 1)) == 0) s = -1.0;
            if (iy > 0x41e00000)
            {
                if (iy > 0x43f00000)
                {
                    if (ix <= 0x3fefffff) return hy < 0 ? hugeP * hugeP : tinyP * tinyP;
                    if (ix >= 0x3ff00000) return hy > 0 ? hugeP * hugeP : tinyP * tinyP;
                }
                if (ix < 0x3fefffff) return hy < 0 ? s * hugeP * hugeP : s * tinyP * tinyP;
                if (ix > 0x3ff00000) return hy > 0 ? s * hugeP * hugeP : s * tinyP * tinyP;
                t = ax - 1.0;
                w = (t * t) * (0.5 - t * (0.3333333333333333333333 - t * 0.25));
                u = ivln2_h * t;
                v = t * ivln2_l - w * ivln2;
                t1 = WithLo(u + v, 0);
                t2 = v - (t1 - u);
            }
            else
            {
                double ss, s2, s_h, s_l, t_h, t_l;
                n = 0;
                if (ix < 0x00100000) { ax *= two53; n -= 53; ix = Hi(ax); }
                n += (ix >> 20) - 0x3ff;
                j = ix & 0x000fffff;
                ix = j | 0x3ff00000;
                if (j <= 0x3988E) k = 0;
                else if (j < 0xBB67A) k = 1;
                else { k = 0; n += 1; ix -= 0x00100000; }
                ax = WithHi(ax, ix);
                u = ax - bp[k];
                v = 1.0 / (ax + bp[k]);
                ss = u * v;
                s_h = WithLo(ss, 0);
                t_h = Make(((ix >> 1) | 0x20000000) + 0x00080000 + (k << 18), 0);
                t_l = ax - (t_h - bp[k]);
                s_l = v * ((u - s_h * t_h) - s_h * t_l);
                s2 = ss * ss;
                r = s2 * s2 * (L1 + s2 * (L2 + s2 * (L3 + s2 * (L4 + s2 * (L5 + s2 * L6)))));
                r += s_l * (s_h + ss);
                s2 = s_h * s_h;
                t_h = WithLo(3.0 + s2 + r, 0);
                t_l = r - ((t_h - 3.0) - s2);
                u = s_h * t_h;
                v = s_l * t_h + t_l * ss;
                p_h = WithLo(u + v, 0);
                p_l = v - (p_h - u);
                z_h = cp_h * p_h;
                z_l = cp_l * p_h + p_l * cp + dp_l[k];
                t = n;
                t1 = WithLo(((z_h + z_l) + dp_h[k]) + t, 0);
                t2 = z_l - (((t1 - t) - dp_h[k]) - z_h);
            }
            y1 = WithLo(y, 0);
            p_l = (y - y1) * t1 + y * t2;
            p_h = y1 * t1;
            z = p_l + p_h;
            j = Hi(z);
            i = (int)Lo(z);
            if (j >= 0x40900000)
            {
                if (((j - 0x40900000) | i) != 0) return s * hugeP * hugeP;
                if (p_l + ovt > z - p_h) return s * hugeP * hugeP;
            }
            else if ((j & 0x7fffffff) >= 0x4090cc00)
            {
                if (((j - unchecked((int)0xc090cc00)) | i) != 0) return s * tinyP * tinyP;
                if (p_l <= z - p_h) return s * tinyP * tinyP;
            }
            i = j & 0x7fffffff;
            k = (i >> 20) - 0x3ff;
            n = 0;
            if (i > 0x3fe00000)
            {
                n = j + (0x00100000 >> (k + 1));
                k = ((n & 0x7fffffff) >> 20) - 0x3ff;
                t = Make(n & ~(0x000fffff >> k), 0);
                n = ((n & 0x000fffff) | 0x00100000) >> (20 - k);
                if (j < 0) n = -n;
                p_h -= t;
            }
            t = WithLo(p_l + p_h, 0);
            u = t * lg2_h;
            v = (p_l - (t - p_h)) * lg2 + t * lg2_l;
            z = u + v;
            w = v - (z - u);
            t = z * z;
            t1 = z - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
            r = (z * t1) / ((t1 - 2.0) - (w + z * w));
            z = 1.0 - (r - z);
            j = Hi(z);
            j += n << 20;
            if ((j >> 20) <= 0) z = Scalbn(z, n);
            else z = WithHi(z, Hi(z) + (n << 20));
            return s * z;
        }
    }
}
