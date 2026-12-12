/* High Caps v22: the Blooper message shake search kernel (WebAssembly for the page's workers; build: build_shake_kernel.sh).
 * Constraints (n <= 512): output u_i = A[i] * s0 + C[i] (mod 2^32) must have floor(u_i / 429453) & 1 == B[i].
 * scan(lo, hi_excl_low32, hiCarry, n, cap) tests s0 = lo .. hi - 1 (64-bit span via count) and writes hits to OUT; returns the count.
 * The filter bit is (u * (1 / 429453)) & 1 in double (a hit is re-checked exactly in JS); bit() is the exact one. */
typedef unsigned int u32; typedef unsigned long long u64;
#define NMAX 512
u32 A[NMAX], C[NMAX], B[NMAX], OUT[1024];
static const u64 MG = 2621706932ULL;     /* ceil(2^50 / 429453) */
static inline u32 bit(u32 u) { u32 v = (u32)(((u64)u * MG) >> 50); if ((u64)(v) * 429453ULL > u) v--; return v & 1; }
static inline u32 fbit(u32 u) { return (u32)(((u64)u * MG) >> 50) & 1; }     /* the filter (no correction: hits are re-checked exactly) */
u32 *ptrA(void) { return A; } u32 *ptrC(void) { return C; } u32 *ptrB(void) { return B; } u32 *ptrOut(void) { return OUT; }
void init(void) {}
int scan(u32 lo, u32 count, int n, int cap) {
  int k = 0; const u32 a0 = A[0], c0 = C[0], a1 = A[1], c1 = C[1], a2 = A[2], c2 = C[2], a3 = A[3], c3 = C[3];
  const u32 want = B[0] | (B[1] << 1) | (B[2] << 2) | (B[3] << 3);
  for (u32 j = 0; j < count; j++) {
    const u32 x = lo + j;
    const u32 m = fbit(a0 * x + c0) | (fbit(a1 * x + c1) << 1) | (fbit(a2 * x + c2) << 2) | (fbit(a3 * x + c3) << 3);
    if (m != want) continue;
    int i = 4; for (; i < n; i++) if (fbit(A[i] * x + C[i]) != B[i]) break;
    if (i == n) { OUT[k++] = x; if (k >= cap) return k; }
  }
  return k;
}
