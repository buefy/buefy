import { VitestSnapshotEnvironment } from 'vitest/runtime'

import { withoutClasses } from './without-classes'

/** Reads the snapshots of Bulma without their classes, so that an adapter needs none of its own. */
class SnapshotsWithoutClasses extends VitestSnapshotEnvironment {
    async readSnapshotFile(path: string) {
        const file = await super.readSnapshotFile(path)
        return file && withoutClasses(file)
    }

    // They belong to the tests without an adapter
    async saveSnapshotFile() {}
    async removeSnapshotFile() {}
}

export default new SnapshotsWithoutClasses()
