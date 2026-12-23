interface PexxStats {
  groups: { name: string; rows: { name: string; value: string; status: string }[] }[]
  updated: number
  ageMs: number | null
  connected: boolean
}

interface Window {
  pexx?: {
    login: (username: string, password: string) => Promise<boolean>
    getStats: () => Promise<PexxStats>
  }
}
