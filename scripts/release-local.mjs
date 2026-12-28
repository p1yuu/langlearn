import { spawn } from 'node:child_process';

const run = (command, args) => new Promise((resolve, reject) => {
  const child = spawn(command, args, { stdio: 'inherit', shell: process.platform === 'win32' });
  child.on('exit', (code) => code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} exited ${code}`)));
});

if (process.env.SUPABASE_URL && !process.env.SUPABASE_URL.includes('127.0.0.1') && !process.env.SUPABASE_URL.includes('localhost')) {
  throw new Error('release:local refuses non-local SUPABASE_URL.');
}
await run('npx', ['supabase', 'db', 'reset']);
await run('npm', ['run', 'curriculum:sync']);
await run('npm', ['run', 'curriculum:verify']);
console.log('Local LangLearn release workflow completed: reset -> sync -> validate -> V1.2 scenario suite.');
