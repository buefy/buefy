/**
 * All that Learn takes from the rest of the docs, so that it is known what a move of Learn has
 * to bring along. A test fails when Learn imports anything else from there.
 */
export { default as logo } from '@/assets/buefy-light.png'
export { default as CodeView } from '@/components/CodeView.vue'
export { default as DocsPager } from '@/components/DocsPager.vue'
export { default as ImproveThis } from '@/components/ImproveThis.vue'
export { default as SiteAnnouncement } from '@/components/SiteAnnouncement.vue'
export { default as SkipLink } from '@/components/SkipLink.vue'
export { default as TheFooter } from '@/components/TheFooter.vue'
export { default as TheNavbar } from '@/components/TheNavbar.vue'
export { default as VersionBanner } from '@/components/VersionBanner.vue'
export { useTheme } from '@/composables/useTheme'
export { BUILD_VERSION } from '@/composables/useVersions'
export { default as menu } from '@/data/menu'
export { default as routes } from '@/data/routes'
export { isFirstPage } from '@/router/guards'
export { INSTALLED_BUEFY } from '@/utils/installedBuefy'
export { default as vHighlight } from '@/utils/vHighlight'
