// A pool of worker threads that compile Sass. `sass` compiles synchronously,
// so a suite that needs hundreds of builds runs them os.cpus().length at a
// time instead of one after another. compile(source, options) resolves with
// the CSS or rejects with Sass's error message; jobs start in the order they
// are queued.
const os = require('os');
const path = require('path');
const { Worker } = require('worker_threads');

function pool(size = os.cpus().length) {
  const queue = [];
  const pending = new Map();
  const idle = [];
  const workers = [];
  let next = 0;

  const pump = () => {
    while (idle.length && queue.length) {
      const worker = idle.pop();
      const job = queue.shift();
      worker.job = job.id;
      worker.postMessage({ id: job.id, source: job.source, options: job.options });
    }
  };

  for (let i = 0; i < Math.max(1, size); i++) {
    const worker = new Worker(path.join(__dirname, 'sass-worker.js'));
    worker.on('message', ({ id, css, error }) => {
      const job = pending.get(id);
      pending.delete(id);
      worker.job = null;
      idle.push(worker);
      if (error !== undefined) job.reject(new Error(error));
      else job.resolve(css);
      pump();
    });
    worker.on('error', (e) => {
      const job = pending.get(worker.job);
      if (job) { pending.delete(worker.job); job.reject(e); }
    });
    workers.push(worker);
    idle.push(worker);
  }

  return {
    compile(source, options = {}) {
      return new Promise((resolve, reject) => {
        const id = next++;
        pending.set(id, { resolve, reject });
        queue.push({ id, source, options });
        pump();
      });
    },
    close() {
      return Promise.all(workers.map((w) => w.terminate()));
    },
  };
}

module.exports = { pool };
