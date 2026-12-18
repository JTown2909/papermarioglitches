"""gl_end bounce turns (gbm / gl_bounce.js cfg): v, H0 (hit 0 after the target-screen A), P, B (first hit), hp (the kill). Emulator-measured."""
CFG = {
    'jr3n': dict(v=70, H0=52, P=27, B=11, hp=60),   # Jr. Troopa T3 after two Super Charges: Ultra 3 + Mega Rush 4 + 6 - defense 2 (no P-Up D-Down)
    'jr3': dict(v=70, H0=52, P=27, B=12, hp=60),    # the same with P-Up D-Down
    'hw1': dict(v=65, H0=48, P=27, B=7, hp=50),     # Hallway Bowser T1: Ultra 3 + Mega Rush 4 - defense 1
    'hw2': dict(v=65, H0=48, P=27, B=7, hp=25),     # Hallway Bowser T2 after a 5-bounce T1
    'p11': dict(v=50, H0=45, P=27, B=5),            # Final Bowser phase 1 T1 (+ the lightning: BOLTS=1)
    'fb3': dict(v=60, H0=45, P=27, B=9, hp=61),     # Final Bowser phase 2 T3: + Turbo Charge 1 + Super Charge 3 (+ the lightning)
}
