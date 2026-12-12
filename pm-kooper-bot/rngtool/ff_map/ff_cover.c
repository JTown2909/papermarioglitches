/* RNG fast-forward map: Blooper Power Bounce rarity and what a fast-forward buys.
 * Model = powerbounce/blmodel.py (emulator-verified): hit k's stars rand_int(359) x n(dmg) at d+51+26k, roll k rand_int(100) at
 * d+76+26k (passes while <= c_k, c_0 = 180, c_{k+1} = c_k*90/100), status-bar coin rand_int(100) every 24 frames (48 after >= 70),
 * one LCG step per frame. dmg of hit k = max(1, dmg0 - k); n = 6 / 8 / 10 / 11 for dmg < 3 / < 5 / < 9 / >= 9.
 *
 *  ff_cover rare DMG0 NS H THREADS          per-frame P(>=K), P(frame d+1 >= K | d >= K), mean run length, median first wait
 *  ff_cover cover DMG0 NS W XMAX XSTEP THREADS
 *        for NS random locked states: the best cap over press frames d in [90, 90+W) and stream offsets X in {0, XSTEP, .., XMAX}
 *        (X extra draws taken before the press, coin phase unchanged = a fast-forward); prints P(best >= K) and the mean count
 *        of (d, X) pairs >= K. X = 0 alone is plain waiting.
 *  ff_cover act DMG0 NS T LAT X THREADS
 *        one partner-first action (X draws in one frame, like Goombario's Headbonk: 6 rand_int(359) stars) confirmed on any frame
 *        t_a of [0, T - LAT), press on any frame d of [t_a + LAT, T) (T = the time budget from the lock, frames). Prints P(best >= K)
 *        with the action (any t_a, d) and without it (d only: plain waiting), the same budget.
 *  ff_cover plan SEEDHEX NC0 DMG0 HMIN HMAX REL_F REL_D LEAD W
 *        the hold planner (Blooper's intro message): stream seed SEEDHEX at the first fully printed message frame, the status-bar
 *        coin due on frame NC0 (relative). Holding H frames draws 12 (6 shaking chars x 2) + the step per frame (+ the coin); the
 *        release -> Mario's first menu is REL_F frames with REL_D extra draws (measured: 215-216 frames with fast mashing; 66 shake
 *        + 85 speech + 5 evt draws = 156); the press frame d runs over [LEAD, LEAD + W) after the menu. Drips are not modelled
 *        (the live tool must track them, see the README). Prints the best (H, d) per cap and the top plans by total time.
 * build: gcc -O2 -pthread -o ff_cover ff_cover.c */
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <pthread.h>
#define MUL 0x5D588B65u
#define KM 48
static int TH[KM], DMG0, NS, H, W, XMAX, XSTEP, T, MODE, TB, LAT, XA;
static long long BEST0[KM + 3];
static uint32_t PA[2048], PC[2048];
static inline uint32_t adv(uint32_t s) { return s * MUL + 1; }
static inline uint32_t jump(uint32_t s, long n) { while (n >= 2048) { s = PA[2047] * s + PC[2047]; n -= 2047; } return PA[n] * s + PC[n]; }
static inline uint32_t ri(uint32_t *s, uint32_t mx) {
  uint32_t m = mx == 100 ? 1009 : mx, dv = 0xFFFFFFFFu / (m + 1), v;
  do { *s = adv(*s); v = *s / dv; } while (v > m);
  return mx == 100 ? v / 10 : v;
}
static inline int nstars(int dmg) { return dmg >= 9 ? 11 : dmg >= 5 ? 10 : dmg >= 3 ? 8 : 6; }
static int bounces(uint32_t s, long d, long nc) {
  int k = 0, hit = 0; long f = d;
  for (;;) {
    long ev = (hit == k) ? d + 51 + 26L * hit : d + 76 + 26L * k;
    while (f < ev) {
      long nxt = ev < nc ? ev : nc;
      s = jump(s, nxt - f); f = nxt;
      if (f >= ev) break;
      nc += ri(&s, 100) >= 70 ? 48 : 24; s = adv(s); f++;
    }
    if (hit == k) { int dm = DMG0 - hit; if (dm < 1) dm = 1; for (int i = nstars(dm); i > 0; i--) ri(&s, 359); hit++; }
    else { if ((int)ri(&s, 100) > TH[k]) return k + 2; k++; if (k >= KM - 3) return k + 2; }
    if (f == nc) nc += ri(&s, 100) >= 70 ? 48 : 24;
    s = adv(s); f++;
  }
}
static pthread_mutex_t mu = PTHREAD_MUTEX_INITIALIZER; static int next_i;
static long long CNT[KM + 3], NEXT[KM + 3], RUNS[KM + 3], TOT, BEST[KM + 3], PAIRS[KM + 3];
static long long *FIRST;
static uint32_t rstate(int i, long *nc) {
  uint32_t r = 0xC0FFEE11u ^ (uint32_t)(i * 0x9E3779B9u); for (int j = 0; j < 9; j++) r = adv(r) ^ (r >> 13);
  *nc = (r >> 20) % 24; return adv(r);
}
static void *work(void *a) {
  long N = 90 + (MODE == 1 ? W : MODE == 2 ? TB : H) + 2; uint32_t *bs = malloc(N * 4); long *bn = malloc(N * sizeof(long)); signed char *b = malloc(N);
  for (;;) {
    pthread_mutex_lock(&mu); int i = next_i++; pthread_mutex_unlock(&mu);
    if (i >= NS) break;
    long nc; uint32_t s = rstate(i, &nc);
    for (long f = 0; f < N; f++) { bs[f] = s; bn[f] = nc; if (f == nc) nc += ri(&s, 100) >= 70 ? 48 : 24; s = adv(s); }
    long long cnt[KM + 3] = {0}, nx[KM + 3] = {0}, runs[KM + 3] = {0}, pairs[KM + 3] = {0}; int best = 0;
    if (!MODE) {
      for (long d = 90; d < N; d++) b[d] = bounces(bs[d], d, bn[d]);
      for (int K = 0; K < KM + 3; K++) FIRST[(long)i * (KM + 3) + K] = -1;
      for (long d = 90; d < N - 1; d++) for (int K = 2; K <= b[d] && K < KM + 3; K++) {
        cnt[K]++; if (b[d + 1] >= K) nx[K]++; if (d == 90 || b[d - 1] < K) runs[K]++;
        if (FIRST[(long)i * (KM + 3) + K] < 0) FIRST[(long)i * (KM + 3) + K] = d - 90;
      }
    } else if (MODE == 2) {
      int b0 = 0;
      for (long d = 90; d < 90 + TB; d++) { int v = bounces(bs[d], d, bn[d]); if (v > b0) b0 = v; }
      for (long ta = 90; ta < 90 + TB - LAT; ta++) {
        uint32_t s2 = bs[ta]; long nc2 = bn[ta];
        for (int j = 0; j < XA; j++) ri(&s2, 359);
        for (long f = ta; f < 90 + TB; f++) {
          if (f >= ta + LAT) { int v = bounces(s2, f, nc2); if (v > best) best = v; }
          if (f == nc2) nc2 += ri(&s2, 100) >= 70 ? 48 : 24;
          s2 = adv(s2);
        }
      }
      pthread_mutex_lock(&mu); for (int K = 2; K <= b0 && K < KM + 3; K++) BEST0[K]++; pthread_mutex_unlock(&mu);
    } else {
      for (long X = 0; X <= XMAX; X += XSTEP) for (long d = 90; d < 90 + W; d++) {
        int v = bounces(jump(bs[d], X), d, bn[d]); if (v > best) best = v;
        for (int K = 2; K <= v && K < KM + 3; K++) pairs[K]++;
      }
    }
    pthread_mutex_lock(&mu);
    for (int K = 0; K < KM + 3; K++) { CNT[K] += cnt[K]; NEXT[K] += nx[K]; RUNS[K] += runs[K]; PAIRS[K] += pairs[K]; }
    if (MODE) for (int K = 2; K <= best && K < KM + 3; K++) BEST[K]++;
    TOT += MODE ? 0 : N - 91; pthread_mutex_unlock(&mu);
  }
  return 0;
}
static int cmpll(const void *a, const void *b) { long long x = *(long long *)a, y = *(long long *)b; return x < y ? -1 : x > y; }
int main(int argc, char **argv) {
  PA[0] = 1; PC[0] = 0; for (int i = 1; i < 2048; i++) { PA[i] = PA[i - 1] * MUL; PC[i] = PC[i - 1] * MUL + 1; }
  int c = 200; for (int i = 0; i < KM; i++) { c = c * 90 / 100; TH[i] = c; }
  if (!strcmp(argv[1], "plan")) {
    uint32_t s0 = strtoul(argv[2], 0, 16); long nc = atol(argv[3]); DMG0 = atoi(argv[4]);
    int hmin = atoi(argv[5]), hmax = atoi(argv[6]), relf = atoi(argv[7]), reld = atoi(argv[8]), lead = atoi(argv[9]); W = atoi(argv[10]);
    int bestK[KM + 3]; long bestH[KM + 3], bestD[KM + 3], bestT[KM + 3];
    for (int K = 0; K < KM + 3; K++) { bestK[K] = 0; bestT[K] = 1L << 40; }
    uint32_t s = s0; long f = 0;
    for (; f < hmin; f++) { for (int j = 0; j < 12; j++) ri(&s, 10000); if (f == nc) nc += ri(&s, 100) >= 70 ? 48 : 24; s = adv(s); }
    for (long H = hmin; H <= hmax; H++) {
      uint32_t t = s; long nct = nc, g = H;               /* release on frame H: the battle-start block */
      for (int j = 0; j < reld; j++) ri(&t, 359);
      for (long k = 0; k < relf; k++, g++) { if (g == nct) nct += ri(&t, 100) >= 70 ? 48 : 24; t = adv(t); }
      for (long k = 0; k < lead + W; k++, g++) {
        if (k >= lead) { int v = bounces(t, g, nct); for (int K = 2; K <= v && K < KM + 3; K++) if (H - hmin + k - lead < bestT[K]) { bestT[K] = H - hmin + k - lead; bestH[K] = H; bestD[K] = k; bestK[K] = 1; } }
        if (g == nct) nct += ri(&t, 100) >= 70 ? 48 : 24; t = adv(t);
      }
      for (int j = 0; j < 12; j++) ri(&s, 10000); if (f == nc) nc += ri(&s, 100) >= 70 ? 48 : 24; s = adv(s); f++;
    }
    printf("# plan seed %08x: soonest (hold H, press d frames after the menu) per cap; extra = (H - HMIN) + (d - LEAD) frames\n# K H d extra_s (hold beyond HMIN + wait beyond LEAD)\n", s0);
    for (int K = 18; K < KM + 3; K++) if (bestK[K]) printf("%3d %5ld %5ld %7.1f\n", K, bestH[K], bestD[K], bestT[K] / 30.0);
    return 0;
  }
  MODE = !strcmp(argv[1], "cover") ? 1 : !strcmp(argv[1], "act") ? 2 : 0; DMG0 = atoi(argv[2]); NS = atoi(argv[3]);
  if (MODE == 2) { TB = atoi(argv[4]); LAT = atoi(argv[5]); XA = atoi(argv[6]); T = atoi(argv[7]); }
  else if (MODE) { W = atoi(argv[4]); XMAX = atoi(argv[5]); XSTEP = atoi(argv[6]); T = atoi(argv[7]); }
  else { H = atoi(argv[4]); T = atoi(argv[5]); }
  FIRST = malloc(sizeof(long long) * NS * (KM + 3));
  pthread_t th[64]; for (int t = 0; t < T; t++) pthread_create(&th[t], 0, work, 0); for (int t = 0; t < T; t++) pthread_join(th[t], 0);
  if (!MODE) {
    printf("# rare dmg0 %d states %d horizon %d frames; frames %lld\n# K p_frame exact P(next>=K|>=K) mean_run found med_wait_s\n", DMG0, NS, H, TOT);
    long long *w = malloc(sizeof(long long) * NS);
    for (int K = 10; K < KM + 3; K++) {
      if (!CNT[K]) break;
      double ex = 1; for (int k = 0; k <= K - 3; k++) { double q = (TH[k] + 1) / 101.0; ex *= q > 1 ? 1 : q; }
      int n = 0; for (int i = 0; i < NS; i++) if (FIRST[(long)i * (KM + 3) + K] >= 0) w[n++] = FIRST[(long)i * (KM + 3) + K];
      qsort(w, n, sizeof w[0], cmpll); char med[32] = "-"; if (n > NS / 2) sprintf(med, "%.1f", w[NS / 2] / 30.0);
      printf("%3d %.3e %.3e %.3f %.2f %d %s\n", K, (double)CNT[K] / TOT, ex, (double)NEXT[K] / CNT[K], (double)CNT[K] / RUNS[K], n, med);
    }
  } else if (MODE == 2) {
    printf("# act dmg0 %d states %d budget %d frames, action latency %d, action draws %d\n# K P(best>=K) with the action, without\n", DMG0, NS, TB, LAT, XA);
    for (int K = 14; K < KM + 3; K++) { if (!BEST[K] && !BEST0[K]) break; printf("%3d %.3f %.3f\n", K, (double)BEST[K] / NS, (double)BEST0[K] / NS); }
  } else {
    printf("# cover dmg0 %d states %d press window %d frames offsets 0..%d step %d (%d offsets)\n# K P(best>=K) mean_pairs>=K\n",
           DMG0, NS, W, XMAX, XSTEP, XMAX / XSTEP + 1);
    for (int K = 14; K < KM + 3; K++) { if (!PAIRS[K] && !BEST[K]) break; printf("%3d %.3f %.2f\n", K, (double)BEST[K] / NS, (double)PAIRS[K] / NS); }
  }
  return 0;
}
