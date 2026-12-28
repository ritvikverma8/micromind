// Measures how often the Q-Learning agent solves random mazes after training.
// Usage: npm run benchmark -- [grid size] [number of mazes] [seed]
// Needs Node 22.18+ (it runs the TypeScript files in src/core directly).
import { AStar } from '../src/core/AStar.ts';
import { QLearningAgent } from '../src/core/QLearningAgent.ts';
import { generateMaze } from '../src/core/Maze.ts';

const [size = 20, mazes = 200, seed = 1] = process.argv.slice(2).map(Number);
if (![size, mazes, seed].every(Number.isInteger) || size < 5 || mazes < 1) {
  console.error('Usage: npm run benchmark -- [grid size >= 5] [number of mazes >= 1] [seed]');
  process.exit(1);
}

// Seeded random numbers (mulberry32), so the same arguments give the same result.
let state = seed;
Math.random = () => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

let solved = 0;
let shortest = 0;
let episodes = 0;

for (let i = 0; i < mazes; i++) {
  const maze = generateMaze(size, size);
  const start = { x: 1, y: 1 };
  const goal = { x: maze[0].length - 2, y: maze.length - 2 };

  const aStar = new AStar();
  aStar.initialize(maze, start, goal);
  const best = aStar.solveInstantly().pathFound.length;

  const agent = new QLearningAgent();
  agent.initialize(maze, start, goal);
  // step() builds a UI snapshot (heatmap, explored cells) every time. Skip it while
  // training, because it is slow and does not affect what the agent learns.
  const getResult = agent.getResult;
  agent.getResult = () => null;
  agent.solveInstantly();
  agent.getResult = getResult;

  const { pathFound, metadata } = agent.getResult();
  episodes = metadata.episode;
  if (metadata.status === 'OPTIMIZED') {
    solved++;
    if (pathFound.length === best) shortest++;
  }
}

const percent = (n) => `${n}/${mazes} (${((100 * n) / mazes).toFixed(1)}%)`;
console.log(`Grid ${size}x${size}, ${episodes} training episodes per maze, seed ${seed}`);
console.log(`Reached the goal:       ${percent(solved)}`);
console.log(`Took the shortest path: ${percent(shortest)}`);
