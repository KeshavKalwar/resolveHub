import { useEffect } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { useAuth } from "../context/AuthContext"

const OauthSuccess = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { socialLogin } = useAuth()

  useEffect(() => {
    const token = searchParams.get("token")
    if (token) {
      localStorage.setItem("token", token)
      // Wait a moment for context to pick up the token and redirect to dashboard
      window.location.href = "/dashboard"
    } else {
      navigate("/")
    }
  }, [searchParams, navigate])

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-slate-900 text-white">
      <div className="text-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent mx-auto mb-4"></div>
        <p className="text-sm font-medium">Authenticating via Social Login...</p>
      </div>
    </div>
  )
}

export default OauthSuccess
