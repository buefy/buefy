<template>
    <div class="content">
        <p>
            Buefy follows
            <a href="https://semver.org/" target="_blank" rel="noopener noreferrer"
                >Semantic Versioning</a
            >. The notes of every release are on GitHub: what is new, what is fixed, and what to
            look at when you update.
        </p>

        <p>
            <a
                class="button is-primary"
                href="https://github.com/buefy/buefy/releases"
                target="_blank"
                rel="noopener noreferrer">
                View all releases on GitHub
            </a>
        </p>

        <h2>Find your version</h2>
        <ul>
            <li>
                <a
                    href="https://www.npmjs.com/package/buefy?activeTab=versions"
                    target="_blank"
                    rel="noopener noreferrer"
                    >All versions on npm</a
                >, with the ones that are <code>latest</code> and <code>stable</code> now.
            </li>
            <li>
                <router-link to="/documentation/start#latest-or-stable"
                    >Latest or stable</router-link
                >
                explains which of the two to install.
            </li>
        </ul>

        <h2>Update your app</h2>
        <ul>
            <li>
                <router-link to="/documentation/deprecations">Deprecations</router-link> lists what
                to stop using, and what to use instead.
            </li>
            <li>
                <router-link to="/documentation/migration">Migrating from Vue 2</router-link> moves
                an app from Buefy 0.9 to Buefy 3.
            </li>
            <li>
                Buefy 0.9, the version for Vue 2, has
                <a href="https://v2.buefy.org" target="_blank" rel="noopener noreferrer"
                    >docs of its own</a
                >.
            </li>
        </ul>
    </div>
</template>
