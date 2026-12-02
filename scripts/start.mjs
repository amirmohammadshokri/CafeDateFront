import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
const certificateDirectory = join(
  process.env.LOCALAPPDATA || process.env.HOME,
  'CafeDateFront',
  'https',
);
mkdirSync(certificateDirectory, { recursive: true });
const certificate = join(certificateDirectory, 'localhost.pem');
const key = join(certificateDirectory, 'localhost.key');
if (!existsSync(certificate) || !existsSync(key)) {
  const result = spawnSync(
    'dotnet',
    ['dev-certs', 'https', '--export-path', certificate, '--format', 'Pem', '--no-password'],
    { stdio: 'inherit' },
  );
  if (result.status !== 0) {
    process.exit(result.status || 1);
  }
}
const server = spawn(
  process.execPath,
  [
    'node_modules/@angular/cli/bin/ng.js',
    'serve',
    '--host',
    'localhost',
    '--port',
    '4200',
    '--ssl',
    '--ssl-cert',
    certificate,
    '--ssl-key',
    key,
  ],
  { stdio: 'inherit' },
);
server.on('exit', (code) => process.exit(code || 0));
