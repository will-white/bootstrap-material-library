// Compiles Sass for a suite that needs hundreds of builds, os.cpus().length
// at a time instead of one after another. compile(source, options)
// resolves with the CSS or rejects with Sass's error message; jobs start in
// the order they are queued.
//
// With sass-embedded installed at the same version as sass (a
// devDependency), compiles run in its native Dart compiler: a few times
// faster than sass's JavaScript build, and the same Dart Sass release, so
// the same CSS byte for byte (test/components.js holds the default build to
// dist/, which scripts/build.js makes with sass). Otherwise, or with
// SASS_POOL=js, they run in worker threads that each load sass
// (test/lib/sass-worker.js).
const os = require('os');
const path = require('path');
const { Worker } = require('worker_threads');

const ROOT = path.resolve(__dirname, '../..');

function embedded() {
  if (process.env.SASS_POOL === 'js') return null;
  try {
    const se = require('sass-embedded');
    const version = (info) => String(info).split('\t')[1];
    return version(se.info) === version(require('sass').info) ? se : null;
  } catch {
    return null;
  }
}

function nativePool(se, size) {
  const compiler = se.initAsyncCompiler();
  const queue = [];
  const active = new Set();
  let closed = false;
  const pump = () => {
    while (!closed && active.size < size && queue.length) {
      const { source, options, resolve, reject } = queue.shift();
      const job = compiler
        .then((c) => c.compileStringAsync(source, { loadPaths: [ROOT], silenceDeprecations: ['if-function'], ...options }))
        .then(({ css }) => resolve(css), (e) => reject(new Error(e.message.replace(/^Error: /, ''))))
        .finally(() => { active.delete(job); pump(); });
      active.add(job);
    }
  };
  return {
    compile(source, options = {}) {
      return new Promise((resolve, reject) => {
        queue.push({ source, options, resolve, reject });
        pump();
      });
    },
    // Jobs not yet started are rejected (a suite closes early only when it
    // failed); running ones finish before the compiler goes, so none of
    // them fails with "Async compiler has already been disposed".
    async close() {
      closed = true;
      for (const { reject } of queue.splice(0)) reject(new Error('sass pool closed before this build started'));
      await Promise.allSettled([...active]);
      await (await compiler).dispose();
    },
  };
}

function workerPool(size) {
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

  for (let i = 0; i < size; i++) {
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

function pool(size = os.cpus().length) {
  const se = embedded();
  return se ? nativePool(se, Math.max(1, size)) : workerPool(Math.max(1, size));
}

module.exports = { pool };
