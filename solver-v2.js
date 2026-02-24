// Version 2: Backtracking with Early Pruning
// Checks validity while building solution, abandons invalid paths early
// Much faster than brute force, moderate memory usage

class SolverV2 {
    constructor() {
        this.solutions = [];
        this.debugLog = [];
        this.iterations = 0;
        this.checksPerformed = 0;
        this.pruned = 0;
    }

    solve() {
        const startTime = performance.now();
        this.solutions = [];
        this.debugLog = [];
        this.iterations = 0;
        this.checksPerformed = 0;
        this.pruned = 0;

        this.log('Запуск бэктрекинга...');
        this.log('Раннее отсечение для пропуска неверных ветвей');

        this.backtrack([], 0);

        const endTime = performance.now();
        const executionTime = endTime - startTime;

        this.log(`Найдено решений: ${this.solutions.length}`);
        this.log(`Всего итераций: ${this.iterations}`);
        this.log(`Проверок атак: ${this.checksPerformed}`);
        this.log(`Отсечено ветвей: ${this.pruned}`);
        this.log(`Время выполнения: ${executionTime.toFixed(2)} мс`);

        return {
            version: 'Версия 2: Бэктрекинг',
            description: 'Проверяет допустимость по мере построения, отсеивает ветви',
            solutions: this.solutions,
            stats: {
                solutionsFound: this.solutions.length,
                iterations: this.iterations,
                checksPerformed: this.checksPerformed,
                branchesPruned: this.pruned,
                executionTime: executionTime.toFixed(2),
                memoryApproach: 'Хранит только текущий путь',
                timeComplexity: 'O(N!) — значительно лучшее отсечение'
            },
            debugLog: this.debugLog
        };
    }

    backtrack(placement, row) {
        this.iterations++;

        if (row === 8) {
            // Found a valid solution
            this.solutions.push([...placement]);
            this.log(`Решение #${this.solutions.length}: [${placement.join(', ')}]`);
            return;
        }

        // Try each column in current row
        for (let col = 0; col < 8; col++) {
            if (this.isSafe(placement, row, col)) {
                // Place queen and continue
                placement.push(col);
                this.backtrack(placement, row + 1);
                placement.pop(); // Backtrack
            } else {
                this.pruned++;
            }
        }
    }

    isSafe(placement, row, col) {
        // Check if placing queen at (row, col) is safe
        // Only need to check against already placed queens
        for (let i = 0; i < placement.length; i++) {
            this.checksPerformed++;
            
            const prevRow = i;
            const prevCol = placement[i];

            // Same column
            if (prevCol === col) return false;

            // Diagonal attack
            if (Math.abs(prevRow - row) === Math.abs(prevCol - col)) {
                return false;
            }
        }
        return true;
    }

    log(message) {
        this.debugLog.push(message);
    }
}
