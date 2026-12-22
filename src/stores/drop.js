import { defineStore } from 'pinia'

export const useDropStore = defineStore('drop', {
  state: () => ({
    active: false,
    files: []
  }),
  actions: {
    setActive(value) {
      this.active = value
    },
    queue(files) {
      this.files = Array.from(files || [])
      this.active = false
    },
    take() {
      const files = this.files
      this.files = []
      return files
    }
  }
})
