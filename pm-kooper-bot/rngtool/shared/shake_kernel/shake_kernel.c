/* High Caps v22.1 (shared with ChargeTime v275: shared/shake_search.js): the shake search kernel (WebAssembly for the page's workers; build: build_shake_kernel.sh).
 * Absolute constraints (n <= 512): output u_i = A[i] * s0 + C[i] (mod 2^32) must have floor(u_i / 429453) & 1 == B[i].
 * Pair constraints (np <= 512): bit(P1A[j] * s0 + P1C[j]) == bit(P2A[j] * s0 + P2C[j]) (a character axis that did not move between
 * two frames). scan(lo, count, n, np, cap) tests s0 = lo .. lo + count - 1, writes hits to OUT and returns their number.
 * The filter bit is a 64-bit multiply by ceil(2^50 / 429453) >> 50 (wrong only at u = k * 429453 - 1: hits are re-checked in JS). */
typedef unsigned int u32; typedef unsigned long long u64;
#define NMAX 512
u32 A[NMAX], C[NMAX], B[NMAX], P1A[NMAX], P1C[NMAX], P2A[NMAX], P2C[NMAX], OUT[1024];
static const u64 MG = 2621706932ULL;     /* ceil(2^50 / 429453) */
static inline u32 fbit(u32 u) { return (u32)(((u64)u * MG) >> 50) & 1; }
u32 *ptrA(void) { return A; } u32 *ptrC(void) { return C; } u32 *ptrB(void) { return B; } u32 *ptrOut(void) { return OUT; }
u32 *ptrP1A(void) { return P1A; } u32 *ptrP1C(void) { return P1C; } u32 *ptrP2A(void) { return P2A; } u32 *ptrP2C(void) { return P2C; }
void init(void) {}
/* n >= 4 absolute constraints: the first 4 without branches */
int scan(u32 lo, u32 count, int n, int np, int cap) {
  int k = 0; const u32 a0 = A[0], c0 = C[0], a1 = A[1], c1 = C[1], a2 = A[2], c2 = C[2], a3 = A[3], c3 = C[3];
  const u32 want = B[0] | (B[1] << 1) | (B[2] << 2) | (B[3] << 3);
  for (u32 j = 0; j < count; j++) {
    const u32 x = lo + j;
    const u32 m = fbit(a0 * x + c0) | (fbit(a1 * x + c1) << 1) | (fbit(a2 * x + c2) << 2) | (fbit(a3 * x + c3) << 3);
    if (m != want) continue;
    int i = 4; for (; i < n; i++) if (fbit(A[i] * x + C[i]) != B[i]) break;
    if (i < n) continue;
    for (i = 0; i < np; i++) if (fbit(P1A[i] * x + P1C[i]) != fbit(P2A[i] * x + P2C[i])) break;
    if (i == np) { OUT[k++] = x; if (k >= cap) return k; }
  }
  return k;
}
/* fewer than 4 absolute constraints: pairs first (each halves) */
int scanp(u32 lo, u32 count, int n, int np, int cap) {
  int k = 0;
  for (u32 j = 0; j < count; j++) {
    const u32 x = lo + j; int i = 0;
    for (; i < np; i++) if (fbit(P1A[i] * x + P1C[i]) != fbit(P2A[i] * x + P2C[i])) break;
    if (i < np) continue;
    for (i = 0; i < n; i++) if (fbit(A[i] * x + C[i]) != B[i]) break;
    if (i == n) { OUT[k++] = x; if (k >= cap) return k; }
  }
  return k;
}
