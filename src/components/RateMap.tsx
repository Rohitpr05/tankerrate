import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { LOCALITIES } from '../lib/localities'
import { tierOf, type LocalityStat } from '../lib/pricing'
import { count, rupees } from '../lib/format'

const COLOURS = { low: '#1f8a5b', mid: '#e0960c', high: '#cc3b2f', none: '#8a979b' }
const LABELS = { low: 'Below the typical area', mid: 'About typical', high: 'Above the typical area' }

// Built with textContent, never HTML strings.
function popup(name: string, s: LocalityStat | undefined, city: number) {
  const root = document.createElement('div')
  const add = (tag: string, text: string, cls = '') => {
    const el = root.appendChild(document.createElement(tag))
    el.textContent = text
    el.className = cls
  }
  add('strong', name)
  if (!s) {
    add('p', 'No entries in the last 30 days.')
    return root
  }
  add('p', `${rupees(s.median_per_kl)} per 1,000 L`, 'pop-rate')
  add('p', `Median. ${LABELS[tierOf(s.median_per_kl, city)]}.`)
  add('p', `Lowest ${rupees(s.min_per_kl)}, highest ${rupees(s.max_per_kl)}`)
  add('p', `${count(s.entry_count)} ${s.entry_count === 1 ? 'entry' : 'entries'}${s.sample_count ? `, ${count(s.sample_count)} sample` : ''}`)
  return root
}

export default function RateMap({ stats, city }: { stats: LocalityStat[]; city: number }) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)

  useEffect(() => {
    const m = L.map(el.current!, { zoomSnap: 0.5 })
    m.fitBounds(L.latLngBounds(LOCALITIES.map((l) => [l.lat, l.lng])), { padding: [14, 14] })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m)
    map.current = m
    layer.current = L.layerGroup().addTo(m)
    return () => {
      m.remove()
      map.current = null
    }
  }, [])

  useEffect(() => {
    const group = layer.current
    if (!group) return
    group.clearLayers()
    const byId = new Map(stats.map((s) => [s.locality_id, s]))
    for (const l of LOCALITIES) {
      const s = byId.get(l.id)
      const colour = COLOURS[s ? tierOf(s.median_per_kl, city) : 'none']
      L.circleMarker([l.lat, l.lng], {
        radius: s ? 10 + Math.min(s.entry_count, 20) * 0.5 : 8,
        color: '#fff',
        weight: 2,
        fillColor: colour,
        fillOpacity: s ? 0.9 : 0.6,
      })
        .bindPopup(popup(l.name, s, city), { maxWidth: 240, autoPanPaddingTopLeft: [52, 12], autoPanPaddingBottomRight: [12, 12] })
        .addTo(group)
    }
  }, [stats, city])

  return <div ref={el} className="map" role="region" aria-label="Map of tanker prices by locality. The same figures are in the list below." />
}
