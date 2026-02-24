// Main application logic

document.addEventListener('DOMContentLoaded', () => {
    const solveV1Btn = document.getElementById('solveV1');
    const solveV2Btn = document.getElementById('solveV2');
    const solveV3Btn = document.getElementById('solveV3');
    const solveAllBtn = document.getElementById('solveAll');
    const benchmarkAllBtn = document.getElementById('benchmarkAll');
    const benchmarkRunsInput = document.getElementById('benchmarkRuns');
    const benchmarkWarmupsInput = document.getElementById('benchmarkWarmups');
    const reviewContent = document.getElementById('reviewContent');
    const reviewImportantOnly = document.getElementById('reviewImportantOnly');
    const reviewExpandAllBtn = document.getElementById('reviewExpandAll');
    const reviewCollapseAllBtn = document.getElementById('reviewCollapseAll');
    const clearBtn = document.getElementById('clearResults');
    const resultsDiv = document.getElementById('results');
    const solutionsDiv = document.getElementById('solutions');

    solveV1Btn.addEventListener('click', () => runSolver(1));
    solveV2Btn.addEventListener('click', () => runSolver(2));
    solveV3Btn.addEventListener('click', () => runSolver(3));
    solveAllBtn.addEventListener('click', compareAll);
    benchmarkAllBtn.addEventListener('click', runBenchmark);
    clearBtn.addEventListener('click', clearResults);

    initReview();

    function runSolver(version) {
        clearResults();
        
        let solver, result;
        
        switch(version) {
            case 1:
                solver = new SolverV1();
                break;
            case 2:
                solver = new SolverV2();
                break;
            case 3:
                solver = new SolverV3();
                break;
        }

        result = solver.solve();
        displayResult(result);
        displaySolutions(result.solutions, 10); // Show first 10 solutions
    }

    function compareAll() {
        clearResults();

        const solvers = [
            new SolverV1(),
            new SolverV2(),
            new SolverV3()
        ];

        const results = solvers.map(solver => solver.solve());

        displayComparison(results);
        
        // Display solutions from fastest solver
        const fastest = results.reduce((prev, curr) => 
            parseFloat(curr.stats.executionTime) < parseFloat(prev.stats.executionTime) ? curr : prev
        );
        displaySolutions(fastest.solutions, 10);
    }

    function runBenchmark() {
        clearResults();

        const config = getBenchmarkConfig();
        const results = [
            benchmarkSolver(SolverV1, config),
            benchmarkSolver(SolverV2, config),
            benchmarkSolver(SolverV3, config)
        ];

        displayBenchmark(results, config);

        const fastest = results.reduce((prev, curr) =>
            curr.summary.time.median < prev.summary.time.median ? curr : prev
        );

        if (fastest.sampleSolutions && fastest.sampleSolutions.length > 0) {
            displaySolutions(fastest.sampleSolutions, 10);
        }
    }

    function getBenchmarkConfig() {
        const runs = clamp(parseInt(benchmarkRunsInput.value, 10) || 20, 3, 200);
        const warmups = clamp(parseInt(benchmarkWarmupsInput.value, 10) || 5, 0, 50);

        benchmarkRunsInput.value = runs;
        benchmarkWarmupsInput.value = warmups;

        return { runs, warmups };
    }

    function benchmarkSolver(SolverCtor, config) {
        for (let i = 0; i < config.warmups; i++) {
            const warmupSolver = new SolverCtor();
            warmupSolver.solve();
        }

        const times = [];
        const iterations = [];
        const checks = [];
        const pruned = [];
        const solutionsFound = [];

        let version = '';
        let description = '';
        let sampleSolutions = [];

        for (let i = 0; i < config.runs; i++) {
            const solver = new SolverCtor();
            const start = performance.now();
            const result = solver.solve();
            const end = performance.now();

            if (!version) {
                version = result.version;
                description = result.description;
            }

            times.push(end - start);
            iterations.push(result.stats.iterations || 0);

            const checksValue = typeof result.stats.bitwiseOps === 'number'
                ? result.stats.bitwiseOps
                : (result.stats.checksPerformed || 0);
            checks.push(checksValue);

            pruned.push(result.stats.branchesPruned || 0);
            solutionsFound.push(result.stats.solutionsFound || 0);
            sampleSolutions = result.solutions || sampleSolutions;
        }

        const summary = summarizeBenchmark({
            times,
            iterations,
            checks,
            pruned,
            solutionsFound
        });

        return {
            version,
            description,
            summary,
            sampleSolutions
        };
    }

    function summarizeBenchmark(data) {
        const time = calculateStats(data.times);
        const iterations = calculateStats(data.iterations);
        const checks = calculateStats(data.checks);
        const pruned = calculateStats(data.pruned);
        const solutions = calculateStats(data.solutionsFound);

        const iterationsPerMs = time.mean > 0 ? iterations.mean / time.mean : 0;
        const checksPerMs = time.mean > 0 ? checks.mean / time.mean : 0;
        const solutionsPerSec = time.mean > 0 ? (solutions.mean * 1000) / time.mean : 0;
        const checksPerIteration = iterations.mean > 0 ? checks.mean / iterations.mean : 0;
        const pruneRate = (pruned.mean + checks.mean) > 0
            ? pruned.mean / (pruned.mean + checks.mean)
            : null;

        return {
            time,
            iterations,
            checks,
            pruned,
            solutions,
            iterationsPerMs,
            checksPerMs,
            solutionsPerSec,
            checksPerIteration,
            pruneRate
        };
    }

    function calculateStats(values) {
        if (!values.length) {
            return {
                mean: 0,
                median: 0,
                p95: 0,
                min: 0,
                max: 0,
                stddev: 0,
                cv: 0
            };
        }

        const sorted = [...values].sort((a, b) => a - b);
        const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
        const variance = values.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / values.length;
        const stddev = Math.sqrt(variance);

        return {
            mean,
            median: quantile(sorted, 0.5),
            p95: quantile(sorted, 0.95),
            min: sorted[0],
            max: sorted[sorted.length - 1],
            stddev,
            cv: mean > 0 ? stddev / mean : 0
        };
    }

    function quantile(sortedValues, q) {
        if (!sortedValues.length) return 0;
        const pos = (sortedValues.length - 1) * q;
        const base = Math.floor(pos);
        const rest = pos - base;
        if (sortedValues[base + 1] !== undefined) {
            return sortedValues[base] + rest * (sortedValues[base + 1] - sortedValues[base]);
        }
        return sortedValues[base];
    }

    function displayBenchmark(results, config) {
        const card = document.createElement('div');
        card.className = 'result-card';

        const title = document.createElement('h3');
        title.textContent = 'Итоги бенчмарка';
        card.appendChild(title);

        const note = document.createElement('div');
        note.className = 'benchmark-note';
        note.textContent = `Запусков: ${config.runs} (прогрев: ${config.warmups}). Меньшее время — лучше.`;
        card.appendChild(note);

        const tableWrap = document.createElement('div');
        tableWrap.className = 'table-wrap';

        const table = document.createElement('table');
        table.className = 'comparison-table';

        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        [
            'Алгоритм',
            'Среднее / Медиана / P95 (мс)',
            'Средние итерации',
            'Средние проверки/бит-опер.',
            'Итер./мс',
            'Решений/с',
            'Доля отсечений'
        ].forEach(text => {
            const th = document.createElement('th');
            th.textContent = text;
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        const fastestMedian = Math.min(...results.map(result => result.summary.time.median));

        results.forEach(result => {
            const row = document.createElement('tr');

            const nameCell = document.createElement('td');
            nameCell.textContent = result.version;
            row.appendChild(nameCell);

            const timeCell = document.createElement('td');
            const timeMain = document.createElement('div');
            timeMain.textContent = `${formatMs(result.summary.time.mean)} / ${formatMs(result.summary.time.median)} / ${formatMs(result.summary.time.p95)}`;
            if (result.summary.time.median === fastestMedian) {
                timeMain.className = 'winner';
            }
            const timeSub = document.createElement('div');
            timeSub.className = 'cell-sub';
            timeSub.textContent = `мин ${formatMs(result.summary.time.min)} | макс ${formatMs(result.summary.time.max)} | σ ${formatMs(result.summary.time.stddev)}`;
            timeCell.appendChild(timeMain);
            timeCell.appendChild(timeSub);
            row.appendChild(timeCell);

            const iterCell = document.createElement('td');
            iterCell.textContent = formatInteger(result.summary.iterations.mean);
            row.appendChild(iterCell);

            const checksCell = document.createElement('td');
            checksCell.textContent = formatInteger(result.summary.checks.mean);
            row.appendChild(checksCell);

            const iterRateCell = document.createElement('td');
            iterRateCell.textContent = formatRate(result.summary.iterationsPerMs);
            row.appendChild(iterRateCell);

            const solRateCell = document.createElement('td');
            solRateCell.textContent = formatRate(result.summary.solutionsPerSec);
            row.appendChild(solRateCell);

            const pruneCell = document.createElement('td');
            pruneCell.textContent = result.summary.pruneRate === null
                ? '-'
                : `${(result.summary.pruneRate * 100).toFixed(1)}%`;
            row.appendChild(pruneCell);

            tbody.appendChild(row);
        });

        table.appendChild(tbody);
        tableWrap.appendChild(table);
        card.appendChild(tableWrap);

        const charts = createBenchmarkCharts(results);
        card.appendChild(charts);

        resultsDiv.appendChild(card);
    }

    function createBenchmarkCharts(results) {
        const container = document.createElement('div');
        container.className = 'benchmark-charts';

        container.appendChild(buildMetricChart({
            title: 'Сравнение по медиане времени',
            note: 'Полоса показывает близость к лучшему результату (лучший = 100%).',
            results,
            accessor: result => result.summary.time.median,
            lowerIsBetter: true,
            formatValue: value => `${formatMs(value)} мс`
        }));

        container.appendChild(buildMetricChart({
            title: 'Сравнение по средним итерациям',
            note: 'Меньше итераций обычно значит меньше перебора.',
            results,
            accessor: result => result.summary.iterations.mean,
            lowerIsBetter: true,
            formatValue: value => formatInteger(value)
        }));

        container.appendChild(buildMetricChart({
            title: 'Сравнение по решениям в секунду',
            note: 'Больше решений в секунду = выше пропускная способность.',
            results,
            accessor: result => result.summary.solutionsPerSec,
            lowerIsBetter: false,
            formatValue: value => formatRate(value)
        }));

        container.appendChild(buildMetricChart({
            title: 'Сравнение по средним проверкам/бит-операциям',
            note: 'Чем меньше операций, тем меньше нагрузка на CPU.',
            results,
            accessor: result => result.summary.checks.mean,
            lowerIsBetter: true,
            formatValue: value => formatInteger(value)
        }));

        return container;
    }

    function buildMetricChart({ title, note, results, accessor, lowerIsBetter, formatValue }) {
        const chart = document.createElement('div');
        chart.className = 'chart-card';

        const header = document.createElement('div');
        header.className = 'chart-title';
        header.textContent = title;
        chart.appendChild(header);

        const values = results.map(accessor).map(value => (Number.isFinite(value) ? value : 0));
        const bestValue = values.length
            ? (lowerIsBetter ? Math.min(...values) : Math.max(...values))
            : 0;

        const bars = document.createElement('div');
        bars.className = 'chart-bars';

        results.forEach((result, index) => {
            const value = values[index];
            const ratio = value > 0 && bestValue > 0
                ? (lowerIsBetter ? bestValue / value : value / bestValue)
                : 0;
            const normalized = Math.max(0, Math.min(1, ratio));

            const row = document.createElement('div');
            row.className = 'chart-row';

            const label = document.createElement('div');
            label.className = 'chart-label';
            label.textContent = result.version;

            const track = document.createElement('div');
            track.className = 'chart-bar-track';

            const bar = document.createElement('div');
            bar.className = 'chart-bar';
            if (value === bestValue && bestValue > 0) {
                bar.classList.add('best');
            }
            bar.style.width = `${(normalized * 100).toFixed(1)}%`;
            track.appendChild(bar);

            const valueCell = document.createElement('div');
            valueCell.className = 'chart-value';
            valueCell.textContent = formatValue(value);

            row.appendChild(label);
            row.appendChild(track);
            row.appendChild(valueCell);
            bars.appendChild(row);
        });

        chart.appendChild(bars);

        if (note) {
            const noteEl = document.createElement('div');
            noteEl.className = 'chart-note';
            noteEl.textContent = note;
            chart.appendChild(noteEl);
        }

        return chart;
    }

    function displayResult(result) {
        const card = document.createElement('div');
        card.className = 'result-card';

        const title = document.createElement('h3');
        title.textContent = result.version;
        card.appendChild(title);

        const description = document.createElement('p');
        description.textContent = result.description;
        description.style.marginBottom = '15px';
        description.style.color = '#4a5568';
        card.appendChild(description);

        const stats = document.createElement('div');
        stats.className = 'stats';

        for (const [key, value] of Object.entries(result.stats)) {
            const statItem = document.createElement('div');
            statItem.className = 'stat-item';

            const label = document.createElement('div');
            label.className = 'stat-label';
            label.textContent = formatLabel(key);

            const valueDiv = document.createElement('div');
            valueDiv.className = 'stat-value';
            valueDiv.textContent = value;

            statItem.appendChild(label);
            statItem.appendChild(valueDiv);
            stats.appendChild(statItem);
        }

        card.appendChild(stats);

        // Debug info
        if (result.debugLog && result.debugLog.length > 0) {
            const debugDiv = document.createElement('div');
            debugDiv.className = 'debug-info';
            
            result.debugLog.forEach(line => {
                const lineDiv = document.createElement('div');
                lineDiv.className = 'debug-line';
                lineDiv.textContent = line;
                debugDiv.appendChild(lineDiv);
            });

            card.appendChild(debugDiv);
        }

        resultsDiv.appendChild(card);
    }

    function displayComparison(results) {
        const card = document.createElement('div');
        card.className = 'result-card';

        const title = document.createElement('h3');
        title.textContent = 'Сравнение алгоритмов';
        card.appendChild(title);

        const table = document.createElement('table');
        table.className = 'comparison-table';

        // Header
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        ['Алгоритм', 'Время (мс)', 'Итерации', 'Решения', 'Эффективность'].forEach(text => {
            const th = document.createElement('th');
            th.textContent = text;
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
        table.appendChild(thead);

        // Body
        const tbody = document.createElement('tbody');
        const minTime = Math.min(...results.map(r => parseFloat(r.stats.executionTime)));

        results.forEach(result => {
            const row = document.createElement('tr');
            
            const nameCell = document.createElement('td');
            nameCell.textContent = result.version;
            row.appendChild(nameCell);

            const timeCell = document.createElement('td');
            const time = parseFloat(result.stats.executionTime);
            timeCell.textContent = `${time} мс`;
            if (time === minTime) {
                timeCell.className = 'winner';
                timeCell.textContent += ' ⚡';
            }
            row.appendChild(timeCell);

            const iterCell = document.createElement('td');
            iterCell.textContent = result.stats.iterations.toLocaleString();
            row.appendChild(iterCell);

            const solCell = document.createElement('td');
            solCell.textContent = result.stats.solutionsFound;
            row.appendChild(solCell);

            const effCell = document.createElement('td');
            effCell.textContent = result.stats.timeComplexity;
            row.appendChild(effCell);

            tbody.appendChild(row);
        });
        table.appendChild(tbody);

        card.appendChild(table);
        resultsDiv.appendChild(card);
    }

    function displaySolutions(solutions, maxDisplay = 10) {
        solutionsDiv.innerHTML = '';

        const displayCount = Math.min(solutions.length, maxDisplay);
        
        for (let i = 0; i < displayCount; i++) {
            const solutionDiv = document.createElement('div');
            solutionDiv.className = 'solution-board';

            const title = document.createElement('div');
            title.className = 'solution-title';
            title.textContent = `Решение ${i + 1}`;
            solutionDiv.appendChild(title);

            const board = createChessboard(solutions[i]);
            solutionDiv.appendChild(board);

            solutionsDiv.appendChild(solutionDiv);
        }

        if (solutions.length > maxDisplay) {
            const moreDiv = document.createElement('div');
            moreDiv.className = 'solution-board';
            moreDiv.style.display = 'flex';
            moreDiv.style.alignItems = 'center';
            moreDiv.style.justifyContent = 'center';
            moreDiv.style.fontSize = '18px';
            moreDiv.style.color = '#4a5568';
            moreDiv.textContent = `+${solutions.length - maxDisplay} ещё решений`;
            solutionsDiv.appendChild(moreDiv);
        }
    }

    function createChessboard(solution) {
        const board = document.createElement('div');
        board.className = 'chessboard';

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const square = document.createElement('div');
                square.className = 'square';
                square.classList.add((row + col) % 2 === 0 ? 'light' : 'dark');

                if (solution[row] === col) {
                    const queen = document.createElement('span');
                    queen.className = 'queen';
                    queen.textContent = '♛';
                    square.appendChild(queen);
                }

                board.appendChild(square);
            }
        }

        return board;
    }

    function initReview() {
        if (!reviewContent) {
            return;
        }

        const reviewData = getReviewData();
        renderReview(reviewData, reviewImportantOnly && reviewImportantOnly.checked);

        if (reviewImportantOnly) {
            reviewImportantOnly.addEventListener('change', () => {
                renderReview(reviewData, reviewImportantOnly.checked);
            });
        }

        if (reviewExpandAllBtn) {
            reviewExpandAllBtn.addEventListener('click', () => setAllReviewSections(true));
        }

        if (reviewCollapseAllBtn) {
            reviewCollapseAllBtn.addEventListener('click', () => setAllReviewSections(false));
        }
    }

    function setAllReviewSections(isOpen) {
        if (!reviewContent) return;
        reviewContent.querySelectorAll('.review-section').forEach(section => {
            section.open = isOpen;
        });
    }

    function renderReview(sections, importantOnly) {
        reviewContent.innerHTML = '';

        let totalItems = 0;

        sections.forEach(section => {
            const items = section.items.filter(item => {
                if (!importantOnly) return true;
                return isImportantItem(item);
            });

            if (!items.length) {
                return;
            }

            totalItems += items.length;

            const details = document.createElement('details');
            details.className = 'review-section';
            details.open = Boolean(section.open);

            const summary = document.createElement('summary');
            summary.textContent = `${section.title} (${items.length})`;
            details.appendChild(summary);

            const itemsContainer = document.createElement('div');
            itemsContainer.className = 'review-items';

            items.forEach(item => {
                itemsContainer.appendChild(renderReviewItem(item));
            });

            details.appendChild(itemsContainer);
            reviewContent.appendChild(details);
        });

        if (totalItems === 0) {
            const empty = document.createElement('div');
            empty.className = 'review-item';
            empty.textContent = 'Нет пунктов для выбранного фильтра.';
            reviewContent.appendChild(empty);
        }
    }

    function renderReviewItem(item) {
        const wrapper = document.createElement('div');
        wrapper.className = `review-item review-${item.kind}`;

        const header = document.createElement('div');
        header.className = 'review-item-header';

        const title = document.createElement('div');
        title.className = 'review-item-title';
        title.textContent = item.title;

        const badge = document.createElement('div');
        badge.className = `review-badge review-${item.kind}`;
        badge.textContent = getReviewBadgeLabel(item.kind);

        header.appendChild(title);
        header.appendChild(badge);
        wrapper.appendChild(header);

        const description = document.createElement('div');
        description.className = 'review-item-desc';
        description.textContent = item.description;
        wrapper.appendChild(description);

        if (item.tips && item.tips.length > 0) {
            const tips = document.createElement('div');
            tips.className = 'review-tips';
            item.tips.forEach(tip => {
                const tipLine = document.createElement('div');
                tipLine.textContent = `• ${tip}`;
                tips.appendChild(tipLine);
            });
            wrapper.appendChild(tips);
        }

        if (item.refs && item.refs.length > 0) {
            const refs = document.createElement('div');
            refs.className = 'review-refs';

            const label = document.createElement('span');
            label.textContent = 'Код:';
            refs.appendChild(label);

            item.refs.forEach(ref => {
                const chip = document.createElement('span');
                chip.className = 'review-ref';
                chip.textContent = ref;
                refs.appendChild(chip);
            });

            wrapper.appendChild(refs);
        }

        return wrapper;
    }

    function getReviewBadgeLabel(kind) {
        const labels = {
            important: 'Важно',
            risk: 'Риск',
            tip: 'Совет',
            idea: 'Идея'
        };
        return labels[kind] || 'Заметка';
    }

    function isImportantItem(item) {
        return item.kind === 'important' || item.kind === 'risk';
    }

    function getReviewData() {
        return [
            {
                title: 'Архитектура и структура',
                open: true,
                items: [
                    {
                        kind: 'tip',
                        title: 'Чёткая декомпозиция UI и алгоритмов',
                        description: 'UI-слой в app.js отвечает за рендер и взаимодействие, а solver-*.js — за вычисления. Это удачное разделение, упрощающее поддержку и объяснение алгоритмов.',
                        tips: [
                            'Сохраняйте этот принцип при добавлении новых версий решателя.',
                            'Если появятся настройки, держите их в app.js, а не в solver-файлах.'
                        ],
                        refs: ['app.js', 'solver-v1.js', 'solver-v2.js', 'solver-v3.js']
                    },
                    {
                        kind: 'important',
                        title: 'Несогласованный контракт stats между версиями',
                        description: 'V1/V2 используют checksPerformed, а V3 — bitwiseOps. UI и бенчмарк вынуждены делать ветвление. Это повышает риск ошибок и усложняет расширение.',
                        tips: [
                            'Заведите единое поле, например checksPerformed, во всех версиях.',
                            'Добавьте normalizeStats(result) в app.js и используйте его везде.'
                        ],
                        refs: ['solver-v1.js:stats', 'solver-v3.js:stats', 'app.js:benchmarkSolver()']
                    },
                    {
                        kind: 'idea',
                        title: 'Локализация в одном месте',
                        description: 'Русские строки разбросаны между HTML, UI-логикой и солверами. Для роста проекта лучше вынести их в словарь/таблицу.',
                        tips: [
                            'Соберите все строки в объект i18n.',
                            'Используйте ключи вместо прямого текста в UI.'
                        ],
                        refs: ['index.html', 'app.js', 'solver-v1.js']
                    }
                ]
            },
            {
                title: 'Бенчмарки и метрики',
                open: false,
                items: [
                    {
                        kind: 'important',
                        title: 'Бенчмарк измеряет время дважды',
                        description: 'runBenchmark измеряет время вокруг solver.solve(), но внутри solve() снова вызывается performance.now() и пишется executionTime. Это разные замеры, и они могут расходиться.',
                        tips: [
                            'Для честного сравнения используйте только внешнее измерение.',
                            'Либо добавьте режим solve({ measure: false }) для бенчмарков.'
                        ],
                        refs: ['app.js:benchmarkSolver()', 'solver-v1.js:solve()', 'solver-v3.js:solve()']
                    },
                    {
                        kind: 'tip',
                        title: 'Хорошо, что есть прогрев и медиана',
                        description: 'Короткие вычисления шумные: прогрев снижает влияние JIT, медиана и P95 устойчивее среднего.',
                        tips: [
                            'Для демонстраций используйте 20–50 запусков.',
                            'Сравнивайте не только mean, но и P95, если браузер «скачет».'
                        ],
                        refs: ['app.js:getBenchmarkConfig()', 'app.js:calculateStats()']
                    },
                    {
                        kind: 'risk',
                        title: 'Аллокации и логирование искажают время',
                        description: 'Все версии сохраняют решения и логируют шаги. Для чистых бенчмарков это добавляет лишнюю нагрузку на память и GC.',
                        tips: [
                            'Добавьте режим «только подсчёт» без сохранения решений.',
                            'Ограничьте размер debugLog или отключайте его в бенчмарке.'
                        ],
                        refs: ['solver-v1.js:solutions', 'solver-v2.js:debugLog', 'solver-v3.js:solutions']
                    }
                ]
            },
            {
                title: 'Алгоритмы поиска',
                open: false,
                items: [
                    {
                        kind: 'tip',
                        title: 'V1 как учебная база',
                        description: 'Полный перебор показывает «плохой» путь и помогает объяснить, почему нужны эвристики.',
                        tips: [
                            'Полезно визуально показать рост комбинаций при N>8.',
                            'Можно добавить счётчик «проверено конфигураций».'
                        ],
                        refs: ['solver-v1.js:generateAllPlacements()']
                    },
                    {
                        kind: 'tip',
                        title: 'V2 демонстрирует силу отсечений',
                        description: 'Проверка безопасности на шаге построения сильно сокращает дерево поиска.',
                        tips: [
                            'Сохраняйте метрику pruned — она хорошо показывает эффект.',
                            'Можно сравнить глубину рекурсии на одном и том же решении.'
                        ],
                        refs: ['solver-v2.js:backtrack()', 'solver-v2.js:isSafe()']
                    },
                    {
                        kind: 'idea',
                        title: 'V3 можно ускорить заменой getColumnFromBit',
                        description: 'getColumnFromBit делает цикл со сдвигами. Для 8x8 это нормально, но для обобщения N лучше использовать быстрый метод.',
                        tips: [
                            'Используйте Math.clz32 или готовую таблицу для битов.',
                            'Если хранить позиции в виде масок, можно вовсе не хранить col.'
                        ],
                        refs: ['solver-v3.js:getColumnFromBit()']
                    }
                ]
            },
            {
                title: 'UI/UX и производительность DOM',
                open: false,
                items: [
                    {
                        kind: 'risk',
                        title: 'Длинные логи могут перегружать UI',
                        description: 'debugLog для V1 и V2 может быть очень длинным, что делает интерфейс «тяжёлым» и снижает отзывчивость.',
                        tips: [
                            'Добавьте лимит на количество строк лога.',
                            'Сделайте кнопку «Показать лог» вместо автопоказа.'
                        ],
                        refs: ['app.js:displayResult()', 'solver-v1.js:log()']
                    },
                    {
                        kind: 'tip',
                        title: 'Сравнение в таблицах читаемо и наглядно',
                        description: 'Табличный формат с выделением победителя помогает быстро понять результаты.',
                        tips: [
                            'Можно добавить сортировку по колонкам как следующий шаг.',
                            'Отдельно показывайте P95 для стабильности сравнения.'
                        ],
                        refs: ['app.js:displayComparison()', 'app.js:displayBenchmark()']
                    }
                ]
            },
            {
                title: 'Надёжность и расширяемость',
                open: false,
                items: [
                    {
                        kind: 'important',
                        title: 'Сильная связность с DOM-элементами',
                        description: 'Код предполагает, что все элементы существуют. Если структура HTML изменится, приложение может упасть.',
                        tips: [
                            'Добавляйте проверки на наличие элементов, если планируете модульность.',
                            'Можно выделить слой «инициализации UI» с явными ошибками.'
                        ],
                        refs: ['app.js:DOMContentLoaded']
                    },
                    {
                        kind: 'idea',
                        title: 'Автопроверка на 92 решения',
                        description: 'Небольшая проверка количества решений помогает убедиться, что оптимизации не сломали корректность.',
                        tips: [
                            'В dev-режиме можно выводить предупреждение, если решений не 92.',
                            'Подходит как учебное «минимальное тестирование».'
                        ],
                        refs: ['solver-v1.js:solve()', 'solver-v2.js:solve()', 'solver-v3.js:solve()']
                    }
                ]
            }
        ];
    }

    function formatLabel(key) {
        const labelMap = {
            solutionsFound: 'Найдено решений',
            iterations: 'Итерации',
            checksPerformed: 'Проверок',
            branchesPruned: 'Отсечено ветвей',
            executionTime: 'Время выполнения (мс)',
            memoryApproach: 'Память',
            timeComplexity: 'Сложность',
            bitwiseOps: 'Битовых операций'
        };

        if (labelMap[key]) {
            return labelMap[key];
        }

        return key
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, str => str.toUpperCase())
            .trim();
    }

    function formatMs(value) {
        return value.toFixed(2);
    }

    function formatRate(value) {
        return value.toFixed(2);
    }

    function formatInteger(value) {
        return Math.round(value).toLocaleString();
    }

    function clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    function clearResults() {
        resultsDiv.innerHTML = '';
        solutionsDiv.innerHTML = '';
    }
});
