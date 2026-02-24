// Version 1: Brute Force - Simple and Direct
// Generates all possible placements and checks each one
// Most memory intensive, slowest, but easiest to understand

class SolverV1 {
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

        this.log('Запуск полного перебора...');
        this.log('Генерация всех возможных расстановок ферзей');

        // Generate all possible positions (8 queens on 64 squares)
        // We simplify by placing one queen per row
        this.generateAllPlacements([], 0);

        const endTime = performance.now();
        const executionTime = endTime - startTime;

        this.log(`Найдено решений: ${this.solutions.length}`);
        this.log(`Всего итераций: ${this.iterations}`);
        this.log(`Проверок атак: ${this.checksPerformed}`);
        this.log(`Время выполнения: ${executionTime.toFixed(2)} мс`);

        return {
            version: 'Версия 1: Полный перебор',
            description: 'Генерирует все возможные расстановки и проверяет конфликты',
            solutions: this.solutions,
            stats: {
                solutionsFound: this.solutions.length,
                iterations: this.iterations,
                checksPerformed: this.checksPerformed,
                executionTime: executionTime.toFixed(2),
                memoryApproach: 'Хранит все кандидаты',
                timeComplexity: 'O(8^8) — перебор всех комбинаций'
            },
            debugLog: this.debugLog
        };
    }

    generateAllPlacements(currentPlacement, row) {
        this.iterations++;

        if (row === 8) {
            // We have placed all 8 queens, check if valid
            if (this.isValidPlacement(currentPlacement)) {
                this.solutions.push([...currentPlacement]);
                this.log(`Решение #${this.solutions.length}: [${currentPlacement.join(', ')}]`);
            }
            return;
        }

        // Try placing queen in each column of current row
        for (let col = 0; col < 8; col++) {
            currentPlacement.push(col);
            this.generateAllPlacements(currentPlacement, row + 1);
            currentPlacement.pop();
        }
    }

    isValidPlacement(placement) {
        // Check if any two queens attack each other
        for (let i = 0; i < placement.length; i++) {
            for (let j = i + 1; j < placement.length; j++) {
                this.checksPerformed++;
                
                const row1 = i, col1 = placement[i];
                const row2 = j, col2 = placement[j];

                // Same column check
                if (col1 === col2) return false;

                // Diagonal check
                if (Math.abs(row1 - row2) === Math.abs(col1 - col2)) {
                    return false;
                }
            }
        }
        return true;
    }

    log(message) {
        this.debugLog.push(message);
    }
}
