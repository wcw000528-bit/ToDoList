const { cpSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { join, resolve } = require('node:path');

const root = resolve(__dirname, '..');
const releaseDir = join(root, 'release');
const unpackedDir = join(releaseDir, 'win-unpacked');
const appDir = join(unpackedDir, 'resources', 'app');
const cacheRoot = join(process.env.LOCALAPPDATA || '', 'electron-builder', 'Cache');

function findMakeNsis(directory) {
  const nsisRoot = join(directory, 'nsis-3.0.4.1');
  for (const entry of readdirSync(nsisRoot, { withFileTypes: true })) {
    const fullPath = join(nsisRoot, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.startsWith('nsis-3.0.4.1-')) {
        const candidate = join(fullPath, 'Bin', 'makensis.exe');
        if (existsSync(candidate)) return candidate;
      }
    }
  }
  throw new Error('NSIS toolset was not found. Run the Electron Builder NSIS setup once to populate its cache.');
}

rmSync(unpackedDir, { recursive: true, force: true });
mkdirSync(appDir, { recursive: true });
cpSync(join(root, 'node_modules', 'electron', 'dist'), unpackedDir, { recursive: true });
renameSync(join(unpackedDir, 'electron.exe'), join(unpackedDir, 'To Do List.exe'));
cpSync(join(root, 'dist'), join(appDir, 'dist'), { recursive: true });
cpSync(join(root, '.electron'), join(appDir, '.electron'), { recursive: true });
cpSync(join(root, 'package.json'), join(appDir, 'package.json'));

const makensis = findMakeNsis(cacheRoot);
execFileSync(makensis, [`/DAPP_DIR=${unpackedDir}`, join(root, 'build', 'installer.nsi')], { stdio: 'inherit' });
