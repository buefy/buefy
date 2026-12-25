// Packs Buefy as npm would publish it, installs it in a copy of `test-package/`
// outside the workspace, and tests it there. Run `npm run build` first.
import { execFileSync } from 'node:child_process'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'

const packageDir = path.resolve(import.meta.dirname, '..')
const npm = (args, cwd, stdio = 'inherit') =>
    // a shell, because npm is a .cmd file on Windows
    execFileSync(`npm ${args}`, { cwd, stdio, encoding: 'utf-8', shell: true })

if (!fs.existsSync(path.join(packageDir, 'dist/buefy.d.ts'))) {
    console.error('There is no build to test. Run `npm run build` first.')
    process.exit(1)
}

const appDir = fs.mkdtempSync(path.join(os.tmpdir(), 'buefy-test-package-'))
try {
    fs.cpSync(path.join(packageDir, 'test-package'), appDir, { recursive: true })
    // npm 11 gives an array, and npm 12 an object with the package names as keys
    const packed = JSON.parse(
        npm(`pack --json --pack-destination "${appDir}"`, packageDir, [
            'ignore',
            'pipe',
            'inherit',
        ]),
    )
    const [{ filename }] = Object.values(packed)
    npm(`install --no-audit --no-fund --no-package-lock "./${filename}"`, appDir)
    execFileSync(process.execPath, ['--test', 'package.test.js'], { cwd: appDir, stdio: 'inherit' })
} catch (error) {
    console.error(error.message)
    process.exitCode = 1
} finally {
    fs.rmSync(appDir, { recursive: true, force: true })
}
