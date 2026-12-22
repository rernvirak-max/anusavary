import { onMounted, ref } from 'vue'
import { api, apiErrorMessage, unwrapList } from '@/services/api'

export function useArchiveList(loader, fallbackMessage) {
  const items = ref([])
  const loading = ref(true)
  const error = ref('')

  async function load() {
    loading.value = true
    error.value = ''
    try {
      const payload = await loader()
      items.value = unwrapList(payload)
    } catch (err) {
      items.value = []
      error.value = apiErrorMessage(err, fallbackMessage)
    } finally {
      loading.value = false
    }
  }

  onMounted(load)

  return { items, loading, error, load }
}

export async function getJson(url, params) {
  const { data } = await api.get(url, { params })
  return data
}
