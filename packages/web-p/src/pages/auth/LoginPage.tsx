import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LoginForm, ProFormText } from '@ant-design/pro-components'
import { LockOutlined, UserOutlined } from '@ant-design/icons'
import { message } from 'antd'
import { useAuthStore } from '@/store/authStore'
import { systemApi } from '@/api/system'

export default function LoginPage() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)
  const [loading, setLoading] = useState(false)

  const handleLogin = async (values: { username: string; password: string }) => {
    setLoading(true)
    try {
      const result = await systemApi.login(values)
      setAuth(result.token, result.user)
      message.success('登录成功')
      navigate('/dashboard', { replace: true })
    } catch {
      // error already shown by interceptor
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1677ff 0%, #0958d9 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 12,
          padding: '40px 32px',
          width: 420,
          boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#1677ff' }}>EasyPin</div>
          <div style={{ fontSize: 14, color: '#666', marginTop: 4 }}>残疾人求职平台 · 管理后台</div>
        </div>
        <LoginForm
          title=""
          subTitle=""
          submitter={{
            searchConfig: { submitText: '登录' },
            submitButtonProps: { loading, size: 'large', block: true },
          }}
          onFinish={handleLogin}
        >
          <ProFormText
            name="username"
            fieldProps={{
              size: 'large',
              prefix: <UserOutlined />,
              placeholder: '请输入用户名',
            }}
            rules={[{ required: true, message: '请输入用户名' }]}
          />
          <ProFormText.Password
            name="password"
            fieldProps={{
              size: 'large',
              prefix: <LockOutlined />,
              placeholder: '请输入密码',
            }}
            rules={[{ required: true, message: '请输入密码' }]}
          />
        </LoginForm>
        <div style={{ textAlign: 'center', marginTop: 16, color: '#999', fontSize: 12 }}>
          如忘记密码，请联系系统管理员
        </div>
      </div>
    </div>
  )
}
