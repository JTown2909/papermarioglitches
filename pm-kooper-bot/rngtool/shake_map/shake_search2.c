/* Seed search for any shaking text (generalises ff_map/shake_search.c, which is Blooper-only).
 * Each drawn shaking glyph draws rand_int(10000) % 2 for x, then for y (msg_draw.c); N glyphs per frame in draw order.
 * Between the end of frame j's 2N shake draws and the start of frame j+1's there are G extra draws (the main-loop step,
 * coin, drips, battle scripts...), GMIN <= G <= GMAX, tried per frame (depth-first).
 * Constraints: "j k a b" = absolute bit b of glyph k axis a (0 x, 1 y) in frame j; "R j k a d" = bit(j) - bit(0) = d.
 * "F j k0 n": frame j draws only glyphs k0..k0+n-1 (a page still printing); "D j k,k,..": frame j draws exactly these glyphs,
 * in this order (a closing bubble clips glyphs: msg_draw skips a clipped glyph and its draws); default all N.
 * Prints every seed (the seed before frame 0's first shake draw) with all constraints met, and the gaps it used.
 * usage: shake_search2 N GMIN GMAX "constraints"   build: gcc -O3 -fopenmp -o shake_search2 shake_search2.c */
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#define MUL 0x5D588B65u
#define MAXF 64
#define MAXN 64
static int N, GMIN, GMAX, NJ, NN[MAXF], GL[MAXF][MAXN];
static signed char ABS[MAXF][MAXN][2], REL[MAXF][MAXN][2];   /* -9 = none */
static inline uint32_t adv(uint32_t s) { return s * MUL + 1; }
static inline int rbit(uint32_t *s) { uint32_t v; do { *s = adv(*s); v = *s / 429453u; } while (v > 10000); return v & 1; }
static int frame_ok(int j, uint32_t *s, signed char B0[MAXN][2]) {     /* draws frame j's 2N bits from *s, checks; leaves *s after them */
  for (int i = 0; i < NN[j]; i++) for (int a = 0; a < 2; a++) {
    int k = GL[j][i];
    int b = rbit(s);
    if (j == 0) B0[k][a] = b;
    if (ABS[j][k][a] != -9 && ABS[j][k][a] != b) return 0;
    if (j && REL[j][k][a] != -9 && b - B0[k][a] != REL[j][k][a]) return 0;
  }
  return 1;
}
static int dfs(int j, uint32_t s, int *gaps, signed char B0[MAXN][2]) {   /* s = seed after frame j-1's shake draws */
  if (j == NJ) return 1;
  uint32_t t = s; for (int g = 0; g < GMIN; g++) t = adv(t);
  for (int g = GMIN; g <= GMAX; g++) {
    uint32_t u = t;
    if (frame_ok(j, &u, B0)) { gaps[j] = g; if (dfs(j + 1, u, gaps, B0)) return 1; }
    t = adv(t);
  }
  return 0;
}
int main(int argc, char **argv) {
  N = atoi(argv[1]); GMIN = atoi(argv[2]); GMAX = atoi(argv[3]);
  memset(ABS, -9, sizeof ABS); memset(REL, -9, sizeof REL);
  for (int j = 0; j < MAXF; j++) { NN[j] = N; for (int k = 0; k < N; k++) GL[j][k] = k; }
  char *p = argv[4]; int nc = 0;
  while (*p) {
    while (*p == ';' || *p == ' ') p++;
    if (!*p) break;
    int j, k, a, v, n, rel = 0;
    if (*p == 'F') { int j0, k0, n0; if (sscanf(p + 1, " %d %d %d%n", &j0, &k0, &n0, &n) != 3) break;
      NN[j0] = n0; for (int i = 0; i < n0; i++) GL[j0][i] = k0 + i; if (j0 + 1 > NJ) NJ = j0 + 1; p += 1 + n; continue; }
    if (*p == 'D') { int j0, k1; if (sscanf(p + 1, " %d%n", &j0, &n) != 1) break; p += 1 + n; NN[j0] = 0;
      while (sscanf(p, "%*[ ,]%d%n", &k1, &n) == 1 || sscanf(p, "%d%n", &k1, &n) == 1) { GL[j0][NN[j0]++] = k1; p += n; if (*p != ',') break; }
      if (j0 + 1 > NJ) NJ = j0 + 1; continue; }
    if (*p == 'R') { rel = 1; p++; }
    if (sscanf(p, " %d %d %d %d%n", &j, &k, &a, &v, &n) != 4) break;
    if (j >= MAXF || k >= MAXN) { fprintf(stderr, "too big\n"); return 1; }
    if (rel) REL[j][k][a] = v; else ABS[j][k][a] = v;
    if (j + 1 > NJ) NJ = j + 1; nc++; p += n;
  }
  fprintf(stderr, "%d constraints, %d glyphs, %d frames, gaps %d..%d\n", nc, N, NJ, GMIN, GMAX);
  long long found = 0;
#pragma omp parallel for schedule(dynamic, 1) reduction(+:found)
  for (long long hi = 0; hi < 65536; hi++) {
    for (uint32_t lo = 0; lo < 65536; lo++) {
      uint32_t s0 = ((uint32_t)hi << 16) | lo, s = s0; int gaps[MAXF] = {0};
      signed char b0[MAXN][2];
      /* frame 0 inline (most seeds die in the first few bits) */
      int ok = 1;
      for (int i = 0; i < NN[0] && ok; i++) for (int a = 0; a < 2; a++) {
        int k = GL[0][i]; int b = rbit(&s); b0[k][a] = b;
        if (ABS[0][k][a] != -9 && ABS[0][k][a] != b) { ok = 0; break; }
      }
      if (!ok) continue;
      if (dfs(1, s, gaps, b0)) {
#pragma omp critical
        { printf("%08x gaps", s0); for (int j = 1; j < NJ; j++) printf(" %d", gaps[j]); printf("\n"); fflush(stdout); }
        found++;
      }
    }
  }
  fprintf(stderr, "found %lld\n", found);
  return 0;
}
