import { useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import { Mail, Lock, User, Shield } from "lucide-react"

const Login = () => {
  const { login, logout } = useAuth()
  const [activeTab, setActiveTab] = useState("citizen") // "citizen" or "officer"
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleAuth = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    
    const res = await login(email, password)
    if (res.success) {
      const role = res.user?.role || ""
      
      // Perform role-based check depending on active tab
      if (activeTab === "citizen" && role !== "citizen") {
        logout()
        setError("This account is not registered as a Citizen. Please use the Officer Portal tab.")
        setLoading(false)
      } else if (activeTab === "officer" && role === "citizen") {
        logout()
        setError("This account is not registered as an Officer/Staff. Please use the Citizen Portal tab.")
        setLoading(false)
      } else {
        setLoading(false)
        navigate("/dashboard")
      }
    } else {
      setLoading(false)
      setError(res.message || "Invalid credentials")
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#070b19] px-4 overflow-hidden">
      
      {/* Background ambient glowing spheres */}
      <div className="absolute top-[10%] left-[20%] h-[400px] w-[400px] rounded-full bg-indigo-500/10 blur-[120px] animate-pulse duration-4000" />
      <div className="absolute bottom-[10%] right-[20%] h-[400px] w-[400px] rounded-full bg-emerald-500/10 blur-[120px] animate-pulse duration-4000" />

      {/* Centered Glassmorphism Card */}
      <div className="relative w-full max-w-md space-y-6 rounded-3xl border border-white/10 bg-[#0d1527]/55 p-8 shadow-[0_25px_60px_rgba(0,0,0,0.55)] backdrop-blur-3xl transition-all">
        
        {/* Logo and Header */}
        <div className="text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-500/20 to-indigo-500/5 text-2xl mb-3 shadow-[0_0_20px_rgba(99,102,241,0.2)] border border-indigo-500/35">
            🏙️
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            ResolveHub
          </h2>
          <p className="text-xs text-slate-400 mt-1.5 font-medium">Select portal to access your account</p>
        </div>

        {/* Tab Selectors */}
        <div className="grid grid-cols-2 gap-2 bg-slate-950/40 p-1.5 rounded-xl border border-slate-800/80">
          <button 
            type="button" 
            onClick={() => { setActiveTab("citizen"); setError(""); setEmail(""); setPassword("") }}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === "citizen" ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/15" : "text-slate-400 hover:text-slate-200"}`}
          >
            <User className="h-3.5 w-3.5" /> Citizen Portal
          </button>
          <button 
            type="button" 
            onClick={() => { setActiveTab("officer"); setError(""); setEmail(""); setPassword("") }}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === "officer" ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/15" : "text-slate-400 hover:text-slate-200"}`}
          >
            <Shield className="h-3.5 w-3.5" /> Officer Portal
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-500/10 p-3 text-center text-xs font-semibold text-rose-450 border border-rose-500/20 leading-normal">
            {error}
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleAuth} className="space-y-4">
          <div className="relative">
            <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
            <input 
              type="email" 
              required 
              placeholder={activeTab === "citizen" ? "Citizen Email Address" : "Officer / Staff Email"} 
              className="w-full rounded-xl border border-slate-800 bg-slate-950/40 py-3 pl-10 pr-3 text-sm text-white placeholder-slate-600 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
            />
          </div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
            <input 
              type="password" 
              required 
              placeholder="Password" 
              className="w-full rounded-xl border border-slate-800 bg-slate-950/40 py-3 pl-10 pr-3 text-sm text-white placeholder-slate-600 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
            />
          </div>
          <button 
            type="submit" 
            disabled={loading} 
            className="w-full rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white hover:bg-indigo-500 transition-all duration-300 shadow-[0_4px_15px_rgba(79,70,229,0.35)] disabled:opacity-50 hover:shadow-indigo-500/40 cursor-pointer"
          >
            {loading ? "Verifying..." : activeTab === "citizen" ? "Log In as Citizen" : "Log In as Officer"}
          </button>
        </form>

        <div className="text-center text-xs text-slate-500 font-medium">
          First time here? <Link to="/register" className="font-semibold text-indigo-400 hover:text-indigo-300 hover:underline">Create an account</Link>
        </div>

      </div>
    </div>
  )
}

export default Login
