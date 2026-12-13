/* Blooper kill-time strategy simulator (High Caps v24 study; high_caps/README.md "v24").
 * Models (ported from the repo and checked against them: 'chk' below, 400 / 400 bounces, 200 / 200 battle states and textSafe):
 * powerbounce/blmodel.js (bounces, Normal Boots, value 90, 1 damage a hit, the kill at 30), high_caps/bl_msg.js (held message rows,
 * the release -> battle: msgRun / fastSpeech / textSafe / the 3 load phases), the battle menu draws (coin + step only). Turn timings
 * (frames) from tm.py emulator runs (blooper_plan/turn_timing.json) and rngtool/ff_map/ff_actions.json.
 *
 *   blsim v   NS2 SEED                  the turn-2+ tables (JSON: V / pol with Goombario's turn free, W / wpol after he went first),
 *                                       NS2 random battle states; stderr: each need's blind / planned / Headbonk-first values
 *   blsim pol NS2 SEED                  the partner choice after a bounce and the turn-2+ action, as text
 *   blsim chk NS2 SEED                  the C ports' outputs for the JS cross-check (bounces, battle states, textSafe)
 *   blsim t1  NS2 SEED NS HOLD_S SEARCH_S   the strategy table over NS random message states (hold up to HOLD_S, the page's seed
 *                                       search SEARCH_S): mean / sd / percentiles / P(kill by T2, T3, T4+) per strategy
 * env: SPREAD=45 | perfect (press spread; default the fitted 7/23/38/27/5%), HBD=4 (Super rank Headbonk), NOHB=1 (no Headbonk),
 *      CONFSH=n (shines for the turn-1 confirm, 0 = known at the menu), NOSEARCH=1, REFIND=n (shines for a turn-2+ re-find), THREADS
 * build: gcc -O2 -pthread -o blsim blsim.c -lm */
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <math.h>
#include <pthread.h>
#define MUL 0x5D588B65u
static inline uint32_t adv(uint32_t s) { return s * MUL + 1; }
static uint32_t PA[2048], PC[2048];
static inline uint32_t jump(uint32_t s, long n) { while (n >= 2048) { s = PA[2047] * s + PC[2047]; n -= 2047; } return PA[n] * s + PC[n]; }
static inline uint32_t ri(uint32_t *s, uint32_t mx) {     /* rand_int (src/43F0.c) */
  uint32_t m = mx == 1 ? 1000 : mx == 100 ? 1009 : mx, dv = 0xFFFFFFFFu / (m + 1), v;
  do { *s = adv(*s); v = *s / dv; } while (v > m);
  return mx == 1 ? (v >= 501) : mx == 100 ? v / 10 : v;
}
/* ---------------- bounces (blmodel.js, dmg 1 every hit, kill at HP) ---------------- */
static int TH[64];
static int bounces(uint32_t s, long nc, int hp) {     /* press on frame 0 (s = seed at its start), coin due nc frames on */
  int k = 0, hit = 0; long f = 0, d = 0;
  for (;;) {
    long ev = (hit == k) ? d + 51 + 26L * hit : d + 76 + 26L * k;
    while (f < ev) { long nxt = ev < nc ? ev : nc; s = jump(s, nxt - f); f = nxt; if (f >= ev) break; nc += ri(&s, 100) >= 70 ? 48 : 24; s = adv(s); f++; }
    if (hit == k) { for (int i = 6; i > 0; i--) ri(&s, 359); hit++; if (hit >= hp) return hit; }
    else { if ((int)ri(&s, 100) > TH[k]) return k + 2; k++; if (k + 2 >= hp) return hp; }
    if (f == nc) nc += ri(&s, 100) >= 70 ? 48 : 24;
    s = adv(s); f++;
  }
}
/* ---------------- timing (frames) ---------------- */
#define T_HIT0 53      /* target A -> first hit */
#define T_PER 26
#define T_PBEND 50     /* last hit -> partner menu */
#define T_DN 41        /* partner menu -> Blooper's turn: Do Nothing (menu 30 + 11) */
#define T_HB 155       /* Headbonk (menu 24 + 131) */
#define T_HB1 78       /* Headbonk kill on its first hit: menu 24 + 54 */
#define T_HB2 104      /* ... on its second hit: 24 + 80 */
#define T_ENEMY 179    /* Blooper's turn (177 / 181) */
#define T_MENU 35      /* Mario's menu up -> Power Bounce target A (no wait) */
#define T_HBF 165      /* partner first (Z) Headbonk -> Mario's menu again */
#define T_BEEP 45      /* lock -> earliest planned press (beep lead) */
#define MENU_AFTER_B0 22
static int REFIND_SH = 3;    /* turn 2+ re-find: shines needed */
#define CONF_SH 2      /* turn 1 confirm of the carried seed */
static double SP[5] = { 0.07, 0.23, 0.38, 0.27, 0.05 };     /* press spread -2..+2 */
static int HBD = 2;    /* Headbonk damage (normal rank 1 + 1 with the action command) */
static int USE_HB = 1;
#define HPMAX 30
#define PBMAX 3
static double V[HPMAX + 3][PBMAX + 1]; static int VPOL[HPMAX + 3][PBMAX + 1];   /* pol: 0 blind, 1 plan, 2 HB first */
static double W[HPMAX + 3][PBMAX + 1]; static int WPOL[HPMAX + 3][PBMAX + 1];   /* the partner already acted this turn (Headbonk first) */
#define T_NOP 61       /* last hit -> Blooper's turn when the partner already acted (no partner menu) */
/* after a Power Bounce that did c (< h) and ended on hit frame tl: time from tl to the kill, partner choice */
static double after_pb(int h, int c, int pbLeft, int pu, int *pchoice) {
  int h1 = h - c; if (pu) { if (pchoice) *pchoice = 0; return T_NOP + T_ENEMY + V[h1][pbLeft]; }
  double dn = T_PBEND + T_DN + T_ENEMY + V[h1][pbLeft], hb = 1e18;
  if (USE_HB) { int h2 = h1 - HBD; hb = h2 <= 0 ? T_PBEND + (h1 <= HBD / 2 ? T_HB1 : T_HB2) : T_PBEND + T_HB + T_ENEMY + V[h2][pbLeft]; }
  if (pchoice) *pchoice = hb < dn ? 1 : 0;
  return hb < dn ? hb : dn;
}
/* the cost (to the kill) of a press on frame f (actual) with result c, need h, pb Power Bounces left counting this one */
static double cost(int h, int c, long f, int pb, int pu) {
  if (c >= h) return f + T_HIT0 + T_PER * (h - 1);
  return f + T_HIT0 + T_PER * (c - 1) + after_pb(h, c, pb - 1, pu, NULL);
}
/* ---------------- random battle states (turn 2+) ---------------- */
static uint64_t rs64 = 88172645463325252ull;
static inline uint64_t xr(void) { rs64 ^= rs64 << 13; rs64 ^= rs64 >> 7; rs64 ^= rs64 << 17; return rs64; }
static inline double ur(void) { return (xr() >> 11) * (1.0 / 9007199254740992.0); }
#define W2 900
#define NF2 (W2 + 200)
typedef struct { uint8_t c[NF2]; int R; } T2S;
static T2S *T2; static int NS2;
static void t2_make(T2S *t) {
  uint32_t s = (uint32_t)xr(); long nc = ur() < 0.65 ? (long)(ur() * 24) : (long)(ur() * 48);
  int sh = 0; t->R = -1;
  for (long f = 0; f < NF2; f++) {
    t->c[f] = (uint8_t)bounces(s, nc - f, 99 > HPMAX ? HPMAX : HPMAX);
    if (f == nc) { int v = ri(&s, 100); nc += v >= 70 ? 48 : 24; if (v >= 70 && ++sh == REFIND_SH && t->R < 0) t->R = (int)f; }
    s = adv(s);
  }
  if (t->R < 0) t->R = NF2;
}
/* plan value for need h, pb on one state: min over d of d + sum_e p_e cost(c(d+e)) ; returns best d */
static double t2_plan(const T2S *t, int h, int pb, int pu, long *bd) {
  long e0 = t->R + T_BEEP; if (e0 < T_MENU) e0 = T_MENU; double best = 1e18; long bb = -1;
  for (long d = e0; d <= e0 + W2 - 100 && d + 2 < NF2; d++) {
    if (d > best) break;
    double v = 0; for (int e = -2; e <= 2; e++) { int c = t->c[d + e]; v += SP[e + 2] * cost(h, c > h ? h : c, d + e, pb, pu); }
    if (v < best) { best = v; bb = d; }
  }
  if (bb < 0) { int c = t->c[T_MENU]; bb = T_MENU; best = cost(h, c > h ? h : c, T_MENU, pb, pu); }
  if (bd) *bd = bb;
  return best;
}
static void vtable(void) {
  /* pb = 0: Mario Jump (2 with the action command, 102 frames) + Headbonk turns */
  for (int h = 0; h <= HPMAX + 2; h++) { V[h][0] = h <= 0 ? 0 : h <= 2 ? T_MENU + 100 : T_MENU + 102 + (h <= 4 ? T_HB2 : T_HB + T_ENEMY + V[h - 4 < 0 ? 0 : h - 4][0]); W[h][0] = V[h][0]; }
  for (int pb = 1; pb <= PBMAX; pb++) {
    V[0][pb] = 0; W[0][pb] = 0;
    for (int h = 1; h <= HPMAX; h++) {
      double blind = 0, plan = 0, wb = 0, wp = 0;
      for (int i = 0; i < NS2; i++) { int c = T2[i].c[T_MENU]; blind += cost(h, c > h ? h : c, T_MENU, pb, 0); plan += t2_plan(&T2[i], h, pb, 0, NULL);
        wb += cost(h, c > h ? h : c, T_MENU, pb, 1); wp += t2_plan(&T2[i], h, pb, 1, NULL); }
      blind /= NS2; plan /= NS2; wb /= NS2; wp /= NS2;
      W[h][pb] = wp < wb ? wp : wb; WPOL[h][pb] = wp < wb ? 1 : 0;
      double hbf = 1e18; if (USE_HB) hbf = h <= HBD ? 6 + (h <= HBD / 2 ? T_HB1 : T_HB2) : T_HBF + W[h - HBD][pb];
      double m = blind; int pol = 0; if (plan < m) { m = plan; pol = 1; } if (hbf < m) { m = hbf; pol = 2; }
      V[h][pb] = m; VPOL[h][pb] = pol;
      fprintf(stderr, "V h %2d pb %d: blind %.1f plan %.1f hbfirst %.1f -> %s %.2f s\n", h, pb, blind / 30, plan / 30, hbf / 30, pol == 0 ? "blind" : pol == 1 ? "plan" : "HB first", m / 30);
    }
  }
}
/* forward simulation from a turn-2+ menu: returns time to the kill, sets the turn count */
static double fwd(int h, int pb, int pu, int *turns) {
  if (h <= 0) return 0;
  if (pb == 0) { *turns += (h + 3) / 4; return V[h][0]; }
  int pol = pu ? WPOL[h][pb] : VPOL[h][pb];
  if (pol == 2) { if (h <= HBD) return 6 + (h <= HBD / 2 ? T_HB1 : T_HB2); return T_HBF + fwd(h - HBD, pb, 1, turns); }
  const T2S *t = &T2[xr() % NS2]; long d; int c;
  if (pol == 0) { d = T_MENU; c = t->c[d]; }
  else { t2_plan(t, h, pb, pu, &d); double u = ur(), a = 0; int e = -2; for (; e < 2; e++) { a += SP[e + 2]; if (u < a) break; } d += e; c = t->c[d]; }
  if (c >= h) return d + T_HIT0 + T_PER * (h - 1);
  int pc; after_pb(h, c, pb - 1, pu, &pc); int h1 = h - c;
  double base = d + T_HIT0 + T_PER * (c - 1) + T_PBEND;
  if (pu) { (*turns)++; return d + T_HIT0 + T_PER * (c - 1) + T_NOP + T_ENEMY + fwd(h1, pb - 1, 0, turns); }
  if (pc) { int h2 = h1 - HBD; if (h2 <= 0) return base + (h1 <= HBD / 2 ? T_HB1 : T_HB2); (*turns)++; return base + T_HB + T_ENEMY + fwd(h2, pb - 1, 0, turns); }
  (*turns)++; return base + T_DN + T_ENEMY + fwd(h1, pb - 1, 0, turns);
}
/* ---------------- the message (bl_msg.js) ---------------- */
static const int SHAKE_AFTER[6] = { 12, 12, 12, 12, 10, 8 }, BURST[9] = { 100, 200, 100, 200, 100, 200, 100, 200, 100 };
#define DRIP_K 122
typedef struct { uint32_t s; long cn; long dr[4]; } MS;
static void hold_row(MS *m, long r) {
  for (int i = 0; i < 12; i++) ri(&m->s, 10000);
  for (int j = 0; j < 4; j++) if (m->dr[j] == r) m->dr[j] = r + ri(&m->s, 200) + DRIP_K;
  if (r == m->cn) m->cn += ri(&m->s, 100) >= 70 ? 48 : 24;
  ri(&m->s, 1);
}
static inline int speech(long r, long L) { return (r >= L + 66 && r < L + 73) ? 1 : r == L + 73 ? 78 : 0; }
/* from the state at the start of row A (released on A) to the start of row upto+1 */
static void msg_run(MS *m, long A, long L, long upto) {
  for (long r = A; r <= upto; r++) {
    long k = r - A;
    if (r < L) {
      int n = k < 6 ? SHAKE_AFTER[k] : 0; for (int i = 0; i < n; i++) ri(&m->s, 10000);
      for (int j = 0; j < 4; j++) if (m->dr[j] == r) m->dr[j] = r + ri(&m->s, 200) + DRIP_K;
      if (r == m->cn) m->cn += ri(&m->s, 100) >= 70 ? 48 : 24;
      ri(&m->s, 1);
    } else if (r == L) {
      for (int j = 0; j < 4; j++) if (m->dr[j] == r) m->dr[j] = r + ri(&m->s, 200) + DRIP_K;
      if (r == m->cn) m->cn += ri(&m->s, 100) >= 70 ? 48 : 24;
      ri(&m->s, 1); ri(&m->s, 1); m->cn -= 2;
    } else if (r == L + 1) { ri(&m->s, 1); if (r == m->cn) m->cn += ri(&m->s, 100) >= 70 ? 48 : 24; ri(&m->s, 1); }
    else {
      if (r == L + 5) for (int i = 0; i < 9; i++) ri(&m->s, BURST[i]);
      for (int i = speech(r, L); i > 0; i--) ri(&m->s, 15);
      if (r == m->cn) m->cn += ri(&m->s, 100) >= 70 ? 48 : 24;
      ri(&m->s, 1);
    }
  }
}
/* ---------------- turn 1 ---------------- */
#define HMAXR 1830
#define W1 600
typedef struct { float G[3]; uint8_t safe[3]; int best_d[3]; int16_t kexact[3]; int soonK[3][31]; } REL;   /* per release row */
static int HOLDMAX, SEARCHF, NS, KAIM[8], NKAIM;
typedef struct { double t[16]; int turns[16]; int c1[16]; int aim[16]; double wait[16], press[16]; } RES;
static __thread int AIMC; static __thread double AIMW, AIMP;
#define NSTRAT 16
static const char *SNAME[NSTRAT];
static int NST;
static RES *OUT;
static pthread_mutex_t mu = PTHREAD_MUTEX_INITIALIZER; static int nexti;
static uint64_t seedbase;
/* battle of (release A, phase ph) from the message state m at the start of row A: caps from e0 - 2 .. e0 + W1 + 2, e0, safe */
typedef struct { long e0, B0, wl; uint8_t *c; int safe; } BAT;
#define WL_LONG 2700
static int CONFSH = CONF_SH;
static void battle(const MS *m0, long A, int ph, long minPress, BAT *b) {
  long WL = b->wl;
  MS m = *m0; long L = A + 99; while ((L - ph) % 3) L++;
  /* textSafe: no coin draw on rows L + 73 .. L + 92 */
  MS q = m; msg_run(&q, A, L, L + 72); b->safe = !(q.cn >= L + 73 && q.cn < L + 93);
  long B0 = L + 93; msg_run(&m, A, L, B0 - 1); b->B0 = B0;
  long M = B0 + MENU_AFTER_B0; uint32_t s = m.s; long cn = m.cn; int sh = 0; long conf = -1;
  /* walk to the confirm (2nd shine from the menu on) */
  long f = B0;
  static __thread uint32_t *ss = NULL; static __thread long *cc = NULL; long n = 0;
  if (!ss) { ss = malloc(4 * 8192); cc = malloc(sizeof(long) * 8192); }
  for (; n < 8000; f++, n++) {
    ss[n] = s; cc[n] = cn;
    if (f == cn) { int v = ri(&s, 100); cn += v >= 70 ? 48 : 24; if (v >= 70 && f >= M && ++sh == CONFSH && conf < 0) conf = f; }
    s = adv(s);
    if ((conf >= 0 || CONFSH == 0) && f >= (conf >= 0 ? conf : M) + T_BEEP + WL + 4 && f >= minPress + WL + 4 && f >= M + T_MENU + WL + 4) break;
  }
  if (CONFSH == 0) conf = M - T_BEEP + T_MENU;
  long e0 = M + T_MENU; if (conf + T_BEEP > e0) e0 = conf + T_BEEP; if (minPress > e0) e0 = minPress;
  b->e0 = e0;
  for (long k = 0; k < WL + 5; k++) { long fr = e0 - 2 + k, i = fr - B0; b->c[k] = (uint8_t)bounces(ss[i], cc[i] - fr, HPMAX); }
}
static double g_of(const BAT *b, long *bestd) {     /* the in-battle choice: min over d of the expected cost */
  double best = 1e18; long bd = -1;
  for (long k = 0; k <= b->wl; k++) { long d = b->e0 + k; if (d > best) break;
    double v = 0; for (int e = -2; e <= 2; e++) v += SP[e + 2] * cost(HPMAX, b->c[k + 2 + e], d + e, PBMAX, 0);
    if (v < best) { best = v; bd = d; } }
  if (bestd) *bestd = bd;
  return best;
}
static int pick_e(void) { double u = ur(), a = 0; int e = -2; for (; e < 2; e++) { a += SP[e + 2]; if (u < a) break; } return e; }
/* realise turn 1 from a battle with the press aimed at d: then turns 2+ forward */
static double realise(const BAT *b, long d, int *turns, int *c1) {
  AIMC = b->c[d - b->e0 + 2]; AIMW = (d - b->e0) / 30.0; AIMP = d / 30.0;
  int e = pick_e(); long f = d + e; int c = b->c[f - b->e0 + 2]; *c1 = c; *turns = 1;
  if (c >= HPMAX) return f + T_HIT0 + T_PER * (HPMAX - 1);
  int pc; after_pb(HPMAX, c, PBMAX - 1, 0, &pc); int h1 = HPMAX - c; double base = f + T_HIT0 + T_PER * (c - 1) + T_PBEND;
  (*turns)++;
  if (pc) { int h2 = h1 - HBD; if (h2 <= 0) { *turns = 1; return base + (h1 <= HBD / 2 ? T_HB1 : T_HB2); } return base + T_HB + T_ENEMY + fwd(h2, PBMAX - 1, 0, turns); }
  return base + T_DN + T_ENEMY + fwd(h1, PBMAX - 1, 0, turns);
}
/* soonest frame (from e0) whose exact cap >= K within lim frames, else the best-cap frame in the window */
static long aimK(const BAT *b, int K, long lim) {
  long bd = b->e0; int bc = -1;
  for (long k = 0; k <= b->wl && k <= lim; k++) { int c = b->c[k + 2]; if (c >= K) return b->e0 + k; if (c > bc) { bc = c; bd = b->e0 + k; } }
  return bd;
}
static void *t1_worker(void *arg) {
  (void)arg;
  BAT *bt = malloc(sizeof(BAT) * (HMAXR + 8) * 3); uint8_t *pool = malloc((size_t)(HMAXR + 8) * 3 * (W1 + 8));
  for (long q = 0; q < (HMAXR + 8) * 3; q++) { bt[q].c = pool + q * (W1 + 8); bt[q].wl = W1; }
  BAT bl; bl.c = malloc(WL_LONG + 16); bl.wl = WL_LONG;
  for (;;) {
    pthread_mutex_lock(&mu); int i = nexti++; pthread_mutex_unlock(&mu); if (i >= NS) break;
    /* per-state RNG for the realisations (independent of thread order) */
    uint64_t save = rs64; rs64 = seedbase ^ (0x9E3779B97F4A7C15ull * (uint64_t)(i + 1)); for (int j = 0; j < 4; j++) xr();
    MS m0; m0.s = (uint32_t)xr(); m0.cn = (long)(ur() * 48); for (int j = 0; j < 4; j++) m0.dr[j] = (long)(ur() * 322);
    long world = m0.cn; for (int j = 0; j < 4; j++) if (m0.dr[j] > world) world = m0.dr[j];
    long rdy = (4 + SEARCHF > world + 1 ? 4 + SEARCHF : world + 1) + 30, Amin = rdy + 144;
    long Hmax = HOLDMAX;
    /* every release row's battles (state at the start of row A) */
    MS m = m0; long nohold_search = 6 + 150 + (long)(ur() * 330); if (getenv("NOSEARCH")) nohold_search = 0;
    for (long A = 0; A <= Hmax + 2; A++) {
      for (int ph = 0; ph < 3; ph++) battle(&m, A, ph, A == 4 ? 4 + nohold_search : 0, &bt[A * 3 + ph]);
      hold_row(&m, A);
    }
    RES *R = &OUT[i]; int si = 0;
    /* G per release row and phase */
    static __thread double *G = NULL; if (!G) G = malloc(sizeof(double) * (HMAXR + 8) * 3);
    static __thread long *GD = NULL; if (!GD) GD = malloc(sizeof(long) * (HMAXR + 8) * 3);
    double uns = 0; long nu = 0;
    for (long A = 0; A <= Hmax + 2; A++) for (int ph = 0; ph < 3; ph++) { G[A * 3 + ph] = g_of(&bt[A * 3 + ph], &GD[A * 3 + ph]); if (A > 4) { uns += G[A * 3 + ph] - A; nu++; } }
    double hb_unsafe_avg = uns / nu;
    /* S0: no hold (released on row 4, read from the closing box), optimal in-battle choice */
    { int ph = (int)(xr() % 3); BAT *b = &bt[4 * 3 + ph]; R->t[si] = realise(b, GD[4 * 3 + ph], &R->turns[si], &R->c1[si]); R->aim[si] = AIMC; R->wait[si] = AIMW; R->press[si] = AIMP; si++; }
    /* blind T1: no read, press as soon as the menu allows (Power Bounce at once) */
    { int ph = (int)(xr() % 3); BAT *b = &bt[4 * 3 + ph]; long d = b->B0 + MENU_AFTER_B0 + T_MENU; BAT tmp = *b; tmp.e0 = d; tmp.c = b->c;
      /* caps of frames d-2.. from the no-hold battle: recompute a short window at e0 = d */
      { MS mm = m0; for (long r = 0; r < 4; r++) hold_row(&mm, r); BAT *bb = &bl; battle(&mm, 4, ph, 0, bb); bb->e0 = d;
        /* battle() set e0 to the planned earliest; redo the caps at the blind frame */
        MS m2 = m0; for (long r = 0; r < 4; r++) hold_row(&m2, r); (void)m2; }
      { BAT *bb = &bl; long L = 4 + 99; while ((L - ph) % 3) L++; MS mm = m0; for (long r = 0; r < 4; r++) hold_row(&mm, r); msg_run(&mm, 4, L, L + 92);
        uint32_t s2 = mm.s; long cn2 = mm.cn; for (long f = L + 93; f < d - 2; f++) { if (f == cn2) cn2 += ri(&s2, 100) >= 70 ? 48 : 24; s2 = adv(s2); }
        for (int k = 0; k < 5; k++) { long f = d - 2 + k; bb->c[k] = (uint8_t)bounces(s2, cn2 - f, HPMAX); if (f == cn2) cn2 += ri(&s2, 100) >= 70 ? 48 : 24; s2 = adv(s2); }
        bb->e0 = d; R->t[si] = realise(bb, d, &R->turns[si], &R->c1[si]); R->aim[si] = AIMC; R->wait[si] = AIMW; R->press[si] = AIMP; si++; }
      (void)tmp; }
    /* S1..: hold with the expected-time planner, budgets */
    static const int HB_S[] = { 15, 20, 25, 30, 40, 60 };
    for (int hb = 0; hb < 6; hb++) {
      long amax = HB_S[hb] * 30; if (amax > Hmax) amax = Hmax;
      long bestA = -1; double bv = 1e18;
      for (long A = Amin; A <= amax; A++) {
        double v = 0;
        for (int e = -2; e <= 2; e++) { long a = A + e; double g = 0; for (int ph = 0; ph < 3; ph++) g += bt[a * 3 + ph].safe ? G[a * 3 + ph] : hb_unsafe_avg + a; v += SP[e + 2] * g / 3; }
        if (v < bv) { bv = v; bestA = A; }
      }
      if (bestA < 0) { R->t[si] = R->t[0]; R->turns[si] = R->turns[0]; R->c1[si] = R->c1[0]; si++; continue; }   /* no plan possible: no hold */
      long a = bestA + pick_e(); int ph = (int)(xr() % 3); BAT *b = &bt[a * 3 + ph];
      if (!b->safe) { /* the planner could not predict this battle: a fresh one (the release row 7 later, same phase: a random-like battle) */
        b = &bt[(a + 7 <= Hmax + 2 ? a + 7 : a - 7) * 3 + ph]; long dd; double g = g_of(b, &dd); (void)g;
        double t = realise(b, dd, &R->turns[si], &R->c1[si]); R->t[si] = t - (b->B0 - bt[a * 3 + ph].B0); R->aim[si] = AIMC; R->wait[si] = AIMW; R->press[si] = AIMP; si++; continue; }
      R->t[si] = realise(b, GD[a * 3 + ph], &R->turns[si], &R->c1[si]); R->aim[si] = AIMC; R->wait[si] = AIMW; R->press[si] = AIMP; si++;
    }
    /* runner's idea family: hold for an exact K (existing planner: soonest release with K on all 3 phases within a 10 s look-ahead),
     * then the soonest frame with K in battle (Route test, exact), turns 2+ optimal; K in KAIM; budget 60 s */
    for (int ki = 0; ki < NKAIM; ki++) {
      int K = KAIM[ki]; long pickA = -1;
      for (long A = Amin; A <= Hmax && pickA < 0; A++) {
        int ok = 1; for (int ph = 0; ph < 3 && ok; ph++) { BAT *b = &bt[A * 3 + ph]; if (!b->safe) { ok = 0; break; } int f = 0; for (long k = 0; k <= 300; k++) if (b->c[k + 2] >= K) { f = 1; break; } ok = f; }
        if (ok) pickA = A;
      }
      long a = pickA < 0 ? Hmax : pickA + pick_e(); int ph = (int)(xr() % 3); BAT *b = &bl;
      { MS mm = m0; for (long r = 0; r < a; r++) hold_row(&mm, r); battle(&mm, a, ph, 0, b); }
      long d = aimK(b, K, WL_LONG); R->t[si] = realise(b, d, &R->turns[si], &R->c1[si]); R->aim[si] = AIMC; R->wait[si] = AIMW; R->press[si] = AIMP; si++;
    }
    /* no hold, aim exact K in battle */
    for (int ki = 0; ki < NKAIM; ki++) {
      int K = KAIM[ki]; int ph = (int)(xr() % 3); BAT *b = &bl;
      { MS mm = m0; for (long r = 0; r < 4; r++) hold_row(&mm, r); battle(&mm, 4, ph, 4 + nohold_search, b); }
      long d = aimK(b, K, WL_LONG); R->t[si] = realise(b, d, &R->turns[si], &R->c1[si]); R->aim[si] = AIMC; R->wait[si] = AIMW; R->press[si] = AIMP; si++;
    }
    rs64 = save;
  }
  free(bt); free(pool); free(bl.c); return NULL;
}
static int cmpd(const void *a, const void *b) { double x = *(double *)a, y = *(double *)b; return x < y ? -1 : x > y; }
int main(int argc, char **argv) {
  PA[0] = 1; PC[0] = 0; for (int i = 1; i < 2048; i++) { PA[i] = PA[i - 1] * MUL; PC[i] = PC[i - 1] * MUL + 1; }
  { int c = 200; for (int i = 0; i < 64; i++) { c = c * 90 / 100; TH[i] = c; } }
  if (getenv("CONFSH")) CONFSH = atoi(getenv("CONFSH")); if (getenv("REFIND")) REFIND_SH = atoi(getenv("REFIND"));
  const char *sp = getenv("SPREAD"); if (sp && !strcmp(sp, "45")) { double s45[5] = { 0.04, 0.22, 0.45, 0.24, 0.05 }; memcpy(SP, s45, sizeof SP); }
  if (sp && !strcmp(sp, "perfect")) { double s1[5] = { 0, 0, 1, 0, 0 }; memcpy(SP, s1, sizeof SP); }
  if (getenv("HBD")) HBD = atoi(getenv("HBD")); if (getenv("NOHB")) USE_HB = 0;
  NS2 = argc > 2 ? atoi(argv[2]) : 600; rs64 ^= (uint64_t)(argc > 3 ? atoll(argv[3]) : 1) * 0x2545F4914F6CDD1Dull; for (int i = 0; i < 8; i++) xr();
  T2 = malloc(sizeof(T2S) * NS2); for (int i = 0; i < NS2; i++) t2_make(&T2[i]);
  vtable();
  if (!strcmp(argv[1], "chk")) {     /* the C ports against the JS models (blmodel.js blBounces, bl_msg.js battleState / textSafe) */
    printf("{\"b\":[");
    for (int i = 0; i < 400; i++) { uint32_t s0 = (uint32_t)xr(); long nc = (long)(ur() * 48); printf("%s[%u,%ld,%d]", i ? "," : "", s0, nc, bounces(s0, nc, HPMAX)); }
    printf("],\"m\":[");
    for (int i = 0; i < 200; i++) { MS m; m.s = (uint32_t)xr(); m.cn = (long)(ur() * 48); for (int j = 0; j < 4; j++) m.dr[j] = (long)(ur() * 322);
      long A = (long)(ur() * 300); int ph = (int)(xr() % 3); MS q = m; for (long r = 0; r < A; r++) hold_row(&q, r);
      long L = A + 99; while ((L - ph) % 3) L++; MS q2 = q; msg_run(&q2, A, L, L + 72); int safe = !(q2.cn >= L + 73 && q2.cn < L + 93);
      MS q3 = q; msg_run(&q3, A, L, L + 92);
      printf("%s[%u,%ld,%ld,%ld,%ld,%ld,%ld,%d,%u,%ld,%d,%ld]", i ? "," : "", m.s, m.cn, m.dr[0], m.dr[1], m.dr[2], m.dr[3], A, ph, q3.s, q3.cn - (L + 93), safe, L); }
    printf("]}\n"); return 0;
  }
  if (!strcmp(argv[1], "pol")) {
    printf("after a Power Bounce that did c with h HP before it (pb Power Bounces left after it): partner choice, expected s to the kill from the last hit\n");
    for (int pb = 2; pb >= 1; pb--) for (int h = 30; h >= 9; h--) { printf("h %2d pbLeft %d:", h, pb); for (int c = 8; c < h && c <= 22; c++) { int pc; double v = after_pb(h, c, pb, 0, &pc); printf(" %d:%s%.1f", c, pc ? "HB " : "", v / 30); } printf("\n"); }
    printf("turn-2+ menu, need h, pb left: action, expected s\n");
    for (int pb = 2; pb >= 1; pb--) for (int h = 1; h <= 30; h++) printf("h %2d pb %d: %s %.1f\n", h, pb, VPOL[h][pb] == 0 ? "PB at once" : VPOL[h][pb] == 1 ? "wait for the re-find, planned PB" : "Headbonk first (Z)", V[h][pb] / 30);
    return 0;
  }
  if (!strcmp(argv[1], "v")) {
    printf("{\"V\":["); for (int h = 0; h <= HPMAX; h++) { printf("%s[", h ? "," : ""); for (int pb = 0; pb <= PBMAX; pb++) printf("%s%.1f", pb ? "," : "", V[h][pb]); printf("]"); }
    printf("],\"pol\":["); for (int h = 0; h <= HPMAX; h++) { printf("%s[", h ? "," : ""); for (int pb = 0; pb <= PBMAX; pb++) printf("%s%d", pb ? "," : "", VPOL[h][pb]); printf("]"); }
    printf("],\"W\":["); for (int h = 0; h <= HPMAX; h++) { printf("%s[", h ? "," : ""); for (int pb = 0; pb <= PBMAX; pb++) printf("%s%.1f", pb ? "," : "", W[h][pb]); printf("]"); }
    printf("],\"wpol\":["); for (int h = 0; h <= HPMAX; h++) { printf("%s[", h ? "," : ""); for (int pb = 0; pb <= PBMAX; pb++) printf("%s%d", pb ? "," : "", WPOL[h][pb]); printf("]"); }
    printf("]}\n");
    /* blind cap distribution */
    int hist[32] = { 0 }; for (int i = 0; i < NS2; i++) for (int f = 0; f < 600; f++) hist[T2[i].c[f]]++;
    fprintf(stderr, "per-frame cap distribution: "); for (int k = 0; k <= 30; k++) if (hist[k]) fprintf(stderr, "%d:%.5f ", k, hist[k] / (600.0 * NS2)); fprintf(stderr, "\n");
    return 0;
  }
  /* t1 */
  NS = atoi(argv[4]); HOLDMAX = (int)(atof(argv[5]) * 30); SEARCHF = (int)(atof(argv[6]) * 30); if (HOLDMAX > HMAXR - 8) HOLDMAX = HMAXR - 8;
  NKAIM = 0; for (int k = 16; k <= 22; k++) KAIM[NKAIM++] = k == 17 ? 18 : k;   /* 16, 18, 18.. fixed below */
  NKAIM = 0; KAIM[NKAIM++] = 16; KAIM[NKAIM++] = 18; KAIM[NKAIM++] = 20; KAIM[NKAIM++] = 22;
  seedbase = (uint64_t)atoll(argv[3]) * 0xD1B54A32D192ED03ull;
  /* the planner's value of an unpredictable battle: the no-hold value minus its release (estimated in a first pass) */
  int k = 0; SNAME[k++] = "no hold, expected-time plan in battle"; SNAME[k++] = "no read: T1 Power Bounce at once (blind)";
  static char nm[32][96]; static const int HB_S[] = { 15, 20, 25, 30, 40, 60 };
  for (int i = 0; i < 6; i++) { sprintf(nm[k], "hold <= %d s, expected-time plan", HB_S[i]); SNAME[k] = nm[k]; k++; }
  for (int i = 0; i < NKAIM; i++) { sprintf(nm[k], "hold for exact %d+ (60 s), aim %d+", KAIM[i], KAIM[i]); SNAME[k] = nm[k]; k++; }
  for (int i = 0; i < NKAIM; i++) { sprintf(nm[k], "no hold, aim exact %d+ in battle", KAIM[i]); SNAME[k] = nm[k]; k++; }
  NST = k;
  OUT = calloc(NS, sizeof(RES));
  int nth = getenv("THREADS") ? atoi(getenv("THREADS")) : 4; pthread_t th[16];
  for (int i = 0; i < nth; i++) pthread_create(&th[i], NULL, t1_worker, NULL);
  for (int i = 0; i < nth; i++) pthread_join(th[i], NULL);
  printf("# NS %d hold max %.0f s search %.1f s spread %s HB %s dmg %d\n", NS, HOLDMAX / 30.0, SEARCHF / 30.0, sp ? sp : "fit38", USE_HB ? "on" : "off", HBD);
  printf("# strategy | mean s | sd | p10 | median | p90 | P(kill T2) | P(T3) | P(T4+) | mean T1 cap\n");
  double *x = malloc(sizeof(double) * NS);
  for (int s = 0; s < NST; s++) {
    double m = 0, v = 0, c1 = 0, am = 0, wm = 0, pm = 0; int t2 = 0, t3 = 0, t4 = 0;
    for (int i = 0; i < NS; i++) { x[i] = OUT[i].t[s] / 30.0; m += x[i]; c1 += OUT[i].c1[s]; am += OUT[i].aim[s]; wm += OUT[i].wait[s]; pm += OUT[i].press[s]; int tu = OUT[i].turns[s]; if (tu <= 2) t2++; else if (tu == 3) t3++; else t4++; }
    m /= NS; for (int i = 0; i < NS; i++) v += (x[i] - m) * (x[i] - m); v = sqrt(v / (NS - 1));
    qsort(x, NS, sizeof(double), cmpd);
    printf("%-44s | %6.1f | %5.1f | %5.1f | %5.1f | %5.1f | %5.1f%% | %5.1f%% | %5.1f%% | %.1f\n", SNAME[s], m, v, x[NS / 10], x[NS / 2], x[NS * 9 / 10], 100.0 * t2 / NS, 100.0 * t3 / NS, 100.0 * t4 / NS, c1 / NS);
    printf("    aimed exact cap %.1f, wait in battle %.1f s, T1 press at %.1f s\n", am / NS, wm / NS, pm / NS);
  }
  return 0;
}
