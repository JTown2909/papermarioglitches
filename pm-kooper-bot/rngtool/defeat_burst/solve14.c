/* Defeat star-burst seed search (Duplighost fight, 14 stars, renders b14/ + bg/ made by defrender.py; masks, coef.h and pts.h by mask14.py).
   usage: solve14 NSTARS LAST_FRAME MAX_MISSES [COUNT] [R] [MAX_UNEXPLAINED] [START]  -> candidate seeds at the first star's draws (frame 143). */

#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <math.h>
#define F0 146
#define F1 157
#define H 480
#define W 640
static unsigned char *MK;
#include "coef.h"
#include "pts.h"
static inline uint32_t adv(uint32_t s) { return s * 0x5D588B65u + 1u; }
static inline uint32_t internal(uint32_t *s, uint32_t mx) { uint32_t d = 0xFFFFFFFFu / (mx + 1); if (!d) d = 1; for (;;) { *s = adv(*s); uint32_t v = *s / d; if (v <= mx) return v; } }
static inline uint32_t rint_(uint32_t *s, uint32_t mx) { if (mx == 1) return internal(s, 1000) >= 501; if (mx == 100) return internal(s, 1009) / 10; return internal(s, mx); }
int main(int argc, char **argv) {
  long long ST0 = argc > 7 ? strtoll(argv[7], 0, 0) : 0; long long LIM = argc > 4 ? strtoll(argv[4], 0, 0) : 0x100000000LL; double R = argc > 5 ? atof(argv[5]) : 10; int UNEX = argc > 6 ? atoi(argv[6]) : 3; int NST = atoi(argv[1]), FL = atoi(argv[2]), MISS = atoi(argv[3]), COIN = 13;
  FILE *f = fopen("mask14.bin", "rb"); MK = malloc((size_t)(F1 - F0 + 1) * H * W); fread(MK, 1, (size_t)(F1 - F0 + 1) * H * W, f); fclose(f);
  long long found = 0;
  #pragma omp parallel for schedule(dynamic, 65536) reduction(+:found)
  for (long long ss = ST0; ss < ST0 + LIM; ss++) {
    uint32_t s = (uint32_t)ss; int miss = 0, tot = 0; float PX[14][12], PY[14][12];
    for (int a = 0; a < 14; a++) for (int b = 0; b < 12; b++) PX[a][b] = -1e9f;
    for (int k = 0; k < NST && miss <= MISS; k++) {
      if (k == COIN) rint_(&s, 100);
      uint32_t a = rint_(&s, 10000), b = rint_(&s, 60), c = rint_(&s, 2000); rint_(&s, 1);
      double ang = ((a < 5000) ? 90.0 : -90.0) + (double)b - 30.0, v = c / 1000.0 + 1.5;
      double vx = v * sin(ang * M_PI / 180.0), vz = -v * cos(ang * M_PI / 180.0);
      double x = 0, y = 0, z = 0, vy = 15.0; int t = 0;
      for (int fr = F0; fr <= FL && miss <= MISS; fr++) {
        int tt = fr - 143 - k - 1; if (tt < 0) continue;
        while (t < tt) { vy -= 1.6; if (vy < -16) vy = -16; x += vx; y += vy; z += vz; t++; }
        double ft[10] = {1, x, y, z, x*z, y*z, z*z, x*y, x*x, y*y}; double px = 0, py = 0; for (int q = 0; q < 10; q++) { px += CX[q]*ft[q]; py += CY[q]*ft[q]; } int sx = (int)lround(px), sy = (int)lround(py); PX[k][fr - F0] = px; PY[k][fr - F0] = py;
        if (tt < 2) continue;
        tot++;
        if (sx < 0 || sx >= W || sy < 0 || sy >= H || !MK[((size_t)(fr - F0) * H + sy) * W + sx]) miss++;
      }
    }
    if (miss <= MISS) {
      int un = 0;
      for (int p = 0; p < NPTS && un <= UNEX; p++) { int fi = (int)PTS[p][0]; if (fi + F0 > FL) continue; int ok = 0;
        for (int k = 0; k < NST; k++) { double dx = PX[k][fi] - PTS[p][1], dy = PY[k][fi] - PTS[p][2]; if (dx*dx + dy*dy <= R*R) { ok = 1; break; } }
        if (!ok) un++; }
      if (un > UNEX) continue;
      found++;
      #pragma omp critical
      if (1) printf("cand %08x misses %d / %d unexplained %d\n", (uint32_t)ss, miss, tot, un);
    }
  }
  printf("NST %d frames %d..%d MISS<=%d: %lld candidates\n", NST, F0, FL, MISS, found);
}
