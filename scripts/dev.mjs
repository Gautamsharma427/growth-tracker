import { spawn } from 'node:child_process';

const server = spawn('node', ['--watch', 'server/index.js'], { stdio: 'inherit' });
const client = spawn('npx', ['vite', '--host', '0.0.0.0'], { stdio: 'inherit' });

function shutdown(signal) {
  server.kill(signal);
  client.kill(signal);
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

server.on('exit', (code) => {
  if (code && code !== 0) {
    client.kill('SIGTERM');
    process.exit(code);
  }
});

client.on('exit', (code) => {
  if (code && code !== 0) {
    server.kill('SIGTERM');
    process.exit(code);
  }
});
