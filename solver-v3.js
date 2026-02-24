// Version 3: Optimized Bitwise Operations
// Uses bit manipulation for O(1) conflict checking
// Fastest execution, minimal memory, most efficient

class SolverV3 {
    constructor() {
        this.solutions = [];
        this.debugLog = [];
        this.iterations = 0;
        this.checksPerformed = 0;
    }

    solve() {
        const startTime = performance.now();
        this.solutions = [];
        this.debugLog = [];
        this.iterations = 0;
        this.checksPerformed = 0;

        this.log('Запуск битового решения...');
        this.log('Используются битовые маски для O(1) проверки конфликтов');

        // Bit masks for tracking attacked positions
        // cols: columns under attack
        // diag1: diagonal (/) under attack
        // diag2: diagonal (\\) under attack
        this.solveNQueens(0, 0, 0, 0, []);

        const endTime = performance.now();
        const executionTime = endTime - startTime;

        this.log(`Найдено решений: ${this.solutions.length}`);
        this.log(`Всего итераций: ${this.iterations}`);
        this.log(`Битовых операций: ${this.checksPerformed}`);
        this.log(`Время выполнения: ${executionTime.toFixed(2)} мс`);

        return {
            version: 'Версия 3: Битовые маски',
            description: 'Использует битовые операции для мгновенной проверки конфликтов',
            solutions: this.solutions,
            stats: {
                solutionsFound: this.solutions.length,
                iterations: this.iterations,
                bitwiseOps: this.checksPerformed,
                executionTime: executionTime.toFixed(2),
                memoryApproach: 'Три целых числа для всего состояния',
                timeComplexity: 'O(N!) с O(1) проверками'
            },
            debugLog: this.debugLog
        };
    }

    solveNQueens(row, cols, diag1, diag2, placement) {
        this.iterations++;

        if (row === 8) {
            // Found solution
            this.solutions.push([...placement]);
            this.log(`Решение #${this.solutions.length}: [${placement.join(', ')}]`);
            return;
        }

        // Calculate available positions (not under attack)
        // All positions in row are initially available (0xFF = 11111111 in binary)
        let availablePositions = ((1 << 8) - 1) & ~(cols | diag1 | diag2);

        while (availablePositions) {
            this.checksPerformed++;
            
            // Get rightmost available position
            const position = availablePositions & -availablePositions;
            
            // Remove this position from available
            availablePositions -= position;

            // Calculate column number from bit position
            const col = this.getColumnFromBit(position);

            // Place queen
            placement.push(col);

            // Recursively solve for next row
            // Update attack masks:
            // - cols: mark this column as attacked
            // - diag1: shift left (/) diagonal
            // - diag2: shift right (\\) diagonal
            this.solveNQueens(
                row + 1,
                cols | position,
                (diag1 | position) << 1,
                (diag2 | position) >> 1,
                placement
            );

            // Backtrack
            placement.pop();
        }
    }

    getColumnFromBit(bit) {
        // Convert bit position to column number
        // Example: 00001000 (bit 3 set) -> column 3
        let col = 0;
        let temp = bit;
        while (temp > 1) {
            temp >>= 1;
            col++;
        }
        return col;
    }

    log(message) {
        this.debugLog.push(message);
    }
}
