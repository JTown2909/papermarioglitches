/* Native check of the Lakilester (flowers) Charge search: stage 1 as harness.c, the joint stage with B's offsets 24, 25, 28, 29
 * (a coin on frames 0-2, a flower spawn on frames 1-3), stage 2 = kernel.c lkfull (every first-spawn frame f1 x first coin q):
 *   cc -O3 -march=native -DNATIVE -o harness_laki harness_laki.c -lm
 *   harness_laki MAPS.bin [K=16384] [TRUESEED|0] [M2=300] [F1LO=0] [F1HI=39]
 * Prints the stage times, the true seed's joint rank, the two best seeds (f1, q, score), the ratio, and the best's end state
 * after 48 frames (lkend: seed, next coin frame, next flower frame). ALL=1: every candidate scored (an honest runner-up). */
#include "../kernel.c"
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
static uint32_t back1(uint32_t s, int n) { for (int i = 0; i < n; i++) s = (s - 1u) * 0x6A76AE6Du; return s; }
static uint32_t fwd(uint32_t s, int n) { for (int i = 0; i < n; i++) s = adv(s); return s; }
typedef struct { float sc; uint32_t s; int f1, q; float ub; } Rr;
static int cmp(const void *a, const void *b) { float x = ((Rr *)a)->sc, y = ((Rr *)b)->sc; return x < y ? 1 : x > y ? -1 : 0; }
static int cmpu(const void *a, const void *b) { float x = ((Rr *)a)->ub, y = ((Rr *)b)->ub; return x < y ? 1 : x > y ? -1 : 0; }
static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec * 1e-9; }
static const int OFFS[4] = {24, 25, 28, 29};
int main(int argc, char **argv) {
  FILE *f = fopen(argv[1], "rb"); int hdr[2]; if (!f || fread(hdr, 4, 2, f) != 2) return 1; size_t sz = (size_t)hdr[0] * 360 * (hdr[1] + 1);
  N = hdr[0]; ND = hdr[1]; if (fread(S, 4, sz, f) != sz || fread(C, 4, sz, f) != sz) return 1; fclose(f);
  int Kk = argc > 2 ? atoi(argv[2]) : 16384; uint32_t truth = argc > 3 ? strtoul(argv[3], 0, 16) : 0; int M2 = argc > 4 ? atoi(argv[4]) : 300;
  int f1lo = argc > 5 ? atoi(argv[5]) : 0, f1hi = argc > 6 ? atoi(argv[6]) : 39;
  if (getenv("HOLD")) setHold(atoi(getenv("HOLD")));     /* the stage-1 tables with the held master alpha weighted HOLD (kernel.c setHold) */
  double t0 = now(); prepare(N, ND); setK(Kk);
  if (truth && getenv("SCORE")) { float bb = -1e30f; int bo = 0; for (int o = 0; o < 4; o++) { float x = s1score(1, fwd(truth, OFFS[o] + 1)); if (x > bb) { bb = x; bo = OFFS[o]; } }
    printf("truth %08x: A initial %.0f, B initial %.0f (offset %d), stage 2 %.0f (f1 %d q %d)\n", truth, s1score(0, adv(truth)), bb, bo, lkfull(adv(truth), 0, 39), lkbp(0), lkbp(1)); } double t1 = now(); long nb[2] = {0, 0};
  for (int e = 0; e < 2; e++) { int ord[361]; for (int b = 0; b < 361; b++) ord[b] = b;
    for (int i = 0; i < 361; i++) for (int j = i + 1; j < 361; j++) if (UB[e][ord[j]] > UB[e][ord[i]]) { int t = ord[i]; ord[i] = ord[j]; ord[j] = t; }
    for (int i = 0; i < 361; i++) { int b = ord[i]; if (UB[e][b] <= thr(e)) break; nb[e]++; stage1g(e, b, (uint32_t)b * D360, D360, -1e30f); } }
  double t2 = now();
  int m = 0; Rr *J = malloc(sizeof(Rr) * 5 * KMAX);
  for (int i = 0; i < HN[0]; i++) { uint32_t s0 = back1(HD[0][i], 1); float bb = -1e30f; for (int o = 0; o < 4; o++) { float x = s1score(1, fwd(s0, OFFS[o] + 1)); if (x > bb) bb = x; } J[m++] = (Rr){HS[0][i] + bb, s0, 0, 0, 0}; }
  for (int i = 0; i < HN[1]; i++) for (int o = 0; o < 4; o++) { uint32_t s0 = back1(HD[1][i], OFFS[o] + 1); J[m++] = (Rr){HS[1][i] + s1score(0, adv(s0)), s0, 0, 0, 0}; }
  qsort(J, m, sizeof(Rr), cmp); int u = 0;
  for (int i = 0; i < m && u < M2; i++) { int d = 0; for (int k = 0; k < u; k++) if (J[k].s == J[i].s) { d = 1; break; } if (!d) J[u++] = J[i]; }
  int rt = -1; for (int i = 0; i < u; i++) if (J[i].s == truth) rt = i;
  for (int i = 0; i < u; i++) J[i].ub = lkub(adv(J[i].s));
  qsort(J, u, sizeof(Rr), cmpu); float best = -1e30f; int scored = 0;
  const int all = getenv("ALL") != NULL;
  for (int i = 0; i < u; i++) { if (!all && J[i].ub <= best / 1.25f) { J[i].sc = -1e30f; continue; } float sc = lkfull(adv(J[i].s), f1lo, f1hi); scored++; J[i].sc = sc; J[i].f1 = lkbp(0); J[i].q = lkbp(1); if (sc > best) best = sc; }
  double t3 = now(); qsort(J, u, sizeof(Rr), cmp);
  printf("prep %.2fs stage1 %.2fs (bases %ld+%ld) stage2 %.2fs (%d scored) | joint rank %d | ", t1 - t0, t2 - t1, nb[0], nb[1], t3 - t2, scored, rt);
  for (int i = 0; i < 2; i++) printf("%08x f1 %d q%d %.0f%s ", J[i].s, J[i].f1, J[i].q, J[i].sc, J[i].s == truth ? "*" : "");
  int far = 1; for (; far < u; far++) { uint32_t x = J[0].s, y = J[0].s; int nr = 0; for (int k = 0; k <= 64; k++) { if (x == J[far].s || y == J[far].s) { nr = 1; break; } x = adv(x); y = back1(y, 1); } if (!nr) break; }
  printf("ratio %.2f far %.2f", J[0].sc / J[1].sc, far < u ? J[0].sc / J[far].sc : 0.0);     /* far: the best seed off the winner's stream (+-64 steps), as the page's chgRunnerUp */
  lkend(adv(J[0].s), J[0].f1, J[0].q, 48); { union { uint32_t u; float f; } c; c.u = LEND[3]; printf(" | end48 %08x coin %u flower %u (sc %.0f)\n", LEND[0], LEND[1], LEND[2], c.f); }
  return 0;
}
