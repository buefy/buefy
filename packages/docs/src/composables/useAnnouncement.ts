import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import announcement from '@/data/announcement'
import { readStorage, writeStorage } from '@/utils/storage'

const STORAGE_KEY = `buefy:announcement:${announcement.id}:dismissed`

// Browsers fire timers longer than about 24.8 days at once, so long waits are split up.
const MAX_WAIT = 24 * 60 * 60 * 1000

const startsAt = Date.parse(announcement.startsAt)
const endsAt = Date.parse(announcement.endsAt)

// Shared by every page. Also keeps the choice until a reload when storage is blocked.
const isDismissed = ref(readStorage(STORAGE_KEY) === 'true')

function dismiss(): void {
    isDismissed.value = true
    writeStorage(STORAGE_KEY, 'true')
}

export function useAnnouncement() {
    const now = ref(Date.now())
    let timer: ReturnType<typeof setTimeout> | undefined

    /** The announcement is running, whether or not the visitor dismissed it. */
    const isActive = computed(
        () => announcement.enabled && now.value >= startsAt && now.value < endsAt,
    )
    const isVisible = computed(() => isActive.value && !isDismissed.value)

    function update(): void {
        clearTimeout(timer)
        now.value = Date.now()
        const next = [startsAt, endsAt].find((time) => time > now.value)
        if (announcement.enabled && next !== undefined) {
            timer = setTimeout(update, Math.min(next - now.value, MAX_WAIT))
        }
    }

    onMounted(() => {
        update()
        // Timers stop while a computer sleeps
        document.addEventListener('visibilitychange', update)
    })
    onBeforeUnmount(() => {
        clearTimeout(timer)
        document.removeEventListener('visibilitychange', update)
    })

    return { announcement, isActive, isVisible, dismiss }
}
