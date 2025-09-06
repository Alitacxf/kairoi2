// Set Up Express Server
const express = require('express');
const dijkstra = require('dijkstrajs');
const app = express();
const port = 3000;

app.use(express.json());

app.post('/princess-diaries', (req, res) => {
    const { tasks, subway, starting_station } = req.body;

    // Parse the subway connections to create a graph
    const graph = {};
    subway.forEach(route => {
        const [station1, station2] = route.connection;
        const fee = route.fee;

        if (!graph[station1]) graph[station1] = {};
        if (!graph[station2]) graph[station2] = {};
        graph[station1][station2] = fee;
        graph[station2][station1] = fee; // Undirected graph
    });

    // Call the function to find the best schedule
    const result = findBestSchedule(tasks, graph, starting_station);
    res.json(result);
});

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});

// Implement Task Scheduling Logic
function findBestSchedule(tasks, graph, starting_station) {
    // Sort tasks by start time
    tasks.sort((a, b) => a.start - b.start);
    
    const n = tasks.length;
    const dp = Array(n).fill(0); // Dynamic programming array for scores
    const prev = Array(n).fill(-1); // To track the previous task for backtracking

    // Initialize the maximum score and minimum fee
    let maxScore = 0;
    let minFee = Infinity;
    let bestSchedule = [];

    for (let i = 0; i < n; i++) {
        const { score, start, end, station } = tasks[i];
        dp[i] = score;

        // Calculate the transport fee from the starting station
        let fee = dijkstraBidirectional(graph, starting_station, station);

        // Check for overlapping tasks
        for (let j = 0; j < i; j++) {
            if (tasks[j].end <= start) {
                // No overlap, we can consider the previous task
                if (dp[j] + score > dp[i]) {
                    dp[i] = dp[j] + score;
                    prev[i] = j;
                    fee += dijkstraBidirectional(graph, tasks[j].station, station);
                }
            }
        }

        // Update max score and min fee
        if (dp[i] > maxScore) {
            maxScore = dp[i];
            minFee = fee;
            bestSchedule = reconstructSchedule(prev, i, tasks);
        } else if (dp[i] === maxScore) {
            // If scores are equal, prefer the one with lower fee
            if (fee < minFee) {
                minFee = fee;
                bestSchedule = reconstructSchedule(prev, i, tasks);
            }
        }
    }

    return {
        max_score: maxScore,
        min_fee: minFee,
        schedule: bestSchedule
    };
}

function dijkstraBidirectional(graph, start, end) {
    const costs = {};
    const visited = new Set();
    const queue = [start];
    costs[start] = 0;

    while (queue.length > 0) {
        const current = queue.shift();
        visited.add(current);

        if (current === end) return costs[current];

        for (const neighbor in graph[current]) {
            if (!visited.has(neighbor)) {
                const newCost = costs[current] + graph[current][neighbor];
                if (costs[neighbor] === undefined || newCost < costs[neighbor]) {
                    costs[neighbor] = newCost;
                    queue.push(neighbor);
                }
            }
        }
    }
    return Infinity; // If no path is found
}

function reconstructSchedule(prev, index, tasks) {
    const schedule = [];
    while (index !== -1) {
        schedule.push(tasks[index].name);
        index = prev[index];
    }
    return schedule.reverse();
}

