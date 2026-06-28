import { useEffect, useRef } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

// Fix Leaflet marker icon asset paths
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png"
})

const MapComponent = ({ 
  mode = "display", 
  complaints = [], 
  selectedLocation = null, 
  onLocationSelect = null 
}) => {
  const mapRef = useRef(null)
  const mapInstance = useRef(null)
  const markerInstance = useRef(null)
  const markersGroup = useRef(null)

  useEffect(() => {
    // 1. Initialize Map
    if (!mapInstance.current && mapRef.current) {
      const initialLat = selectedLocation?.lat || 28.6139 // Default to New Delhi
      const initialLng = selectedLocation?.lng || 77.2090

      mapInstance.current = L.map(mapRef.current, {
        zoomControl: true,
        scrollWheelZoom: true
      }).setView([initialLat, initialLng], 12)

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(mapInstance.current)

      markersGroup.current = L.featureGroup().addTo(mapInstance.current)
    }

    const map = mapInstance.current
    const group = markersGroup.current

    // 2. Select Mode logic
    if (mode === "select" && onLocationSelect) {
      // Clear previous display markers
      group.clearLayers()

      // Handle map click
      const onMapClick = async (e) => {
        const { lat, lng } = e.latlng

        // Update / Add marker
        if (markerInstance.current) {
          markerInstance.current.setLatLng(e.latlng)
        } else {
          markerInstance.current = L.marker(e.latlng, { draggable: true }).addTo(map)
          
          markerInstance.current.on("dragend", async (ev) => {
            const pos = ev.target.getLatLng()
            await fetchAddressAndNotify(pos.lat, pos.lng)
          })
        }

        await fetchAddressAndNotify(lat, lng)
      }

      const fetchAddressAndNotify = async (lt, lg) => {
        let address = "Unknown Location"
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lt}&lon=${lg}`)
          const data = await res.json()
          address = data.display_name || address
        } catch (err) {
          console.error("Geocoding failed:", err)
        }
        onLocationSelect({ lat: lt, lng: lg, address })
      }

      map.on("click", onMapClick)

      // If initial location provided, set marker
      if (selectedLocation?.lat && selectedLocation?.lng) {
        const pos = [selectedLocation.lat, selectedLocation.lng]
        if (markerInstance.current) {
          markerInstance.current.setLatLng(pos)
        } else {
          markerInstance.current = L.marker(pos, { draggable: true }).addTo(map)
        }
        map.setView(pos, 14)
      }

      return () => {
        map.off("click", onMapClick)
      }
    }

    // 3. Display Mode logic
    if (mode === "display") {
      group.clearLayers()

      if (complaints && complaints.length > 0) {
        complaints.forEach((c) => {
          if (c.location && c.location.lat && c.location.lng) {
            let color = "#ef4444" // red for pending
            if (c.status === "resolved") color = "#10b981" // green
            if (c.status === "in_progress") color = "#f59e0b" // yellow
            if (c.status === "assigned") color = "#3b82f6" // blue

            const customIcon = L.divIcon({
              className: "custom-div-icon",
              html: `<div style="background-color: ${color}; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 6px rgba(0,0,0,0.3);"></div>`,
              iconSize: [14, 14],
              iconAnchor: [7, 7]
            })

            const popupContent = `
              <div style="font-family: sans-serif; padding: 4px;">
                <h4 style="margin: 0 0 4px; font-weight: bold; font-size: 14px; color: #1e293b;">${c.title}</h4>
                <p style="margin: 0 0 6px; font-size: 12px; color: #64748b;">${c.location.address || 'No address'}</p>
                <div style="display: flex; align-items: center; gap: 6px;">
                  <span style="font-size: 10px; font-weight: bold; text-transform: uppercase; padding: 2px 6px; border-radius: 4px; background: ${color}20; color: ${color};">
                    ${c.status}
                  </span>
                  <span style="font-size: 10px; color: #94a3b8; font-weight: 500;">Category: ${c.category}</span>
                </div>
              </div>
            `

            L.marker([c.location.lat, c.location.lng], { icon: customIcon })
              .bindPopup(popupContent)
              .addTo(group)
          }
        })

        // Auto pan map to show all markers
        try {
          const bounds = group.getBounds()
          if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [30, 30] })
          }
        } catch (err) {
          console.error("Failed to fit bounds:", err)
        }
      }
    }
  }, [mode, complaints, selectedLocation, onLocationSelect])

  return (
    <div className="relative h-full w-full rounded-xl overflow-hidden shadow-inner border border-slate-200/60 dark:border-slate-800/80">
      <div ref={mapRef} className="h-full w-full z-10" />
    </div>
  )
}

export default MapComponent
