#!/bin/sh
# Builds ieee754.wasm: V8's fdlibm Math functions (deps/v8/src/base/ieee754.cc of the Node 18 sources, the same results
# as Node 22's Math.*) for js/frames.js, which puts them in place of Chromium's own (those differ in the last bit).
#   sh js/ieee754-wasm.sh path/to/node-v18.19.1/deps/v8/src/base/ieee754.cc
# Needs clang with the wasm32 target and wasm-ld (Ubuntu: clang, lld).
set -e
SRC=$1; OUT=$(dirname "$0")/ieee754.wasm; T=$(mktemp -d)
cat > "$T/shim.h" <<'H'
typedef unsigned long long uint64_t; typedef long long int64_t; typedef unsigned int uint32_t; typedef int int32_t;
typedef unsigned short uint16_t; typedef short int16_t; typedef unsigned char uint8_t; typedef signed char int8_t;
template <class D, class S> inline D bit_cast(const S& s) { D d; __builtin_memcpy(&d, &s, sizeof d); return d; }
namespace std {
template <class T> struct numeric_limits;
template <> struct numeric_limits<double> {
  static constexpr double infinity() { return __builtin_inf(); }
  static constexpr double quiet_NaN() { return __builtin_nan(""); }
  static constexpr double signaling_NaN() { return __builtin_nans(""); }
};
}
namespace v8 { namespace base {
template <class T> inline T NegateWithWraparound(T a) { return (T)(0u - (uint32_t)a); }
template <class T> inline T SubWithWraparound(T a, T b) { return (T)((uint32_t)a - (uint32_t)b); }
inline double Divide(double x, double y) { return x / y; }
} }
#define V8_INLINE inline
#define V8_WARN_UNUSED_RESULT
#define V8_CC_MSVC 0
static inline double fabs(double x) { return __builtin_fabs(x); }
static inline double floor(double x) { return __builtin_floor(x); }
static inline double sqrt(double x) { return __builtin_sqrt(x); }
static inline double copysign_(double x, double y) { uint64_t a = bit_cast<uint64_t>(x), b = bit_cast<uint64_t>(y); return bit_cast<double>((a & 0x7fffffffffffffffULL) | (b & 0x8000000000000000ULL)); }
static double scalbn(double x, int n) {   // fdlibm s_scalbn.c
  const double two54 = 1.80143985094819840000e+16, twom54 = 5.55111512312578270212e-17, huge = 1.0e+300, tiny = 1.0e-300;
  uint64_t bits = bit_cast<uint64_t>(x); int32_t hx = (int32_t)(bits >> 32); uint32_t lx = (uint32_t)bits;
  int32_t k = (hx & 0x7ff00000) >> 20;
  if (k == 0) {
    if ((lx | (hx & 0x7fffffff)) == 0) return x;
    x *= two54; bits = bit_cast<uint64_t>(x); hx = (int32_t)(bits >> 32); k = ((hx & 0x7ff00000) >> 20) - 54;
    if (n < -50000) return tiny * x;
  }
  if (k == 0x7ff) return x + x;
  k = k + n;
  if (k > 0x7fe) return huge * copysign_(huge, x);
  if (k > 0) { bits = bit_cast<uint64_t>(x); return bit_cast<double>(((uint64_t)(uint32_t)((hx & 0x800fffff) | (k << 20)) << 32) | (uint32_t)bits); }
  if (k <= -54) { if (n > 50000) return huge * copysign_(huge, x); return tiny * copysign_(tiny, x); }
  k += 54;
  bits = bit_cast<uint64_t>(x);
  x = bit_cast<double>(((uint64_t)(uint32_t)((hx & 0x800fffff) | (k << 20)) << 32) | (uint32_t)bits);
  return x * twom54;
}
namespace v8 { namespace base { namespace ieee754 {
double acos(double); double acosh(double); double asin(double); double asinh(double); double atan(double); double atanh(double);
double atan2(double, double); double cos(double); double cosh(double); double exp(double); double expm1(double); double log(double);
double log1p(double); double log2(double); double log10(double); double cbrt(double); double sin(double); double sinh(double);
double tan(double); double tanh(double); double pow(double, double);
} } }
H
{ echo '#include "shim.h"'; sed -e '/^#include/d' "$SRC"; cat <<'X'
#define X1(n) extern "C" __attribute__((export_name("m_" #n))) double m_##n(double x) { return v8::base::ieee754::n(x); }
#define X2(n) extern "C" __attribute__((export_name("m_" #n))) double m_##n(double x, double y) { return v8::base::ieee754::n(x, y); }
X1(sin) X1(cos) X1(tan) X1(asin) X1(acos) X1(atan) X1(exp) X1(log) X1(log2) X1(log10) X1(log1p) X1(expm1) X1(cbrt)
X1(sinh) X1(cosh) X1(tanh) X1(asinh) X1(acosh) X1(atanh) X2(atan2) X2(pow)
X
} > "$T/ieee.cc"
clang++ --target=wasm32 -O2 -std=c++17 -fno-exceptions -fno-rtti -nostdlib -Wl,--no-entry -o "$OUT" "$T/ieee.cc"
rm -rf "$T"; echo "built $OUT"
