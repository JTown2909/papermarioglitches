/* Blooper intro message shake read: search all 2^32 seeds for the ones consistent with the measured per-character shifts.
 * Each shaking character draws rand_int(10000) % 2 for x, then for y (msg_draw.c), characters left to right; a full frame is
 * 12 draws followed by the main-loop step (1 draw), so frame j's block starts 13*j draws after frame 0's (no coin / drip draw
 * in between assumed; GAP overrides). A constraint is (frame j, char k, axis a, d): bit_j(k,a) - bit_0(k,a) = d (d in -1,0,1),
 * i.e. the shift against the reference frame in game pixels. Prints every seed (the seed before frame 0's first shake draw)
 * with at most MISS mismatches.
 * usage: shake_search MISS GAP "j k a d; j k a d; ..."      build: gcc -O3 -fopenmp -o shake_search shake_search.c */
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#define MUL 0x5D588B65u
static int NC, J[256], K[256], A[256], DD[256], MISS, GAP, NJ;
static inline uint32_t adv(uint32_t s) { return s * MUL + 1; }
static inline int rbit(uint32_t *s) {          /* rand_int(10000) % 2 */
  uint32_t v; do { *s = adv(*s); v = *s / 429453u; } while (v > 10000); return v & 1;
}
int main(int argc, char **argv) {
  MISS = atoi(argv[1]); GAP = atoi(argv[2]);
  char *p = argv[3];
  while (*p) { int j, k, a, d, n; if (sscanf(p, " %d %d %d %d%n", &j, &k, &a, &d, &n) != 4) break;
    J[NC] = j; K[NC] = k; A[NC] = a; DD[NC] = d; NC++; if (j + 1 > NJ) NJ = j + 1; p += n; while (*p == ';' || *p == ' ') p++; }
  fprintf(stderr, "%d constraints over %d frames, gap %d\n", NC, NJ, GAP);
  long long found = 0;
#pragma omp parallel for schedule(dynamic, 1) reduction(+:found)
  for (long long hi = 0; hi < 65536; hi++) {
    for (uint32_t lo = 0; lo < 65536; lo++) {
      uint32_t s0 = ((uint32_t)hi << 16) | lo, s = s0; signed char bits[16][12]; int miss = 0, ok = 1;
      for (int j = 0; j < NJ && ok; j++) {
        if (j) { for (int g = 0; g < GAP - 12; g++) s = adv(s); }
        for (int i = 0; i < 12; i++) bits[j][i] = rbit(&s);
        if (j) for (int c = 0; c < NC; c++) if (J[c] == j) {
          int i = 2 * K[c] + A[c];
          if (bits[j][i] - bits[0][i] != DD[c] && ++miss > MISS) { ok = 0; break; }
        }
      }
      if (ok) {
#pragma omp critical
        printf("%08x miss %d\n", s0, miss);
        found++;
      }
    }
  }
  fprintf(stderr, "found %lld\n", found);
  return 0;
}
