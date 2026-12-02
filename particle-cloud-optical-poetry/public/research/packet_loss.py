"""Compare repeated indexed packets with one optional XOR repair word per block.

Packet-level model only. A receiver knows the schedule, recognizes indices and
repair groups, and needs one sync marker. Optical decoding is outside this model.
"""
import math
import random
import statistics


def schedule(length, repair):
    words = []
    for start in range(0, length + 3, 5):
        words.append(("sync", 0))
        words.extend(("data", i) for i in range(start, min(start + 5, length + 3)))
        if repair:
            words.append(("xor", start))
    return words


def trial(length, repair, loss, burst, rng):
    n = length + 3
    words = schedule(length, repair)
    offset = rng.randrange(len(words))
    elapsed = rng.random() * 0.24
    missing = set(range(n))
    parity = set()
    synced = False
    erased = rng.random() < loss
    for step in range(250):
        kind, i = words[(offset + step) % len(words)]
        if not erased:
            if kind == "sync":
                synced = True
            elif kind == "data":
                missing.discard(i)
            else:
                parity.add(i)
            for start in parity:
                absent = missing.intersection(range(start, min(start + 5, n)))
                if len(absent) == 1:
                    missing.difference_update(absent)
            if synced and not missing:
                return elapsed
        # Stationary loss probability p; conditional continuation q.
        q = 0.65 if burst else loss
        erased = rng.random() < (q if erased else loss * (1 - q) / (1 - loss))
        elapsed += 0.24
    return math.inf


if __name__ == "__main__":
    print("bytes,loss,channel,repair,median_s,p95_s,completed_by_10s_pct")
    for length in (4, 27, 32):
        for loss, burst in ((0, False), (0.05, False), (0.15, False), (0.15, True)):
            for repair in (False, True):
                rng = random.Random(19714)
                times = sorted(trial(length, repair, loss, burst, rng) for _ in range(4000))
                print(f"{length},{loss},{'burst' if burst else 'independent'},{int(repair)},"
                      f"{statistics.median(times):.2f},{times[3799]:.2f},"
                      f"{sum(t <= 10 for t in times)/40:.1f}")
