import { createContext, useContext, useState, useEffect } from "react"
import API from "../api/axios"

const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem("token"))
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadUser = async () => {
      if (token) {
        try {
          const { data } = await API.get("/auth/profile")
          setUser(data)
        } catch (err) {
          console.error("Failed to load user profile:", err.message)
          logout()
        }
      }
      setLoading(false)
    }
    loadUser()
  }, [token])

  const login = async (email, password) => {
    setLoading(true)
    try {
      const { data } = await API.post("/auth/login", { email, password })
      localStorage.setItem("token", data.token)
      setToken(data.token)
      setUser(data.user)
      return { success: true, user: data.user }
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || "Invalid credentials"
      }
    } finally {
      setLoading(false)
    }
  }

  const register = async (name, email, password, role, department) => {
    setLoading(true)
    try {
      const { data } = await API.post("/auth/register", { name, email, password, role, department })
      localStorage.setItem("token", data.token)
      setToken(data.token)
      setUser(data.user)
      return { success: true }
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || err.response?.data?.error || "Registration failed"
      }
    } finally {
      setLoading(false)
    }
  }

  const socialLogin = async (socialData) => {
    setLoading(true)
    try {
      const { data } = await API.post("/auth/mock-social", socialData)
      localStorage.setItem("token", data.token)
      setToken(data.token)
      setUser(data.user)
      return { success: true }
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || "Social login failed"
      }
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    localStorage.removeItem("token")
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        token,
        loading,
        login,
        register,
        socialLogin,
        logout,
        isAuthenticated: !!user
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
