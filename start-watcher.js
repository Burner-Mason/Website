// start-watcher.js
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const out = fs.openSync(path.join(__dirname, 'watcher.log'), 'a');
const err = fs.openSync(path.join(__dirname, 'watcher.log'), 'a');

const child = spawn('node', [path.join(__dirname, 'watcher.js')], {
  detached: true,
  stdio: [ 'ignore', out, err ]
});

child.unref();
console.log('[START-WATCHER] Background watcher spawned with PID:', child.pid);
