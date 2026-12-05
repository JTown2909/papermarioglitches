# Heap Viewer

An interactive page for Paper Mario's (JP) general heap, replayed from a `heaplog.py` breakpoint capture.

- `python3 build.py [OUT]` builds the single-file page (template.html + sim.js + the two omo_11 captures inlined).
- `sim.js` is a line-by-line JavaScript port of `../heapsim.py` (best fit, earliest on tie, split only if size + 0x10
  remains, tail malloc, free merges, realloc). A moving realloc is done as malloc + free (heapsim.py raises there; the
  captures have no reallocs).
- Check: `python3 cmp.py && node cmp.js` replays both captures in both ports and compares the block list and return
  value after every event: 654 events, 0 mismatches.
- The page: memory map drawn to scale and coloured by owner (effect instance / data by part count, APG menu 0x330,
  effect gfx, other, pre-capture, free); event timeline; where the 0x330 menu lands (or would land, best fit, at the
  cursor) and what covers menu+0x100 / +0x108; last owners of any address; what-if edits (delete, resize, insert
  malloc / malloc_tail / free) replayed with heapplan.py's identity tracking, compared with the original.
- On the Goombario capture it reports the menu at 0x80318C30 with +0x108 on the step-17 1-part walking-dust instance
  (reads 1, Goombario); the preset "make that effect 3-part" makes it read 3 (Bombette), as heapplan.py.
- Caller names marked "?" are inferred (the JP symbol file is not in this environment). Starting entry ids (1918) are
  a guess and change only the displayed ids.
