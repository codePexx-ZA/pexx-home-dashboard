const row = (name: string, value: string, status = 'ok') => ({ name, value, status })

const machine = (host: string, cpu: string, memory: string, storage: string, temperature: string) => [
  row('Connection', `Live · ${host}`),
  row('Processor busy', cpu),
  row('Memory used', memory),
  row('Storage used', storage),
  row('Temperature', temperature),
]

if (import.meta.env.DEV && !window.pexx) {
  window.pexx = {
    login: async () => true,
    getStats: async () => ({
      groups: [
        { name: 'Network', rows: [row('Router', '2.1 ms')] },
        { name: 'Services', rows: [row('Pexx monitor', 'Active'), row('OpenSSH', 'Active'), row('Docker', 'Active')] },
        { name: 'Laptop', rows: machine('laptop.example', '12%', '7.4 / 16.0 GB (46%)', '210.0 / 512.0 GB (41%)', '52 °C') },
        { name: 'Desktop', rows: machine('desktop.example', '8%', '11.2 / 32.0 GB (35%)', '640.0 / 1000.0 GB (64%)', '47 °C') },
        { name: 'Server', rows: machine('server.example', '5%', '2.1 / 8.0 GB (26%)', '38.0 / 240.0 GB (16%)', '44 °C') },
        { name: 'Pi-hole', rows: [row('Blocking', 'On · 1.20M domains'), row('Queries (24 h)', '18,450 · 22% blocked'), row('Devices', '9 active'), row('Top blocked', 'ads.example.com')] },
      ],
      updated: Date.now() / 1000,
      ageMs: 0,
      connected: true,
    }),
  }
}
