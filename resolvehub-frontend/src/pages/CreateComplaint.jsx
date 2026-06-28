import { useState } from "react"
import { useNavigate } from "react-router-dom"
import API from "../api/axios"
import Navbar from "../components/Navbar"
import MapComponent from "../components/MapComponent"
import { AlertCircle, CheckCircle2, Loader2, Sparkles, MapPin, Upload } from "lucide-react"

const CreateComplaint = () => {
  const [formData, setFormData] = useState({ title: "", description: "", category: "", address: "" })
  const [coords, setCoords] = useState({ lat: 28.6139, lng: 77.2090 })
  const [image, setImage] = useState(null)
  const [imagePreview, setImagePreview] = useState("")
  const [loading, setLoading] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [feedback, setFeedback] = useState({ type: "", message: "" })
  const navigate = useNavigate()

  const handleSuggestCategory = async () => {
    if (!formData.description && !formData.title) return setFeedback({ type: "error", message: "Enter title or description first." })
    setAiLoading(true)
    const text = (formData.title + " " + formData.description).toLowerCase()
    const match = ["sanitation", "water", "electricity", "safety"].find(cat => text.includes(cat) || (cat === "sanitation" && (text.includes("trash") || text.includes("garbage") || text.includes("sewage")))) || "roads"
    setFormData(prev => ({ ...prev, category: match }))
    setFeedback({ type: "success", message: `🤖 AI Categorized grievance as: "${match}"` })
    setAiLoading(false)
  }

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      return setFeedback({ type: "error", message: "Geolocation is not supported by your browser." })
    }
    setLoading(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords
        setCoords({ lat, lng })
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
          const data = await res.json()
          setFormData(p => ({ ...p, address: data.display_name || "Detected Coordinates" }))
        } catch (err) {
          setFormData(p => ({ ...p, address: `Latitude: ${lat.toFixed(5)}, Longitude: ${lng.toFixed(5)}` }))
        }
        setLoading(false)
      },
      (err) => {
        setFeedback({ type: "error", message: `GPS failed: ${err.message}` })
        setLoading(false)
      }
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!image) return setFeedback({ type: "error", message: "Supporting image upload is required." })
    
    setLoading(true)
    const data = new FormData()
    Object.entries(formData).forEach(([k, v]) => data.append(k, v))
    data.append("image", image)
    data.append("lat", coords.lat)
    data.append("lng", coords.lng)

    try {
      await API.post("/complaints/create", data, { headers: { "Content-Type": "multipart/form-data" } })
      setFeedback({ type: "success", message: "Grievance registered. Automated workload router is processing assignment..." })
      setTimeout(() => navigate("/dashboard"), 1500)
    } catch (err) {
      setFeedback({ type: "error", message: err.response?.data?.message || "Failed to log grievance." })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070b19] dark:text-slate-50 transition-colors duration-300">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-500 to-emerald-400 bg-clip-text text-transparent">Report Grievance</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">File a new complaint. Our automated dispatcher will classify and route it to matching municipal crews.</p>
        </div>

        {feedback.message && (
          <div className={`flex gap-3 rounded-xl border p-4 text-xs font-semibold shadow-sm ${feedback.type === "success" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/25 dark:bg-emerald-500/20 dark:text-emerald-400" : "bg-rose-500/10 text-rose-600 border-rose-500/25 dark:bg-rose-500/20 dark:text-rose-400"}`}>
            {feedback.type === "success" ? <CheckCircle2 className="h-4.5 w-4.5 shrink-0" /> : <AlertCircle className="h-4.5 w-4.5 shrink-0" />}
            <span>{feedback.message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/80 dark:bg-slate-900/40 shadow-[0_4px_25px_rgba(0,0,0,0.02)] dark:shadow-none backdrop-blur-md space-y-4">
              <h2 className="text-base font-bold mb-1">Grievance Information</h2>
              <input type="text" required placeholder="Grievance Title (e.g. Broken water valve near Market Square)" className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm dark:border-slate-800 dark:bg-slate-950/40 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all" value={formData.title} onChange={e => setFormData(p => ({ ...p, title: e.target.value }))} />
              <textarea required rows={4} placeholder="Provide details about the issue. Include milestones, visual notes, and descriptions to improve AI routing accuracy..." className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm dark:border-slate-800 dark:bg-slate-950/40 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all" value={formData.description} onChange={e => setFormData(p => ({ ...p, description: e.target.value }))} />
              
              <div className="flex gap-3">
                <select required className="flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm dark:border-slate-800 dark:bg-slate-950/40 focus:border-indigo-500 focus:outline-none capitalize" value={formData.category} onChange={e => setFormData(p => ({ ...p, category: e.target.value }))}>
                  <option value="">Select Category</option>
                  {["roads", "sanitation", "water", "electricity", "safety"].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <button type="button" onClick={handleSuggestCategory} disabled={aiLoading} className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-3 rounded-xl text-xs shadow-md shadow-indigo-600/20 disabled:opacity-50 transition-all">
                  {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />} Suggest Category
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/80 dark:bg-slate-900/40 shadow-[0_4px_25px_rgba(0,0,0,0.02)]">
              <h2 className="text-base font-bold mb-3">Attach Supporting Image</h2>
              <div className="flex items-center gap-6">
                <label className="flex h-28 flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 hover:border-indigo-500 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-950/30 transition-all">
                  <Upload className="h-6 w-6 text-slate-400 mb-1.5" />
                  <span className="text-xs font-semibold text-slate-500">Click to upload image</span>
                  <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files[0]; if (f) { setImage(f); setImagePreview(URL.createObjectURL(f)) }}} />
                </label>
                {imagePreview && <img src={imagePreview} alt="Preview" className="h-28 w-36 object-cover rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm" />}
              </div>
            </div>

            <button type="submit" disabled={loading} className="w-full rounded-xl bg-indigo-600 py-3.5 text-sm font-semibold text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/25 disabled:opacity-50 flex items-center justify-center gap-2 transition-all">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />} File Complaint
            </button>
          </div>

          <div className="lg:col-span-5 h-[530px] rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-slate-900/40 shadow-[0_4px_25px_rgba(0,0,0,0.02)] flex flex-col">
            <div className="flex justify-between items-center mb-1.5">
              <h2 className="text-base font-bold">Pin Location</h2>
              <button type="button" onClick={handleLocateMe} className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg transition-all shadow-md shadow-indigo-600/15">Detect Location</button>
            </div>
            <p className="text-[11px] text-slate-400 mb-3">Click on the interactive map or use the button above to auto-pin your GPS coordinates.</p>
            <div className="flex-1 overflow-hidden rounded-xl border border-slate-100 dark:border-slate-800/50 mb-4 shadow-inner">
              <MapComponent mode="select" selectedLocation={coords} onLocationSelect={l => { setCoords({ lat: l.lat, lng: l.lng }); setFormData(p => ({ ...p, address: l.address })) }} />
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/60 p-4 rounded-xl text-xs space-y-2 border border-slate-200/40 dark:border-slate-800/60">
              <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-indigo-400"><MapPin className="h-4 w-4" /> Location Details</div>
              <div className="text-slate-400 text-[10px] font-medium">Latitude: {coords.lat.toFixed(5)} • Longitude: {coords.lng.toFixed(5)}</div>
              <div className="text-slate-600 dark:text-slate-300 leading-relaxed font-medium">{formData.address || "Pin location to fetch address..."}</div>
            </div>
          </div>
        </form>
      </main>
    </div>
  )
}

export default CreateComplaint
