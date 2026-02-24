# 8 Queens Problem - Algorithm Comparison

A visual comparison of three different algorithms solving the classic 8 Queens chess puzzle.

## The Problem

Place 8 queens on a chessboard so that no queen can attack another. Queens attack horizontally, vertically, and diagonally.

## Three Implementations

### Version 1: Brute Force
- **Approach**: Generate all possible placements, check each one
- **Time Complexity**: O(8^8) - tries all combinations
- **Memory**: Stores all candidate positions
- **Pros**: Simple to understand, straightforward logic
- **Cons**: Slowest, most memory intensive

### Version 2: Backtracking
- **Approach**: Build solution incrementally, abandon invalid paths early
- **Time Complexity**: O(N!) - much better pruning
- **Memory**: Stores only current path
- **Pros**: Much faster than brute force, moderate memory
- **Cons**: Still checks many invalid positions

### Version 3: Optimized Bitwise
- **Approach**: Use bit manipulation for instant conflict detection
- **Time Complexity**: O(N!) with O(1) conflict checks
- **Memory**: Three integers track all state
- **Pros**: Fastest execution, minimal memory
- **Cons**: More complex code, harder to understand

## How to Run

1. Open `index.html` in a web browser
2. Click any algorithm button to see it solve
3. Click "Compare All Versions" to see performance comparison
4. Use "Run Benchmark" to compare algorithms across multiple runs
5. View the first 10 solutions displayed as chessboards

## Features

- Visual chessboard display of solutions
- Real-time performance metrics
- Multi-run benchmarking with warmups (mean/median/p95, throughput)
- Debug logs showing algorithm progress
- Side-by-side comparison of all three approaches
- Responsive design

## Files

- `index.html` - Main page structure
- `styles.css` - Visual styling
- `solver-v1.js` - Brute force implementation
- `solver-v2.js` - Backtracking implementation
- `solver-v3.js` - Bitwise optimization implementation
- `app.js` - UI logic and visualization

## Expected Results

All three algorithms find the same 92 unique solutions, but with vastly different performance:

- **V1 (Brute Force)**: ~100-300ms, millions of iterations
- **V2 (Backtracking)**: ~5-20ms, thousands of iterations
- **V3 (Bitwise)**: ~1-5ms, minimal iterations

Performance varies by browser and hardware.
