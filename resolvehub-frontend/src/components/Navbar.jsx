import { useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { createPortal } from "react-dom"
import { useAuth } from "../context/AuthContext"
import { useTheme } from "../context/ThemeContext"
import API from "../api/axios"
import { Sun, Moon, LogOut, FileText, BarChart2, Shield, User, Award, Camera } from "lucide-react"

const Navbar = ({ activeSection, onSectionChange }) => {
  const { user, setUser, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [newName, setNewName] = useState("")
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [updating, setUpdating] = useState(false)

  const handleLogout = () => {
    logout()
    navigate("/")
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setAvatarFile(file)
      setAvatarPreview(URL.createObjectURL(file))
    }
  }

  const handleUpdateProfile = async (e) => {
    e.preventDefault()
    setUpdating(true)
    try {
      const formData = new FormData()
      formData.append("name", newName)
      if (avatarFile) {
        formData.append("avatar", avatarFile)
      }

      const { data } = await API.put("/auth/profile/update", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      })
      setUser(data)
      alert("Profile successfully updated!")
      setIsProfileModalOpen(false)
      setAvatarFile(null)
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update profile")
    }
    setUpdating(false)
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200/50 bg-white/70 backdrop-blur-md dark:border-slate-800/50 dark:bg-slate-950/70">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          
          {/* Logo */}
          <div className="flex items-center gap-2">
            <Link to="/dashboard" className="flex items-center gap-2 font-bold text-2xl tracking-tight text-indigo-600 dark:text-indigo-400">
              <span className="text-3xl">🏙️</span> ResolveHub
            </Link>
          </div>

          {/* Navigation Links */}
          {user && (
            <div className="hidden md:flex items-center gap-6">
              {onSectionChange ? (
                <>
                  <button 
                    onClick={() => onSectionChange("dashboard")} 
                    className={`flex items-center gap-1.5 font-bold text-xs py-2 px-3 rounded-lg transition-colors cursor-pointer ${activeSection === "dashboard" ? "text-indigo-600 dark:text-indigo-400 bg-indigo-500/5 border border-indigo-500/10" : "text-slate-500 hover:text-slate-250 dark:text-slate-400"}`}
                  >
                    <BarChart2 className="h-4 w-4" /> Dashboard
                  </button>
                  {user.role !== "citizen" && (
                    <button 
                      onClick={() => onSectionChange("leaderboard")} 
                      className={`flex items-center gap-1.5 font-bold text-xs py-2 px-3 rounded-lg transition-colors cursor-pointer ${activeSection === "leaderboard" ? "text-indigo-600 dark:text-indigo-400 bg-indigo-500/5 border border-indigo-500/10" : "text-slate-500 hover:text-slate-250 dark:text-slate-400"}`}
                    >
                      <Award className="h-4 w-4" /> Leaderboard
                    </button>
                  )}
                </>
              ) : (
                <>
                  <Link to="/dashboard" className="flex items-center gap-1.5 font-medium text-slate-700 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400">
                    <BarChart2 className="h-4 w-4" /> Dashboard
                  </Link>
                  {user.role === "citizen" && (
                    <Link to="/create" className="flex items-center gap-1.5 font-medium text-slate-700 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400">
                      <FileText className="h-4 w-4" /> Report Grievance
                    </Link>
                  )}
                </>
              )}
            </div>
          )}

          {/* Right Area: Theme Toggle & User Info & Logout */}
          <div className="flex items-center gap-4">
            
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            {user && (
              <>
                <div className="h-6 w-[1px] bg-slate-200 dark:bg-slate-800"></div>

                {/* Profile Badge */}
                <div 
                  onClick={() => {
                    setNewName(user.name)
                    setAvatarFile(null)
                    setAvatarPreview(null)
                    setIsProfileModalOpen(true)
                  }} 
                  className="flex items-center gap-2.5 cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <img
                    src={user.avatar ? (user.avatar.startsWith("http") ? user.avatar : `http://localhost:5000${user.avatar}`) : `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.name}`}
                    alt={user.name}
                    className="h-9 w-9 rounded-full border border-indigo-500/20 bg-indigo-50 object-cover"
                  />
                  <div className="hidden sm:block text-left">
                    <div className="font-semibold text-sm text-slate-900 dark:text-slate-50">{user.name}</div>
                    <div className="flex items-center gap-1">
                      <span className={`inline-block rounded-full px-1.5 py-0.5 text-[10px] font-bold capitalize tracking-wider ${
                        user.role === "admin" 
                          ? "bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400"
                          : user.role === "staff"
                          ? "bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400"
                          : "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400"
                      }`}>
                        {user.role}
                      </span>
                      {user.department && (
                        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 capitalize">
                          • {user.department}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Logout Button */}
                <button
                  onClick={handleLogout}
                  className="rounded-lg p-2 text-rose-500 hover:bg-rose-500/10 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

        </div>
      </div>

      {/* Edit Profile Modal */}
      {isProfileModalOpen && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white/90 p-6 dark:border-slate-850 dark:bg-slate-950/90 shadow-2xl space-y-6">
            <div>
              <h2 className="text-xl font-extrabold bg-gradient-to-r from-indigo-500 to-emerald-400 bg-clip-text text-transparent">Edit Profile</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Customize your personal municipal portal avatar and name.</p>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              
              {/* Avatar Upload Selection */}
              <div className="text-center">
                <input type="file" accept="image/*" className="hidden" id="avatar-upload-file" onChange={handleFileChange} />
                <label htmlFor="avatar-upload-file" className="cursor-pointer group relative mx-auto block h-20 w-20 rounded-full overflow-hidden border-2 border-indigo-500/20 shadow-md">
                  <img 
                    src={avatarPreview || (user.avatar ? (user.avatar.startsWith("http") ? user.avatar : `http://localhost:5000${user.avatar}`) : `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.name}`)} 
                    alt="" 
                    className="h-full w-full object-cover" 
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-[10px] font-bold">
                    Change 📷
                  </div>
                </label>
                <span className="text-[9px] font-bold text-slate-400 block mt-2">Click photo to choose new image</span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Full Name</label>
                  <input required type="text" className="w-full rounded-xl border border-slate-250/60 bg-slate-50/50 px-3.5 py-2 text-xs focus:outline-none dark:border-slate-800 dark:bg-slate-900/40 focus:border-indigo-500" value={newName} onChange={e => setNewName(e.target.value)} />
                </div>

                <div>
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Email Address (Read-only)</label>
                  <input disabled type="email" className="w-full rounded-xl border border-slate-200/50 bg-slate-100/50 dark:bg-slate-900/20 px-3.5 py-2 text-xs focus:outline-none dark:border-slate-850 dark:text-slate-400 opacity-60 cursor-not-allowed" value={user.email} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Access Role</label>
                    <div className="rounded-xl border border-slate-200/50 bg-slate-100/50 dark:bg-slate-900/20 px-3.5 py-2 text-xs dark:border-slate-855 capitalize opacity-65">{user.role}</div>
                  </div>
                  <div>
                    <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Department</label>
                    <div className="rounded-xl border border-slate-200/50 bg-slate-100/50 dark:bg-slate-900/20 px-3.5 py-2 text-xs dark:border-slate-855 capitalize opacity-65">{user.department || "N/A"}</div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3.5 pt-4">
                <button type="button" onClick={() => setIsProfileModalOpen(false)} className="flex-1 border border-slate-250 bg-white py-2 rounded-xl text-xs font-bold hover:bg-slate-50 dark:bg-slate-900/20 dark:border-slate-800 transition-colors">Cancel</button>
                <button type="submit" disabled={updating} className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 rounded-xl text-xs transition-colors shadow-md shadow-indigo-600/10">
                  {updating ? "Saving..." : "Save Changes"}
                </button>
              </div>

            </form>
          </div>
        </div>,
        document.body
      )}
    </nav>
  )
}

export default Navbar
